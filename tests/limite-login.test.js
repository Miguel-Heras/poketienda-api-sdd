const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { crearEntorno } = require('./ayudas');

describe('Límite de intentos de login', () => {
  const credenciales = { email: 'luis@example.com', password: 'Clave123' };
  let entorno, api;

  before(async () => {
    entorno = await crearEntorno('limite');
    api = await entorno.iniciarApi();
    await api.pedir('POST', '/auth/register', { cuerpo: { nombre: 'Luis', ...credenciales } });
  });
  after(() => entorno?.cerrar());

  const entrar = (password) => api.pedir('POST', '/auth/login', { cuerpo: { ...credenciales, password } });

  test('los inicios de sesión correctos no cuentan para el límite', async () => {
    for (let i = 0; i < 12; i++) {
      assert.equal((await entrar(credenciales.password)).estado, 200);
    }
  });

  test('bloquea tras 10 contraseñas incorrectas', async () => {
    for (let i = 0; i < 10; i++) {
      assert.equal((await entrar(`incorrecta${i}`)).estado, 401);
    }
    assert.equal((await entrar('incorrecta')).estado, 429);

    const { estado, datos } = await entrar(credenciales.password);
    assert.equal(estado, 429);
    assert.equal(datos.exito, false);
  });

  for (const [caso, variables, estadoOtraIp] of [
    ['con TRUST_PROXY, cada IP tiene su propio límite', { TRUST_PROXY: '1' }, 200],
    ['sin TRUST_PROXY, se ignora la IP que declara el cliente', { TRUST_PROXY: '' }, 429]
  ]) {
    test(caso, async () => {
      const otraApi = await entorno.iniciarApi(variables);
      const entrarDesde = (ip, password) => otraApi.pedir('POST', '/auth/login', { cuerpo: { ...credenciales, password }, ip });

      for (let i = 0; i < 10; i++) {
        assert.equal((await entrarDesde('203.0.113.1', 'incorrecta')).estado, 401);
      }
      assert.equal((await entrarDesde('203.0.113.1', credenciales.password)).estado, 429);
      assert.equal((await entrarDesde('198.51.100.7', credenciales.password)).estado, estadoOtraIp);
    });
  }
});
