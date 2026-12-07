const R = require('../config/reglas');
const { ErrorNegocio } = require('../utils/errores');
const { validarDatosEmpresa, leerImagen } = require('../domain/validaciones');
const { exigirPermiso } = require('./permisos');

// RN-19. La configuración la edita quien administra usuarios; cualquier usuario con sesión la puede leer.
const ADMIN = R.PERMISOS.GESTIONAR_USUARIOS;
const textoONull = (v) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

function crearEmpresaService({ empresaRepo }) {
  return {
    async obtener(actor) {
      const e = await empresaRepo.obtener(actor.fincaId);
      if (!e) throw new ErrorNegocio('Empresa no encontrada.', 404);
      return {
        nombre: e.nombre, ruc: e.ruc, direccion: e.direccion, telefono: e.telefono,
        correo: e.correo, iva: e.iva, tieneLogo: e.tiene_logo,
      };
    },

    async actualizar(actor, datos = {}) {
      exigirPermiso(actor, ADMIN);
      const v = validarDatosEmpresa(datos);
      if (!v.valido) throw new ErrorNegocio('Revise los datos de la empresa.', 400, v.errores);
      const nombre = datos.nombre.trim().replace(/\s+/g, ' ');
      if (await empresaRepo.existeNombre(actor.fincaId, nombre)) {
        throw new ErrorNegocio('Ya existe otra empresa con ese nombre.', 409, { nombre: 'Nombre ya registrado.' });
      }
      await empresaRepo.actualizar(actor.fincaId, {
        nombre,
        ruc: textoONull(datos.ruc),
        direccion: textoONull(datos.direccion),
        telefono: textoONull(datos.telefono),
        correo: textoONull(datos.correo)?.toLowerCase() ?? null,
        iva: Number(datos.iva),
      });
    },

    // null quita el logo.
    async cambiarLogo(actor, imagen) {
      exigirPermiso(actor, ADMIN);
      if (imagen === null) return empresaRepo.actualizarLogo(actor.fincaId, null, null);
      const img = leerImagen(imagen);
      if (!img.valido) throw new ErrorNegocio(img.mensaje, 400);
      await empresaRepo.actualizarLogo(actor.fincaId, img.tipo, img.datos);
    },

    async obtenerLogo(actor) {
      const logo = await empresaRepo.obtenerLogo(actor.fincaId);
      if (!logo) throw new ErrorNegocio('La empresa no tiene logo.', 404);
      return logo;
    },
  };
}

module.exports = { crearEmpresaService };
