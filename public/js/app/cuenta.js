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
    marcarGuardado(e.target);
    location.replace('index.html');
  } catch (err) {
    mostrarErrores(e.target, err);
  }
});

$('btnSalir').addEventListener('click', async () => {
  if (!(await confirmarSalida(formularioDeVista(estado.vista)))) return;
  await api.post('/auth/logout').catch(() => {});
  localStorage.removeItem('tema-colores');
  localStorage.removeItem('modo');
  location.replace('index.html');
});
