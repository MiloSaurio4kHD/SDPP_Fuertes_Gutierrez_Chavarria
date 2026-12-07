const R = require('../config/reglas');
const { ErrorNegocio } = require('../utils/errores');
const { hashContrasena, tienePermiso } = require('../domain/seguridad');
const { validarDatosUsuario, leerImagen, validarTema, validarModo } = require('../domain/validaciones');
const { normalizarNombre } = require('../domain/utilidades');
const { exigirPermiso } = require('./permisos');

const ADMIN = R.PERMISOS.GESTIONAR_USUARIOS;

function crearUsuariosService({ usuariosRepo }) {
  // RN-23. Impide que la finca se quede sin ningún usuario activo capaz de gestionar usuarios.
  async function protegerUltimoAdministrador(actor, usuario) {
    if (!usuario.activo || !tienePermiso(usuario.permisos, ADMIN)) return;
    const total = await usuariosRepo.contarActivosConPermiso(actor.fincaId, ADMIN);
    if (total <= 1) throw new ErrorNegocio('La finca debe conservar al menos un administrador activo.', 409);
  }

  async function obtener(actor, id) {
    const u = await usuariosRepo.buscarPorId(Number(id), actor.fincaId);
    if (!u) throw new ErrorNegocio('Usuario no encontrado.', 404);
    return u;
  }

  return {
    async listarUsuarios(actor) {
      exigirPermiso(actor, ADMIN);
      return usuariosRepo.listar(actor.fincaId);
    },

    async listarRoles(actor) {
      exigirPermiso(actor, ADMIN);
      return usuariosRepo.listarRoles();
    },

    async crearUsuario(actor, datos = {}) {
      exigirPermiso(actor, ADMIN);
      const v = validarDatosUsuario(datos);
      if (!v.valido) throw new ErrorNegocio('Revise los datos del usuario.', 400, v.errores);
      const correo = datos.correo.trim().toLowerCase();
      if (await usuariosRepo.buscarPorCorreo(correo)) {
        throw new ErrorNegocio('Ya existe un usuario con ese correo.', 409, { correo: 'Correo ya registrado.' });
      }
      const rol = await usuariosRepo.buscarRol(Number(datos.rolId));
      if (!rol) throw new ErrorNegocio('El rol seleccionado no existe.', 400, { rolId: 'Rol no válido.' });
      return usuariosRepo.crear({
        fincaId: actor.fincaId,
        rolId: rol.id,
        nombres: normalizarNombre(datos.nombres),
        correo,
        contrasenaHash: await hashContrasena(datos.contrasena),
      });
    },

    async cambiarEstadoUsuario(actor, id, activo) {
      exigirPermiso(actor, ADMIN);
      if (typeof activo !== 'boolean') throw new ErrorNegocio('Indique si el usuario queda activo o no.', 400);
      if (Number(id) === actor.id && !activo) {
        throw new ErrorNegocio('No puede desactivar su propia cuenta.', 400);
      }
      const u = await obtener(actor, id);
      if (u.activo === activo) return;
      if (!activo) {
        await protegerUltimoAdministrador(actor, u);
        await usuariosRepo.eliminarSesionesDeUsuario(u.id);
      }
      await usuariosRepo.actualizarEstado(u.id, activo);
    },

    // Cada usuario cambia su propia foto; null la quita.
    async cambiarFoto(actor, imagen) {
      if (imagen === null) return usuariosRepo.actualizarFoto(actor.id, null, null);
      const img = leerImagen(imagen);
      if (!img.valido) throw new ErrorNegocio(img.mensaje, 400);
      await usuariosRepo.actualizarFoto(actor.id, img.tipo, img.datos);
    },

    // Cada usuario guarda sus propios colores; null vuelve al tema por defecto.
    async cambiarTema(actor, tema) {
      const v = validarTema(tema);
      if (!v.valido) throw new ErrorNegocio(v.mensaje, 400);
      const limpio = tema && Object.fromEntries(Object.entries(tema).map(([k, c]) => [k, c.toLowerCase()]));
      await usuariosRepo.actualizarTema(actor.id, limpio);
    },

    async obtenerTema(actor) {
      return usuariosRepo.obtenerTema(actor.id);
    },

    // Cada usuario elige su modo claro u oscuro; null vuelve a seguir al sistema operativo.
    async cambiarModo(actor, modo) {
      const v = validarModo(modo);
      if (!v.valido) throw new ErrorNegocio(v.mensaje, 400);
      await usuariosRepo.actualizarModo(actor.id, modo);
    },

    async obtenerModo(actor) {
      return usuariosRepo.obtenerModo(actor.id);
    },

    async obtenerFoto(actor, id) {
      const foto = await usuariosRepo.obtenerFoto(Number(id), actor.fincaId);
      if (!foto) throw new ErrorNegocio('El usuario no tiene foto.', 404);
      return foto;
    },

    async asignarRol(actor, id, rolId) {
      exigirPermiso(actor, ADMIN);
      const u = await obtener(actor, id);
      const rol = await usuariosRepo.buscarRol(Number(rolId));
      if (!rol) throw new ErrorNegocio('El rol seleccionado no existe.', 400);
      if (rol.id === u.rol_id) return;
      if (!tienePermiso(rol.permisos, ADMIN)) await protegerUltimoAdministrador(actor, u);
      await usuariosRepo.actualizarRol(u.id, rol.id);
      await usuariosRepo.eliminarSesionesDeUsuario(u.id);
    },
  };
}

module.exports = { crearUsuariosService };
