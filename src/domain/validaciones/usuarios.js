// Reglas de las cuentas de usuario.
const R = require('../../config/reglas');
const { ok, error, vacio, agruparErrores } = require('./resultado');
const { validarNombre, validarCorreo } = require('./contacto');

// RN-11. bcrypt solo considera los primeros 72 bytes, por eso el límite va en bytes.
function validarContrasena(contrasena) {
  if (vacio(contrasena)) return error('La contraseña es obligatoria.');
  if (typeof contrasena !== 'string') return error('La contraseña debe ser texto.');
  if (contrasena.length < R.CONTRASENA_MIN) {
    return error(`La contraseña debe tener al menos ${R.CONTRASENA_MIN} caracteres.`);
  }
  if (Buffer.byteLength(contrasena, 'utf8') > R.CONTRASENA_MAX_BYTES) {
    return error('La contraseña es demasiado larga.');
  }
  if (!/[A-ZÁÉÍÓÚÑ]/.test(contrasena)) return error('La contraseña debe incluir una letra mayúscula.');
  if (!/[a-záéíóúñ]/.test(contrasena)) return error('La contraseña debe incluir una letra minúscula.');
  if (!/\d/.test(contrasena)) return error('La contraseña debe incluir un número.');
  return ok();
}

function validarDatosUsuario(datos = {}) {
  const reglas = {
    nombres: validarNombre(datos.nombres, 'el nombre'),
    correo: validarCorreo(datos.correo),
    contrasena: validarContrasena(datos.contrasena),
    rolId: Number.isInteger(Number(datos.rolId)) && Number(datos.rolId) > 0
      ? ok()
      : error('Seleccione un rol.'),
  };
  return agruparErrores(reglas);
}

module.exports = { validarContrasena, validarDatosUsuario };
