const { validarCuentaBancaria } = require('../src/domain/validaciones');

describe('PU-06 validarCuentaBancaria()', () => {
  test('PU-06-CP-01 Cuenta de ahorros válida', () => {
    expect(validarCuentaBancaria("2200123456", "AHORROS")).toEqual({ valido: true, mensaje: null });
  });

  test('PU-06-CP-02 Tipo de cuenta fuera del catálogo', () => {
    expect(validarCuentaBancaria("2200123456", "PLAZO")).toEqual({ valido: false, mensaje: "El tipo de cuenta debe ser AHORROS o CORRIENTE." });
  });

  test('PU-06-CP-03 Cuenta con nueve dígitos', () => {
    expect(validarCuentaBancaria("220012345", "AHORROS")).toEqual({ valido: false, mensaje: "El número de cuenta debe tener 10 dígitos." });
  });
});
