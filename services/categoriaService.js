const Categoria = require('../models/Categoria');
const Producto = require('../models/Producto');
const seleccionarCampos = require('../utils/seleccionarCampos');

const CAMPOS_EDITABLES = ['nombre', 'descripcion', 'codigoPasillo', 'activo'];

async function crearCategoria(datos) {
  const categoria = new Categoria(seleccionarCampos(datos, CAMPOS_EDITABLES));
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
  const categoria = await Categoria.findById(id);
  if (!categoria) {
    const error = new Error('Categoría no encontrada');
    error.statusCode = 404;
    throw error;
  }

  categoria.set(seleccionarCampos(datos, CAMPOS_EDITABLES));
  await categoria.save();
  return categoria;
}

async function eliminarCategoria(id) {
  const categoria = await Categoria.findById(id);
  if (!categoria) {
    const error = new Error('Categoría no encontrada');
    error.statusCode = 404;
    throw error;
  }

  const tieneProductos = await Producto.exists({ categoriaId: id });
  if (tieneProductos) {
    const error = new Error('No se puede eliminar la categoría porque tiene productos asociados');
    error.statusCode = 409;
    throw error;
  }

  await categoria.deleteOne();
  return { mensaje: 'Categoría eliminada correctamente' };
}

module.exports = {
  crearCategoria,
  obtenerCategorias,
  obtenerCategoriaPorId,
  actualizarCategoria,
  eliminarCategoria
};