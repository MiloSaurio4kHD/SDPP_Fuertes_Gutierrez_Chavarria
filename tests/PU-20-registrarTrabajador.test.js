const { crearTrabajadoresService } = require('../src/services/trabajadoresService');
const { HOY, T, A } = require('./datos-compartidos');

describe('PU-20 registrarTrabajador()', () => {
  let trabajadoresRepo;
  let servicio;

  beforeEach(() => {
    trabajadoresRepo = {
      existeCedula: jest.fn().mockResolvedValue(false),
      crear: jest.fn().mockResolvedValue(10),
    };
    servicio = crearTrabajadoresService({ trabajadoresRepo, hoy: () => HOY });
  });

  test('PU-20-CP-01 Alta de trabajador válido', async () => {
    await expect(servicio.registrarTrabajador(A, T)).resolves.toBe(10);

    expect(trabajadoresRepo.existeCedula).toHaveBeenCalledWith(1, '0903686962');
    expect(trabajadoresRepo.crear).toHaveBeenCalledTimes(1);
    expect(trabajadoresRepo.crear).toHaveBeenCalledWith(1, { ...T, banco: 'Banco Pichincha' });
  });

  test('PU-20-CP-02 Cédula duplicada en la finca', async () => {
    trabajadoresRepo.existeCedula.mockResolvedValue(true);

    await expect(servicio.registrarTrabajador(A, T)).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 409,
      campos: { cedula: 'Cédula ya registrada.' },
    });
    expect(trabajadoresRepo.crear).not.toHaveBeenCalled();
  });

  test('PU-20-CP-03 Alta al cumplir exactamente 18', async () => {
    const datos = { ...T, fechaIngreso: '2018-06-15' };

    await expect(servicio.registrarTrabajador(A, datos)).resolves.toBe(10);

    expect(trabajadoresRepo.crear).toHaveBeenCalledTimes(1);
    expect(trabajadoresRepo.crear).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ fechaIngreso: '2018-06-15' }),
    );
  });

  test('PU-20-CP-04 Ingreso antes de los 18 y celular inválido', async () => {
    const datos = { ...T, fechaIngreso: '2018-06-14', celular: '0891234567' };

    await expect(servicio.registrarTrabajador(A, datos)).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 400,
      campos: {
        fechaIngreso: 'En la fecha de ingreso la persona debía tener al menos 18 años.',
        celular: 'El celular debe tener 10 dígitos y empezar con 09.',
      },
    });
    expect(trabajadoresRepo.existeCedula).not.toHaveBeenCalled();
    expect(trabajadoresRepo.crear).not.toHaveBeenCalled();
  });

  test('PU-20-CP-05 Actor sin permiso', async () => {
    await expect(servicio.registrarTrabajador({ ...A, permisos: [] }, T)).rejects.toMatchObject({
      name: 'ErrorNegocio',
      estado: 403,
    });
    expect(trabajadoresRepo.existeCedula).not.toHaveBeenCalled();
    expect(trabajadoresRepo.crear).not.toHaveBeenCalled();
  });
});
