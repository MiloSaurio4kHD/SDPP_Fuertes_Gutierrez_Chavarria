const js = require('@eslint/js');
const globals = require('globals');

// Funciones que los scripts del front comparten entre archivos.
const globalesCompartidas = Object.fromEntries([
  '$', 'alCambiarDireccion', 'api', 'aplicarTema', 'avatar', 'avisar',
  'cargarConfiguracion', 'cargarDashboard', 'cargarPersonalizacion',
  'cargarTrabajadores', 'cargarUsuarios', 'confirmarSalida',
  'datosDe', 'esc', 'estado', 'fmtFecha', 'formatearNumero',
  'formularioDeVista', 'hoyISO', 'leerNumero', 'limpiarErrores',
  'marcarGuardado', 'modal', 'mostrarErrores', 'mostrarVista',
  'numeroParaCampo', 'persona', 'pintarCuenta', 'pintarEmpresa',
  'porcentaje', 'puede', 'recordarEstado', 'recordarModo',
  'subirImagen', 'tieneCambios', 'urlFoto',
].map((nombre) => [nombre, 'readonly']));

module.exports = [
  { ignores: ['node_modules/**', 'tests/resultados/**', 'docs/**'] },
  js.configs.recommended,
  { rules: { complexity: ['warn', 10], eqeqeq: 'error' } },
  {
    files: ['src/**/*.js', 'db/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: globals.node
    }
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { ...globals.node, ...globals.jest }
    }
  },
  {
    files: ['public/js/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        ...globals.browser,
        bootstrap: 'readonly',
        ...globalesCompartidas
      }
    },
    rules: {
      'no-unused-vars': ['error', { vars: 'local' }],
      'no-redeclare': ['error', { builtinGlobals: false }]
    }
  },
];