const R = require('../config/reglas');
const { parsearFecha, inicioDelDia, calcularEdad } = require('./utilidades');

const ok = () => ({ valido: true, mensaje: null });
const error = (mensaje) => ({ valido: false, mensaje });
const vacio = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

// Cédula ecuatoriana de persona natural (algoritmo módulo 10).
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
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let producto = Number(c[i]) * (i % 2 === 0 ? 2 : 1);
    if (producto > 9) producto -= 9;
    suma += producto;
  }
  const verificador = (10 - (suma % 10)) % 10;
  if (verificador !== Number(c[9])) return error('El dígito verificador de la cédula no es correcto.');
  return ok();
}

function validarCorreo(correo, { obligatorio = true } = {}) {
  if (vacio(correo)) return obligatorio ? error('El correo es obligatorio.') : ok();
  if (typeof correo !== 'string') return error('El correo debe ser texto.');
  const c = correo.trim();
  if (c.length > R.CORREO_MAX) return error('El correo es demasiado largo.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c)) return error('El correo no tiene un formato válido.');
  return ok();
}

function validarCelular(celular, { obligatorio = true } = {}) {
  if (vacio(celular)) return obligatorio ? error('El celular es obligatorio.') : ok();
  if (typeof celular !== 'string' || !R.CELULAR_PATRON.test(celular.trim())) {
    return error('El celular debe tener 10 dígitos y empezar con 09.');
  }
  return ok();
}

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

function validarCuentaBancaria(numero, tipo) {
  if (vacio(numero)) return error('El número de cuenta es obligatorio.');
  if (typeof numero !== 'string' || !new RegExp(`^\\d{${R.CUENTA_DIGITOS}}$`).test(numero.trim())) {
    return error(`El número de cuenta debe tener ${R.CUENTA_DIGITOS} dígitos.`);
  }
  if (!R.TIPOS_CUENTA.includes(tipo)) return error('El tipo de cuenta debe ser AHORROS o CORRIENTE.');
  return ok();
}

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

function validarFechaIngreso(fecha, hoy = new Date()) {
  if (vacio(fecha)) return error('La fecha de ingreso es obligatoria.');
  const f = parsearFecha(fecha);
  if (!f) return error('La fecha de ingreso no es válida.');
  if (f > inicioDelDia(hoy)) return error('La fecha de ingreso no puede ser futura.');
  return ok();
}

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
  // Regla entre campos: al ingresar, la persona ya debía tener la edad mínima.
  if (reglas.fechaNacimiento.valido && reglas.fechaIngreso.valido
    && calcularEdad(datos.fechaNacimiento, parsearFecha(datos.fechaIngreso)) < R.EDAD_MINIMA) {
    reglas.fechaIngreso = error(`En la fecha de ingreso la persona debía tener al menos ${R.EDAD_MINIMA} años.`);
  }
  return agruparErrores(reglas);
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

// RUC: 13 dígitos que terminan en 001. Es opcional.
function validarRuc(ruc) {
  if (vacio(ruc)) return ok();
  if (typeof ruc !== 'string' || !R.RUC_PATRON.test(ruc.trim())) {
    return error('El RUC debe tener 13 dígitos y terminar en 001.');
  }
  return ok();
}

function validarIva(iva) {
  const n = typeof iva === 'string' && iva.trim() !== '' ? Number(iva) : iva;
  if (typeof n !== 'number' || !Number.isFinite(n)) return error('Ingrese el porcentaje de IVA.');
  if (n < 0 || n > R.IVA_MAX) return error(`El IVA debe estar entre 0 y ${R.IVA_MAX} %.`);
  if (Math.abs(Math.round(n * 100) - n * 100) > 1e-9) return error('Use máximo dos decimales en el IVA.');
  return ok();
}

function validarNombreEmpresa(nombre) {
  if (vacio(nombre)) return error('El nombre de la empresa es obligatorio.');
  if (typeof nombre !== 'string' || nombre.trim().length < R.NOMBRE_MIN || nombre.trim().length > 100) {
    return error(`Use entre ${R.NOMBRE_MIN} y 100 caracteres en el nombre.`);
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

// Tema de colores: exactamente estos campos, cada uno en formato #rrggbb. null vuelve al tema por defecto.
const CAMPOS_TEMA = ['principal', 'secundario', 'acento', 'fondo'];
function validarTema(tema) {
  if (tema === null) return ok();
  if (typeof tema !== 'object' || Array.isArray(tema)) return error('El tema debe ser un objeto de colores.');
  const claves = Object.keys(tema);
  if (claves.length !== CAMPOS_TEMA.length || !CAMPOS_TEMA.every((c) => claves.includes(c))) {
    return error(`El tema debe tener los colores: ${CAMPOS_TEMA.join(', ')}.`);
  }
  const malo = CAMPOS_TEMA.find((c) => typeof tema[c] !== 'string' || !/^#[0-9a-f]{6}$/i.test(tema[c]));
  if (malo) return error(`El color ${malo} debe tener el formato #rrggbb.`);
  return ok();
}

// Firmas de archivo: el tipo declarado debe coincidir con el contenido real.
const FIRMAS = {
  'image/png': (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])),
  'image/jpeg': (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  'image/webp': (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
};

// Recibe una imagen como data URL; si es válida devuelve también su tipo y sus bytes.
function leerImagen(dataUrl) {
  if (typeof dataUrl !== 'string') return error('Envíe la imagen.');
  const m = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!m || !R.IMAGEN_TIPOS.includes(m[1])) return error('Use una imagen PNG, JPG o WEBP.');
  const datos = Buffer.from(m[2], 'base64');
  if (datos.length > R.IMAGEN_MAX_BYTES) return error('La imagen pesa más de 1 MB.');
  if (!FIRMAS[m[1]](datos)) return error('El archivo no es una imagen válida.');
  return { ...ok(), tipo: m[1], datos };
}

function agruparErrores(reglas) {
  const errores = {};
  for (const [campo, r] of Object.entries(reglas)) if (!r.valido) errores[campo] = r.mensaje;
  return { valido: Object.keys(errores).length === 0, errores };
}

module.exports = {
  validarCedula,
  validarCorreo,
  validarCelular,
  validarNombre,
  validarContrasena,
  validarCuentaBancaria,
  validarFechaNacimiento,
  validarFechaIngreso,
  validarFechaSalida,
  validarDatosTrabajador,
  validarDatosUsuario,
  validarRuc,
  validarIva,
  validarDatosEmpresa,
  leerImagen,
  validarTema,
};
