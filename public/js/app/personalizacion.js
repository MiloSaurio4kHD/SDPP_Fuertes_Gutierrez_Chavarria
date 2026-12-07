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

// Mezcla dos colores #rrggbb; peso es la proporción del segundo (0 a 1).
function mezclar(a, b, peso) {
  const canal = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(canal(a, i) * (1 - peso) + canal(b, i) * peso)
    .toString(16).padStart(2, '0')).join('');
}

// El color tal cual si se lee como texto sobre el fondo (4.5:1); si no, se acerca a la tinta hasta que se lea.
function legible(color, fondo, tinta) {
  for (let peso = 0; peso <= 1; peso += 0.1) {
    const c = mezclar(color, tinta, peso);
    if (contraste(c, fondo) >= 4.5) return c;
  }
  return tinta;
}

// Conversión #rrggbb <-> HSL (h en grados, s y l de 0 a 1), para oscurecer conservando el tono.
function hexAHsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}
function hslAHex({ h, s, l }) {
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

// Neutros del modo claro (los del diseño original).
const NEUTROS_CLARO = { tinta: TINTA, tintaSuave: '#52605a', linea: '#cfdcd3', lineaCampo: '#7d9185', alerta: '#b3261e', tierra: '#8a5a3b' };

// Modo oscuro con el tono de la paleta: se toma el matiz del color principal (Océano -> azul marino,
// Uva -> morado, Tierra -> café) y se construyen fondos oscuros y textos claros de ese mismo matiz.
// La saturación se limita para que los fondos no cansen la vista; una paleta gris queda gris.
function neutrosOscuros(t) {
  const { h, s } = hexAHsl(t.principal);
  const tono = (sat, l) => hslAHex({ h, s: Math.min(s, sat), l });
  return {
    principal: tono(0.6, Math.min(hexAHsl(t.principal).l, 0.17)),
    fondo: tono(0.45, 0.075),
    superficie: tono(0.35, 0.12),
    tinta: tono(0.25, 0.92),
    tintaSuave: tono(0.18, 0.72),
    linea: tono(0.25, 0.22),
    lineaCampo: tono(0.18, 0.42),
    alerta: '#ff8a80',
    tierra: '#d9a27c',
  };
}

// Variables CSS de un tema. En modo oscuro cada color se convierte a su versión oscura del mismo tono.
function variablesTema(t, oscuro = false) {
  const n = oscuro ? neutrosOscuros(t) : NEUTROS_CLARO;
  const principal = oscuro ? n.principal : t.principal;
  const fondo = oscuro ? n.fondo : t.fondo;
  const superficie = oscuro ? n.superficie : '#ffffff';
  const sobre = textoSobre(principal);
  const rgb = [1, 3, 5].map((i) => parseInt(t.secundario.slice(i, i + 2), 16)).join(', ');
  return {
    '--color-principal': principal,
    '--color-secundario': t.secundario,
    '--color-acento': t.acento,
    '--color-fondo': fondo,
    '--superficie': superficie,
    '--color-secundario-claro': `color-mix(in srgb, ${t.secundario} 17%, ${superficie})`,
    '--bs-primary-rgb': rgb,
    '--tinta': n.tinta,
    '--tinta-suave': n.tintaSuave,
    '--linea': n.linea,
    '--linea-campo': n.lineaCampo,
    '--alerta': n.alerta,
    '--tierra': n.tierra,
    '--tinta-principal': legible(t.principal, superficie, n.tinta),
    '--tinta-secundaria': legible(t.secundario, superficie, n.tinta),
    '--texto-sobre-principal': sobre,
    '--texto-sobre-principal-suave': `color-mix(in srgb, ${sobre} 85%, ${principal})`,
    '--texto-sobre-secundario': textoSobre(t.secundario),
    '--texto-sobre-acento': textoSobre(t.acento),
    '--mezcla-imagen': !oscuro && mismoTema(t, TEMAS.verde) ? 'normal' : 'luminosity',
  };
}

// Modo claro u oscuro guardado en la cuenta (estado.modo). Si el usuario nunca eligió, sigue al sistema.
function modoOscuro() {
  return estado.modo ? estado.modo === 'oscuro' : matchMedia('(prefers-color-scheme: dark)').matches;
}

// Copia local del modo: solo sirve para pintar sin parpadeo antes de que responda el servidor (<head> de app.html).
function recordarModo(modo) {
  estado.modo = modo;
  if (modo) localStorage.setItem('modo', modo);
  else localStorage.removeItem('modo');
}

function pintarBotonModo() {
  const oscuro = modoOscuro();
  const boton = $('btnModo');
  boton.setAttribute('aria-pressed', String(oscuro));
  boton.title = oscuro ? 'Usar modo claro' : 'Usar modo oscuro';
}

// Aplica el tema a toda la página y lo recuerda para la próxima carga (ver <head> de app.html).
function aplicarTema(t) {
  const oscuro = modoOscuro();
  const vars = variablesTema(t || TEMAS.verde, oscuro);
  for (const [k, v] of Object.entries(vars)) document.documentElement.style.setProperty(k, v);
  document.documentElement.dataset.bsTheme = oscuro ? 'dark' : 'light';
  localStorage.setItem('tema-colores', JSON.stringify(vars));
  pintarBotonModo();
}

// En Personalización se cambia el modo sobre la vista previa sin tocar el formulario.
$('btnModo').addEventListener('click', async () => {
  const anterior = estado.modo;
  recordarModo(modoOscuro() ? 'claro' : 'oscuro');
  aplicarTema(estado.vista === 'personalizacion' ? temaDelFormulario() : estado.tema);
  try {
    await api.put('/perfil/modo', { modo: estado.modo });
  } catch (err) {
    recordarModo(anterior);
    aplicarTema(estado.vista === 'personalizacion' ? temaDelFormulario() : estado.tema);
    avisar(err.message);
  }
});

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
  recordarEstado($('formTema'));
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
    marcarGuardado(e.target);
    avisar('Colores guardados.');
  } catch (err) {
    mostrarErrores(e.target, err);
  }
});
