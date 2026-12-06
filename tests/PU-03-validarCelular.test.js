const { validarCelular } = require('../src/domain/validaciones');

describe('PU-03 validarCelular()', () => {
  test('PU-03-CP-01 Celular válido', () => {
    expect(validarCelular("0991234567")).toEqual({ valido: true, mensaje: null });
  });

  test('PU-03-CP-02 Prefijo distinto de 09', () => {
    expect(validarCelular("0891234567")).toEqual({ valido: false, mensaje: "El celular debe tener 10 dígitos y empezar con 09." });
  });

  test('PU-03-CP-03 Un dígito menos', () => {
    expect(validarCelular("099123456")).toEqual({ valido: false, mensaje: "El celular debe tener 10 dígitos y empezar con 09." });
  });
});
