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
}

function limpiarErrores(form) {
  form.querySelectorAll('.is-invalid').forEach((e) => e.classList.remove('is-invalid'));
  form.querySelector('[data-error-general]')?.classList.add('d-none');
}

function datosDe(form) {
  return Object.fromEntries(new FormData(form).entries());
}

// ---------- Navegación ----------
function mostrarVista() {
  let vista = location.hash.slice(1) || 'resumen';
  if (!['resumen', 'trabajadores', 'usuarios', 'configuracion', 'personalizacion'].includes(vista)) vista = 'resumen';
  if (['usuarios', 'configuracion'].includes(vista) && !puede('usuarios.gestionar')) vista = 'resumen';
  document.querySelectorAll('main > section').forEach((s) => { s.hidden = s.id !== `vista-${vista}`; });
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.dataset.vista === vista) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  // Al salir de Personalización sin guardar, se descarta la vista previa.
  if (vista !== 'personalizacion') aplicarTema(estado.tema);
  if (vista === 'usuarios') cargarUsuarios();
  else if (vista === 'configuracion') cargarConfiguracion();
  else if (vista === 'personalizacion') cargarPersonalizacion();
  else if (vista === 'resumen') cargarResumen();
  else cargarTrabajadores();
}

// ---------- Resumen ----------
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Barras agrupadas en SVG: una sola escala, valores visibles solo donde hay movimiento.
function graficoMeses(meses) {
  const ancho = 720, alto = 220, abajo = 28, arriba = 18;
  const tope = Math.max(1, ...meses.flatMap((m) => [m.altas, m.bajas]));
  const paso = ancho / meses.length, barra = Math.min(18, paso / 3);
  const y = (v) => alto - abajo - (v / tope) * (alto - abajo - arriba);
  const barras = meses.map((m, i) => {
    const [anio, mes] = m.mes.split('-');
    const etiqueta = `${MESES[mes - 1]} ${anio}`;
    const x = i * paso + paso / 2;
    const una = (v, dx, clase, nombre) => (v === 0 ? '' : `
      <rect class="${clase}" x="${x + dx}" y="${y(v)}" width="${barra}" height="${alto - abajo - y(v)}" rx="3"></rect>
      <text class="valor" x="${x + dx + barra / 2}" y="${y(v) - 5}">${v}</text>`);
    return `<g><title>${etiqueta}: ${m.altas} altas, ${m.bajas} bajas</title>
      <rect class="zona" x="${i * paso}" y="0" width="${paso}" height="${alto - abajo}"></rect>
      ${una(m.altas, -barra - 1, 'altas')}${una(m.bajas, 1, 'bajas')}
      <text class="mes" x="${x}" y="${alto - 8}">${MESES[mes - 1]}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="Altas y bajas por mes">
    <line class="base" x1="0" x2="${ancho}" y1="${alto - abajo}" y2="${alto - abajo}"></line>${barras}</svg>
    <div class="visually-hidden"><table><caption>Altas y bajas por mes</caption>
      <tr><th>Mes</th><th>Altas</th><th>Bajas</th></tr>
      ${meses.map((m) => `<tr><td>${m.mes}</td><td>${m.altas}</td><td>${m.bajas}</td></tr>`).join('')}</table></div>`;
}

async function cargarResumen() {
  $('fechaHoy').textContent = new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  try {
    const r = await api.get('/resumen');
    $('rActivos').textContent = r.activos;
    $('rInactivos').textContent = r.inactivos;
    const total = r.ahorros + r.corriente || 1;
    $('rCuentas').innerHTML = `
      <div class="barra-reparto" aria-hidden="true"><span class="altas" style="flex:${r.ahorros}"></span><span class="bajas" style="flex:${r.corriente}"></span></div>
      <dl><div><dt class="serie-altas">Ahorros</dt><dd>${r.ahorros} <small>${Math.round((r.ahorros / total) * 100)}%</small></dd></div>
      <div><dt class="serie-bajas">Corriente</dt><dd>${r.corriente} <small>${Math.round((r.corriente / total) * 100)}%</small></dd></div></dl>`;
    $('rGrafico').innerHTML = graficoMeses(r.meses);
    $('rRecientes').innerHTML = r.recientes.length
      ? r.recientes.map((t) => `<li>${persona(t.id, [t.nombres, t.apellidos], `${esc(t.apellidos)} ${esc(t.nombres)}`, `Ingresó el <span class="cifra">${esc(fmtFecha(t.fecha_ingreso))}</span>`)}</li>`).join('')
      : '<li><div class="vacio-ilustrado"><img src="img/vacio.webp" alt="" width="144" height="144">Aún no hay trabajadores registrados.</div></li>';
  } catch (err) {
    avisar(err.message);
  }
}

// ---------- Trabajadores ----------
async function cargarTrabajadores() {
  const f = $('filtrosTrabajadores');
  const q = new URLSearchParams({ texto: f.texto.value, estado: f.estado.value, pagina: estado.pagina });
  const tbody = $('filasTrabajadores');
  try {
    // Los otros estados solo aportan su total para los chips.
    const otros = ['activos', 'inactivos', 'todos'].filter((e) => e !== f.estado.value);
    const [r, ...totales] = await Promise.all([api.get(`/trabajadores?${q}`),
      ...otros.map((e) => api.get(`/trabajadores?${new URLSearchParams({ texto: f.texto.value, estado: e, pagina: 1 })}`))]);
    f.querySelector(`[data-cuenta="${f.estado.value}"]`).textContent = r.total;
    otros.forEach((e, i) => { f.querySelector(`[data-cuenta="${e}"]`).textContent = totales[i].total; });
    estado.paginas = r.paginas;
    $('resumenTrabajadores').textContent = `${r.total} ${r.total === 1 ? 'trabajador' : 'trabajadores'} · página ${r.pagina} de ${r.paginas}`;
    $('pagAnterior').disabled = r.pagina <= 1;
    $('pagSiguiente').disabled = r.pagina >= r.paginas;
    if (r.trabajadores.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="vacio"><div class="vacio-ilustrado"><img src="img/vacio.webp" alt="" width="144" height="144">${f.texto.value
        ? 'Ningún trabajador coincide con la búsqueda.'
        : 'Aún no hay trabajadores aquí. Registre el primero con el botón de arriba.'}</div></td></tr>`;
      return;
    }
    const gestiona = puede('trabajadores.gestionar');
    tbody.innerHTML = r.trabajadores.map((t) => `
      <tr class="${t.activo ? '' : 'inactivo'}">
        <td class="principal">${persona(t.id, [t.nombres, t.apellidos], `${esc(t.apellidos)} ${esc(t.nombres)}`, `<span class="cifra">C.I. ${esc(t.cedula)}</span>`)}</td>
        <td class="cifra" data-col="Celular">${esc(t.celular || '—')}</td>
        <td data-col="Cuenta"><span class="cifra">${esc(t.numero_cuenta)}</span><br><small class="text-body-secondary">${t.tipo_cuenta === 'AHORROS' ? 'Ahorros' : 'Corriente'}</small></td>
        <td class="cifra" data-col="Ingreso">${esc(fmtFecha(t.fecha_ingreso))}</td>
        <td data-col="Estado"><span class="estado ${t.activo ? 'activo' : 'inactivo'}">${t.activo ? 'Activo' : `De baja ${esc(fmtFecha(t.fecha_salida))}`}</span></td>
        <td class="acciones text-end text-nowrap">${gestiona ? `
          <button class="btn btn-icono ico ico-editar" data-editar="${t.id}" aria-label="Editar a ${esc(t.nombres)} ${esc(t.apellidos)}" title="Editar"></button>
          ${t.activo ? `<button class="btn btn-icono peligro ico ico-baja" data-baja="${t.id}" data-nombre="${esc(t.nombres)} ${esc(t.apellidos)}" aria-label="Dar de baja a ${esc(t.nombres)} ${esc(t.apellidos)}" title="Dar de baja"></button>` : ''}` : ''}
        </td>
      </tr>`).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="vacio">${esc(err.message)}</td></tr>`;
  }
}

async function abrirTrabajador(id) {
  const form = $('formTrabajador');
  form.reset();
  limpiarErrores(form);
  estado.editandoId = id;
  $('tituloTrabajador').textContent = id ? 'Editar trabajador' : 'Registrar trabajador';
  form.fechaIngreso.max = hoyISO();
  if (id) {
    try {
      const t = await api.get(`/trabajadores/${id}`);
      form.cedula.value = t.cedula;
      form.nombres.value = t.nombres;
      form.apellidos.value = t.apellidos;
      form.fechaNacimiento.value = t.fecha_nacimiento;
      form.celular.value = t.celular || '';
      form.correo.value = t.correo || '';
      form.tipoCuenta.value = t.tipo_cuenta;
      form.numeroCuenta.value = t.numero_cuenta;
      form.fechaIngreso.value = t.fecha_ingreso;
    } catch (err) {
      return avisar(err.message);
    }
  }
  modal('modalTrabajador').show();
}

$('formTrabajador').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const boton = form.querySelector('[type=submit]');
  boton.disabled = true;
  try {
    if (estado.editandoId) await api.put(`/trabajadores/${estado.editandoId}`, datosDe(form));
    else await api.post('/trabajadores', datosDe(form));
    modal('modalTrabajador').hide();
    avisar(estado.editandoId ? 'Cambios guardados.' : 'Trabajador registrado.');
    cargarTrabajadores();
  } catch (err) {
    mostrarErrores(form, err);
  } finally {
    boton.disabled = false;
  }
});

$('formBaja').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  try {
    await api.patch(`/trabajadores/${estado.bajaId}/baja`, datosDe(form));
    modal('modalBaja').hide();
    avisar('Trabajador dado de baja.');
    cargarTrabajadores();
  } catch (err) {
    mostrarErrores(form, err);
  }
});

