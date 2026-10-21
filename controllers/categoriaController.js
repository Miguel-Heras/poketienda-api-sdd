const {
  crearCategoria,
  obtenerCategorias,
  obtenerCategoriaPorId,
  actualizarCategoria,
  eliminarCategoria
} = require('../services/categoriaService');

async function crearCategoriaController(req, res, next) {
  try {
    const categoria = await crearCategoria(req.body);
    res.status(201).json({
      exito: true,
      mensaje: 'Categoría creada correctamente',
      categoria
    });
  } catch (error) {
    next(error);
  }
}

async function obtenerCategoriasController(req, res, next) {
  try {
    const categorias = await obtenerCategorias();
    res.status(200).json({
      exito: true,
      categorias
    });
  } catch (error) {
    next(error);
  }
}

async function obtenerCategoriaPorIdController(req, res, next) {
  try {
    const categoria = await obtenerCategoriaPorId(req.params.id);
    res.status(200).json({
      exito: true,
      categoria
    });
  } catch (error) {
    next(error);
  }
}

async function actualizarCategoriaController(req, res, next) {
  try {
    const categoria = await actualizarCategoria(req.params.id, req.body);
    res.status(200).json({
      exito: true,
      mensaje: 'Categoría actualizada correctamente',
      categoria
    });
  } catch (error) {
    next(error);
  }
}

async function eliminarCategoriaController(req, res, next) {
  try {
    const resultado = await eliminarCategoria(req.params.id);
    res.status(200).json({
      exito: true,
      ...resultado
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  crearCategoriaController,
  obtenerCategoriasController,
  obtenerCategoriaPorIdController,
  actualizarCategoriaController,
  eliminarCategoriaController
};