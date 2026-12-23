const mongoose = require('mongoose');

const CategoriaSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: true,
    trim: true
  },
  descripcion: {
    type: String,
    required: true,
    trim: true
  },
  codigoPasillo: {
    type: String,
    required: true,
    trim: true
  },
  activo: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Nombre único sin distinguir mayúsculas de minúsculas ("Uno" y "uno" son la misma categoría)
CategoriaSchema.index(
  { nombre: 1 },
  { unique: true, name: 'nombre_unico_sin_mayusculas', collation: { locale: 'es', strength: 2 } }
);

const Categoria = mongoose.model('Categoria', CategoriaSchema);

Categoria.on('index', (error) => {
  if (error) {
    console.error('[MongoDB] No se pudo crear el índice de categorías. Revisa si hay nombres repetidos:', error.message);
  }
});

module.exports = Categoria;