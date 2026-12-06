const { validarCorreo } = require('../src/domain/validaciones');

describe('PU-02 validarCorreo()', () => {
  test('PU-02-CP-01 Correo válido', () => {
    expect(validarCorreo("ana@finca.test")).toEqual({ valido: true, mensaje: null });
  });

  test('PU-02-CP-02 Correo sin dominio completo', () => {
    expect(validarCorreo("ana@finca")).toEqual({ valido: false, mensaje: "El correo no tiene un formato válido." });
  });

  test('PU-02-CP-03 Longitud máxima', () => {
    expect(validarCorreo("a".repeat(249) + "@b.co")).toEqual({ valido: true, mensaje: null });
  });
});
