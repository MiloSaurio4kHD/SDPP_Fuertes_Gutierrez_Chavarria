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
