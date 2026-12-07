const { ErrorNegocio } = require('../utils/errores');
const S = require('../domain/seguridad');
const { validarContrasena } = require('../domain/validaciones');

const CREDENCIALES_INVALIDAS = 'Correo o contraseña incorrectos.';

function perfilPublico(u) {
  return { id: u.id, fincaId: u.finca_id, nombres: u.nombres, correo: u.correo, rol: u.rol, permisos: u.permisos, tieneFoto: Boolean(u.tiene_foto) };
}

// Las dependencias se inyectan para poder probar el servicio con dobles de prueba.
function crearAuthService({ usuariosRepo, ahora = () => new Date() }) {
  return {
    async iniciarSesion(correo, contrasena) {
      const correoNorm = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
      if (!correoNorm || typeof contrasena !== 'string' || !contrasena) {
        throw new ErrorNegocio('Ingrese su correo y su contraseña.', 400);
      }
      const u = await usuariosRepo.buscarPorCorreo(correoNorm);
      if (!u) throw new ErrorNegocio(CREDENCIALES_INVALIDAS, 401);
      if (!u.activo) throw new ErrorNegocio('La cuenta está desactivada. Pida ayuda al administrador.', 403);
      // RN-12. Cuenta bloqueada por intentos fallidos.
      if (S.estaBloqueado(u, ahora())) {
        throw new ErrorNegocio('La cuenta está bloqueada por intentos fallidos. Intente más tarde.', 423);
      }
      const correcta = await S.verificarContrasena(contrasena, u.contrasena_hash);
      if (!correcta) {
        const fallo = S.registrarFallo(u.intentos_fallidos, ahora());
        await usuariosRepo.actualizarIntentos(u.id, fallo.intentos, fallo.bloqueadoHasta);
        throw new ErrorNegocio(CREDENCIALES_INVALIDAS, 401);
      }
      await usuariosRepo.actualizarIntentos(u.id, 0, null);
      const { token, tokenHash } = S.generarToken();
      await usuariosRepo.crearSesion(tokenHash, u.id, S.calcularExpiracion(ahora()));
      return { token, usuario: perfilPublico(u) };
    },

    async validarSesion(token) {
      if (typeof token !== 'string' || !token) return null;
      const tokenHash = S.hashToken(token);
      const s = await usuariosRepo.buscarSesion(tokenHash);
      if (!s || !s.activo) return null;
      if (!S.sesionVigente(s.expira_en, ahora())) {
        await usuariosRepo.eliminarSesion(tokenHash);
        return null;
      }
      return perfilPublico(s);
    },

    async cerrarSesion(token) {
      if (typeof token === 'string' && token) await usuariosRepo.eliminarSesion(S.hashToken(token));
    },

    async cambiarContrasena(actor, actual, nueva) {
      const u = await usuariosRepo.buscarPorId(actor.id, actor.fincaId);
      if (!u) throw new ErrorNegocio('Usuario no encontrado.', 404);
      if (!(await S.verificarContrasena(actual, u.contrasena_hash))) {
        throw new ErrorNegocio('La contraseña actual no es correcta.', 400, { actual: 'No coincide.' });
      }
      const v = validarContrasena(nueva);
      if (!v.valido) throw new ErrorNegocio(v.mensaje, 400, { nueva: v.mensaje });
      // RN-11. La nueva contraseña debe ser distinta.
      if (actual === nueva) {
        throw new ErrorNegocio('La nueva contraseña debe ser distinta de la actual.', 400, { nueva: 'Es igual a la actual.' });
      }
      await usuariosRepo.actualizarContrasena(u.id, await S.hashContrasena(nueva));
      await usuariosRepo.eliminarSesionesDeUsuario(u.id);
    },
  };
}

module.exports = { crearAuthService, perfilPublico };
