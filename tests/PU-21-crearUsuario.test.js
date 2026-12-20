const { crearUsuariosService } = require('../src/services/usuariosService');
const { U } = require('./datos-compartidos');

const ADMIN = { id: 1, fincaId: 1, permisos: ['usuarios.gestionar'] };

describe('PU-21 crearUsuario()', () => {
  let usuariosRepo;
  let servicio;

  beforeEach(() => {
    usuariosRepo = {
      buscarPorCorreo: jest.fn().mockResolvedValue(null),
      buscarRol: jest.fn().mockResolvedValue({ id: 1 }),
      crear: jest.fn().mockResolvedValue(7),
    };
    servicio = crearUsuariosService({ usuariosRepo });
  });

  test('PU-21-CP-01 Usuario válido con correo normalizado', async () => {
    const datos = { ...U, correo: 'ANA@Finca.TEST' };

    await expect(servicio.crearUsuario(ADMIN, datos)).resolves.toBe(7);

    expect(usuariosRepo.buscarPorCorreo).toHaveBeenCalledWith('ana@finca.test');
    expect(usuariosRepo.crear).toHaveBeenCalledTimes(1);
    expect(usuariosRepo.crear).toHaveBeenCalledWith({
      fincaId: 1,
      rolId: 1,
      nombres: 'Ana Peña',
      correo: 'ana@finca.test',
      contrasenaHash: expect.stringMatching(/^\$2[aby]\$/),
    });
    expect(usuariosRepo.crear.mock.calls[0][0].contrasenaHash).not.toBe(U.contrasena);
  });

  test('PU-21-CP-02 Correo ya registrado', async () => {
    usuariosRepo.buscarPorCorreo.mockResolvedValue({ id: 5 });

    await expect(servicio.crearUsuario(ADMIN, U)).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 409,
      campos: { correo: 'Correo ya registrado.' },
    });
    expect(usuariosRepo.buscarRol).not.toHaveBeenCalled();
    expect(usuariosRepo.crear).not.toHaveBeenCalled();
  });

  test('PU-21-CP-03 Rol inexistente', async () => {
    usuariosRepo.buscarRol.mockResolvedValue(null);

    await expect(servicio.crearUsuario(ADMIN, { ...U, rolId: 99 })).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 400,
      campos: { rolId: 'Rol no válido.' },
    });
    expect(usuariosRepo.buscarRol).toHaveBeenCalledWith(99);
    expect(usuariosRepo.crear).not.toHaveBeenCalled();
  });

  test('PU-21-CP-04 Actor sin permiso', async () => {
    const actor = { id: 2, fincaId: 1, permisos: ['perfil.ver'] };

    await expect(servicio.crearUsuario(actor, U)).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 403,
    });
    expect(usuariosRepo.buscarPorCorreo).not.toHaveBeenCalled();
    expect(usuariosRepo.crear).not.toHaveBeenCalled();
  });
});