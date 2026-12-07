async function cargarTrabajadores() {
  const f = $('filtrosTrabajadores');
  const q = new URLSearchParams({ texto: f.texto.value, estado: f.estado.value, pagina: estado.pagina });
  const tbody = $('filasTrabajadores');
  try {
    // Los otros estados solo aportan su total para los chips.
    const otros = ['activos', 'inactivos', 'todos'].filter((e) => e !== f.estado.value);
    const [r, ...totales] = await Promise.all([api.get(`/trabajadores?${q}`),
      ...otros.map((e) => api.get(`/trabajadores?${new URLSearchParams({ texto: f.texto.value, estado: e, pagina: 1 })}`))]);
    f.querySelector(`[data-cuenta="${f.estado.value}"]`).textContent = formatearNumero(r.total);
    otros.forEach((e, i) => { f.querySelector(`[data-cuenta="${e}"]`).textContent = formatearNumero(totales[i].total); });
    estado.paginas = r.paginas;
    $('resumenTrabajadores').textContent = `${formatearNumero(r.total)} ${r.total === 1 ? 'trabajador' : 'trabajadores'} · página ${r.pagina} de ${r.paginas}`;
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
    marcarGuardado(form);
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
    marcarGuardado(form);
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
