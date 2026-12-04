const form = document.getElementById('formIngreso');
const aviso = document.getElementById('errorIngreso');

// Si ya hay una sesión válida, pasa directo al sistema.
api.get('/auth/yo').then(() => location.replace('app.html')).catch(() => {});

const verClave = document.getElementById('verClave');
verClave.addEventListener('click', () => {
  const ver = form.contrasena.type === 'password';
  form.contrasena.type = ver ? 'text' : 'password';
  verClave.setAttribute('aria-pressed', ver);
  verClave.setAttribute('aria-label', ver ? 'Ocultar contraseña' : 'Mostrar contraseña');
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  aviso.classList.add('d-none');
  const boton = form.querySelector('button');
  boton.disabled = true;
  try {
    await api.post('/auth/login', { correo: form.correo.value, contrasena: form.contrasena.value });
    location.replace('app.html');
  } catch (err) {
    aviso.textContent = err.message;
    aviso.classList.remove('d-none');
    form.contrasena.value = '';
    if (form.contrasena.type === 'text') verClave.click();
    form.contrasena.focus();
  } finally {
    boton.disabled = false;
  }
});
