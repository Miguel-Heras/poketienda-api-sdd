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
      mensaje: `Ya existe un registro con el mismo valor en el campo '${campo}'`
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

  // Los errores 5xx se registran en el servidor. El cliente solo ve su mensaje si se marcó con 'expose'
  if (statusCode >= 500) {
    console.error(`[Error] ${req.method} ${req.originalUrl}:`, err.stack || err);
    if (err.cause) {
      console.error('[Error] Causa:', err.cause.code || '', err.cause.message);
    }
  }
  const mensaje = statusCode >= 500 && !err.expose ? 'Error interno del servidor' : err.message;

  res.status(statusCode).json({
    exito: false,
    mensaje
  });
}

module.exports = errorMiddleware;