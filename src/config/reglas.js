// Reglas de negocio configurables del módulo de usuarios, roles y trabajadores.
// Los valores marcados como SUPUESTO deben confirmarse con la administración de la finca.
module.exports = Object.freeze({
  // Cédula ecuatoriana: 10 dígitos, provincia 01-24 o 30 (exterior), tercer dígito 0-5, módulo 10.
  CEDULA_LONGITUD: 10,
  PROVINCIA_EXTERIOR: 30,
  PROVINCIA_MAX: 24,

  // Cuentas de Banco Pichincha: 10 dígitos.
  CUENTA_DIGITOS: 10,
  TIPOS_CUENTA: ['AHORROS', 'CORRIENTE'],
  BANCO_POR_DEFECTO: 'Banco Pichincha',

  // Celular ecuatoriano: 10 dígitos que empiezan con 09.
  CELULAR_PATRON: /^09\d{8}$/,

  NOMBRE_MIN: 2,
  NOMBRE_MAX: 60,
  CORREO_MAX: 254,

  // SUPUESTO: política de contraseñas. bcrypt solo considera los primeros 72 bytes.
  CONTRASENA_MIN: 8,
  CONTRASENA_MAX_BYTES: 72,
  BCRYPT_COSTO: 10,

  // SUPUESTO: bloqueo por intentos fallidos y duración de la sesión.
  INTENTOS_MAX: 5,
  BLOQUEO_MINUTOS: 15,
  SESION_HORAS: 8,

  // SUPUESTO: edad mínima para registrar a una persona de la finca.
  EDAD_MINIMA: 18,

  PAGINA_TAMANO_DEFECTO: 10,
  PAGINA_TAMANO_MAX: 50,

  PERMISOS: Object.freeze({
    GESTIONAR_USUARIOS: 'usuarios.gestionar',
    GESTIONAR_TRABAJADORES: 'trabajadores.gestionar',
    VER_TRABAJADORES: 'trabajadores.ver',
    VER_PERFIL: 'perfil.ver',
  }),
});
