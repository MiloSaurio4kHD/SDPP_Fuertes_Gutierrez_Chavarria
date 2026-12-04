// Error controlado del dominio: lleva el código HTTP y, si aplica, los errores por campo.
class ErrorNegocio extends Error {
  constructor(mensaje, estado = 400, campos = null) {
    super(mensaje);
    this.name = 'ErrorNegocio';
    this.estado = estado;
    this.campos = campos;
  }
}

module.exports = { ErrorNegocio };
