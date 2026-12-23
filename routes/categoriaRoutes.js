const express = require('express');
const router = express.Router();
const verificarToken = require('../middlewares/verificarToken');
const verificarRol = require('../middlewares/verificarRol');
const {
  crearCategoriaController,
  obtenerCategoriasController,
  obtenerCategoriaPorIdController,
  actualizarCategoriaController,
  eliminarCategoriaController
} = require('../controllers/categoriaController');

router.get('/obtenerVarios', obtenerCategoriasController);
router.get('/obtenerUno/:id', obtenerCategoriaPorIdController);
router.post('/alta', verificarToken, crearCategoriaController);
router.put('/actualizar/:id', verificarToken, verificarRol('ADMIN'), actualizarCategoriaController);
router.delete('/eliminar/:id', verificarToken, verificarRol('ADMIN'), eliminarCategoriaController);

module.exports = router;