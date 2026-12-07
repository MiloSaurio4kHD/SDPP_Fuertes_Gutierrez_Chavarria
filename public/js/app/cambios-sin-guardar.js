// Se guarda una copia de cada formulario al abrirlo; si al salir es distinta, hay cambios pendientes.
const copiasFormulario = new WeakMap();
const contenidoDe = (form) => JSON.stringify([...new FormData(form).entries()]);
const recordarEstado = (form) => copiasFormulario.set(form, contenidoDe(form));
const tieneCambios = (form) => Boolean(form) && copiasFormulario.has(form) && copiasFormulario.get(form) !== contenidoDe(form);

// Los manejadores de envío lo llaman al guardar con éxito.
function marcarGuardado(form) {
  recordarEstado(form);
  form.dispatchEvent(new Event('guardado'));
}

// Envía el formulario y espera a saber si se guardó (evento 'guardado') o falló (evento 'fallido').
function guardarYEsperar(form) {
  return new Promise((resolver) => {
    const terminar = (exito) => () => {
      form.removeEventListener('guardado', alGuardar);
      form.removeEventListener('fallido', alFallar);
      resolver(exito);
    };
    const alGuardar = terminar(true);
    const alFallar = terminar(false);
    form.addEventListener('guardado', alGuardar);
    form.addEventListener('fallido', alFallar);
    form.requestSubmit();
  });
}

// Pregunta qué hacer con los cambios: 'guardar', 'descartar' o 'seguir'.
function preguntarPorCambios() {
  const dialogo = $('dialogoCambios');
  // Dentro de un modal abierto, para que Bootstrap no le quite el foco.
  (document.querySelector('.modal.show') || document.body).append(dialogo);
  dialogo.returnValue = '';
  // Se abre en el siguiente ciclo: si fue un Esc, esa misma pulsación lo cerraría al instante.
  setTimeout(() => {
    dialogo.showModal();
    dialogo.querySelector('[value="guardar"]').focus();
  });
  return new Promise((resolver) => {
    dialogo.addEventListener('close', () => resolver(dialogo.returnValue || 'seguir'), { once: true });
  });
}

// true si se puede salir del formulario (no había cambios, se guardaron o se descartaron).
async function confirmarSalida(form) {
  if (!tieneCambios(form)) return true;
  const decision = await preguntarPorCambios();
  if (decision === 'descartar') {
    recordarEstado(form);
    return true;
  }
  if (decision === 'guardar') return guardarYEsperar(form);
  return false;
}

$('dialogoCambios').addEventListener('click', (e) => {
  const boton = e.target.closest('button[value]');
  if (boton) $('dialogoCambios').close(boton.value);
});
// Esc dentro del diálogo solo lo cierra; sin esto llega al modal y vuelve a preguntar.
$('dialogoCambios').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') e.stopPropagation();
});

// Modales: se intercepta el cierre (Cancelar, X, Esc o clic fuera) si el formulario cambió.
document.querySelectorAll('.modal').forEach((elemento) => {
  const form = elemento.querySelector('form');
  elemento.addEventListener('shown.bs.modal', () => recordarEstado(form));
  elemento.addEventListener('hide.bs.modal', async (e) => {
    if (!tieneCambios(form)) return;
    e.preventDefault();
    if (await confirmarSalida(form)) bootstrap.Modal.getInstance(elemento).hide();
  });
});

const FORMULARIO_DE_VISTA = { configuracion: 'formEmpresa', personalizacion: 'formTema' };
const formularioDeVista = (vista) => (FORMULARIO_DE_VISTA[vista] ? $(FORMULARIO_DE_VISTA[vista]) : null);

// Al cerrar o recargar la pestaña el navegador solo permite su aviso propio, sin opción de guardar.
window.addEventListener('beforeunload', (e) => {
  if ([...document.forms].some(tieneCambios)) e.preventDefault();
});
