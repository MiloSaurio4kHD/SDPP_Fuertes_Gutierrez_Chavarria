// Datos de la empresa (tabla fincas). El logo se lee aparte para no cargarlo en cada consulta.
function crearEmpresaRepo(query) {
  return {
    async obtener(fincaId) {
      const r = await query(
        `SELECT nombre, ruc, direccion, telefono, correo, iva::float AS iva, (logo IS NOT NULL) AS tiene_logo
         FROM fincas WHERE id = $1`,
        [fincaId],
      );
      return r.rows[0] || null;
    },
    async actualizar(fincaId, d) {
      await query(
        `UPDATE fincas SET nombre = $2, ruc = $3, direccion = $4, telefono = $5, correo = $6, iva = $7
         WHERE id = $1`,
        [fincaId, d.nombre, d.ruc, d.direccion, d.telefono, d.correo, d.iva],
      );
    },
    async existeNombre(fincaId, nombre) {
      const r = await query('SELECT 1 FROM fincas WHERE lower(nombre) = lower($2) AND id <> $1', [fincaId, nombre]);
      return r.rowCount > 0;
    },
    async actualizarLogo(fincaId, tipo, datos) {
      await query('UPDATE fincas SET logo_tipo = $2, logo = $3 WHERE id = $1', [fincaId, tipo, datos]);
    },
    async obtenerLogo(fincaId) {
      const r = await query('SELECT logo_tipo AS tipo, logo AS datos FROM fincas WHERE id = $1 AND logo IS NOT NULL', [fincaId]);
      return r.rows[0] || null;
    },
  };
}

module.exports = { crearEmpresaRepo };
