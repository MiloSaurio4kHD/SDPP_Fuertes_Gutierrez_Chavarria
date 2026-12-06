const { enmascararCuenta } = require('../src/domain/utilidades');

describe('PU-14 enmascararCuenta()', () => {
  test('PU-14-CP-01 Cuenta Pichincha enmascarada', () => {
    expect(enmascararCuenta("2200123456")).toEqual("******3456");
  });

  test('PU-14-CP-02 Cuenta ausente', () => {
    expect(enmascararCuenta(null)).toEqual("");
  });

  test('PU-14-CP-03 Cuatro caracteres exactos', () => {
    expect(enmascararCuenta("3456")).toEqual("3456");
  });
});
