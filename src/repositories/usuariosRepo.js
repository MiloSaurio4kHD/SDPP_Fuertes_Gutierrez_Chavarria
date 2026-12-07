// Acceso a datos de usuarios, roles y sesiones. Recibe la función query para poder sustituirla en pruebas.
function crearUsuariosRepo(query) {
  const COLUMNAS = `u.id, u.finca_id, u.rol_id, u.nombres, u.correo, u.activo,
                    u.intentos_fallidos, u.bloqueado_hasta, u.creado_en, (u.foto IS NOT NULL) AS tiene_foto,
                    r.nombre AS rol, r.permisos`;
  return {
    async buscarPorCorreo(correo) {
      const r = await query(
        `SELECT ${COLUMNAS}, u.contrasena_hash FROM usuarios u JOIN roles r ON r.id = u.rol_id
         WHERE u.correo = $1`,
        [correo],
      );
      return r.rows[0] || null;
    },
    async buscarPorId(id, fincaId) {
      const r = await query(
        `SELECT ${COLUMNAS}, u.contrasena_hash FROM usuarios u JOIN roles r ON r.id = u.rol_id
         WHERE u.id = $1 AND u.finca_id = $2`,
        [id, fincaId],
      );
      return r.rows[0] || null;
    },
    async listar(fincaId) {
      const r = await query(
        `SELECT ${COLUMNAS} FROM usuarios u JOIN roles r ON r.id = u.rol_id
         WHERE u.finca_id = $1 ORDER BY u.activo DESC, u.nombres`,
        [fincaId],
      );
      return r.rows;
    },
    async crear({ fincaId, rolId, nombres, correo, contrasenaHash }) {
      const r = await query(
        `INSERT INTO usuarios (finca_id, rol_id, nombres, correo, contrasena_hash)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [fincaId, rolId, nombres, correo, contrasenaHash],
      );
      return r.rows[0].id;
    },
    async actualizarIntentos(id, intentos, bloqueadoHasta) {
      await query('UPDATE usuarios SET intentos_fallidos = $2, bloqueado_hasta = $3 WHERE id = $1', [
        id, intentos, bloqueadoHasta,
      ]);
    },
    async actualizarContrasena(id, hash) {
      await query('UPDATE usuarios SET contrasena_hash = $2 WHERE id = $1', [id, hash]);
    },
    async actualizarEstado(id, activo) {
      await query('UPDATE usuarios SET activo = $2 WHERE id = $1', [id, activo]);
    },
    async actualizarRol(id, rolId) {
      await query('UPDATE usuarios SET rol_id = $2 WHERE id = $1', [id, rolId]);
    },
    async actualizarFoto(id, tipo, datos) {
      await query('UPDATE usuarios SET foto_tipo = $2, foto = $3 WHERE id = $1', [id, tipo, datos]);
    },
    async obtenerFoto(id, fincaId) {
      const r = await query(
        'SELECT foto_tipo AS tipo, foto AS datos FROM usuarios WHERE id = $1 AND finca_id = $2 AND foto IS NOT NULL',
        [id, fincaId],
      );
      return r.rows[0] || null;
    },
    async actualizarTema(id, tema) {
      await query('UPDATE usuarios SET tema = $2 WHERE id = $1', [id, tema === null ? null : JSON.stringify(tema)]);
    },
    async obtenerTema(id) {
      const r = await query('SELECT tema FROM usuarios WHERE id = $1', [id]);
      return r.rows[0]?.tema ?? null;
    },
    async actualizarModo(id, modo) {
      await query('UPDATE usuarios SET modo = $2 WHERE id = $1', [id, modo]);
    },
    async obtenerModo(id) {
      const r = await query('SELECT modo FROM usuarios WHERE id = $1', [id]);
      return r.rows[0]?.modo ?? null;
    },
    async contarActivosConPermiso(fincaId, permiso) {
      const r = await query(
        `SELECT COUNT(*)::int AS total FROM usuarios u JOIN roles r ON r.id = u.rol_id
         WHERE u.finca_id = $1 AND u.activo AND $2 = ANY (r.permisos)`,
        [fincaId, permiso],
      );
      return r.rows[0].total;
    },
    async buscarRol(rolId) {
      const r = await query('SELECT id, nombre, permisos FROM roles WHERE id = $1', [rolId]);
      return r.rows[0] || null;
    },
    async listarRoles() {
      const r = await query('SELECT id, nombre, descripcion, permisos FROM roles ORDER BY id');
      return r.rows;
    },
    async crearSesion(tokenHash, usuarioId, expiraEn) {
      await query('INSERT INTO sesiones (token_hash, usuario_id, expira_en) VALUES ($1, $2, $3)', [
        tokenHash, usuarioId, expiraEn,
      ]);
    },
    async buscarSesion(tokenHash) {
      const r = await query(
        `SELECT s.expira_en, ${COLUMNAS} FROM sesiones s
         JOIN usuarios u ON u.id = s.usuario_id JOIN roles r ON r.id = u.rol_id
         WHERE s.token_hash = $1`,
        [tokenHash],
      );
      return r.rows[0] || null;
    },
    async eliminarSesion(tokenHash) {
      await query('DELETE FROM sesiones WHERE token_hash = $1', [tokenHash]);
    },
    async eliminarSesionesDeUsuario(usuarioId) {
      await query('DELETE FROM sesiones WHERE usuario_id = $1', [usuarioId]);
    },
  };
}

module.exports = { crearUsuariosRepo };
