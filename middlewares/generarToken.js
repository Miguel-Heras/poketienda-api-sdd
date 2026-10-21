const jwt = require('jwt-simple');

function generarToken(usuario) {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + (8 * 60 * 60);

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