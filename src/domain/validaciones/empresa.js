// Reglas de los datos de la empresa (la finca): nombre, RUC, contacto e IVA.
const R = require('../../config/reglas');
const { ok, error, vacio, agruparErrores } = require('./resultado');
const { validarCorreo } = require('./contacto');

// RN-17. Opcional; si se escribe, 13 dígitos terminados en 001.
function validarRuc(ruc) {
  if (vacio(ruc)) return ok();
  if (typeof ruc !== 'string' || !R.RUC_PATRON.test(ruc.trim())) {
    return error('El RUC debe tener 13 dígitos y terminar en 001.');
  }
  return ok();
}

// RN-18.
function validarIva(iva) {
  const n = typeof iva === 'string' && iva.trim() !== '' ? Number(iva) : iva;
  if (typeof n !== 'number' || !Number.isFinite(n)) return error('Ingrese el porcentaje de IVA.');
  if (n < 0 || n > R.IVA_MAX) return error(`El IVA debe estar entre 0 y ${R.IVA_MAX} %.`);
  if (Math.abs(Math.round(n * 100) - n * 100) > 1e-9) return error('Use máximo dos decimales en el IVA.');
  return ok();
}

// RN-16.
function validarNombreEmpresa(nombre) {
  if (vacio(nombre)) return error('El nombre de la empresa es obligatorio.');
  const largo = typeof nombre === 'string' ? nombre.trim().length : 0;
  if (largo < R.NOMBRE_MIN || largo > R.NOMBRE_EMPRESA_MAX) {
    return error(`Use entre ${R.NOMBRE_MIN} y ${R.NOMBRE_EMPRESA_MAX} caracteres en el nombre.`);
  }
  return ok();
}

function validarDatosEmpresa(datos = {}) {
  const textoOpcional = (v, prueba, mensaje) =>
    (vacio(v) || (typeof v === 'string' && prueba(v.trim())) ? ok() : error(mensaje));
  const reglas = {
    nombre: validarNombreEmpresa(datos.nombre),
    ruc: validarRuc(datos.ruc),
    telefono: textoOpcional(datos.telefono, (t) => R.TELEFONO_PATRON.test(t),
      'El teléfono debe tener 9 o 10 dígitos y empezar con 0.'),
    correo: validarCorreo(datos.correo, { obligatorio: false }),
    direccion: textoOpcional(datos.direccion, (t) => t.length <= R.DIRECCION_MAX,
      `Use máximo ${R.DIRECCION_MAX} caracteres en la dirección.`),
    iva: validarIva(datos.iva),
  };
  return agruparErrores(reglas);
}

module.exports = { validarRuc, validarIva, validarNombreEmpresa, validarDatosEmpresa };
