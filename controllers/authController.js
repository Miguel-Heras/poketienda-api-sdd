const { registrarUsuario, loginUsuario } = require('../services/authService');

async function register(req, res, next) {
  try {
    const usuario = await registrarUsuario(req.body);
    res.status(201).json({
      exito: true,
      mensaje: 'Usuario registrado correctamente',
      usuario
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      const error = new Error('Email y contraseña son requeridos');
      error.statusCode = 400;
      throw error;
    }
    if (typeof email !== 'string' || typeof password !== 'string') {
      const error = new Error('Email y contraseña deben ser texto');
      error.statusCode = 400;
      throw error;
    }
    const resultado = await loginUsuario(email, password);
    res.status(200).json({
      exito: true,
      mensaje: 'Inicio de sesión exitoso',
      ...resultado
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login
};