// Restablece la contraseña del administrador con los valores actuales del .env
// y quita cualquier bloqueo por intentos fallidos.
// Uso: node db/restablecer-admin.js
const { pool } = require('../src/config/db');
const { hashContrasena } = require('../src/domain/seguridad');
const { validarContrasena } = require('../src/domain/validaciones');

async function main() {
  const { ADMIN_CORREO, ADMIN_CONTRASENA } = process.env;
  if (!ADMIN_CORREO || !ADMIN_CONTRASENA) throw new Error('Complete ADMIN_CORREO y ADMIN_CONTRASENA en el .env');
  const c = validarContrasena(ADMIN_CONTRASENA);
  if (!c.valido) throw new Error(`ADMIN_CONTRASENA: ${c.mensaje}`);

  const hash = await hashContrasena(ADMIN_CONTRASENA);
  const r = await pool.query(
    `UPDATE usuarios
        SET contrasena_hash = $1, intentos_fallidos = 0, bloqueado_hasta = NULL, activo = TRUE
      WHERE correo = $2`,
    [hash, ADMIN_CORREO.trim().toLowerCase()],
  );
  console.log(r.rowCount ? `Contraseña restablecida para ${ADMIN_CORREO}` : 'No existe ese correo; ejecute npm run db:init');
  await pool.end();
}

require('dotenv').config();
main().catch((e) => {
  console.error('Error:', e.message);
  process.exit(1);
});
