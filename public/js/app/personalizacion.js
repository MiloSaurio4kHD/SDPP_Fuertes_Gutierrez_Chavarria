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
    '--color-principal': t.principal,
    '--color-secundario': t.secundario,
    '--color-acento': t.acento,
    '--color-fondo': t.fondo,
    '--color-secundario-claro': `color-mix(in srgb, ${t.secundario} 17%, #fff)`,
    '--bs-primary-rgb': rgb,
    // Como texto sobre blanco: el color si se lee (4.5:1), si no, la tinta oscura.
    '--tinta-principal': contraste(t.principal, '#ffffff') >= 4.5 ? t.principal : TINTA,
    '--tinta-secundaria': contraste(t.secundario, '#ffffff') >= 4.5 ? t.secundario : TINTA,
    '--texto-sobre-principal': sobre,
    '--texto-sobre-principal-suave': `color-mix(in srgb, ${sobre} 85%, ${t.principal})`,
    '--texto-sobre-secundario': textoSobre(t.secundario),
    '--texto-sobre-acento': textoSobre(t.acento),
    '--mezcla-imagen': mismoTema(t, TEMAS.verde) ? 'normal' : 'luminosity',
  };
}

// Aplica el tema a toda la página y lo recuerda para la próxima carga (ver <head> de app.html).
function aplicarTema(t) {
  const vars = variablesTema(t || TEMAS.verde);
  for (const [k, v] of Object.entries(vars)) document.documentElement.style.setProperty(k, v);
  localStorage.setItem('tema-colores', JSON.stringify(vars));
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
