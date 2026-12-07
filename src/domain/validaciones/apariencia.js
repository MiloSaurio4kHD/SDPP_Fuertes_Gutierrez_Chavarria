// Imágenes (foto de perfil, logo) y tema de colores por usuario.
const R = require('../../config/reglas');
const { ok, error } = require('./resultado');

// RN-21. Exactamente estos colores, cada uno #rrggbb. null vuelve al tema por defecto.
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

// RN-24. Modo de la interfaz: claro, oscuro o null (seguir al sistema operativo).
function validarModo(modo) {
  if (modo === null || R.MODOS.includes(modo)) return ok();
  return error(`El modo debe ser ${R.MODOS.join(' u ')}.`);
}

// Firmas de archivo: el tipo declarado debe coincidir con el contenido real.
const FIRMAS = {
  'image/png': (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])),
  'image/jpeg': (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  'image/webp': (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
};

// RN-20. Recibe una imagen como data URL; si es válida devuelve también su tipo y sus bytes.
function leerImagen(dataUrl) {
  if (typeof dataUrl !== 'string') return error('Envíe la imagen.');
  const m = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!m || !R.IMAGEN_TIPOS.includes(m[1])) return error('Use una imagen PNG, JPG o WEBP.');
  const datos = Buffer.from(m[2], 'base64');
  if (datos.length > R.IMAGEN_MAX_BYTES) return error('La imagen pesa más de 1 MB.');
  if (!FIRMAS[m[1]](datos)) return error('El archivo no es una imagen válida.');
  return { ...ok(), tipo: m[1], datos };
}

module.exports = { validarTema, validarModo, leerImagen };
