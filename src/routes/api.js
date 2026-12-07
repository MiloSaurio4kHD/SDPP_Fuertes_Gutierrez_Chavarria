const express = require('express');
const R = require('../config/reglas');
const { COOKIE, requiereSesion, requierePermiso } = require('../middleware/auth');
const { perfilPublico } = require('../services/authService');

const P = R.PERMISOS;

function crearRutasApi({ authService, usuariosService, trabajadoresService, empresaService }) {
  const api = express.Router();
  const sesion = requiereSesion(authService);

  // Autenticación
  api.post('/auth/login', async (req, res) => {
    const { token, usuario } = await authService.iniciarSesion(req.body?.correo, req.body?.contrasena);
    res.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      maxAge: R.SESION_HORAS * 60 * 60 * 1000,
    });
    res.json({ usuario });
  });
  api.post('/auth/logout', sesion, async (req, res) => {
    await authService.cerrarSesion(req.token);
    res.clearCookie(COOKIE);
    res.status(204).end();
  });
  api.get('/auth/yo', sesion, (req, res) => res.json({ usuario: req.usuario }));
  api.post('/auth/contrasena', sesion, async (req, res) => {
    await authService.cambiarContrasena(req.usuario, req.body?.actual, req.body?.nueva);
    res.clearCookie(COOKIE);
    res.status(204).end();
  });

  // Usuarios y roles
  const admin = [sesion, requierePermiso(P.GESTIONAR_USUARIOS)];
  api.get('/roles', admin, async (req, res) => res.json(await usuariosService.listarRoles(req.usuario)));
  api.get('/usuarios', admin, async (req, res) => {
    const usuarios = await usuariosService.listarUsuarios(req.usuario);
    res.json(usuarios.map((u) => ({ ...perfilPublico(u), activo: u.activo, bloqueadoHasta: u.bloqueado_hasta })));
  });
  api.post('/usuarios', admin, async (req, res) => {
    const id = await usuariosService.crearUsuario(req.usuario, req.body);
    res.status(201).json({ id });
  });
  api.patch('/usuarios/:id/estado', admin, async (req, res) => {
    await usuariosService.cambiarEstadoUsuario(req.usuario, req.params.id, req.body?.activo);
    res.status(204).end();
  });
  api.patch('/usuarios/:id/rol', admin, async (req, res) => {
    await usuariosService.asignarRol(req.usuario, req.params.id, req.body?.rolId);
    res.status(204).end();
  });

  // Fotos de perfil: cada usuario cambia la suya; se ven dentro de la misma empresa.
  const enviarImagen = (res, img) => {
    res.set('Cache-Control', 'private, no-cache');
    res.type(img.tipo).send(img.datos);
  };
  api.put('/perfil/foto', sesion, async (req, res) => {
    await usuariosService.cambiarFoto(req.usuario, req.body?.imagen ?? null);
    res.status(204).end();
  });
  api.get('/perfil/tema', sesion, async (req, res) => {
    res.json({ tema: await usuariosService.obtenerTema(req.usuario) });
  });
  api.put('/perfil/tema', sesion, async (req, res) => {
    await usuariosService.cambiarTema(req.usuario, req.body?.tema ?? null);
    res.status(204).end();
  });
  api.get('/perfil/modo', sesion, async (req, res) => {
    res.json({ modo: await usuariosService.obtenerModo(req.usuario) });
  });
  api.put('/perfil/modo', sesion, async (req, res) => {
    await usuariosService.cambiarModo(req.usuario, req.body?.modo ?? null);
    res.status(204).end();
  });
  api.get('/usuarios/:id/foto', sesion, async (req, res) => {
    enviarImagen(res, await usuariosService.obtenerFoto(req.usuario, req.params.id));
  });

  // Configuración de la empresa
  api.get('/configuracion', sesion, async (req, res) => res.json(await empresaService.obtener(req.usuario)));
  api.put('/configuracion', admin, async (req, res) => {
    await empresaService.actualizar(req.usuario, req.body);
    res.status(204).end();
  });
  api.get('/configuracion/logo', sesion, async (req, res) => {
    enviarImagen(res, await empresaService.obtenerLogo(req.usuario));
  });
  api.put('/configuracion/logo', admin, async (req, res) => {
    await empresaService.cambiarLogo(req.usuario, req.body?.imagen ?? null);
    res.status(204).end();
  });

  // Trabajadores
  api.get('/resumen', sesion, requierePermiso(P.VER_TRABAJADORES), async (req, res) => {
    res.json(await trabajadoresService.resumen(req.usuario));
  });
  api.get('/trabajadores', sesion, requierePermiso(P.VER_TRABAJADORES), async (req, res) => {
    res.json(await trabajadoresService.buscarTrabajadores(req.usuario, req.query));
  });
  const gestion = [sesion, requierePermiso(P.GESTIONAR_TRABAJADORES)];
  api.get('/trabajadores/:id', gestion, async (req, res) => {
    res.json(await trabajadoresService.obtenerTrabajador(req.usuario, req.params.id));
  });
  api.post('/trabajadores', gestion, async (req, res) => {
    const id = await trabajadoresService.registrarTrabajador(req.usuario, req.body);
    res.status(201).json({ id });
  });
  api.put('/trabajadores/:id', gestion, async (req, res) => {
    await trabajadoresService.actualizarTrabajador(req.usuario, req.params.id, req.body);
    res.status(204).end();
  });
  api.patch('/trabajadores/:id/baja', gestion, async (req, res) => {
    await trabajadoresService.darDeBajaTrabajador(req.usuario, req.params.id, req.body?.fechaSalida);
    res.status(204).end();
  });

  return api;
}

module.exports = { crearRutasApi };
