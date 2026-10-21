const Producto = require('../models/Producto');
const Categoria = require('../models/Categoria');
const { consultarEspeciePokemon } = require('./pokeApiService');

async function crearProducto(datos) {
  const categoria = await Categoria.findById(datos.categoriaId);
  if (!categoria) {
    const error = new Error('La categoría especificada no existe');
    error.statusCode = 400;
    throw error;
  }

  const datosExternos = await consultarEspeciePokemon(datos.pokemonEspecie);

  const producto = new Producto({
    ...datos,
    datosExternos
  });

  await producto.save();

  return await Producto.findById(producto._id).populate('categoriaId', 'nombre codigoPasillo');
}

async function obtenerTodos() {
  return await Producto.find()
    .populate('categoriaId', 'nombre codigoPasillo')
    .sort({ fechaCreacion: -1 });
}

async function obtenerPorId(id) {
  const producto = await Producto.findById(id).populate('categoriaId', 'nombre codigoPasillo');
  if (!producto) {
    const error = new Error('Producto no encontrado');
    error.statusCode = 404;
    throw error;
  }
  return producto;
}

async function actualizarProducto(id, datos) {
  const productoActual = await Producto.findById(id);
  if (!productoActual) {
    const error = new Error('Producto no encontrado');
    error.statusCode = 404;
    throw error;
  }

  if (datos.categoriaId && datos.categoriaId !== productoActual.categoriaId.toString()) {
    const categoria = await Categoria.findById(datos.categoriaId);
    if (!categoria) {
      const error = new Error('La categoría especificada no existe');
      error.statusCode = 400;
      throw error;
    }
  }

  let datosExternos = productoActual.datosExternos;
  if (datos.pokemonEspecie && datos.pokemonEspecie !== productoActual.pokemonEspecie) {
    datosExternos = await consultarEspeciePokemon(datos.pokemonEspecie);
  }

  const producto = await Producto.findByIdAndUpdate(
    id,
    { ...datos, datosExternos },
    { new: true, runValidators: true }
  ).populate('categoriaId', 'nombre codigoPasillo');

  return producto;
}

async function eliminarProducto(id) {
  const producto = await Producto.findByIdAndDelete(id);
  if (!producto) {
    const error = new Error('Producto no encontrado');
    error.statusCode = 404;
    throw error;
  }
  return { mensaje: 'Producto eliminado correctamente' };
}

module.exports = {
  crearProducto,
  obtenerTodos,
  obtenerPorId,
  actualizarProducto,
  eliminarProducto
};