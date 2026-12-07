// Cambio de sección (menú o botón atrás): si la sección actual tiene cambios, se pregunta antes de salir.
async function alCambiarDireccion() {
  const form = formularioDeVista(estado.vista);
  if (tieneCambios(form)) {
    const destino = location.hash;
    history.replaceState(null, '', `#${estado.vista}`);
    if (!(await confirmarSalida(form))) return;
    history.replaceState(null, '', destino);
  }
  mostrarVista();
}

function mostrarVista() {
  let vista = location.hash.slice(1) || 'dashboard';
  if (!['dashboard', 'trabajadores', 'usuarios', 'configuracion', 'personalizacion'].includes(vista)) vista = 'dashboard';
  if (['usuarios', 'configuracion'].includes(vista) && !puede('usuarios.gestionar')) vista = 'dashboard';
  estado.vista = vista;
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
  else if (vista === 'dashboard') cargarDashboard();
  else cargarTrabajadores();
}
