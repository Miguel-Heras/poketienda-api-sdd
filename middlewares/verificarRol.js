function verificarRol(...rolesPermitidos) {
  return (req, res, next) => {
    if (!rolesPermitidos.includes(req.usuario?.rol)) {
      return res.status(403).json({
        exito: false,
        mensaje: 'Acceso denegado: No tienes permisos para realizar esta acción'
      });
    }
    next();
  };
}

module.exports = verificarRol;
