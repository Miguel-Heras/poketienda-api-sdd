const Producto = require('../models/Producto');
const Categoria = require('../models/Categoria');
const { consultarEspeciePokemon } = require('./pokeApiService');
const seleccionarCampos = require('../utils/seleccionarCampos');

const CAMPOS_EDITABLES = ['nombre', 'descripcion', 'pokemonEspecie', 'categoriaId', 'ubicacion', 'precio', 'stock'];

async function validarCategoriaDisponible(categoriaId) {
  const categoria = await Categoria.findById(categoriaId);
  if (!categoria) {
    const error = new Error('La categoría especificada no existe');
    error.statusCode = 400;
    throw error;
  }
  if (!categoria.activo) {
    const error = new Error('La categoría especificada está inactiva');
    error.statusCode = 400;
    throw error;
  }
}

async function crearProducto(datos) {
  const campos = seleccionarCampos(datos, CAMPOS_EDITABLES);

  await validarCategoriaDisponible(campos.categoriaId);
  const datosExternos = await consultarEspeciePokemon(campos.pokemonEspecie);

  const producto = new Producto({ ...campos, datosExternos });
  await producto.save();

  return await producto.populate('categoriaId', 'nombre codigoPasillo');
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
  const producto = await Producto.findById(id);
  if (!producto) {
    const error = new Error('Producto no encontrado');
    error.statusCode = 404;
    throw error;
  }

  const cambios = seleccionarCampos(datos, CAMPOS_EDITABLES);

  if ('categoriaId' in cambios && String(cambios.categoriaId) !== String(producto.categoriaId)) {
    await validarCategoriaDisponible(cambios.categoriaId);
  }

  if ('pokemonEspecie' in cambios && cambios.pokemonEspecie !== producto.pokemonEspecie) {
    cambios.datosExternos = await consultarEspeciePokemon(cambios.pokemonEspecie);
  }

  producto.set(cambios);
  await producto.save();

  return await producto.populate('categoriaId', 'nombre codigoPasillo');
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