const R = require('../config/reglas');

// Convierte 'YYYY-MM-DD' en fecha local; devuelve null si el texto no es una fecha real.
function parsearFecha(texto) {
  if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return null;
  const [a, m, d] = texto.split('-').map(Number);
  const fecha = new Date(a, m - 1, d);
  if (fecha.getFullYear() !== a || fecha.getMonth() !== m - 1 || fecha.getDate() !== d) return null;
  return fecha;
}

function inicioDelDia(fecha) {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
}

// Años cumplidos entre la fecha de nacimiento y 'hoy'. Devuelve null si la fecha no es válida.
function calcularEdad(fechaNacimiento, hoy = new Date()) {
  const nac = parsearFecha(fechaNacimiento);
  if (!nac) return null;
  let edad = hoy.getFullYear() - nac.getFullYear();
  const aunNoCumple =
    hoy.getMonth() < nac.getMonth() ||
    (hoy.getMonth() === nac.getMonth() && hoy.getDate() < nac.getDate());
  if (aunNoCumple) edad -= 1;
  return edad;
}

// Quita espacios sobrantes y pone mayúscula inicial en cada palabra: "  maría   JOSÉ " -> "María José".
function normalizarNombre(texto) {
  if (typeof texto !== 'string') return '';
  return texto
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toLocaleUpperCase('es') + p.slice(1).toLocaleLowerCase('es'))
    .join(' ');
}

// Muestra solo los últimos 4 dígitos de una cuenta: "2200123456" -> "******3456".
function enmascararCuenta(numero) {
  if (typeof numero !== 'string' || numero.length === 0) return '';
  if (numero.length <= 4) return numero;
  return '*'.repeat(numero.length - 4) + numero.slice(-4);
}

// Normaliza los parámetros de paginación y calcula el desplazamiento para SQL.
function paginar(pagina, tamano) {
  let p = Number.parseInt(pagina, 10);
  let t = Number.parseInt(tamano, 10);
  if (!Number.isInteger(p) || p < 1) p = 1;
  if (!Number.isInteger(t) || t < 1) t = R.PAGINA_TAMANO_DEFECTO;
  if (t > R.PAGINA_TAMANO_MAX) t = R.PAGINA_TAMANO_MAX;
  return { pagina: p, tamano: t, limite: t, desplazamiento: (p - 1) * t };
}

// Lee una cookie de la cabecera Cookie sin dependencias externas.
function leerCookie(cabecera, nombre) {
  if (typeof cabecera !== 'string' || !nombre) return null;
  for (const parte of cabecera.split(';')) {
    const i = parte.indexOf('=');
    if (i === -1) continue;
    if (parte.slice(0, i).trim() === nombre) {
      try {
        return decodeURIComponent(parte.slice(i + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

module.exports = {
  parsearFecha,
  inicioDelDia,
  calcularEdad,
  normalizarNombre,
  enmascararCuenta,
  paginar,
  leerCookie,
};
