const { registrarFallo } = require('../src/domain/seguridad');
const { HOY } = require('./datos-compartidos');

describe('PU-16 registrarFallo()', () => {
  test('PU-16-CP-01 Continúa la cuenta tras tres fallos', () => {
    expect(registrarFallo(3, HOY)).toEqual({ intentos: 4, bloqueadoHasta: null });
  });

  test('PU-16-CP-02 Contador inicial negativo', () => {
    expect(registrarFallo(-1, HOY)).toEqual({ intentos: 1, bloqueadoHasta: null });
  });

  test('PU-16-CP-03 Quinto intento activa bloqueo', () => {
    expect(registrarFallo(4, HOY)).toEqual({
      intentos: 0,
      bloqueadoHasta: new Date(2026, 11, 4, 0, 15),
    });
  });
});
