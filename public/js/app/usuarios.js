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
    marcarGuardado(form);
    modal('modalUsuario').hide();
    avisar('Usuario creado.');
    cargarUsuarios();
  } catch (err) {
    mostrarErrores(form, err);
  }
});
