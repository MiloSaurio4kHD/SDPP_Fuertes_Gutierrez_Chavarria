const { ErrorNegocio } = require('../utils/errores');
const { tienePermiso } = require('../domain/seguridad');

// RN-14. Cada acción de un service empieza exigiendo su permiso.
function exigirPermiso(actor, permiso) {
  if (!actor || !tienePermiso(actor.permisos, permiso)) {
    throw new ErrorNegocio('No tiene permiso para realizar esta acción.', 403);
  }
}

module.exports = { exigirPermiso };
