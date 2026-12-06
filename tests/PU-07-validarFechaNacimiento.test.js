const { validarFechaNacimiento } = require('../src/domain/validaciones');
const { HOY } = require('./datos-compartidos');

describe('PU-07 validarFechaNacimiento()', () => {
  test('PU-07-CP-01 Persona de 26 años', () => {
    expect(validarFechaNacimiento("2000-06-15", HOY)).toEqual({ valido: true, mensaje: null });
  });

  test('PU-07-CP-02 Falta un día para cumplir 18', () => {
    expect(validarFechaNacimiento("2008-12-05", HOY)).toEqual({ valido: false, mensaje: "La persona debe tener al menos 18 años." });
  });

  test('PU-07-CP-03 Cumple 18 hoy', () => {
    expect(validarFechaNacimiento("2008-12-04", HOY)).toEqual({ valido: true, mensaje: null });
  });
});
