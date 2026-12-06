// Datos de prueba compartidos con el diseño de casos (Tahiny Chavarría, sección 4.5 del reparto).
// HOY fija la fecha de referencia en el 4 de diciembre de 2026 para que las pruebas no dependan del día real.
const HOY = new Date(2026, 11, 4);

const T = {
  cedula: '0903686962',
  nombres: 'María José',
  apellidos: 'Peña',
  fechaNacimiento: '2000-06-15',
  celular: '0991234567',
  correo: 'ana@finca.test',
  numeroCuenta: '2200123456',
  tipoCuenta: 'AHORROS',
  fechaIngreso: '2020-01-15',
};

const U = { nombres: 'Ana Peña', correo: 'ana@finca.test', contrasena: 'Finca2026', rolId: 1 };

const A = { id: 1, fincaId: 1, permisos: ['trabajadores.gestionar'] };

module.exports = { HOY, T, U, A };
