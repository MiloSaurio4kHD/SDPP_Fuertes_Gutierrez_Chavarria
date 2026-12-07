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
    for (const campo of ['nombre', 'ruc', 'telefono', 'correo', 'direccion']) form.elements[campo].value = e[campo] ?? '';
    form.elements.iva.value = numeroParaCampo(e.iva);
    recordarEstado(form);
    pintarEmpresa(e);
  } catch (err) {
    avisar(err.message);
  }
}

$('formEmpresa').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  try {
    const datos = datosDe(form);
    await api.put('/configuracion', { ...datos, iva: leerNumero(datos.iva) });
    marcarGuardado(form);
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
