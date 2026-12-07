// Reglas del registro y la baja de trabajadores.
const R = require('../../config/reglas');
const { parsearFecha, inicioDelDia, calcularEdad } = require('../utilidades');
const { ok, error, vacio, agruparErrores } = require('./resultado');
const { validarCedula, validarNombre, validarCorreo, validarCelular } = require('./contacto');

// RN-05.
function validarCuentaBancaria(numero, tipo) {
  if (vacio(numero)) return error('El número de cuenta es obligatorio.');
  if (typeof numero !== 'string' || !new RegExp(`^\\d{${R.CUENTA_DIGITOS}}$`).test(numero.trim())) {
    return error(`El número de cuenta debe tener ${R.CUENTA_DIGITOS} dígitos.`);
  }
  if (!R.TIPOS_CUENTA.includes(tipo)) return error('El tipo de cuenta debe ser AHORROS o CORRIENTE.');
  return ok();
}

// RN-06.
function validarFechaNacimiento(fecha, hoy = new Date()) {
  if (vacio(fecha)) return error('La fecha de nacimiento es obligatoria.');
  const f = parsearFecha(fecha);
  if (!f) return error('La fecha de nacimiento no es válida.');
  if (f > inicioDelDia(hoy)) return error('La fecha de nacimiento no puede ser futura.');
  if (calcularEdad(fecha, hoy) < R.EDAD_MINIMA) {
    return error(`La persona debe tener al menos ${R.EDAD_MINIMA} años.`);
  }
  return ok();
}

// RN-07.
function validarFechaIngreso(fecha, hoy = new Date()) {
  if (vacio(fecha)) return error('La fecha de ingreso es obligatoria.');
  const f = parsearFecha(fecha);
  if (!f) return error('La fecha de ingreso no es válida.');
  if (f > inicioDelDia(hoy)) return error('La fecha de ingreso no puede ser futura.');
  return ok();
}

// RN-09.
function validarFechaSalida(fechaSalida, fechaIngreso, hoy = new Date()) {
  if (vacio(fechaSalida)) return error('La fecha de salida es obligatoria.');
  const salida = parsearFecha(fechaSalida);
  if (!salida) return error('La fecha de salida no es válida.');
  const ingreso = parsearFecha(fechaIngreso);
  if (ingreso && salida < ingreso) return error('La fecha de salida no puede ser anterior a la de ingreso.');
  if (salida > inicioDelDia(hoy)) return error('La fecha de salida no puede ser futura.');
  return ok();
}

// Reúne en un solo objeto los errores de todos los campos de un trabajador.
function validarDatosTrabajador(datos = {}, hoy = new Date()) {
  const reglas = {
    cedula: validarCedula(datos.cedula),
    nombres: validarNombre(datos.nombres, 'los nombres'),
    apellidos: validarNombre(datos.apellidos, 'los apellidos'),
    fechaNacimiento: validarFechaNacimiento(datos.fechaNacimiento, hoy),
    celular: validarCelular(datos.celular, { obligatorio: false }),
    correo: validarCorreo(datos.correo, { obligatorio: false }),
    numeroCuenta: validarCuentaBancaria(datos.numeroCuenta, datos.tipoCuenta),
    fechaIngreso: validarFechaIngreso(datos.fechaIngreso, hoy),
  };
  // RN-08. Regla entre campos: al ingresar, la persona ya debía tener la edad mínima.
  if (reglas.fechaNacimiento.valido && reglas.fechaIngreso.valido
    && calcularEdad(datos.fechaNacimiento, parsearFecha(datos.fechaIngreso)) < R.EDAD_MINIMA) {
    reglas.fechaIngreso = error(`En la fecha de ingreso la persona debía tener al menos ${R.EDAD_MINIMA} años.`);
  }
  return agruparErrores(reglas);
}

module.exports = {
  validarCuentaBancaria,
  validarFechaNacimiento,
  validarFechaIngreso,
  validarFechaSalida,
  validarDatosTrabajador,
};
