const { rateLimit } = require('express-rate-limit');

// Máximo 10 contraseñas incorrectas por IP cada 15 minutos
const limitarLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  // Solo cuentan los intentos con credenciales inválidas
  requestWasSuccessful: (req, res) => res.statusCode !== 401,
  message: {
    exito: false,
    mensaje: 'Demasiados intentos fallidos. Intenta de nuevo en unos minutos'
  }
});

module.exports = limitarLogin;
