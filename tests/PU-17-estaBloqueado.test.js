const { estaBloqueado } = require('../src/domain/seguridad');
const { HOY } = require('./datos-compartidos');

describe('PU-17 estaBloqueado()', () => {
  test('PU-17-CP-01 Bloqueo vigente', () => {
    expect(estaBloqueado({ bloqueado_hasta: new Date(2026, 11, 4, 0, 15) }, HOY)).toBe(true);
  });

  test('PU-17-CP-02 Usuario ausente', () => {
    expect(estaBloqueado(null, HOY)).toBe(false);
  });

  test('PU-17-CP-03 El bloqueo termina justo ahora', () => {
    expect(estaBloqueado({ bloqueado_hasta: HOY }, HOY)).toBe(false);
  });
});
