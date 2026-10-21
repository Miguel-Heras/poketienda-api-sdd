const Categoria = require('../models/Categoria');

async function crearCategoria(datos) {
  const categoria = new Categoria(datos);
  await categoria.save();
  return categoria;
}

async function obtenerCategorias() {
  return await Categoria.find({ activo: true }).sort({ nombre: 1 });
}

async function obtenerCategoriaPorId(id) {
  const categoria = await Categoria.findById(id);
  if (!categoria) {
    const error = new Error('Categoría no encontrada');
    error.statusCode = 404;
    throw error;
  }
  return categoria;
}

async function actualizarCategoria(id, datos) {
  const categoria = await Categoria.findByIdAndUpdate(
    id,
    datos,
    { new: true, runValidators: true }
  );
  if (!categoria) {
    const error = new Error('Categoría no encontrada');
    error.statusCode = 404;
    throw error;
  }
  return categoria;
}

async function eliminarCategoria(id) {
  const categoria = await Categoria.findByIdAndDelete(id);
  if (!categoria) {
    const error = new Error('Categoría no encontrada');
    error.statusCode = 404;
    throw error;
  }
  return { mensaje: 'Categoría eliminada correctamente' };
}

module.exports = {
  crearCategoria,
  obtenerCategorias,
  obtenerCategoriaPorId,
  actualizarCategoria,
  eliminarCategoria
};