const jwt = require('jwt-simple');

const DURACION_TOKEN_SEGUNDOS = 60 * 60; // 1 hora

function generarToken(usuario) {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + DURACION_TOKEN_SEGUNDOS;

  const payload = {
    sub: usuario._id,
    email: usuario.email,
    rol: usuario.rol,
    iat,
    exp
  };

  return jwt.encode(payload, process.env.JWT_SECRET);
}

module.exports = generarToken;