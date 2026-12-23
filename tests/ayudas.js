const { spawn } = require('node:child_process');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');
const mongoose = require('mongoose');

const RAIZ = path.join(__dirname, '..');
const SECRETO_PRUEBA = 'secreto-solo-para-las-pruebas-automaticas';

// Dirección del servidor MongoDB para pruebas, sin nombre de base de datos.
// Nunca se usa MONGO_URI: así las pruebas no pueden tocar los datos reales.
const SERVIDOR_MONGO = (process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017').replace(/\/+$/, '');

const ESPECIES = {
  pikachu: { id: 25, tipo: 'electric' },
  eevee: { id: 133, tipo: 'normal' }
};

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function escuchar(servidor) {
  return new Promise((resolve, reject) => {
    servidor.once('error', reject);
    servidor.listen(0, '127.0.0.1', () => resolve(servidor.address().port));
  });
}

async function obtenerPuertoLibre() {
  const servidor = net.createServer();
  const puerto = await escuchar(servidor);
  await new Promise((resolve) => servidor.close(resolve));
  return puerto;
}

// Crea una base de datos temporal y permite arrancar la API contra ella
async function crearEntorno(nombre) {
  const nombreBase = `poketienda_test_${nombre}_${process.pid}_${Date.now()}`;
  const uri = `${SERVIDOR_MONGO}/${nombreBase}`;
  const procesos = [];
  const servidores = [];

  const detenerProcesos = () => procesos.forEach((proceso) => proceso.kill());
  process.once('exit', detenerProcesos);

  let db;
  try {
    db = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 4000 }).asPromise();
  } catch (error) {
    throw new Error(`No se pudo conectar a MongoDB en ${SERVIDOR_MONGO}. ¿Está iniciado?`, { cause: error });
  }

  // PokéAPI simulada: las pruebas no dependen de internet
  const pokeApi = http.createServer((req, res) => {
    const especie = req.url.split('/').pop();
    const datos = ESPECIES[especie];
    res.writeHead(datos ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(datos ? {
      id: datos.id,
      types: [{ type: { name: datos.tipo } }],
      sprites: { front_default: null, other: { 'official-artwork': { front_default: `https://ejemplo.test/${especie}.png` } } }
    } : {}));
  });
  servidores.push(pokeApi);
  const puertoPokeApi = await escuchar(pokeApi);

  function lanzarProceso(variables) {
    const proceso = spawn(process.execPath, ['app.js'], {
      cwd: RAIZ,
      env: {
        ...process.env,
        MONGO_URI: uri,
        JWT_SECRET: SECRETO_PRUEBA,
        POKEAPI_BASE_URL: `http://127.0.0.1:${puertoPokeApi}/pokemon`,
        ...variables
      }
    });
    procesos.push(proceso);

    let salida = '';
    proceso.stdout.on('data', (texto) => { salida += texto; });
    proceso.stderr.on('data', (texto) => { salida += texto; });
    return { proceso, leerSalida: () => salida };
  }

  // Arranca la API sin esperar respuesta: devuelve su código de salida
  async function ejecutarHastaSalir(variables) {
    const { proceso, leerSalida } = lanzarProceso({ PORT: String(await obtenerPuertoLibre()), ...variables });
    let limite;
    const codigo = await Promise.race([
      new Promise((resolve) => proceso.once('close', resolve)),
      new Promise((resolve) => { limite = setTimeout(resolve, 10000, 'sigue en ejecución'); })
    ]);
    clearTimeout(limite);
    return { codigo, salida: leerSalida() };
  }

  async function iniciarApi(variables = {}) {
    const puerto = await obtenerPuertoLibre();
    const { proceso, leerSalida } = lanzarProceso({ PORT: String(puerto), ...variables });
    const url = `http://127.0.0.1:${puerto}/api`;

    async function pedir(metodo, ruta, { cuerpo, token, ip } = {}) {
      const respuesta = await fetch(url + ruta, {
        method: metodo,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
          ...(ip && { 'X-Forwarded-For': ip })
        },
        body: cuerpo && JSON.stringify(cuerpo)
      });
      return { estado: respuesta.status, datos: await respuesta.json() };
    }

    // Registra una cuenta, le asigna el rol en la base de datos y devuelve su token
    async function crearCuenta(nombre, rol = 'VENDEDOR') {
      const credenciales = { email: `${nombre}@example.com`, password: 'Clave123' };
      await pedir('POST', '/auth/register', { cuerpo: { nombre, ...credenciales } });
      await db.collection('usuarios').updateOne({ email: credenciales.email }, { $set: { rol } });
      const { datos } = await pedir('POST', '/auth/login', { cuerpo: credenciales });
      return datos.token;
    }

    for (let intento = 0; intento < 100 && proceso.exitCode === null; intento++) {
      const lista = await fetch(`${url}/health`).then((r) => r.ok, () => false);
      if (lista) {
        return { pedir, crearCuenta, leerSalida };
      }
      await esperar(100);
    }
    throw new Error(`La API no arrancó:\n${leerSalida()}`);
  }

  // Servidor que acepta conexiones pero nunca responde
  async function crearServidorMudo() {
    const servidor = net.createServer((conexion) => conexion.on('error', () => {}));
    servidores.push(servidor);
    return await escuchar(servidor);
  }

  async function cerrar() {
    detenerProcesos();
    servidores.forEach((servidor) => servidor.close());
    await esperar(300);
    await db.dropDatabase();
    await db.close();
  }

  return { db, iniciarApi, ejecutarHastaSalir, crearServidorMudo, cerrar };
}

module.exports = { crearEntorno, esperar, SECRETO_PRUEBA };
