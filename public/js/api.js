// Cliente mínimo de la API: envía JSON, incluye la cookie de sesión y lanza errores legibles.
const api = {
  async pedir(metodo, ruta, cuerpo) {
    const res = await fetch(`/api${ruta}`, {
      method: metodo,
      credentials: 'same-origin',
      headers: cuerpo ? { 'Content-Type': 'application/json' } : {},
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    if (res.status === 204) return null;
    const datos = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = new Error(datos.mensaje || 'No se pudo completar la acción.');
      error.estado = res.status;
      error.campos = datos.campos || null;
      throw error;
    }
    return datos;
  },
  get: (r) => api.pedir('GET', r),
  post: (r, c) => api.pedir('POST', r, c),
  put: (r, c) => api.pedir('PUT', r, c),
  patch: (r, c) => api.pedir('PATCH', r, c),
};

// Escapa texto antes de insertarlo como HTML.
function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
