const { validarFechaIngreso } = require('../src/domain/validaciones');
const { HOY } = require('./datos-compartidos');

describe('PU-08 validarFechaIngreso()', () => {
  test('PU-08-CP-01 Ingreso anterior a hoy', () => {
    expect(validarFechaIngreso("2026-12-03", HOY)).toEqual({ valido: true, mensaje: null });
  });

  test('PU-08-CP-02 Ingreso mañana', () => {
    expect(validarFechaIngreso("2026-12-05", HOY)).toEqual({ valido: false, mensaje: "La fecha de ingreso no puede ser futura." });
  });

  test('PU-08-CP-03 Ingreso hoy', () => {
    expect(validarFechaIngreso("2026-12-04", HOY)).toEqual({ valido: true, mensaje: null });
  });
});
