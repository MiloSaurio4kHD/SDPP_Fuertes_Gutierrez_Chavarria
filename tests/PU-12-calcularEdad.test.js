const { calcularEdad } = require('../src/domain/utilidades');
const { HOY } = require('./datos-compartidos');

describe('PU-12 calcularEdad()', () => {
  test('PU-12-CP-01 Aniversario ya cumplido', () => {
    expect(calcularEdad("2000-06-15", HOY)).toEqual(26);
  });

  test('PU-12-CP-02 Fecha de nacimiento imposible', () => {
    expect(calcularEdad("2000-02-30", HOY)).toEqual(null);
  });

  test('PU-12-CP-03 Cumpleaños al día siguiente', () => {
    expect(calcularEdad("2008-12-05", HOY)).toEqual(17);
  });
});
