function errorMiddleware(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      exito: false,
      mensaje: 'Formato JSON inválido en el cuerpo de la solicitud: ' + err.message
    });
  }

  if (err.code === 11000) {
    const campo = Object.keys(err.keyValue)[0];
    return res.status(400).json({
      exito: false,
      mensaje: `El campo '${campo}' ya existe: ${err.keyValue[campo]}`
    });
  }

  if (err.name === 'ValidationError') {
    const errores = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({
      exito: false,
      mensaje: 'Error de validación: ' + errores.join(', ')
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      exito: false,
      mensaje: `Formato inválido para el campo '${err.path}': ${err.value}`
    });
  }

  const statusCode = err.statusCode || 500;
  const mensaje = err.message || 'Error interno del servidor';

  res.status(statusCode).json({
    exito: false,
    mensaje
  });
}

module.exports = errorMiddleware;