$('filasTrabajadores').addEventListener('click', (e) => {
  const editar = e.target.closest('[data-editar]');
  const baja = e.target.closest('[data-baja]');
  if (editar) abrirTrabajador(Number(editar.dataset.editar));
  if (baja) {
    estado.bajaId = Number(baja.dataset.baja);
    const form = $('formBaja');
    form.reset();
    limpiarErrores(form);
    form.fechaSalida.value = hoyISO();
    form.fechaSalida.max = hoyISO();
    $('textoBaja').textContent = `${baja.dataset.nombre} dejará de aparecer entre los trabajadores activos. Sus datos se conservan.`;
    modal('modalBaja').show();
  }
});

let espera;
$('filtrosTrabajadores').addEventListener('input', () => {
  clearTimeout(espera);
  espera = setTimeout(() => { estado.pagina = 1; cargarTrabajadores(); }, 300);
});
$('filtrosTrabajadores').addEventListener('submit', (e) => e.preventDefault());
$('pagAnterior').addEventListener('click', () => { estado.pagina -= 1; cargarTrabajadores(); });
$('pagSiguiente').addEventListener('click', () => { estado.pagina += 1; cargarTrabajadores(); });
$('btnNuevoTrabajador').addEventListener('click', () => abrirTrabajador(null));

