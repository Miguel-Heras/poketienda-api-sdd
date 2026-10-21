const Usuario = require('../models/Usuario');
const generarToken = require('../middlewares/generarToken');

async function registrarUsuario(datos) {
  const existe = await Usuario.findOne({ email: datos.email.toLowerCase().trim() });
  if (existe) {
    const error = new Error('El email ya está registrado');
    error.statusCode = 400;
    throw error;
  }

  const nuevoUsuario = new Usuario(datos);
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