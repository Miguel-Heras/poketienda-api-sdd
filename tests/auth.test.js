const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jwt-simple');
const { crearEntorno, SECRETO_PRUEBA } = require('./ayudas');

const REGISTRO = '/auth/register';
const LOGIN = '/auth/login';
// Ruta solo para ADMIN con un id que no existe: 404 significa que el permiso fue aceptado
const RUTA_ADMIN = '/categorias/eliminar/665f00000000000000000000';

describe('Autenticación', () => {
  const credenciales = { email: 'ana@example.com', password: 'Clave123' };
  let entorno, api, usuarios, usuario, token;

  before(async () => {
    entorno = await crearEntorno('auth');
    api = await entorno.iniciarApi();
    usuarios = entorno.db.collection('usuarios');
  });
  after(() => entorno?.cerrar());

  const registrar = (cuerpo) => api.pedir('POST', REGISTRO, { cuerpo });
  const entrar = (cuerpo) => api.pedir('POST', LOGIN, { cuerpo });
  const pedirComoAdmin = (tokenUsado) => api.pedir('DELETE', RUTA_ADMIN, { token: tokenUsado });

  const registrosInvalidos = {
    'sin email': { nombre: 'Ana', password: 'Clave123' },
    'con email que no es texto': { nombre: 'Ana', email: 5, password: 'Clave123' },
    'con email mal formado': { nombre: 'Ana', email: 'esto no es un email', password: 'Clave123' },
    'con email sin dominio completo': { nombre: 'Ana', email: 'a@b', password: 'Clave123' },
    'con email demasiado largo': { nombre: 'Ana', email: 'a@' + '.'.repeat(9000), password: 'Clave123' },
    'con contraseña de 7 caracteres': { nombre: 'Ana', email: 'ana@example.com', password: '1234567' },
    'sin contraseña': { nombre: 'Ana', email: 'ana@example.com' },
    'sin nombre': { email: 'ana@example.com', password: 'Clave123' }
  };
  for (const [caso, cuerpo] of Object.entries(registrosInvalidos)) {
    test(`rechaza el registro ${caso}`, async () => {
      assert.equal((await registrar(cuerpo)).estado, 400);
      assert.equal(await usuarios.countDocuments(), 0);
    });
  }

  test('el registro ignora el rol enviado y normaliza el email', async () => {
    const { estado } = await registrar({ nombre: 'Ana', email: ' Ana@Example.com ', password: 'Clave123', rol: 'ADMIN' });
    assert.equal(estado, 201);

    usuario = await usuarios.findOne({});
    assert.equal(usuario.rol, 'VENDEDOR');
    assert.equal(usuario.email, 'ana@example.com');
    assert.notEqual(usuario.password, 'Clave123');
  });

  test('rechaza un email ya registrado', async () => {
    assert.equal((await registrar({ nombre: 'Ana', ...credenciales })).estado, 400);
  });

  test('el login rechaza datos ausentes o que no son texto', async () => {
    assert.equal((await entrar({})).estado, 400);
    assert.equal((await entrar({ email: 5, password: 'x' })).estado, 400);
    assert.equal((await entrar({ email: credenciales.email, password: 5 })).estado, 400);
  });

  test('el login correcto da un token de 1 hora', async () => {
    const { estado, datos } = await entrar(credenciales);
    assert.equal(estado, 200);
    token = datos.token;

    const contenido = jwt.decode(token, SECRETO_PRUEBA);
    assert.equal(contenido.exp - contenido.iat, 3600);
  });

  test('un cambio de rol se aplica sin volver a iniciar sesión', async () => {
    assert.equal((await pedirComoAdmin(token)).estado, 403);
    await usuarios.updateOne({ _id: usuario._id }, { $set: { rol: 'ADMIN' } });
    assert.equal((await pedirComoAdmin(token)).estado, 404);
    await usuarios.updateOne({ _id: usuario._id }, { $set: { rol: 'VENDEDOR' } });
    assert.equal((await pedirComoAdmin(token)).estado, 403);
  });

  test('rechaza peticiones sin token o con un token falso', async () => {
    const enUnaHora = Math.floor(Date.now() / 1000) + 3600;
    const falsificado = jwt.encode({ sub: usuario._id, rol: 'ADMIN', exp: enUnaHora }, 'otro-secreto');

    assert.equal((await pedirComoAdmin()).estado, 401);
    for (const tokenFalso of ['abc', falsificado]) {
      const { estado, datos } = await pedirComoAdmin(tokenFalso);
      assert.equal(estado, 401);
      assert.equal(datos.mensaje, 'Token inválido o corrupto');
    }
  });

  test('acepta un token de hace 59 minutos y rechaza uno de hace 61', async () => {
    const crearTokenDeHace = (minutos) => {
      const iat = Math.floor(Date.now() / 1000) - minutos * 60;
      return jwt.encode({ sub: usuario._id, iat, exp: iat + 3600 }, SECRETO_PRUEBA);
    };
    // 403: el token es válido, pero la cuenta es VENDEDOR
    assert.equal((await pedirComoAdmin(crearTokenDeHace(59))).estado, 403);

    const { estado, datos } = await pedirComoAdmin(crearTokenDeHace(61));
    assert.equal(estado, 401);
    assert.equal(datos.mensaje, 'El token ha expirado');
  });

  test('el token deja de valer si se elimina el usuario', async () => {
    await usuarios.deleteOne({ _id: usuario._id });
    assert.equal((await pedirComoAdmin(token)).estado, 401);
  });
});
