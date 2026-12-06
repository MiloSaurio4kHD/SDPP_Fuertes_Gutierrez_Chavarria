const bcrypt = require('bcrypt');
const { verificarContrasena } = require('../src/domain/seguridad');

describe('PU-18 verificarContrasena()', () => {
  let HASH;

  // Hash bcrypt de "Finca2026" con coste 10, generado en la preparación de la prueba.
  beforeAll(async () => {
    HASH = await bcrypt.hash('Finca2026', 10);
  });

  test('PU-18-CP-01 Contraseña coincide', async () => {
    await expect(verificarContrasena('Finca2026', HASH)).resolves.toBe(true);
  });

  test('PU-18-CP-02 Contraseña diferente', async () => {
    await expect(verificarContrasena('Finca2027', HASH)).resolves.toBe(false);
  });

  test('PU-18-CP-03 Hash de longitud cero', async () => {
    await expect(verificarContrasena('Finca2026', '')).resolves.toBe(false);
  });
});
