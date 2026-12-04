# Sistema web parametrizable de gestión de labores y pagos para fincas

Módulo 1: usuarios, roles y trabajadores (F-02 y F-03, con la finca base de F-01).

Tecnologías: Node.js + Express 5, PostgreSQL, bcrypt, HTML/CSS/JavaScript con Bootstrap 5.

## Puesta en marcha (Windows)

1. Instale Node.js 20 o superior y PostgreSQL 16 (incluye pgAdmin).
2. En pgAdmin cree una base vacía llamada `sistema_fincas`.
3. En esta carpeta copie `.env.example` como `.env` y escriba la contraseña de su usuario `postgres`
   y los datos del primer administrador.
4. En una terminal dentro de la carpeta:

```
npm install
npm run db:init
npm start
```

5. Abra http://localhost:3000 e ingrese con `ADMIN_CORREO` y `ADMIN_CONTRASENA`.

`npm run db:init` se puede repetir: no borra datos ni duplica el administrador.

## Estructura

```
db/schema.sql                 Tablas: fincas, roles, usuarios, sesiones, trabajadores
db/inicializar.js             Crea tablas, roles base, la finca y el primer administrador
src/config/reglas.js          Reglas de negocio configurables (límites, intentos, edad mínima)
src/domain/validaciones.js    Validaciones puras (sin base de datos)
src/domain/utilidades.js      Fechas, nombres, enmascarado de cuentas, paginación, cookies
src/domain/seguridad.js       Contraseñas (bcrypt), tokens de sesión, bloqueo, permisos
src/repositories/             Consultas SQL (reciben la función query)
src/services/                 Reglas de negocio; reciben los repositorios por parámetro
src/routes/api.js             Rutas REST bajo /api
public/                       Interfaz web
tests/                        Pruebas unitarias (Jest): npm test
```

## Funciones disponibles para pruebas unitarias

Los archivos de `src/domain/` no dependen de la base de datos. Los servicios de `src/services/`
reciben sus repositorios como parámetro, así que se prueban con objetos simulados (`jest.fn()`).

| Archivo | Funciones |
|---|---|
| domain/validaciones.js | validarCedula, validarCorreo, validarCelular, validarNombre, validarContrasena, validarCuentaBancaria, validarFechaNacimiento, validarFechaIngreso, validarFechaSalida, validarDatosTrabajador, validarDatosUsuario |
| domain/utilidades.js | parsearFecha, calcularEdad, normalizarNombre, enmascararCuenta, paginar, leerCookie |
| domain/seguridad.js | hashContrasena, verificarContrasena, generarToken, hashToken, calcularExpiracion, sesionVigente, estaBloqueado, registrarFallo, tienePermiso |
| services/authService.js | iniciarSesion, validarSesion, cerrarSesion, cambiarContrasena |
| services/usuariosService.js | crearUsuario, cambiarEstadoUsuario, asignarRol, exigirPermiso |
| services/trabajadoresService.js | registrarTrabajador, actualizarTrabajador, darDeBajaTrabajador, buscarTrabajadores, prepararTrabajador |

## Reglas que hay que confirmar con la administración

Están en `src/config/reglas.js` marcadas como SUPUESTO: política de contraseñas (8 caracteres con
mayúscula, minúscula y número), bloqueo tras 5 intentos durante 15 minutos, sesión de 8 horas y
edad mínima de 18 años. Las reglas de cédula (módulo 10) y cuenta de Banco Pichincha (10 dígitos)
son verificadas.

## Pendiente en este módulo

- Vista de consulta para el rol Trabajador (F-07): hoy solo ingresa y ve un aviso de permisos.
- Enlazar un trabajador con su usuario (`trabajadores.usuario_id`).
