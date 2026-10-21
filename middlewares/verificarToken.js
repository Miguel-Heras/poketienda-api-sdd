const jwt = require('jwt-simple');

function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      exito: false,
      mensaje: 'Acceso denegado: Token no proporcionado o formato inválido'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.decode(token, process.env.JWT_SECRET);

    const ahora = Math.floor(Date.now() / 1000);
    if (payload.exp <= ahora) {
      return res.status(401).json({
        exito: false,
        mensaje: 'El token ha expirado'
      });
    }

    req.usuario = payload;
    next();
  } catch (error) {
    return res.status(401).json({
      exito: false,
      mensaje: 'Token inválido o corrupto'
    });
  }
}

module.exports = verificarToken;