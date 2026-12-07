// Forma común de todas las validaciones: { valido, mensaje } por campo y { valido, errores } por formulario.
const ok = () => ({ valido: true, mensaje: null });
const error = (mensaje) => ({ valido: false, mensaje });
const vacio = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

// Reúne los resultados de varios campos en { valido, errores: { campo: mensaje } }.
function agruparErrores(reglas) {
  const errores = {};
  for (const [campo, r] of Object.entries(reglas)) if (!r.valido) errores[campo] = r.mensaje;
  return { valido: Object.keys(errores).length === 0, errores };
}

module.exports = { ok, error, vacio, agruparErrores };