// ---------- Usuarios ----------
async function cargarUsuarios() {
  const tbody = $('filasUsuarios');
  try {
    const [usuarios, roles] = await Promise.all([api.get('/usuarios'), api.get('/roles')]);
    estado.roles = roles;
    const opciones = (rolActual) => roles.map((r) =>
      `<option value="${r.id}" ${r.nombre === rolActual ? 'selected' : ''}>${esc(r.nombre)}</option>`).join('');
    tbody.innerHTML = usuarios.map((u) => `
      <tr class="${u.activo ? '' : 'inactivo'}">
        <td class="principal">${persona(u.id, String(u.nombres).split(' '), `${esc(u.nombres)}${u.id === estado.usuario.id ? ' (usted)' : ''}`, esc(u.correo), urlFoto(u))}</td>
        <td data-col="Rol"><select class="form-select form-select-sm rol tono-rol-${roles.findIndex((r) => r.nombre === u.rol) % 4}" data-rol="${u.id}" aria-label="Rol de ${esc(u.nombres)}">${opciones(u.rol)}</select></td>
        <td data-col="Estado"><span class="estado ${u.activo ? 'activo' : 'inactivo'}">${u.activo ? 'Activo' : 'Desactivado'}</span></td>
        <td class="acciones text-end">${u.id === estado.usuario.id ? '' : `<button class="btn btn-icono ico ${u.activo ? 'peligro ico-baja' : 'ico-activar'}" data-estado="${u.id}" data-activo="${!u.activo}" aria-label="${u.activo ? 'Desactivar' : 'Activar'} a ${esc(u.nombres)}" title="${u.activo ? 'Desactivar' : 'Activar'}"></button>`}</td>
      </tr>`).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4" class="vacio">${esc(err.message)}</td></tr>`;
  }
}

