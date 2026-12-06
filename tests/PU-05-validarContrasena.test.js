const { validarContrasena } = require('../src/domain/validaciones');

describe('PU-05 validarContrasena()', () => {
  test('PU-05-CP-01 Contraseña con los tres tipos de caracteres', () => {
    expect(validarContrasena("Finca2026")).toEqual({ valido: true, mensaje: null });
  });

  test('PU-05-CP-02 Contraseña sin mayúscula', () => {
    expect(validarContrasena("finca2026")).toEqual({ valido: false, mensaje: "La contraseña debe incluir una letra mayúscula." });
  });

  test('PU-05-CP-03 Longitud mínima', () => {
    expect(validarContrasena("Finca123")).toEqual({ valido: true, mensaje: null });
  });

  test('PU-05-CP-04 Ocho o más caracteres con exceso en UTF-8', () => {
    expect(validarContrasena("A1" + "á".repeat(36))).toEqual({ valido: false, mensaje: "La contraseña es demasiado larga." });
  });
});
