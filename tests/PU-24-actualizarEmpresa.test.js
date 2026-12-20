const { crearEmpresaService } = require('../src/services/empresaService');

const ADMIN = { id: 1, fincaId: 1, permisos: ['usuarios.gestionar'] };
const DATOS = { nombre: 'Finca Los Sauces', ruc: '1790012345001', iva: 15 };

describe('PU-24 actualizarEmpresa()', () => {
  let empresaRepo;
  let servicio;

  beforeEach(() => {
    empresaRepo = {
      existeNombre: jest.fn().mockResolvedValue(false),
      actualizar: jest.fn().mockResolvedValue(undefined),
    };
    servicio = crearEmpresaService({ empresaRepo });
  });

  test('PU-24-CP-01 Datos válidos con nombre normalizado', async () => {
    const datos = { ...DATOS, nombre: '  Finca   Los  Sauces ' };

    await expect(servicio.actualizar(ADMIN, datos)).resolves.toBeUndefined();

    expect(empresaRepo.existeNombre).toHaveBeenCalledWith(1, 'Finca Los Sauces');
    expect(empresaRepo.actualizar).toHaveBeenCalledTimes(1);
    expect(empresaRepo.actualizar).toHaveBeenCalledWith(1, {
      nombre: 'Finca Los Sauces',
      ruc: '1790012345001',
      direccion: null,
      telefono: null,
      correo: null,
      iva: 15,
    });
  });

  test('PU-24-CP-02 Nombre de empresa repetido', async () => {
    empresaRepo.existeNombre.mockResolvedValue(true);

    await expect(servicio.actualizar(ADMIN, DATOS)).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 409,
      campos: { nombre: 'Nombre ya registrado.' },
    });
    expect(empresaRepo.actualizar).not.toHaveBeenCalled();
  });

  test('PU-24-CP-03 RUC inválido', async () => {
    await expect(servicio.actualizar(ADMIN, { ...DATOS, ruc: '179001234001' })).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 400,
      campos: { ruc: 'El RUC debe tener 13 dígitos y terminar en 001.' },
    });
    expect(empresaRepo.existeNombre).not.toHaveBeenCalled();
    expect(empresaRepo.actualizar).not.toHaveBeenCalled();
  });

  test('PU-24-CP-04 Actor sin permiso', async () => {
    const actor = { id: 2, fincaId: 1, permisos: ['perfil.ver'] };

    await expect(servicio.actualizar(actor, DATOS)).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 403,
    });
    expect(empresaRepo.existeNombre).not.toHaveBeenCalled();
    expect(empresaRepo.actualizar).not.toHaveBeenCalled();
  });
});