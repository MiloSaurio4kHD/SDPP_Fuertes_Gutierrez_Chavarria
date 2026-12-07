// Punto de entrada único: require('.../domain/validaciones') sigue funcionando igual que antes.
module.exports = {
  ...require('./contacto'),
  ...require('./trabajadores'),
  ...require('./usuarios'),
  ...require('./empresa'),
  ...require('./apariencia'),
};
