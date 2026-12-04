function crearTrabajadoresRepo(query) {
  const COLUMNAS = `id, finca_id, usuario_id, cedula, nombres, apellidos, fecha_nacimiento, celular, correo,
                    banco, tipo_cuenta, numero_cuenta, fecha_ingreso, fecha_salida, activo`;
  return {
    async buscarPorId(id, fincaId) {
      const r = await query(`SELECT ${COLUMNAS} FROM trabajadores WHERE id = $1 AND finca_id = $2`, [id, fincaId]);
      return r.rows[0] || null;
    },
    async existeCedula(fincaId, cedula, excluirId = null) {
      const r = await query(
        `SELECT 1 FROM trabajadores WHERE finca_id = $1 AND cedula = $2 AND ($3::int IS NULL OR id <> $3)`,
        [fincaId, cedula, excluirId],
      );
      return r.rowCount > 0;
    },
    async crear(fincaId, t) {
      const r = await query(
        `INSERT INTO trabajadores (finca_id, cedula, nombres, apellidos, fecha_nacimiento, celular, correo,
                                   banco, tipo_cuenta, numero_cuenta, fecha_ingreso)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
        [fincaId, t.cedula, t.nombres, t.apellidos, t.fechaNacimiento, t.celular, t.correo,
          t.banco, t.tipoCuenta, t.numeroCuenta, t.fechaIngreso],
      );
      return r.rows[0].id;
    },
    async actualizar(id, fincaId, t) {
      await query(
        `UPDATE trabajadores SET cedula = $3, nombres = $4, apellidos = $5, fecha_nacimiento = $6,
                celular = $7, correo = $8, tipo_cuenta = $9, numero_cuenta = $10, fecha_ingreso = $11
         WHERE id = $1 AND finca_id = $2`,
        [id, fincaId, t.cedula, t.nombres, t.apellidos, t.fechaNacimiento, t.celular, t.correo,
          t.tipoCuenta, t.numeroCuenta, t.fechaIngreso],
      );
    },
    async darDeBaja(id, fincaId, fechaSalida) {
      await query(
        'UPDATE trabajadores SET activo = FALSE, fecha_salida = $3 WHERE id = $1 AND finca_id = $2',
        [id, fincaId, fechaSalida],
      );
    },
    async buscar(fincaId, { texto, estado, limite, desplazamiento }) {
      const filtros = ['finca_id = $1'];
      const valores = [fincaId];
      if (texto) {
        // Compara sin tildes: "maria" encuentra "María".
        valores.push(`%${texto}%`);
        const n = `$${valores.length}`;
        const sinTildes = (c) => `translate(lower(${c}), 'áéíóúüñ', 'aeiouun')`;
        filtros.push(`(cedula LIKE ${n} OR ${sinTildes('nombres')} LIKE ${sinTildes(n)}
                       OR ${sinTildes('apellidos')} LIKE ${sinTildes(n)})`);
      }
      if (estado === 'activos') filtros.push('activo');
      if (estado === 'inactivos') filtros.push('NOT activo');
      const where = filtros.join(' AND ');
      const total = await query(`SELECT COUNT(*)::int AS total FROM trabajadores WHERE ${where}`, valores);
      const filas = await query(
        `SELECT ${COLUMNAS} FROM trabajadores WHERE ${where}
         ORDER BY activo DESC, apellidos, nombres LIMIT $${valores.length + 1} OFFSET $${valores.length + 2}`,
        [...valores, limite, desplazamiento],
      );
      return { filas: filas.rows, total: total.rows[0].total };
    },
    async resumen(fincaId) {
      const conteos = await query(
        `SELECT COUNT(*) FILTER (WHERE activo)::int AS activos,
                COUNT(*) FILTER (WHERE NOT activo)::int AS inactivos,
                COUNT(*) FILTER (WHERE activo AND tipo_cuenta = 'AHORROS')::int AS ahorros,
                COUNT(*) FILTER (WHERE activo AND tipo_cuenta = 'CORRIENTE')::int AS corriente
         FROM trabajadores WHERE finca_id = $1`,
        [fincaId],
      );
      // Altas y bajas de los últimos 12 meses, incluidos los meses sin movimiento.
      const meses = await query(
        `SELECT to_char(m, 'YYYY-MM') AS mes,
                COUNT(t.id) FILTER (WHERE date_trunc('month', t.fecha_ingreso) = m)::int AS altas,
                COUNT(t.id) FILTER (WHERE date_trunc('month', t.fecha_salida) = m)::int AS bajas
         FROM generate_series(date_trunc('month', CURRENT_DATE) - INTERVAL '11 months',
                              date_trunc('month', CURRENT_DATE), INTERVAL '1 month') AS m
         LEFT JOIN trabajadores t ON t.finca_id = $1
         GROUP BY m ORDER BY m`,
        [fincaId],
      );
      const recientes = await query(
        `SELECT id, nombres, apellidos, fecha_ingreso FROM trabajadores
         WHERE finca_id = $1 AND activo ORDER BY fecha_ingreso DESC, id DESC LIMIT 5`,
        [fincaId],
      );
      return { ...conteos.rows[0], meses: meses.rows, recientes: recientes.rows };
    },
  };
}

module.exports = { crearTrabajadoresRepo };
