const R = require('../config/reglas');
const { ErrorNegocio } = require('../utils/errores');
const { validarDatosTrabajador, validarFechaSalida } = require('../domain/validaciones');
const { normalizarNombre, enmascararCuenta, paginar } = require('../domain/utilidades');
const { exigirPermiso } = require('./permisos');

const P = R.PERMISOS;
const vacioANull = (v) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

// Deja los datos listos para guardar: espacios, mayúsculas y campos opcionales vacíos.
function prepararTrabajador(datos) {
  return {
    cedula: datos.cedula.trim(),
    nombres: normalizarNombre(datos.nombres),
    apellidos: normalizarNombre(datos.apellidos),
    fechaNacimiento: datos.fechaNacimiento,
    celular: vacioANull(datos.celular),
    correo: vacioANull(datos.correo)?.toLowerCase() ?? null,
    banco: R.BANCO_POR_DEFECTO,
    tipoCuenta: datos.tipoCuenta,
    numeroCuenta: datos.numeroCuenta.trim(),
    fechaIngreso: datos.fechaIngreso,
  };
}

// RN-22. Los listados nunca muestran la cuenta completa.
function vistaListado(t) {
  return { ...t, numero_cuenta: enmascararCuenta(t.numero_cuenta) };
}

function crearTrabajadoresService({ trabajadoresRepo, hoy = () => new Date() }) {
  async function obtener(actor, id) {
    const t = await trabajadoresRepo.buscarPorId(Number(id), actor.fincaId);
    if (!t) throw new ErrorNegocio('Trabajador no encontrado.', 404);
    return t;
  }

  function validar(datos) {
    const v = validarDatosTrabajador(datos, hoy());
    if (!v.valido) throw new ErrorNegocio('Revise los datos del trabajador.', 400, v.errores);
  }

  return {
    async resumen(actor) {
      exigirPermiso(actor, P.VER_TRABAJADORES);
      return trabajadoresRepo.resumen(actor.fincaId);
    },
    async buscarTrabajadores(actor, { texto, estado, pagina, tamano } = {}) {
      exigirPermiso(actor, P.VER_TRABAJADORES);
      const pag = paginar(pagina, tamano);
      const busqueda = typeof texto === 'string' ? texto.trim().replace(/[\\%_]/g, '\\$&') : '';
      const estadoValido = ['activos', 'inactivos'].includes(estado) ? estado : 'todos';
      const r = await trabajadoresRepo.buscar(actor.fincaId, { texto: busqueda, estado: estadoValido, ...pag });
      return {
        trabajadores: r.filas.map(vistaListado),
        total: r.total,
        pagina: pag.pagina,
        paginas: Math.max(1, Math.ceil(r.total / pag.tamano)),
      };
    },

    async obtenerTrabajador(actor, id) {
      exigirPermiso(actor, P.GESTIONAR_TRABAJADORES);
      return obtener(actor, id);
    },

    async registrarTrabajador(actor, datos = {}) {
      exigirPermiso(actor, P.GESTIONAR_TRABAJADORES);
      validar(datos);
      const t = prepararTrabajador(datos);
      // RN-10. Cédula única por finca.
      if (await trabajadoresRepo.existeCedula(actor.fincaId, t.cedula)) {
        throw new ErrorNegocio('Ya hay un trabajador con esa cédula en la finca.', 409, { cedula: 'Cédula ya registrada.' });
      }
      return trabajadoresRepo.crear(actor.fincaId, t);
    },

    async actualizarTrabajador(actor, id, datos = {}) {
      exigirPermiso(actor, P.GESTIONAR_TRABAJADORES);
      const actual = await obtener(actor, id);
      validar(datos);
      const t = prepararTrabajador(datos);
      // RN-09. El ingreso no puede quedar después de una salida registrada.
      if (actual.fecha_salida && t.fechaIngreso > actual.fecha_salida) {
        throw new ErrorNegocio('La fecha de ingreso no puede ser posterior a la de salida.', 400, {
          fechaIngreso: 'Posterior a la fecha de salida.',
        });
      }
      if (await trabajadoresRepo.existeCedula(actor.fincaId, t.cedula, actual.id)) {
        throw new ErrorNegocio('Ya hay un trabajador con esa cédula en la finca.', 409, { cedula: 'Cédula ya registrada.' });
      }
      await trabajadoresRepo.actualizar(actual.id, actor.fincaId, t);
    },

    async darDeBajaTrabajador(actor, id, fechaSalida) {
      exigirPermiso(actor, P.GESTIONAR_TRABAJADORES);
      const t = await obtener(actor, id);
      if (!t.activo) throw new ErrorNegocio('El trabajador ya está dado de baja.', 409);
      const v = validarFechaSalida(fechaSalida, t.fecha_ingreso, hoy());
      if (!v.valido) throw new ErrorNegocio(v.mensaje, 400, { fechaSalida: v.mensaje });
      await trabajadoresRepo.darDeBaja(t.id, actor.fincaId, fechaSalida);
    },
  };
}

module.exports = { crearTrabajadoresService, prepararTrabajador };