$('filasUsuarios').addEventListener('change', async (e) => {
  const sel = e.target.closest('[data-rol]');
  if (!sel) return;
  try {
    await api.patch(`/usuarios/${sel.dataset.rol}/rol`, { rolId: Number(sel.value) });
    avisar('Rol actualizado.');
  } catch (err) {
    avisar(err.message);
  }
  cargarUsuarios();
});

$('filasUsuarios').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-estado]');
  if (!b) return;
  const activo = b.dataset.activo === 'true';
  try {
    await api.patch(`/usuarios/${b.dataset.estado}/estado`, { activo });
    avisar(activo ? 'Usuario activado.' : 'Usuario desactivado.');
  } catch (err) {
    avisar(err.message);
  }
  cargarUsuarios();
});

$('btnNuevoUsuario').addEventListener('click', () => {
  const form = $('formUsuario');
  form.reset();
  limpiarErrores(form);
  form.rolId.innerHTML = estado.roles.map((r) => `<option value="${r.id}">${esc(r.nombre)}</option>`).join('');
  modal('modalUsuario').show();
});

$('formUsuario').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  try {
    await api.post('/usuarios', datosDe(form));
    modal('modalUsuario').hide();
    avisar('Usuario creado.');
    cargarUsuarios();
  } catch (err) {
    mostrarErrores(form, err);
  }
});

// ---------- Configuración ----------
const urlLogo = (e) => (e.tieneLogo ? `/api/configuracion/logo?v=${estado.version}` : 'img/logo.svg');

// Nombre y logo de la empresa en la barra lateral (los ven todos los usuarios).
function pintarEmpresa(e) {
  $('nombreEmpresa').textContent = e.nombre;
  $('logoEmpresa').src = urlLogo(e);
  $('vistaLogo').src = urlLogo(e);
  $('btnQuitarLogo').hidden = !e.tieneLogo;
}

async function cargarConfiguracion() {
  const form = $('formEmpresa');
  limpiarErrores(form);
  try {
    const e = await api.get('/configuracion');
    for (const campo of ['nombre', 'ruc', 'telefono', 'correo', 'direccion', 'iva']) form.elements[campo].value = e[campo] ?? '';
    pintarEmpresa(e);
  } catch (err) {
    avisar(err.message);
  }
}

$('formEmpresa').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  try {
    await api.put('/configuracion', datosDe(form));
    limpiarErrores(form);
    avisar('Configuración guardada.');
    pintarEmpresa(await api.get('/configuracion'));
  } catch (err) {
    mostrarErrores(form, err);
  }
});

