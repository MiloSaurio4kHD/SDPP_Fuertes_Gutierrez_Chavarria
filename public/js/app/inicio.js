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
  window.addEventListener('hashchange', alCambiarDireccion);
  mostrarVista();
})();
