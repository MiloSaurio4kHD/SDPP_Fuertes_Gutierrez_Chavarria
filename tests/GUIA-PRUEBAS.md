# Guía de pruebas unitarias

El sistema ya está listo para probarse. Las funciones de `src/domain/` son puras: no tocan la base de datos ni la red.
Los servicios de `src/services/` reciben el repositorio y la fecha ("hoy"/"ahora") como parámetros, así que se
pueden simular con `jest.fn()` sin PostgreSQL. Ninguna prueba necesita el servidor encendido.

## Cómo ejecutar

| Comando | Para qué sirve |
|---|---|
| `npm test` | Ejecuta todas las pruebas y muestra cada caso con su tiempo. |
| `npm run test:reporte` | Igual, y además guarda `tests/resultados/resultados.json` con estado y duración (ms) de cada caso, útil para llenar "Estado" y "Tiempo de ejecución" en las fichas. |
| `npm run test:cobertura` | Mide qué líneas del dominio y los servicios ejecutaron las pruebas (informe en `tests/resultados/cobertura/index.html`). |
| `npx jest tests/PU-01` | Ejecuta solo los archivos cuyo nombre empiece por `PU-01`. |

Las pruebas van en la carpeta `tests/` con nombres terminados en `.test.js`, por ejemplo `tests/PU-01-validarCedula.test.js`.
Al volver a correr `npm test` después de cambiar el código se obtiene la prueba de regresión.

## Convención de identificadores

Usen el ID en el nombre de cada caso para que la consola y el JSON muestren la relación unidad–caso:

```js
const { validarCedula } = require('../src/domain/validaciones');

describe('PU-01 validarCedula()', () => {
  test('PU-01-CP-01 Cédula válida', () => {
    expect(validarCedula('<una cédula válida>').valido).toBe(true);
  });
});
```

## Cómo simular repositorios y fechas (servicios)

```js
const { crearTrabajadoresService } = require('../src/services/trabajadoresService');

const actor = { id: 1, fincaId: 1, permisos: ['trabajadores.gestionar', 'trabajadores.ver'] };
const repo = {
  existeCedula: jest.fn().mockResolvedValue(false),
  crear: jest.fn().mockResolvedValue(10),
};
const servicio = crearTrabajadoresService({ trabajadoresRepo: repo, hoy: () => new Date(2026, 11, 4) });
// await servicio.registrarTrabajador(actor, datos) ...
// Los errores de negocio son ErrorNegocio con .estado (código HTTP) y .campos:
// await expect(promesa).rejects.toMatchObject({ estado: 409 });
```

Fijen siempre la fecha con `hoy`/`ahora` en las reglas que dependen del día; si no, la prueba cambia de resultado con el tiempo.

## Qué métodos simular en cada servicio

| Servicio | Métodos del repositorio que usa | Datos de usuario que espera |
|---|---|---|
| `crearAuthService({ usuariosRepo, ahora })` → `iniciarSesion` | `buscarPorCorreo`, `actualizarIntentos`, `crearSesion` | `activo`, `contrasena_hash` (créenlo con `hashContrasena`), `intentos_fallidos`, `bloqueado_hasta` |
| `crearTrabajadoresService({ trabajadoresRepo, hoy })` → `registrarTrabajador` | `existeCedula`, `crear` | actor con `fincaId` y `permisos: ['trabajadores.gestionar']` |
| … → `darDeBajaTrabajador` | `buscarPorId`, `darDeBaja` | trabajador con `activo` y `fecha_ingreso` |

Un actor sin el permiso produce `ErrorNegocio` con `estado: 403`. `hashContrasena` usa bcrypt y tarda unos 70 ms: es normal que esos casos sean los más lentos del reporte.

Para generar cédulas válidas en las pruebas pueden calcular el dígito verificador (módulo 10) con una función auxiliar dentro del archivo de prueba, en lugar de usar cédulas de personas reales.

## Unidades sugeridas (20) y casos posibles

Los mensajes y límites salen del código y de `src/config/reglas.js`. Son una base: pueden agregar más casos.

