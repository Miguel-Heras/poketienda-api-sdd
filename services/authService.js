const Usuario = require('../models/Usuario');
const generarToken = require('../middlewares/generarToken');

const LONGITUD_MINIMA_PASSWORD = 8;
const LONGITUD_MAXIMA_EMAIL = 254;
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function registrarUsuario(datos) {
  if (typeof datos.email !== 'string' || !datos.email.trim()) {
    const error = new Error('El email es requerido y debe ser texto');
    error.statusCode = 400;
    throw error;
  }
  const emailLimpio = datos.email.trim();
  if (emailLimpio.length > LONGITUD_MAXIMA_EMAIL || !FORMATO_EMAIL.test(emailLimpio)) {
    const error = new Error('El formato del email no es válido');
    error.statusCode = 400;
    throw error;
  }
  if (typeof datos.password !== 'string' || datos.password.length < LONGITUD_MINIMA_PASSWORD) {
    const error = new Error(`La contraseña debe tener al menos ${LONGITUD_MINIMA_PASSWORD} caracteres`);
    error.statusCode = 400;
    throw error;
  }

  const existe = await Usuario.findOne({ email: datos.email.toLowerCase().trim() });
  if (existe) {
    const error = new Error('El email ya está registrado');
    error.statusCode = 400;
    throw error;
  }

  // El rol no se toma del cliente: siempre se usa el valor por defecto del modelo
  const { nombre, email, password } = datos;
  const nuevoUsuario = new Usuario({ nombre, email, password });
  await nuevoUsuario.save();

  return {
    id: nuevoUsuario._id,
    nombre: nuevoUsuario.nombre,
    email: nuevoUsuario.email,
    rol: nuevoUsuario.rol
  };
}

async function loginUsuario(email, password) {
  const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() });
  if (!usuario) {
    const error = new Error('Credenciales inválidas');
    error.statusCode = 401;
    throw error;
  }

  const passwordValido = await usuario.compararPassword(password);
  if (!passwordValido) {
    const error = new Error('Credenciales inválidas');
    error.statusCode = 401;
    throw error;
  }

  const token = generarToken(usuario);

  return {
    usuario: {
      id: usuario._id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol
    },
    token
  };
}

module.exports = {
  registrarUsuario,
  loginUsuario
};