const jwt = require('jwt-simple');
const Usuario = require('../models/Usuario');

async function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      exito: false,
      mensaje: 'Acceso denegado: Token no proporcionado o formato inválido'
    });
  }

  const token = authHeader.split(' ')[1];

  let payload;
  try {
    payload = jwt.decode(token, process.env.JWT_SECRET, false, 'HS256');
  } catch (error) {
    return res.status(401).json({
      exito: false,
      // jwt-simple lanza 'Token expired' cuando el token ya caducó
      mensaje: error.message === 'Token expired' ? 'El token ha expirado' : 'Token inválido o corrupto'
    });
  }

  const ahora = Math.floor(Date.now() / 1000);
  if (payload.exp <= ahora) {
    return res.status(401).json({
      exito: false,
      mensaje: 'El token ha expirado'
    });
  }

  try {
    // Se consulta el usuario para que una cuenta eliminada o un cambio de rol surtan efecto de inmediato
    const usuario = await Usuario.findById(payload.sub).select('email rol');
    if (!usuario) {
      return res.status(401).json({
        exito: false,
        mensaje: 'El usuario del token ya no existe'
      });
    }

    req.usuario = { ...payload, email: usuario.email, rol: usuario.rol };
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = verificarToken;