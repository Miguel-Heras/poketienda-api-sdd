require('dotenv').config();
const mongoose = require('mongoose');

async function conectarDB() {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error('MONGO_URI no está definida en las variables de entorno');
    }

    await mongoose.connect(mongoUri);

    const esAtlas = mongoUri.includes('mongodb+srv');
    const tipo = esAtlas ? 'MongoDB Atlas (Nube)' : 'entorno Local';
    console.log(`[MongoDB] Conectado exitosamente a ${tipo}`);
  } catch (error) {
    console.error('[MongoDB] Error de conexión:', error.message);
    process.exit(1);
  }
}

module.exports = conectarDB;