$('btnLogo').addEventListener('click', () => $('archivoLogo').click());
subirImagen($('archivoLogo'), '/configuracion/logo', 512, async () => {
  avisar('Logo actualizado.');
  pintarEmpresa(await api.get('/configuracion'));
});
$('btnQuitarLogo').addEventListener('click', async () => {
  try {
    await api.put('/configuracion/logo', { imagen: null });
    avisar('Logo quitado.');
    pintarEmpresa(await api.get('/configuracion'));
  } catch (err) {
    avisar(err.message);
  }
});

// ---------- Personalización ----------
const TEMAS = {
  verde: { nombre: 'Verde finca', principal: '#1d4433', secundario: '#2e6b4f', acento: '#e8b931', fondo: '#eef3ee' },
  oceano: { nombre: 'Océano', principal: '#17324d', secundario: '#2563a6', acento: '#f2a93b', fondo: '#edf2f8' },
  tierra: { nombre: 'Tierra', principal: '#4a2e1f', secundario: '#8a5a3b', acento: '#e0b04a', fondo: '#f4efe9' },
  uva: { nombre: 'Uva', principal: '#3b2350', secundario: '#6b4c9a', acento: '#f0b429', fondo: '#f2eff7' },
  grafito: { nombre: 'Grafito', principal: '#23272b', secundario: '#4a5560', acento: '#4cc38a', fondo: '#eff1f3' },
  cacao: { nombre: 'Cacao claro', principal: '#e8d9c4', secundario: '#7a4b2a', acento: '#2e6b4f', fondo: '#faf6f0' },
};
const CAMPOS_TEMA = ['principal', 'secundario', 'acento', 'fondo'];
const TINTA = '#1b2620';
const temaDe = (t) => Object.fromEntries(CAMPOS_TEMA.map((c) => [c, t[c]]));
const mismoTema = (a, b) => CAMPOS_TEMA.every((c) => a[c].toLowerCase() === b[c].toLowerCase());

// Luminancia relativa y contraste según WCAG 2.
function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contraste(a, b) {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}
// Blanco o negro: el que más contraste tenga sobre el color dado.
const textoSobre = (hex) => (contraste(hex, '#ffffff') >= contraste(hex, TINTA) ? '#ffffff' : TINTA);

function variablesTema(t) {
  const sobre = textoSobre(t.principal);
  const rgb = [1, 3, 5].map((i) => parseInt(t.secundario.slice(i, i + 2), 16)).join(', ');
  return {
    '--hoja-oscura': t.principal,
    '--hoja': t.secundario,
    '--racimo': t.acento,
    '--fondo': t.fondo,
    '--hoja-clara': `color-mix(in srgb, ${t.secundario} 17%, #fff)`,
    '--bs-primary-rgb': rgb,
    // Como texto sobre blanco: el color si se lee (4.5:1), si no, la tinta oscura.
    '--texto-principal': contraste(t.principal, '#ffffff') >= 4.5 ? t.principal : TINTA,
    '--texto-secundario': contraste(t.secundario, '#ffffff') >= 4.5 ? t.secundario : TINTA,
    '--sobre-oscura': sobre,
    '--sobre-oscura-suave': `color-mix(in srgb, ${sobre} 85%, ${t.principal})`,
    '--sobre-hoja': textoSobre(t.secundario),
    '--sobre-racimo': textoSobre(t.acento),
    '--mezcla-imagen': mismoTema(t, TEMAS.verde) ? 'normal' : 'luminosity',
  };
}

// Aplica el tema a toda la página y lo recuerda para la próxima carga (ver <head> de app.html).
function aplicarTema(t) {
  const vars = variablesTema(t || TEMAS.verde);
  for (const [k, v] of Object.entries(vars)) document.documentElement.style.setProperty(k, v);
  localStorage.setItem('tema-vars', JSON.stringify(vars));
}

function temaDelFormulario() {
  const f = $('formTema');
  return Object.fromEntries(CAMPOS_TEMA.map((c) => [c, f.elements[c].value]));
}

