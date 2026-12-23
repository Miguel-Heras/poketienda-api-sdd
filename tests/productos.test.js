const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { crearEntorno } = require('./ayudas');

describe('Productos', () => {
  let entorno, api, coleccion, vendedor, admin, catUno, catDos, catInactiva, producto;

  before(async () => {
    entorno = await crearEntorno('productos');
    coleccion = entorno.db.collection('productos');
    api = await entorno.iniciarApi();
    vendedor = await api.crearCuenta('vendedor');
    admin = await api.crearCuenta('admin', 'ADMIN');

    const crearCategoria = async (nombre, activo = true) => {
      const { datos } = await api.pedir('POST', '/categorias/alta', {
        cuerpo: { nombre, descripcion: 'Descripción', codigoPasillo: 'A1', activo },
        token: vendedor
      });
      return datos.categoria._id;
    };
    catUno = await crearCategoria('Uno');
    catDos = await crearCategoria('Dos');
    catInactiva = await crearCategoria('Inactiva', false);
  });
  after(() => entorno?.cerrar());

  const crear = (cambios = {}, token = vendedor) => api.pedir('POST', '/productos/alta', {
    cuerpo: {
      nombre: 'Peluche', pokemonEspecie: ' Pikachu ', categoriaId: catUno,
      ubicacion: 'E1', precio: 10, stock: 5, ...cambios
    },
    token
  });
  const actualizar = (cuerpo) => api.pedir('PUT', `/productos/actualizar/${producto._id}`, { cuerpo, token: vendedor });
  const eliminar = (token) => api.pedir('DELETE', `/productos/eliminar/${producto._id}`, { token });

  const altasInvalidas = {
    'sin especie': () => ({ pokemonEspecie: undefined }),
    'con especie que no es texto': () => ({ pokemonEspecie: 25 }),
    'con caracteres no válidos en la especie': () => ({ pokemonEspecie: 'pikachu/encounters' }),
    'con una especie que no existe': () => ({ pokemonEspecie: 'noexiste' }),
    'sin categoría': () => ({ categoriaId: undefined }),
    'en una categoría inactiva': () => ({ categoriaId: catInactiva }),
    'con un operador como categoría': () => ({ categoriaId: { $ne: null } }),
    'con stock decimal': () => ({ stock: 2.5 })
  };
  for (const [caso, cambios] of Object.entries(altasInvalidas)) {
    test(`rechaza el alta ${caso}`, async () => {
      assert.equal((await crear(cambios())).estado, 400);
      assert.equal(await coleccion.countDocuments(), 0);
    });
  }

  test('rechaza el alta sin token', async () => {
    assert.equal((await crear({}, null)).estado, 401);
  });

  test('crea el producto con los datos de PokéAPI e ignora los campos internos', async () => {
    const { estado, datos } = await crear({ fechaCreacion: '1990-01-01', datosExternos: { pokedexId: 999 } });
    assert.equal(estado, 201);
    producto = datos.producto;
    assert.equal(producto.pokemonEspecie, 'pikachu');
    assert.equal(producto.datosExternos.pokedexId, 25);
    assert.equal(producto.categoriaId.nombre, 'Uno');
    assert.ok(new Date(producto.fechaCreacion).getFullYear() > 2000);
  });

  test('la descripción es opcional y se puede agregar, cambiar y vaciar', async () => {
    assert.equal(producto.descripcion, undefined);
    assert.equal((await actualizar({ descripcion: '  Suave y original  ' })).datos.producto.descripcion, 'Suave y original');
    assert.equal((await actualizar({ stock: 5 })).datos.producto.descripcion, 'Suave y original');
    assert.equal((await actualizar({ descripcion: '' })).datos.producto.descripcion, '');
    assert.equal((await actualizar({ descripcion: { $set: 'x' } })).estado, 400);
  });

  test('guarda la descripción al crear', async () => {
    const { datos } = await crear({ descripcion: 'De 30 cm' });
    assert.equal(datos.producto.descripcion, 'De 30 cm');
    assert.equal((await api.pedir('GET', `/productos/obtenerUno/${datos.producto._id}`)).datos.producto.descripcion, 'De 30 cm');
    await api.pedir('DELETE', `/productos/eliminar/${datos.producto._id}`, { token: admin });
  });

  test('al actualizar ignora operadores de MongoDB y campos internos', async () => {
    await actualizar({
      $inc: { stock: -100 },
      $mul: { precio: 0 },
      fechaCreacion: '1990-01-01',
      datosExternos: { pokedexId: 1 }
    });
    const guardado = await coleccion.findOne({});
    assert.equal(guardado.stock, 5);
    assert.equal(guardado.precio, 10);
    assert.equal(guardado.datosExternos.pokedexId, 25);
    assert.ok(guardado.fechaCreacion.getFullYear() > 2000);
  });

  const cambiosInvalidos = {
    'stock negativo': () => ({ stock: -5 }),
    'stock decimal': () => ({ stock: 2.5 }),
    'stock nulo': () => ({ stock: null }),
    'un operador como stock': () => ({ stock: { $inc: -1 } }),
    'precio 0': () => ({ precio: 0 }),
    'categoría nula': () => ({ categoriaId: null }),
    'categoría vacía': () => ({ categoriaId: '' }),
    'categoría inactiva': () => ({ categoriaId: catInactiva }),
    'especie vacía': () => ({ pokemonEspecie: '' })
  };
  for (const [caso, cambios] of Object.entries(cambiosInvalidos)) {
    test(`rechaza actualizar con ${caso}`, async () => {
      assert.equal((await actualizar(cambios())).estado, 400);
    });
  }

  test('actualiza el producto y refresca los datos de PokéAPI', async () => {
    const { estado, datos } = await actualizar({ pokemonEspecie: 'eevee', categoriaId: catDos, stock: 0, precio: 2.5 });
    assert.equal(estado, 200);
    assert.equal(datos.producto.datosExternos.pokedexId, 133);
    assert.equal(datos.producto.categoriaId.nombre, 'Dos');
    assert.equal(datos.producto.stock, 0);
    assert.equal(datos.producto.precio, 2.5);
  });

  test('se puede editar un producto cuya categoría se desactivó después', async () => {
    await api.pedir('PUT', `/categorias/actualizar/${catDos}`, { cuerpo: { activo: false }, token: admin });
    assert.equal((await actualizar({ categoriaId: catDos, stock: 3 })).estado, 200);
  });

  test('lista los productos y los consulta por id', async () => {
    const lista = await api.pedir('GET', '/productos/obtenerVarios');
    assert.equal(lista.estado, 200);
    assert.equal(lista.datos.productos.length, 1);
    assert.equal((await api.pedir('GET', `/productos/obtenerUno/${producto._id}`)).estado, 200);
  });

  test('no se elimina una categoría que tiene productos', async () => {
    const { estado } = await api.pedir('DELETE', `/categorias/eliminar/${catDos}`, { token: admin });
    assert.equal(estado, 409);
    assert.equal(await entorno.db.collection('categorias').countDocuments(), 3);
  });

  test('solo un ADMIN puede eliminar productos', async () => {
    assert.equal((await eliminar()).estado, 401);
    assert.equal((await eliminar(vendedor)).estado, 403);
    assert.equal(await coleccion.countDocuments(), 1);

    assert.equal((await eliminar(admin)).estado, 200);
    assert.equal(await coleccion.countDocuments(), 0);
    assert.equal((await actualizar({ stock: 1 })).estado, 404);
  });
});
