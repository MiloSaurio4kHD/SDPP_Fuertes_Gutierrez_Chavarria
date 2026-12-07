const path = require('node:path');
const express = require('express');
const { ErrorNegocio } = require('./utils/errores');
const { crearRutasApi } = require('./routes/api');

// Construye la aplicación con los servicios recibidos; server.js le pasa los reales.
function crearApp(servicios) {
  const app = express();
  app.disable('x-powered-by');
  // Las imágenes (base64) necesitan más espacio; el resto de la API conserva el límite bajo.
  app.use(['/api/perfil/foto', '/api/configuracion/logo'], express.json({ limit: '1500kb' }));
  app.use(express.json({ limit: '100kb' }));
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    next();
  });
  // Bootstrap y la fuente se sirven desde node_modules: la app funciona sin internet.
  const modulos = path.join(__dirname, '..', 'node_modules');
  app.use('/vendor/bootstrap', express.static(path.join(modulos, 'bootstrap', 'dist')));
  app.use('/vendor/fuente', express.static(path.join(modulos, '@fontsource', 'atkinson-hyperlegible-next')));
  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use('/api', crearRutasApi(servicios));
  app.use('/api', (req, res) => res.status(404).json({ mensaje: 'Ruta no encontrada.' }));

  // Express 5 envía aquí los errores lanzados en controladores async.
  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err instanceof ErrorNegocio) {
      return res.status(err.estado).json({ mensaje: err.message, campos: err.campos });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ mensaje: 'El cuerpo de la petición no es JSON válido.' });
    }
    console.error(err);
    res.status(500).json({ mensaje: 'Ocurrió un error interno. Intente de nuevo.' });
  });
  return app;
}

module.exports = { crearApp };
