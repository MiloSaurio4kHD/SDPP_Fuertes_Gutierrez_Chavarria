const crypto = require('node:crypto');
const bcrypt = require('bcrypt');
const R = require('../config/reglas');

async function hashContrasena(contrasena) {
  if (typeof contrasena !== 'string' || contrasena.length === 0) {
    throw new TypeError('La contraseña debe ser un texto no vacío.');
  }
  return bcrypt.hash(contrasena, R.BCRYPT_COSTO);
}

async function verificarContrasena(contrasena, hash) {
  if (typeof contrasena !== 'string' || typeof hash !== 'string' || !hash) return false;
  return bcrypt.compare(contrasena, hash);
}

// Token de sesión aleatorio; en la base solo se guarda su hash SHA-256.
function generarToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, tokenHash: hashToken(token) };
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function calcularExpiracion(desde = new Date(), horas = R.SESION_HORAS) {
  return new Date(desde.getTime() + horas * 60 * 60 * 1000);
}

function sesionVigente(expiraEn, ahora = new Date()) {
  if (!expiraEn) return false;
  const fin = new Date(expiraEn);
  return !Number.isNaN(fin.getTime()) && fin > ahora;
}

function estaBloqueado(usuario, ahora = new Date()) {
  if (!usuario || !usuario.bloqueado_hasta) return false;
  return new Date(usuario.bloqueado_hasta) > ahora;
}

// RN-12. Suma un intento fallido; al llegar al máximo bloquea la cuenta y reinicia el contador.
function registrarFallo(intentosActuales, ahora = new Date()) {
  const intentos = (Number.isInteger(intentosActuales) && intentosActuales > 0 ? intentosActuales : 0) + 1;
  if (intentos >= R.INTENTOS_MAX) {
    return { intentos: 0, bloqueadoHasta: new Date(ahora.getTime() + R.BLOQUEO_MINUTOS * 60 * 1000) };
  }
  return { intentos, bloqueadoHasta: null };
}

function tienePermiso(permisos, permiso) {
  return Array.isArray(permisos) && typeof permiso === 'string' && permisos.includes(permiso);
}

module.exports = {
  hashContrasena,
  verificarContrasena,
  generarToken,
  hashToken,
  calcularExpiracion,
  sesionVigente,
  estaBloqueado,
  registrarFallo,
  tienePermiso,
};
