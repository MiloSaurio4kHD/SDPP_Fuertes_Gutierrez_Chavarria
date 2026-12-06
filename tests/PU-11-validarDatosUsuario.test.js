const { validarDatosUsuario } = require('../src/domain/validaciones');
const { U } = require('./datos-compartidos');

describe('PU-11 validarDatosUsuario()', () => {
  test('PU-11-CP-01 Datos válidos con rol', () => {
    expect(validarDatosUsuario(U)).toEqual({ valido: true, errores: {} });
  });

  test('PU-11-CP-02 Correo y contraseña inválidos', () => {
    expect(validarDatosUsuario({ ...U, correo: "ana", contrasena: "finca2026" })).toEqual({ valido: false, errores: { correo: "El correo no tiene un formato válido.", contrasena: "La contraseña debe incluir una letra mayúscula." } });
  });

  test('PU-11-CP-03 Rol en el límite inferior inválido', () => {
    expect(validarDatosUsuario({ ...U, rolId: 0 })).toEqual({ valido: false, errores: { rolId: "Seleccione un rol." } });
  });
});
