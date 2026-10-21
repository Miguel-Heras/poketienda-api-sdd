const {
  crearProducto,
  obtenerTodos,
  obtenerPorId,
  actualizarProducto,
  eliminarProducto
} = require('../services/productoService');

async function crearProductoController(req, res, next) {
  try {
    const producto = await crearProducto(req.body);
    res.status(201).json({
      exito: true,
      mensaje: 'Producto creado correctamente',
      producto
    });
  } catch (error) {
    next(error);
  }
}

async function consultarProductos(req, res, next) {
  try {
    const productos = await obtenerTodos();
    res.status(200).json({
      exito: true,
      productos
    });
  } catch (error) {
    next(error);
  }
}

async function consultarProductoPorId(req, res, next) {
  try {
    const producto = await obtenerPorId(req.params.id);
    res.status(200).json({
      exito: true,
      producto
    });
  } catch (error) {
    next(error);
  }
}

async function actualizarProductoController(req, res, next) {
  try {
    const producto = await actualizarProducto(req.params.id, req.body);
    res.status(200).json({
      exito: true,
      mensaje: 'Producto actualizado correctamente',
      producto
    });
  } catch (error) {
    next(error);
  }
}

async function eliminarProductoController(req, res, next) {
  try {
    const resultado = await eliminarProducto(req.params.id);
    res.status(200).json({
      exito: true,
      ...resultado
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  crearProductoController,
  consultarProductos,
  consultarProductoPorId,
  actualizarProductoController,
  eliminarProductoController
};