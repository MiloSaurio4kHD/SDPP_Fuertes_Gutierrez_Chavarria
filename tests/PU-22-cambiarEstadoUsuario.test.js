const { crearUsuariosService } = require('../src/services/usuariosService');

const ADMIN = { id: 1, fincaId: 1, permisos: ['usuarios.gestionar'] };

describe('PU-22 cambiarEstadoUsuario()', () => {
  let usuariosRepo;
  let servicio;
  let otroAdmin;

  beforeEach(() => {
    otroAdmin = { id: 2, activo: true, permisos: ['usuarios.gestionar'] };
    usuariosRepo = {
      buscarPorId: jest.fn().mockResolvedValue(otroAdmin),
      contarActivosConPermiso: jest.fn().mockResolvedValue(2),
      eliminarSesionesDeUsuario: jest.fn().mockResolvedValue(undefined),
      actualizarEstado: jest.fn().mockResolvedValue(undefined),
    };
    servicio = crearUsuariosService({ usuariosRepo });
  });

  test('PU-22-CP-01 Desactivar a un administrador habiendo otro activo', async () => {
    await expect(servicio.cambiarEstadoUsuario(ADMIN, 2, false)).resolves.toBeUndefined();

    expect(usuariosRepo.buscarPorId).toHaveBeenCalledWith(2, 1);
    expect(usuariosRepo.contarActivosConPermiso).toHaveBeenCalledWith(1, 'usuarios.gestionar');
    expect(usuariosRepo.eliminarSesionesDeUsuario).toHaveBeenCalledWith(2);
    expect(usuariosRepo.actualizarEstado).toHaveBeenCalledWith(2, false);
  });

  test('PU-22-CP-02 Desactivar al último administrador activo', async () => {
    usuariosRepo.contarActivosConPermiso.mockResolvedValue(1);

    await expect(servicio.cambiarEstadoUsuario(ADMIN, 2, false)).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 409,
      message: 'La finca debe conservar al menos un administrador activo.',
    });
    expect(usuariosRepo.eliminarSesionesDeUsuario).not.toHaveBeenCalled();
    expect(usuariosRepo.actualizarEstado).not.toHaveBeenCalled();
  });

  test('PU-22-CP-03 Desactivar la propia cuenta', async () => {
    await expect(servicio.cambiarEstadoUsuario(ADMIN, 1, false)).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 400,
      message: 'No puede desactivar su propia cuenta.',
    });
    expect(usuariosRepo.buscarPorId).not.toHaveBeenCalled();
    expect(usuariosRepo.actualizarEstado).not.toHaveBeenCalled();
  });

  test('PU-22-CP-04 Reactivar un usuario inactivo', async () => {
    usuariosRepo.buscarPorId.mockResolvedValue({ ...otroAdmin, activo: false });

    await expect(servicio.cambiarEstadoUsuario(ADMIN, 2, true)).resolves.toBeUndefined();

    expect(usuariosRepo.actualizarEstado).toHaveBeenCalledWith(2, true);
    expect(usuariosRepo.eliminarSesionesDeUsuario).not.toHaveBeenCalled();
  });
});