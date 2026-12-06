const { validarNombre } = require('../src/domain/validaciones');

describe('PU-04 validarNombre()', () => {
  test('PU-04-CP-01 Nombre con tilde y ñ', () => {
    expect(validarNombre("María Peña")).toEqual({ valido: true, mensaje: null });
  });

  test('PU-04-CP-02 Nombre que contiene un número', () => {
    expect(validarNombre("Ana2", "los nombres")).toEqual({ valido: false, mensaje: "Use solo letras y espacios en los nombres." });
  });

  test('PU-04-CP-03 Longitud mínima', () => {
    expect(validarNombre("Li")).toEqual({ valido: true, mensaje: null });
  });
});
