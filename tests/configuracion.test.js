const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { crearEntorno, esperar } = require('./ayudas');
const errorMiddleware = require('../middlewares/errorMiddleware');

// Las pruebas son independientes y cada una arranca su propia API: se ejecutan a la vez
describe('Configuración y fallos externos', { concurrency: true }, () => {
  let entorno;

  before(async () => {
    entorno = await crearEntorno('configuracion');
    // Categorías repetidas de una versión anterior: impiden crear el índice único
    await entorno.db.collection('categorias').insertMany(['Uno', 'uno'].map((nombre) => ({
      nombre, descripcion: 'Descripción', codigoPasillo: 'A1', activo: true
    })));
  });
  after(() => entorno?.cerrar());

  async function crearProducto(api, token) {
    const categoria = await entorno.db.collection('categorias').findOne({});
    return await api.pedir('POST', '/productos/alta', {
      cuerpo: {
        nombre: 'Peluche', pokemonEspecie: 'pikachu', categoriaId: categoria._id,
        ubicacion: 'E1', precio: 10, stock: 5
      },
      token
    });
  }

  for (const [caso, secreto] of [['vacío', ''], ['demasiado corto', 'corto']]) {
    test(`la API no arranca con un JWT_SECRET ${caso}`, async () => {
      const { codigo, salida } = await entorno.ejecutarHastaSalir({ JWT_SECRET: secreto });
      assert.equal(codigo, 1);
      assert.match(salida, /JWT_SECRET debe estar definida/);
    });
  }

  test('avisa si hay categorías repetidas y sigue funcionando', async () => {
    const api = await entorno.iniciarApi();
    for (let i = 0; i < 30 && !api.leerSalida().includes('índice de categorías'); i++) {
      await esperar(100);
    }
    assert.match(api.leerSalida(), /No se pudo crear el índice de categorías/);
    assert.equal((await api.pedir('GET', '/categorias/obtenerVarios')).estado, 200);
  });

  test('responde 503 si PokéAPI está caída y registra la causa', async () => {
    const api = await entorno.iniciarApi({ POKEAPI_BASE_URL: 'http://127.0.0.1:1/pokemon' });
    const { estado, datos } = await crearProducto(api, await api.crearCuenta('caida'));
    assert.equal(estado, 503);
    assert.match(datos.mensaje, /PokéAPI no está disponible/);
    assert.match(api.leerSalida(), /Causa: ECONNREFUSED/);
  });

  test('responde 503 a los 5 segundos si PokéAPI no contesta', async () => {
    const puerto = await entorno.crearServidorMudo();
    const api = await entorno.iniciarApi({ POKEAPI_BASE_URL: `http://127.0.0.1:${puerto}/pokemon` });
    const token = await api.crearCuenta('lenta');

    const inicio = Date.now();
    const { estado } = await crearProducto(api, token);
    const segundos = (Date.now() - inicio) / 1000;
    assert.equal(estado, 503);
    assert.ok(segundos > 4.5 && segundos < 8, `tardó ${segundos} s`);
  });

  test('un error inesperado no muestra sus detalles al cliente', (t) => {
    const registro = t.mock.method(console, 'error', () => {});
    const res = {
      status(codigo) { this.codigo = codigo; return this; },
      json(cuerpo) { this.cuerpo = cuerpo; }
    };
    errorMiddleware(new Error('detalle interno'), { method: 'GET', originalUrl: '/prueba' }, res, () => {});

    assert.equal(res.codigo, 500);
    assert.equal(res.cuerpo.mensaje, 'Error interno del servidor');
    assert.match(registro.mock.calls[0].arguments.join(' '), /detalle interno/);
  });
});
