const crypto = require('node:crypto');
const bcrypt = require('bcrypt');
const { crearAuthService } = require('../src/services/authService');
const { HOY } = require('./datos-compartidos');

describe('PU-19 iniciarSesion()', () => {
  let HASH;
  let usuariosRepo;
  let servicio;
  let cuentaBase;

  beforeAll(async () => {
    HASH = await bcrypt.hash('Finca2026', 10);
  });

  beforeEach(() => {
    cuentaBase = {
      id: 1,
      finca_id: 1,
      nombres: 'Ana Peña',
      correo: 'ana@finca.test',
      rol: 'Admin',
      permisos: ['perfil.ver'],
      activo: true,
      contrasena_hash: HASH,
      intentos_fallidos: 4,
      bloqueado_hasta: null,
    };
    usuariosRepo = {
      buscarPorCorreo: jest.fn().mockResolvedValue(cuentaBase),
      actualizarIntentos: jest.fn().mockResolvedValue(undefined),
      crearSesion: jest.fn().mockResolvedValue(undefined),
    };
    servicio = crearAuthService({ usuariosRepo, ahora: () => HOY });
  });

  test('PU-19-CP-01 Acceso correcto con correo normalizado', async () => {
    const r = await servicio.iniciarSesion('  ANA@FINCA.TEST  ', 'Finca2026');

    expect(usuariosRepo.buscarPorCorreo).toHaveBeenCalledWith('ana@finca.test');
    expect(usuariosRepo.actualizarIntentos).toHaveBeenCalledWith(1, 0, null);
    expect(r.token).toMatch(/^[0-9a-f]{64}$/);
    expect(r.usuario).toEqual({
      id: 1,
      fincaId: 1,
      nombres: 'Ana Peña',
      correo: 'ana@finca.test',
      rol: 'Admin',
      permisos: ['perfil.ver'],
      tieneFoto: false,
    });
    const hashEsperado = crypto.createHash('sha256').update(r.token).digest('hex');
    expect(usuariosRepo.crearSesion).toHaveBeenCalledTimes(1);
    expect(usuariosRepo.crearSesion).toHaveBeenCalledWith(
      hashEsperado,
      1,
      new Date(HOY.getTime() + 8 * 60 * 60 * 1000),
    );
  });

  test('PU-19-CP-02 Correo inexistente', async () => {
    usuariosRepo.buscarPorCorreo.mockResolvedValue(null);

    await expect(servicio.iniciarSesion('nadie@finca.test', 'Finca2026')).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 401,
      message: 'Correo o contraseña incorrectos.',
    });
    expect(usuariosRepo.actualizarIntentos).not.toHaveBeenCalled();
    expect(usuariosRepo.crearSesion).not.toHaveBeenCalled();
  });

  test('PU-19-CP-03 Quinto fallo con contraseña incorrecta', async () => {
    await expect(servicio.iniciarSesion('ana@finca.test', 'Finca2027')).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 401,
      message: 'Correo o contraseña incorrectos.',
    });
    expect(usuariosRepo.actualizarIntentos).toHaveBeenCalledWith(
      1,
      0,
      new Date(HOY.getTime() + 15 * 60 * 1000),
    );
    expect(usuariosRepo.crearSesion).not.toHaveBeenCalled();
  });
});
