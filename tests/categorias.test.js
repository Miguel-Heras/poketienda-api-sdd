const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { crearEntorno } = require('./ayudas');

const ID_INEXISTENTE = '665f00000000000000000000';

describe('Categorías', () => {
  let entorno, api, coleccion, vendedor, admin, idUno, idDos;

  before(async () => {
    entorno = await crearEntorno('categorias');
    coleccion = entorno.db.collection('categorias');
    // Índice que creaban las versiones anteriores: debe convivir con el actual
    await coleccion.createIndex({ nombre: 1 }, { unique: true });

    api = await entorno.iniciarApi();
    vendedor = await api.crearCuenta('vendedor');
    admin = await api.crearCuenta('admin', 'ADMIN');
  });
  after(() => entorno?.cerrar());

  const crear = (nombre, token = vendedor) => api.pedir('POST', '/categorias/alta', {
    cuerpo: { nombre, descripcion: 'Descripción', codigoPasillo: 'A1' },
    token
  });
  const actualizar = (id, cuerpo, token = admin) => api.pedir('PUT', `/categorias/actualizar/${id}`, { cuerpo, token });
  const eliminar = (id, token = admin) => api.pedir('DELETE', `/categorias/eliminar/${id}`, { token });

  test('un VENDEDOR puede crear categorías', async () => {
    const uno = await crear('Uno');
    const dos = await crear('Dos');
    assert.equal(uno.estado, 201);
    assert.equal(dos.estado, 201);
    idUno = uno.datos.categoria._id;
    idDos = dos.datos.categoria._id;
  });

  test('no se crean sin token ni sin los datos obligatorios', async () => {
    assert.equal((await crear('Tres', null)).estado, 401);
    const { estado } = await api.pedir('POST', '/categorias/alta', {
      cuerpo: { nombre: 'Tres', codigoPasillo: 'A1' },
      token: vendedor
    });
    assert.equal(estado, 400);
  });

  test('el nombre es único sin distinguir mayúsculas', async () => {
    assert.equal((await crear('Uno')).estado, 400);
    assert.equal((await crear('uno')).estado, 400);
    assert.equal((await actualizar(idDos, { nombre: 'UNO' })).estado, 400);
    // Cambiar las mayúsculas de la propia categoría sí está permitido
    assert.equal((await actualizar(idDos, { nombre: 'DOS' })).estado, 200);
  });

  test('solo un ADMIN puede actualizarlas', async () => {
    assert.equal((await actualizar(idUno, { descripcion: 'Nueva' }, null)).estado, 401);
    assert.equal((await actualizar(idUno, { descripcion: 'Nueva' }, vendedor)).estado, 403);

    const { estado, datos } = await actualizar(idUno, { descripcion: 'Nueva' });
    assert.equal(estado, 200);
    assert.equal(datos.categoria.descripcion, 'Nueva');
  });

  test('valida los datos al actualizar', async () => {
    assert.equal((await actualizar(idUno, { nombre: '' })).estado, 400);
    assert.equal((await actualizar(idUno, { nombre: { $gt: '' } })).estado, 400);
    assert.equal((await actualizar(ID_INEXISTENTE, { nombre: 'Otra' })).estado, 404);
  });

  test('ignora operadores de MongoDB y campos internos', async () => {
    await actualizar(idUno, {
      $set: { nombre: 'Alterada', createdAt: '1990-01-01' },
      $unset: { descripcion: 1 },
      createdAt: '1990-01-01'
    });
    const { datos } = await api.pedir('GET', `/categorias/obtenerUno/${idUno}`);
    assert.equal(datos.categoria.nombre, 'Uno');
    assert.equal(datos.categoria.descripcion, 'Nueva');
    assert.ok(new Date(datos.categoria.createdAt).getFullYear() > 2000);
  });

  test('el listado solo muestra las activas', async () => {
    assert.equal((await actualizar(idDos, { activo: false })).estado, 200);
    const { estado, datos } = await api.pedir('GET', '/categorias/obtenerVarios');
    assert.equal(estado, 200);
    assert.deepEqual(datos.categorias.map((categoria) => categoria.nombre), ['Uno']);
  });

  test('la consulta por id responde 200, 400 o 404 según el id', async () => {
    assert.equal((await api.pedir('GET', `/categorias/obtenerUno/${idUno}`)).estado, 200);
    assert.equal((await api.pedir('GET', '/categorias/obtenerUno/abc')).estado, 400);
    assert.equal((await api.pedir('GET', `/categorias/obtenerUno/${ID_INEXISTENTE}`)).estado, 404);
  });

  test('solo un ADMIN puede eliminarlas', async () => {
    assert.equal((await eliminar(idUno, null)).estado, 401);
    assert.equal((await eliminar(idUno, vendedor)).estado, 403);
    assert.equal(await coleccion.countDocuments(), 2);

    assert.equal((await eliminar(idUno)).estado, 200);
    assert.equal(await coleccion.countDocuments(), 1);
    assert.equal((await eliminar(idUno)).estado, 404);
  });
});
