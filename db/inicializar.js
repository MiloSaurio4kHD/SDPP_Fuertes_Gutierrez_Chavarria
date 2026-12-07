// Crea las tablas y los datos iniciales: una finca, los roles base y el primer administrador.
// Uso: npm run db:init  (lee FINCA_NOMBRE, ADMIN_NOMBRE, ADMIN_CORREO y ADMIN_CONTRASENA del .env)
const fs = require('node:fs');
const path = require('node:path');
const { pool } = require('../src/config/db');
const { hashContrasena } = require('../src/domain/seguridad');
const { validarContrasena, validarCorreo } = require('../src/domain/validaciones');
const R = require('../src/config/reglas');

async function main() {
  const { FINCA_NOMBRE, ADMIN_NOMBRE, ADMIN_CORREO, ADMIN_CONTRASENA } = process.env;
  if (!FINCA_NOMBRE || !ADMIN_NOMBRE || !ADMIN_CORREO || !ADMIN_CONTRASENA) {
    throw new Error('Complete FINCA_NOMBRE, ADMIN_NOMBRE, ADMIN_CORREO y ADMIN_CONTRASENA en el archivo .env');
  }
  const c = validarContrasena(ADMIN_CONTRASENA);
  if (!c.valido) throw new Error(`ADMIN_CONTRASENA: ${c.mensaje}`);
  if (!validarCorreo(ADMIN_CORREO).valido) throw new Error('ADMIN_CORREO no es un correo válido.');

  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    await cliente.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

    const P = R.PERMISOS;
    await cliente.query(
      `INSERT INTO roles (nombre, descripcion, permisos) VALUES
         ('Administrador', 'Gestiona usuarios, roles y trabajadores', $1),
         ('Trabajador', 'Consulta su propia información', $2)
       ON CONFLICT (nombre) DO NOTHING`,
      [
        [P.GESTIONAR_USUARIOS, P.GESTIONAR_TRABAJADORES, P.VER_TRABAJADORES, P.VER_PERFIL],
        [P.VER_PERFIL],
      ],
    );
    // La finca se crea solo si aún no hay ninguna: así, renombrarla desde Configuración no
    // provoca que una nueva ejecución cree otra con FINCA_NOMBRE.
    let finca = await cliente.query('SELECT id FROM fincas ORDER BY id LIMIT 1');
    if (!finca.rowCount) {
      finca = await cliente.query('INSERT INTO fincas (nombre) VALUES ($1) RETURNING id', [FINCA_NOMBRE.trim()]);
    }
    const rol = await cliente.query(`SELECT id FROM roles WHERE nombre = 'Administrador'`);
    const hash = await hashContrasena(ADMIN_CONTRASENA);
    const admin = await cliente.query(
      `INSERT INTO usuarios (finca_id, rol_id, nombres, correo, contrasena_hash)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT (correo) DO NOTHING RETURNING id`,
      [finca.rows[0].id, rol.rows[0].id, ADMIN_NOMBRE.trim(), ADMIN_CORREO.trim().toLowerCase(), hash],
    );
    await cliente.query('COMMIT');
    console.log('Base de datos lista.');
    console.log(admin.rowCount ? `Administrador creado: ${ADMIN_CORREO}` : 'El administrador ya existía.');
  } catch (e) {
    await cliente.query('ROLLBACK');
    throw e;
  } finally {
    cliente.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error('Error al inicializar:', e.message);
  process.exit(1);
});
