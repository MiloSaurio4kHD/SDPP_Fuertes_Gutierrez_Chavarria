(async function iniciar() {
  try {
    estado.usuario = (await api.get('/auth/yo')).usuario;
  } catch {
    return location.replace('index.html');
  }
  pintarCuenta();
  api.get('/configuracion').then(pintarEmpresa).catch(() => {});
  const [tema, modo] = await Promise.all([api.get('/perfil/tema'), api.get('/perfil/modo')].map((p) => p.catch(() => ({}))));
  estado.tema = tema.tema || null;
  recordarModo(modo.modo || null);
  document.querySelectorAll('[data-permiso]').forEach((el) => { el.hidden = !puede(el.dataset.permiso); });
  window.addEventListener('hashchange', alCambiarDireccion);
  mostrarVista();
})();
