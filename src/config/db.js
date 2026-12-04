require('dotenv').config();
const { Pool, types } = require('pg');

// Las columnas DATE se devuelven como texto 'YYYY-MM-DD' para evitar desfases de zona horaria.
types.setTypeParser(1082, (valor) => valor);

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 5432),
  database: process.env.PGDATABASE || 'sistema_fincas',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD,
});

module.exports = { pool, query: (texto, valores) => pool.query(texto, valores) };
