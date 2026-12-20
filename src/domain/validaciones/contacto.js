// Datos de contacto e identidad compartidos por trabajadores, usuarios y empresa.
const R = require('../../config/reglas');
const { ok, error, vacio } = require('./resultado');

function calcularDigitoVerificador(c) {
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let producto = Number(c[i]) * (i % 2 === 0 ? 2 : 1);
    if (producto > 9) producto -= 9;
    suma += producto;
  }
  return (10 - (suma % 10)) % 10;
}

// RN-01. Cédula ecuatoriana de persona natural (algoritmo módulo 10).
function validarCedula(cedula) {
  if (vacio(cedula)) return error('La cédula es obligatoria.');
  if (typeof cedula !== 'string') return error('La cédula debe ser texto.');
  const c = cedula.trim();
  if (!new RegExp(`^\\d{${R.CEDULA_LONGITUD}}$`).test(c)) {
    return error('La cédula debe tener 10 dígitos numéricos.');
  }
  const provincia = Number(c.slice(0, 2));
  if (!((provincia >= 1 && provincia <= R.PROVINCIA_MAX) || provincia === R.PROVINCIA_EXTERIOR)) {
    return error('El código de provincia de la cédula no es válido.');
  }
  if (Number(c[2]) > 5) return error('El tercer dígito no corresponde a una persona natural.');
  
  const verificador = calcularDigitoVerificador(c);
  if (verificador !== Number(c[9])) return error('El dígito verificador de la cédula no es correcto.');
  return ok();
}

// RN-02.
function validarNombre(texto, campo = 'el nombre') {
  if (vacio(texto)) return error(`Complete ${campo}.`);
  if (typeof texto !== 'string') return error(`Escriba ${campo} como texto.`);
  const t = texto.trim().replace(/\s+/g, ' ');
  if (t.length < R.NOMBRE_MIN || t.length > R.NOMBRE_MAX) {
    return error(`Use entre ${R.NOMBRE_MIN} y ${R.NOMBRE_MAX} caracteres en ${campo}.`);
  }
  if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' ]+$/.test(t)) return error(`Use solo letras y espacios en ${campo}.`);
  return ok();
}

// RN-03.
function validarCorreo(correo, { obligatorio = true } = {}) {
  if (vacio(correo)) return obligatorio ? error('El correo es obligatorio.') : ok();
  if (typeof correo !== 'string') return error('El correo debe ser texto.');
  const c = correo.trim();
  if (c.length > R.CORREO_MAX) return error('El correo es demasiado largo.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c)) return error('El correo no tiene un formato válido.');
  return ok();
}

// RN-04.
function validarCelular(celular, { obligatorio = true } = {}) {
  if (vacio(celular)) return obligatorio ? error('El celular es obligatorio.') : ok();
  if (typeof celular !== 'string' || !R.CELULAR_PATRON.test(celular.trim())) {
    return error('El celular debe tener 10 dígitos y empezar con 09.');
  }
  return ok();
}

module.exports = { validarCedula, validarNombre, validarCorreo, validarCelular };
