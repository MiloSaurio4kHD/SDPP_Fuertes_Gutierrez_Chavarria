const $ = (id) => document.getElementById(id);
const estado = { usuario: null, version: Date.now(), pagina: 1, paginas: 1, editandoId: null, bajaId: null, roles: [] };
const modal = (id) => bootstrap.Modal.getOrCreateInstance($(id));
const puede = (permiso) => estado.usuario?.permisos.includes(permiso);
const hoyISO = () => new Date().toLocaleDateString('en-CA');
// 'YYYY-MM-DD' -> 'DD/MM/AAAA' para mostrar.
const fmtFecha = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

// Celda principal: iniciales, nombre y un dato secundario. El color depende del id.
function persona(id, iniciales, nombre, detalle, foto) {
  return `<div class="persona">${avatar(id, iniciales, foto)}
    <div><strong>${nombre}</strong><small>${detalle}</small></div></div>`;
}

// Foto si la hay; si no, las iniciales sobre un color que depende del id.
function avatar(id, iniciales, foto) {
  if (foto) return `<img class="avatar" src="${esc(foto)}" alt="" width="40" height="40">`;
  const letras = iniciales.map((p) => String(p || '').trim().charAt(0)).join('').toUpperCase();
  return `<span class="avatar tono-${id % 4}" aria-hidden="true">${esc(letras)}</span>`;
}

// ?v= obliga al navegador a pedir la imagen de nuevo después de cambiarla.
const urlFoto = (u) => (u.tieneFoto ? `/api/usuarios/${u.id}/foto?v=${estado.version}` : null);

// Reduce la imagen en el navegador antes de enviarla: menos datos y sin metadatos (EXIF, GPS).
async function imagenReducida(archivo, lado) {
  const bmp = await createImageBitmap(archivo);
  const k = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(bmp.width * k);
  lienzo.height = Math.round(bmp.height * k);
  lienzo.getContext('2d').drawImage(bmp, 0, 0, lienzo.width, lienzo.height);
  return lienzo.toDataURL('image/webp', 0.85);
}

// Abre el selector de archivos y envía la imagen reducida a la ruta indicada.
function subirImagen(entrada, ruta, lado, alTerminar) {
  entrada.addEventListener('change', async () => {
    const archivo = entrada.files[0];
    entrada.value = '';
    if (!archivo) return;
    try {
      const imagen = await imagenReducida(archivo, lado).catch(() => { throw new Error('No se pudo leer la imagen.'); });
      await api.put(ruta, { imagen });
      estado.version = Date.now();
      alTerminar(true);
    } catch (err) {
      avisar(err.message);
    }
  });
}

function avisar(texto) {
  $('aviso').querySelector('.toast-body').textContent = texto;
  bootstrap.Toast.getOrCreateInstance($('aviso')).show();
}

// Muestra los errores por campo que devuelve la API debajo de cada entrada.
function mostrarErrores(form, err) {
  limpiarErrores(form);
  const general = form.querySelector('[data-error-general]');
  if (err.campos) {
    for (const [campo, mensaje] of Object.entries(err.campos)) {
      const entrada = form.elements[campo];
      const nota = form.querySelector(`[data-campo="${campo}"]`);
      if (entrada) entrada.classList.add('is-invalid');
      if (nota) nota.textContent = mensaje;
    }
    form.querySelector('.is-invalid')?.focus();
  } else if (general) {
    general.textContent = err.message;
    general.classList.remove('d-none');
  } else {
    avisar(err.message);
  }
  form.dispatchEvent(new Event('fallido'));
}

function limpiarErrores(form) {
  form.querySelectorAll('.is-invalid').forEach((e) => e.classList.remove('is-invalid'));
  form.querySelector('[data-error-general]')?.classList.add('d-none');
}

function datosDe(form) {
  return Object.fromEntries(new FormData(form).entries());
}

// ---------- Números (formato de Ecuador, NTE INEN 48) ----------
// Una sola convención en toda la interfaz: coma decimal y miles separados con espacio (1 234,56).
// La API siempre recibe y envía números JSON (con punto); la conversión ocurre solo en estas funciones.
const SEPARADOR_MILES = ' '; // espacio que no se parte al final de una línea

// Número para mostrar: formatearNumero(1234.5) -> '1 234,5'.
function formatearNumero(numero, decimales = 2) {
  return new Intl.NumberFormat('es-EC', { maximumFractionDigits: decimales })
    .formatToParts(numero)
    .map((p) => (p.type === 'group' ? SEPARADOR_MILES : p.value))
    .join('');
}

// Proporción como porcentaje entero, con espacio antes del signo: porcentaje(0.5) -> '50 %'.
const porcentaje = (proporcion) => `${formatearNumero(Math.round(proporcion * 100), 0)}\u00A0%`;

// Número para un campo editable: sin separador de miles, para que se pueda corregir sin estorbos.
const numeroParaCampo = (numero, decimales = 2) =>
  (numero === null || numero === undefined || numero === '' ? '' : formatearNumero(Number(numero), decimales).replaceAll(SEPARADOR_MILES, ''));

// Texto de un campo -> número para la API. '15,5' -> 15.5; vacío -> null; algo inválido -> el texto tal cual,
// para que el servidor responda con su mensaje de error.
function leerNumero(texto) {
  const limpio = String(texto ?? '').trim().replaceAll(SEPARADOR_MILES, '').replaceAll(' ', '');
  if (limpio === '') return null;
  const numero = Number(limpio.replace(',', '.'));
  return /^\d+(,\d+)?$/.test(limpio) && Number.isFinite(numero) ? numero : texto;
}

// Campos restringidos: data-solo quita al instante lo que no corresponde (al escribir o al pegar).
// "decimal" convierte el punto en coma y deja una sola coma con data-decimales cifras (2 por defecto).
// El servidor vuelve a validar igual.
const LIMPIEZA = {
  digitos: (v) => v.replace(/\D/g, ''),
  letras: (v) => v.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ' ]/g, ''),
  decimal: (v, campo) => {
    const [entero, ...resto] = v.replace(/\./g, ',').replace(/[^\d,]/g, '').split(',');
    const decimales = Number(campo.dataset.decimales ?? 2);
    return resto.length ? `${entero},${resto.join('').slice(0, decimales)}` : entero;
  },
};
document.addEventListener('input', (e) => {
  const campo = e.target;
  const limpiar = LIMPIEZA[campo.dataset?.solo];
  if (!limpiar) return;
  const limpio = limpiar(campo.value, campo);
  if (limpio === campo.value) return;
  const cursor = Math.max(0, campo.selectionStart - (campo.value.length - limpio.length));
  campo.value = limpio;
  campo.setSelectionRange(cursor, cursor);
});
