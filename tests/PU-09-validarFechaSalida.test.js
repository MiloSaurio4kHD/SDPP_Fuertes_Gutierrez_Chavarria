const { validarFechaSalida } = require('../src/domain/validaciones');
const { HOY } = require('./datos-compartidos');

describe('PU-09 validarFechaSalida()', () => {
  test('PU-09-CP-01 Salida posterior al ingreso', () => {
    expect(validarFechaSalida("2026-12-02", "2026-12-01", HOY)).toEqual({ valido: true, mensaje: null });
  });

  test('PU-09-CP-02 Salida anterior al ingreso', () => {
    expect(validarFechaSalida("2026-11-30", "2026-12-01", HOY)).toEqual({ valido: false, mensaje: "La fecha de salida no puede ser anterior a la de ingreso." });
  });

  test('PU-09-CP-03 Salida el día de ingreso', () => {
    expect(validarFechaSalida("2026-12-01", "2026-12-01", HOY)).toEqual({ valido: true, mensaje: null });
  });
});