// Rellena el formulario, marca el tema predefinido que coincida y muestra la vista previa.
function mostrarTema(t) {
  const f = $('formTema');
  for (const c of CAMPOS_TEMA) f.elements[c].value = t[c];
  for (const r of f.querySelectorAll('[name="predefinido"]')) r.checked = mismoTema(TEMAS[r.value], t);
  aplicarTema(t);
}

function cargarPersonalizacion() {
  $('listaTemas').innerHTML = Object.entries(TEMAS).map(([clave, t]) => `
    <label class="tema"><input type="radio" name="predefinido" value="${clave}">
      <span class="muestras" aria-hidden="true">${CAMPOS_TEMA.map((c) => `<i style="background:${t[c]}"></i>`).join('')}</span>
      ${esc(t.nombre)}</label>`).join('');
  mostrarTema(estado.tema || TEMAS.verde);
}

$('formTema').addEventListener('change', (e) => {
  if (e.target.name === 'predefinido') mostrarTema(temaDe(TEMAS[e.target.value]));
});
$('formTema').addEventListener('input', (e) => {
  if (e.target.type === 'color') mostrarTema(temaDelFormulario());
});
$('btnTemaDefecto').addEventListener('click', () => mostrarTema(temaDe(TEMAS.verde)));
$('formTema').addEventListener('submit', async (e) => {
  e.preventDefault();
  const t = temaDelFormulario();
  const tema = mismoTema(t, TEMAS.verde) ? null : t;
  try {
    await api.put('/perfil/tema', { tema });
    estado.tema = tema;
    avisar('Colores guardados.');
  } catch (err) {
    avisar(err.message);
  }
});

// ---------- Cuenta ----------
function pintarCuenta() {
  const u = estado.usuario;
  $('nombreUsuario').textContent = u.nombres;
  $('rolUsuario').textContent = u.rol;
  $('btnFoto').innerHTML = avatar(u.id, String(u.nombres).split(' '), urlFoto(u));
  $('btnQuitarFoto').hidden = !u.tieneFoto;
}

async function fotoCambiada() {
  estado.usuario = (await api.get('/auth/yo')).usuario;
  pintarCuenta();
  if (!$('vista-usuarios').hidden) cargarUsuarios();
}

$('btnFoto').addEventListener('click', () => $('archivoFoto').click());
subirImagen($('archivoFoto'), '/perfil/foto', 256, () => { avisar('Foto actualizada.'); fotoCambiada(); });
$('btnQuitarFoto').addEventListener('click', async () => {
  try {
    await api.put('/perfil/foto', { imagen: null });
    avisar('Foto quitada.');
    fotoCambiada();
  } catch (err) {
    avisar(err.message);
  }
});

$('btnContrasena').addEventListener('click', () => {
  const form = $('formContrasena');
  form.reset();
  limpiarErrores(form);
  modal('modalContrasena').show();
});

$('formContrasena').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api.post('/auth/contrasena', datosDe(e.target));
    location.replace('index.html');
  } catch (err) {
    mostrarErrores(e.target, err);
  }
});

$('btnSalir').addEventListener('click', async () => {
  await api.post('/auth/logout').catch(() => {});
  localStorage.removeItem('tema-vars');
  location.replace('index.html');
});

// ---------- Inicio ----------
(async function iniciar() {
  try {
    estado.usuario = (await api.get('/auth/yo')).usuario;
  } catch {
    return location.replace('index.html');
  }
  pintarCuenta();
  api.get('/configuracion').then(pintarEmpresa).catch(() => {});
  estado.tema = (await api.get('/perfil/tema').catch(() => ({}))).tema || null;
  document.querySelectorAll('[data-permiso]').forEach((el) => { el.hidden = !puede(el.dataset.permiso); });
  window.addEventListener('hashchange', mostrarVista);
  mostrarVista();
})();
