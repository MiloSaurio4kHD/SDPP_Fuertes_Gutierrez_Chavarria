const { validarDatosTrabajador } = require('../src/domain/validaciones');
const { HOY, T } = require('./datos-compartidos');

describe('PU-10 validarDatosTrabajador()', () => {
  test('PU-10-CP-01 Ficha completa válida', () => {
    expect(validarDatosTrabajador(T, HOY)).toEqual({ valido: true, errores: {} });
  });

  test('PU-10-CP-02 Ingreso un día antes de cumplir 18 (DEF-01)', () => {
    expect(validarDatosTrabajador({ ...T, fechaIngreso: "2018-06-14" }, HOY)).toEqual({ valido: false, errores: { fechaIngreso: "En la fecha de ingreso la persona debía tener al menos 18 años." } });
  });

  test('PU-10-CP-03 Ingreso al cumplir 18 (DEF-01)', () => {
    expect(validarDatosTrabajador({ ...T, fechaIngreso: "2018-06-15" }, HOY)).toEqual({ valido: true, errores: {} });
  });

  test('PU-10-CP-04 Errores concurrentes de cédula y nombre', () => {
    expect(validarDatosTrabajador({ ...T, cedula: "0903686963", nombres: "A" }, HOY)).toEqual({ valido: false, errores: { cedula: "El dígito verificador de la cédula no es correcto.", nombres: "Use entre 2 y 60 caracteres en los nombres." } });
  });
});