| ID | Unidad (archivo) | Casos sugeridos |
|---|---|---|
| PU-01 | `validarCedula` (domain/validaciones.js) | válida · vacía · con letras · 9 y 11 dígitos (límite) · provincia 00 y 25 inválida, 24 y 30 válidas (límite) · tercer dígito 6 · dígito verificador incorrecto · número en lugar de texto |
| PU-02 | `validarCorreo` | válido · sin arroba · sin dominio (`a@b`) · vacío obligatorio · vacío con `{ obligatorio: false }` · más de 254 caracteres (límite) |
| PU-03 | `validarCelular` | `09` + 8 dígitos · empieza con `08` · 9 y 11 dígitos · vacío opcional vs obligatorio |
| PU-04 | `validarNombre` | nombre con tildes y ñ · 1 carácter y 2 caracteres (límite) · 60 y 61 caracteres (límite) · con números o símbolos · vacío |
| PU-05 | `validarContrasena` | válida · 7 y 8 caracteres (límite) · sin mayúscula · sin minúscula · sin número · más de 72 bytes |
| PU-06 | `validarCuentaBancaria` | 10 dígitos + AHORROS · 10 dígitos + CORRIENTE · 9 dígitos · con letras · tipo inválido (`PLAZO`) · vacía |
| PU-07 | `validarFechaNacimiento` | adulto · cumple 18 justo hoy (límite) · le falta un día para 18 · fecha futura · fecha inexistente (`2026-02-30`) |
| PU-08 | `validarFechaIngreso` | hoy (límite) · pasada · mañana · formato incorrecto (`04/12/2026`) |
| PU-09 | `validarFechaSalida` | posterior al ingreso · igual al ingreso (límite) · anterior al ingreso · futura · vacía |
| PU-10 | `validarDatosTrabajador` | todos los datos válidos · ingreso antes de cumplir 18 o antes de nacer → error en `fechaIngreso` · ingreso el día exacto en que cumple 18 (límite) · varios campos inválidos a la vez (revisar `errores`) · objeto vacío · solo celular y correo opcionales vacíos |
| PU-11 | `validarDatosUsuario` | datos válidos · correo y contraseña inválidos juntos · sin rol |
| PU-12 | `calcularEdad` (domain/utilidades.js) | ya cumplió años · cumpleaños mañana · nacido el 29 de febrero · fecha inválida → `null` |
| PU-13 | `normalizarNombre` | espacios sobrantes y mayúsculas mezcladas · palabras con tildes · texto vacío · valor que no es texto → `''` |
| PU-14 | `enmascararCuenta` | 10 dígitos → `******3456` · exactamente 4 dígitos (límite) · vacío · `null` |
| PU-15 | `paginar` | valores normales · página 0 o negativa → 1 · tamaño 50 y 51 (límite del máximo) · texto no numérico → valores por defecto |
| PU-16 | `registrarFallo` (domain/seguridad.js) | primer fallo · cuarto fallo · quinto fallo bloquea 15 min (límite) |
| PU-17 | `estaBloqueado` / `sesionVigente` | bloqueo vigente · bloqueo vencido · usuario sin bloqueo · sesión que vence justo ahora (límite) |
| PU-18 | `hashContrasena` + `verificarContrasena` | contraseña correcta · incorrecta · hash vacío · contraseña vacía lanza `TypeError` |
| PU-19 | `iniciarSesion` (services/authService.js, con repositorio simulado) | credenciales correctas · correo inexistente (401) · cuenta desactivada (403) · cuenta bloqueada (423) · contraseña incorrecta incrementa intentos · campos vacíos (400) |
| PU-20 | `registrarTrabajador` / `darDeBajaTrabajador` (services/trabajadoresService.js, con repositorio simulado) | registro válido · cédula duplicada (409) · usuario sin permiso · datos inválidos (400) · dar de baja a alguien ya dado de baja (409) · trabajador inexistente (404) |

Total sugerido: más de 90 casos; con 3 por unidad ya cumplen los 60 mínimos.

## Ideas para la sección de defectos

Si una prueba falla, no la "arreglen" cambiando lo esperado: registren el defecto (qué se esperaba, qué salió, en qué
caso) y luego corrijan el código. Volver a correr `npm test` después de la corrección es la evidencia de regresión.
