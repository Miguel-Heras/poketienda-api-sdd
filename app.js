require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const conectarDB = require('./config/db');
const errorMiddleware = require('./middlewares/errorMiddleware');
const authRoutes = require('./routes/authRoutes');
const categoriaRoutes = require('./routes/categoriaRoutes');
const productoRoutes = require('./routes/productoRoutes');

const app = express();

// Detrás de un proxy (como en la nube), permite conocer la IP real de cada cliente para limitar el login.
// Sin proxy no debe definirse: cualquiera podría falsificar su IP con la cabecera X-Forwarded-For
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY));
}

app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

let dbEstado = 'desconectado';
let dbTipo = 'desconocido';

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    servicio: 'PokéTienda API SDD',
    dbEstado,
    dbTipo,
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/categorias', categoriaRoutes);
app.use('/api/productos', productoRoutes);

app.use((req, res) => {
  res.status(404).json({
    exito: false,
    mensaje: `Ruta no encontrada: [${req.method}] ${req.originalUrl}`
  });
});

app.use(errorMiddleware);

const LONGITUD_MINIMA_SECRETO = 32;

function validarConfiguracion() {
  const secreto = process.env.JWT_SECRET;
  if (!secreto || secreto.length < LONGITUD_MINIMA_SECRETO) {
    throw new Error(`JWT_SECRET debe estar definida y tener al menos ${LONGITUD_MINIMA_SECRETO} caracteres`);
  }
}

async function iniciarServidor() {
  try {
    validarConfiguracion();
    await conectarDB();

    dbEstado = 'conectado';
    dbTipo = process.env.MONGO_URI?.includes('mongodb+srv') ? 'MongoDB Atlas' : 'Local';

    const PORT = process.env.PORT || 8080;
    const server = app.listen(PORT, () => {
      console.log(`[Servidor] Escuchando en puerto ${PORT}`);
      console.log(`[Servidor] Health check: http://localhost:${PORT}/api/health`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[Servidor] Recibida señal ${signal}. Cerrando...`);
      server.close(async () => {
        await mongoose.connection.close();
        console.log('[Servidor] Conexión a MongoDB cerrada');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[Servidor] Error al iniciar:', error.message);
    process.exit(1);
  }
}

iniciarServidor();

module.exports = app;