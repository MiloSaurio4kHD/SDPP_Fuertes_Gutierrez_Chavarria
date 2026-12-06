const { normalizarNombre } = require('../src/domain/utilidades');

describe('PU-13 normalizarNombre()', () => {
  test('PU-13-CP-01 Nombre con espacios y mayúsculas mixtas', () => {
    expect(normalizarNombre("  maría   JOSÉ  ")).toEqual("María José");
  });

  test('PU-13-CP-02 Entrada numérica', () => {
    expect(normalizarNombre(123)).toEqual("");
  });

  test('PU-13-CP-03 Una sola letra', () => {
    expect(normalizarNombre("ñ")).toEqual("Ñ");
  });
});
