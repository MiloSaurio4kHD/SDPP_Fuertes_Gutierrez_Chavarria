require('dotenv').config();
const { Pool, types } = require('pg');

// Las columnas DATE se devuelven como texto 'YYYY-MM-DD' para evitar desfases de zona horaria.
types.setTypeParser(1082, (valor) => valor);

// En la nube (Neon, Render) se usa DATABASE_URL; en el computador, las variables PG*.
const config = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'sistema_fincas',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD,
  };
const pool = new Pool(config);

// Sin este manejador, un error en una conexión inactiva (por ejemplo, si PostgreSQL se detiene) puede cerrar Node.
pool.on('error', (err) => {
  console.error('Error en una conexión inactiva de PostgreSQL:', err.message);
});

module.exports = { pool, query: (texto, valores) => pool.query(texto, valores) };
