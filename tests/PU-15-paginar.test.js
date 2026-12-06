const { paginar } = require('../src/domain/utilidades');

describe('PU-15 paginar()', () => {
  test('PU-15-CP-01 Segunda página de 20', () => {
    expect(paginar(2, 20)).toEqual({ pagina: 2, tamano: 20, limite: 20, desplazamiento: 20 });
  });

  test('PU-15-CP-02 Valores no numéricos', () => {
    expect(paginar("x", "y")).toEqual({ pagina: 1, tamano: 10, limite: 10, desplazamiento: 0 });
  });

  test('PU-15-CP-03 Tamaño uno por encima del máximo', () => {
    expect(paginar(2, 51)).toEqual({ pagina: 2, tamano: 50, limite: 50, desplazamiento: 50 });
  });
});
