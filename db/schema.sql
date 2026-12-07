-- Módulo F-01/F-02/F-03: fincas, usuarios y roles, trabajadores.
CREATE TABLE IF NOT EXISTS fincas (
  id         SERIAL PRIMARY KEY,
  nombre     VARCHAR(100) NOT NULL UNIQUE,
  activa     BOOLEAN NOT NULL DEFAULT TRUE,
  creada_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Roles parametrizables: cada rol guarda su lista de permisos.
CREATE TABLE IF NOT EXISTS roles (
  id           SERIAL PRIMARY KEY,
  nombre       VARCHAR(50) NOT NULL UNIQUE,
  descripcion  VARCHAR(200),
  permisos     TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS usuarios (
  id                 SERIAL PRIMARY KEY,
  finca_id           INTEGER NOT NULL REFERENCES fincas(id),
  rol_id             INTEGER NOT NULL REFERENCES roles(id),
  nombres            VARCHAR(60) NOT NULL,
  correo             VARCHAR(254) NOT NULL UNIQUE,
  contrasena_hash    VARCHAR(100) NOT NULL,
  activo             BOOLEAN NOT NULL DEFAULT TRUE,
  intentos_fallidos  INTEGER NOT NULL DEFAULT 0,
  bloqueado_hasta    TIMESTAMPTZ,
  creado_en          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sesiones (
  token_hash  CHAR(64) PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira_en   TIMESTAMPTZ NOT NULL,
  creada_en   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS trabajadores (
  id                SERIAL PRIMARY KEY,
  finca_id          INTEGER NOT NULL REFERENCES fincas(id),
  usuario_id        INTEGER UNIQUE REFERENCES usuarios(id),
  cedula            CHAR(10) NOT NULL,
  nombres           VARCHAR(60) NOT NULL,
  apellidos         VARCHAR(60) NOT NULL,
  fecha_nacimiento  DATE NOT NULL,
  celular           VARCHAR(10),
  correo            VARCHAR(254),
  banco             VARCHAR(60) NOT NULL DEFAULT 'Banco Pichincha',
  tipo_cuenta       VARCHAR(10) NOT NULL CHECK (tipo_cuenta IN ('AHORROS', 'CORRIENTE')),
  numero_cuenta     VARCHAR(10) NOT NULL,
  fecha_ingreso     DATE NOT NULL,
  fecha_salida      DATE,
  activo            BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT trabajador_cedula_finca UNIQUE (finca_id, cedula),
  CONSTRAINT trabajador_fechas CHECK (fecha_salida IS NULL OR fecha_salida >= fecha_ingreso)
);

-- Configuración de la empresa y fotos de perfil (se agregan sin borrar datos existentes).
ALTER TABLE fincas ADD COLUMN IF NOT EXISTS ruc CHAR(13);
ALTER TABLE fincas ADD COLUMN IF NOT EXISTS direccion VARCHAR(200);
ALTER TABLE fincas ADD COLUMN IF NOT EXISTS telefono VARCHAR(10);
ALTER TABLE fincas ADD COLUMN IF NOT EXISTS correo VARCHAR(254);
ALTER TABLE fincas ADD COLUMN IF NOT EXISTS iva NUMERIC(5, 2) NOT NULL DEFAULT 15;
ALTER TABLE fincas ADD COLUMN IF NOT EXISTS logo BYTEA;
ALTER TABLE fincas ADD COLUMN IF NOT EXISTS logo_tipo VARCHAR(20);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS foto BYTEA;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS foto_tipo VARCHAR(20);
-- Colores elegidos por cada usuario; NULL usa el tema por defecto.
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS tema JSONB;
-- Modo claro u oscuro de cada usuario; NULL sigue la preferencia del sistema operativo.
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS modo VARCHAR(6) CHECK (modo IN ('claro', 'oscuro'));

CREATE INDEX IF NOT EXISTS idx_trabajadores_finca ON trabajadores (finca_id, activo);
CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones (usuario_id);
