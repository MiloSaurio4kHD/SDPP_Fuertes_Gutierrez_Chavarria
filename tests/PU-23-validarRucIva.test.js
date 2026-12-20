const { validarRuc, validarIva } = require('../src/domain/validaciones');

describe('PU-23 validarRuc() y validarIva()', () => {
  test('PU-23-CP-01 RUC de 13 dígitos que termina en 001', () => {
    expect(validarRuc('1790012345001')).toEqual({ valido: true, mensaje: null });
  });

  test('PU-23-CP-02 RUC que no termina en 001', () => {
    expect(validarRuc('1790012345002')).toEqual({
      valido: false,
      mensaje: 'El RUC debe tener 13 dígitos y terminar en 001.',
    });
  });

  test('PU-23-CP-03 RUC de 12 dígitos', () => {
    expect(validarRuc('179001234001')).toEqual({
      valido: false,
      mensaje: 'El RUC debe tener 13 dígitos y terminar en 001.',
    });
  });

  test('PU-23-CP-04 RUC vacío es opcional', () => {
    expect(validarRuc('')).toEqual({ valido: true, mensaje: null });
  });

  test('PU-23-CP-05 IVA en el límite inferior (0)', () => {
    expect(validarIva(0)).toEqual({ valido: true, mensaje: null });
  });

  test('PU-23-CP-06 IVA en el límite superior (100)', () => {
    expect(validarIva(100)).toEqual({ valido: true, mensaje: null });
  });

  test('PU-23-CP-07 IVA apenas sobre el límite (100,01)', () => {
    expect(validarIva(100.01)).toEqual({
      valido: false,
      mensaje: 'El IVA debe estar entre 0 y 100 %.',
    });
  });

  test('PU-23-CP-08 IVA con tres decimales', () => {
    expect(validarIva(15.123)).toEqual({
      valido: false,
      mensaje: 'Use máximo dos decimales en el IVA.',
    });
  });
});