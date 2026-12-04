const { leerCookie } = require('../domain/utilidades');
const { tienePermiso } = require('../domain/seguridad');

const COOKIE = 'sid';

function requiereSesion(authService) {
  return async (req, res, next) => {
    const token = leerCookie(req.headers.cookie, COOKIE);
    const usuario = await authService.validarSesion(token);
    if (!usuario) return res.status(401).json({ mensaje: 'Su sesión terminó. Vuelva a ingresar.' });
    req.usuario = usuario;
    req.token = token;
    next();
  };
}

function requierePermiso(permiso) {
  return (req, res, next) => {
    if (!tienePermiso(req.usuario?.permisos, permiso)) {
      return res.status(403).json({ mensaje: 'No tiene permiso para realizar esta acción.' });
    }
    next();
  };
}

module.exports = { COOKIE, requiereSesion, requierePermiso };
