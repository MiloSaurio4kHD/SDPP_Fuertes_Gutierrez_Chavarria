const { validarCedula } = require('../src/domain/validaciones');

describe('PU-01 validarCedula()', () => {
  test('PU-01-CP-01 Cédula válida', () => {
    expect(validarCedula("0903686962")).toEqual({ valido: true, mensaje: null });
  });

  test('PU-01-CP-02 Verificador incorrecto', () => {
    expect(validarCedula("0903686963")).toEqual({ valido: false, mensaje: "El dígito verificador de la cédula no es correcto." });
  });

  test('PU-01-CP-03 Provincia exterior', () => {
    expect(validarCedula("3001234560")).toEqual({ valido: true, mensaje: null });
  });

  test('PU-01-CP-04 Longitud de nueve dígitos', () => {
    expect(validarCedula("090368696")).toEqual({ valido: false, mensaje: "La cédula debe tener 10 dígitos numéricos." });
  });
});
