# Catálogo de reglas de negocio

Cada regla tiene un ID (`RN-xx`) que también aparece como comentario en el código, para que se pueda buscar
(`grep -rn "RN-08" src`). Los valores numéricos están en [`src/config/reglas.js`](../src/config/reglas.js):
si una regla cambia, se cambia ahí y no en el código.

**SUPUESTO** marca reglas que eligió el equipo de desarrollo y que la administración de la finca debe confirmar.

## Dónde vive cada tipo de regla

| Capa | Qué contiene | Archivos |
|---|---|---|
| Dominio (funciones puras) | Validación de datos y cálculos, sin base de datos | `src/domain/validaciones/*.js`, `src/domain/seguridad.js`, `src/domain/utilidades.js` |
| Servicios | Reglas que necesitan consultar datos (duplicados, estado actual, permisos) | `src/services/*Service.js` |
| Base de datos | Última defensa: `UNIQUE` y `CHECK` repiten las reglas críticas | `db/schema.sql` |

## Identidad y contacto

| ID | Regla | Código | Prueba |
|---|---|---|---|
| RN-01 | La cédula tiene 10 dígitos, provincia 01–24 o 30, tercer dígito 0–5 y dígito verificador módulo 10 correcto. | `validaciones/contacto.js` · `validarCedula` | PU-01 |
| RN-02 | Nombres y apellidos: entre 2 y 60 caracteres, solo letras, espacios y apóstrofo. Se guardan con mayúscula inicial. | `validarNombre`, `normalizarNombre` | PU-04, PU-13 |
| RN-03 | El correo tiene formato `usuario@dominio.ext` y máximo 254 caracteres. Se guarda en minúsculas. | `validarCorreo` | PU-02 |
| RN-04 | El celular tiene 10 dígitos y empieza con 09. | `validarCelular` | PU-03 |

## Trabajadores

| ID | Regla | Código | Prueba |
|---|---|---|---|
| RN-05 | La cuenta es del Banco Pichincha, tiene 10 dígitos y es de AHORROS o CORRIENTE. | `validaciones/trabajadores.js` · `validarCuentaBancaria` | PU-06 |
| RN-06 | La fecha de nacimiento no es futura y la persona tiene al menos 18 años hoy. **SUPUESTO** (edad mínima). | `validarFechaNacimiento` | PU-07, PU-12 |
| RN-07 | La fecha de ingreso no es futura. | `validarFechaIngreso` | PU-08 |
| RN-08 | En la fecha de ingreso la persona ya tenía 18 años. | `validarDatosTrabajador` | PU-10 |
| RN-09 | La fecha de salida no es futura ni anterior al ingreso. Al editar, el ingreso no puede quedar después de una salida ya registrada. | `validarFechaSalida`, `trabajadoresService.actualizarTrabajador` | PU-09 |
| RN-10 | No se repite una cédula dentro de la misma finca. Un trabajador dado de baja no se puede volver a dar de baja. | `trabajadoresService` · `UNIQUE (finca_id, cedula)` | PU-20 |
| RN-22 | En los listados el número de cuenta se muestra enmascarado (solo los 4 últimos dígitos). | `enmascararCuenta` | PU-14 |

## Usuarios, sesiones y permisos

| ID | Regla | Código | Prueba |
|---|---|---|---|
| RN-11 | Contraseña de 8 caracteres o más (máximo 72 bytes), con mayúscula, minúscula y número. La nueva debe ser distinta de la actual. **SUPUESTO** (política). | `validaciones/usuarios.js` · `validarContrasena`, `authService.cambiarContrasena` | PU-05, PU-18 |
| RN-12 | Tras 5 intentos fallidos la cuenta se bloquea 15 minutos. **SUPUESTO** (valores). | `seguridad.js` · `registrarFallo`, `estaBloqueado` | PU-16, PU-17, PU-19 |
| RN-13 | La sesión dura 8 horas; solo se guarda el hash del token. **SUPUESTO** (duración). | `seguridad.js` · `calcularExpiracion`, `sesionVigente` | — |
| RN-14 | Cada acción exige su permiso: `usuarios.gestionar` (usuarios y configuración), `trabajadores.gestionar`, `trabajadores.ver`, `perfil.ver`. Los roles iniciales son Administrador y Trabajador. | `exigirPermiso`, `tienePermiso` | — |
| RN-15 | El correo de usuario es único. Nadie puede desactivar su propia cuenta. | `usuariosService` · `UNIQUE (correo)` | PU-11, PU-21, PU-22 |
| RN-23 | La finca siempre conserva al menos un administrador activo (no se le puede quitar el rol ni desactivar al último). | `usuariosService` · `protegerUltimoAdministrador` | PU-22 |

## Empresa (configuración)

| ID | Regla | Código | Prueba |
|---|---|---|---|
| RN-16 | El nombre de la empresa es obligatorio, de 2 a 100 caracteres y único. | `validaciones/empresa.js` · `validarNombreEmpresa`, `empresaService.actualizar` | PU-24 |
| RN-17 | El RUC es opcional; si se escribe, tiene 13 dígitos y termina en 001. Teléfono opcional: 9 o 10 dígitos empezando con 0. Dirección: máximo 200 caracteres. | `validarRuc`, `validarDatosEmpresa` | PU-23, PU-24 |
| RN-18 | El IVA está entre 0 y 100 %, con máximo dos decimales. Por defecto 15 % (tarifa general vigente en Ecuador desde abril de 2024). | `validarIva` | PU-23 |
| RN-19 | Solo quien gestiona usuarios edita la configuración; cualquier usuario con sesión la puede ver. | `empresaService` | — |

## Apariencia

| ID | Regla | Código | Prueba |
|---|---|---|---|
| RN-20 | Fotos y logo: PNG, JPG o WEBP, máximo 1 MB, y el contenido real debe coincidir con el tipo declarado. | `validaciones/apariencia.js` · `leerImagen` | — |
| RN-21 | Cada usuario tiene sus propios colores (principal, secundario, acento, fondo, en `#rrggbb`). El texto sobre cada color se elige automáticamente, blanco o negro, según el contraste. | `validarTema`; contraste en `public/js/app/personalizacion.js` | — |

| RN-24 | Cada usuario elige modo claro u oscuro y se guarda en su cuenta (lo ve igual en cualquier equipo). Si nunca eligió, sigue al sistema operativo. El modo oscuro toma el tono del color principal (Océano → azul marino, Tierra → café) con fondos oscuros y textos claros de ese tono, con contraste de al menos 4,5:1. | `validarModo`, `usuariosService.cambiarModo` · `CHECK (modo IN ('claro','oscuro'))` | — |

## Formato de números

| ID | Regla | Código | Prueba |
|---|---|---|---|
| RN-25 | La interfaz muestra y recibe los números con el formato de Ecuador (NTE INEN 48): coma decimal y miles separados con espacio (`1 234,56`), porcentajes con espacio antes del signo (`15 %`). Al escribir, el punto se convierte en coma. La API usa siempre números JSON. | `public/js/app/comun.js` · `formatearNumero`, `leerNumero`, `data-solo="decimal"` | — |

Las reglas sin prueba en la columna «Prueba» no están cubiertas por las 24 unidades actuales.