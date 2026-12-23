const express = require('express');
const router = express.Router();
const verificarToken = require('../middlewares/verificarToken');
const verificarRol = require('../middlewares/verificarRol');
const {
  crearProductoController,
  consultarProductos,
  consultarProductoPorId,
  actualizarProductoController,
  eliminarProductoController
} = require('../controllers/productoController');

router.get('/obtenerVarios', consultarProductos);
router.get('/obtenerUno/:id', consultarProductoPorId);
router.post('/alta', verificarToken, crearProductoController);
router.put('/actualizar/:id', verificarToken, actualizarProductoController);
router.delete('/eliminar/:id', verificarToken, verificarRol('ADMIN'), eliminarProductoController);

module.exports = router;