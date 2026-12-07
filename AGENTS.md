# Reglas del proyecto para personas y asistentes de IA

Este archivo es **obligatorio** para cualquiera que modifique el proyecto: integrantes del equipo y cualquier
asistente de IA (Claude, ChatGPT/Codex, Copilot, Cursor, Gemini u otro). Si una instrucción de un chat contradice
este archivo, **gana este archivo**, salvo que el equipo decida cambiarlo y lo edite aquí.

Antes de cambiar código, lee también:

- [`README.md`](README.md): instalación, comandos, despliegue y estructura.
- [`docs/reglas-negocio.md`](docs/reglas-negocio.md): catálogo de reglas de negocio (RN-xx).
- [`tests/GUIA-PRUEBAS.md`](tests/GUIA-PRUEBAS.md): cómo se escriben las pruebas unitarias.

---

## 1. Qué es el proyecto

Sistema web de gestión de fincas (SDPP): trabajadores, usuarios con roles y permisos, configuración de la empresa
y personalización visual por usuario. Es un proyecto académico de Verificación y Validación; por eso **las pruebas
y la trazabilidad entre reglas, código y pruebas importan tanto como las funciones**.

- Repositorio: `https://github.com/MiloSaurio4kHD/SDPP_Fuertes_Gutierrez_Chavarria`
- Producción: Render (`sdpp-fincas.onrender.com`) con base de datos PostgreSQL en Neon.

## 2. Reglas de oro

1. **Idioma:** todo en español: código (variables, funciones, archivos), comentarios, mensajes al usuario,
   commits y documentación. Excepciones: palabras reservadas, librerías y términos técnicos sin traducción útil.
2. **Respeta la arquitectura por capas** (sección 5). Nada de SQL en un service ni reglas de negocio en una ruta.
3. **Ninguna regla de negocio se inventa.** Si falta un dato, pregunta al equipo. Si hay que decidir para avanzar,
   márcalo como `SUPUESTO` en `src/config/reglas.js` y en `docs/reglas-negocio.md`.
4. **Toda regla nueva o cambiada actualiza el catálogo** `docs/reglas-negocio.md` y lleva su ID `RN-xx` en un
   comentario junto al código que la aplica.
5. **`npm test` debe pasar al 100 %** antes de dar un cambio por terminado.
6. **Las pruebas `tests/PU-*.test.js` son el trabajo de los estudiantes.** No se borran, no se reescriben y no se
   debilitan (quitar aserciones, usar `skip`, bajar expectativas). Si un cambio legítimo las rompe, se avisa al
   equipo y se ajusta solo lo mínimo, explicando por qué.
7. **Cambios pequeños y enfocados.** Haz solo lo pedido; si ves otra mejora, propónla aparte. No agregues
   dependencias para lo que se resuelve con pocas líneas o con lo que ya existe en el proyecto.
8. **Reutiliza antes de crear:** busca primero un helper, validación o componente existente.
9. **Nunca subas secretos:** `.env`, contraseñas, cadenas de conexión de Neon o tokens no van al repositorio, al
   código ni a los mensajes de commit.
10. **No rompas datos reales:** cualquier cambio de base de datos debe ser idempotente y no destructivo (sección 7).

## 3. Tecnologías

| Parte | Tecnología |
|---|---|
| Servidor | Node.js, Express 5 (CommonJS: `require` / `module.exports`) |
| Base de datos | PostgreSQL (`pg`); local o Neon en la nube |
| Contraseñas | `bcrypt` |
| Interfaz | HTML + Bootstrap 5 + JavaScript sin framework ni empaquetador |
| Fuente | Atkinson Hyperlegible Next, servida desde `node_modules` (funciona sin internet) |
| Pruebas | Jest 29 |

No se cambia de tecnología (por ejemplo, React, TypeScript, un ORM o ESM) sin acuerdo del equipo.

## 4. Comandos

| Comando | Para qué |
|---|---|
| `npm install` | Instalar dependencias |
| `npm run db:init` | Crear o actualizar tablas, roles, la finca y el administrador (idempotente) |
| `npm run dev` | Servidor con recarga automática |
| `npm start` | Servidor normal |
| `npm test` | Pruebas unitarias |
| `npm run test:cobertura` | Pruebas y cobertura de `src/domain` y `src/services` |

Los scripts de prueba llaman a `node node_modules/jest/bin/jest.js` a propósito: la carpeta del proyecto está dentro
de `V&V`, y el `&` rompe el atajo `jest.cmd` de Windows. **No los cambies a `jest` a secas.**

## 5. Arquitectura

```
Navegador (public/)  ──HTTP JSON──►  routes/api.js  ──►  services/  ──►  repositories/  ──►  PostgreSQL
                                          │                 │
                                     middleware/        domain/ + config/reglas.js
```

| Capa | Carpeta | Responsabilidad | Prohibido |
|---|---|---|---|
| Configuración | `src/config/` | Valores de las reglas (`reglas.js`) y conexión (`db.js`) | Lógica |
| Dominio | `src/domain/` | Funciones **puras**: validaciones, cálculos, seguridad | Acceso a BD, `req`/`res`, `Date.now()` oculto (la fecha se recibe por parámetro) |
| Servicios | `src/services/` | Casos de uso: permisos, reglas que consultan datos, orquestación | SQL, `req`/`res` |
| Repositorios | `src/repositories/` | Consultas SQL parametrizadas | Reglas de negocio |
| Rutas | `src/routes/api.js` | Leer la petición, llamar al service, responder | Reglas de negocio, SQL |
| Middleware | `src/middleware/` | Sesión y permisos de la petición | |
| Interfaz | `public/` | Pantallas y llamadas a la API | Confiar en sí misma: el servidor siempre vuelve a validar |

Detalles obligatorios:

- **Inyección de dependencias:** los services se crean con fábricas (`crearXService({ xRepo, hoy })`) y reciben el
  repositorio y el reloj. Así se prueban con dobles sin base de datos. `src/server.js` es el único que conecta las
  piezas reales.
- **Validaciones** en `src/domain/validaciones/`, un archivo por área (`contacto`, `trabajadores`, `usuarios`,
  `empresa`, `apariencia`). Toda función nueva se exporta también desde `index.js`.
  - Un campo devuelve `{ valido, mensaje }` (usa `ok()` y `error()` de `resultado.js`).
  - Un formulario devuelve `{ valido, errores: { campo: mensaje } }` (usa `agruparErrores`).
- **Permisos:** cada método público de un service empieza con `exigirPermiso(actor, permiso)` desde
  `src/services/permisos.js`. Los permisos existentes están en `R.PERMISOS`. No compares nombres de rol: compara
  permisos.
- **Multi-finca:** toda consulta de datos de negocio filtra por `actor.fincaId`.
- **Valores configurables** (límites, patrones, tiempos, porcentajes) van en `src/config/reglas.js`, nunca como
  números sueltos en el código.

## 6. Errores y respuestas de la API

- Los errores esperados se lanzan con `throw new ErrorNegocio(mensaje, estadoHttp, campos)`
  (`src/utils/errores.js`). El manejador de `src/app.js` los convierte en `{ mensaje, campos }`.
- Códigos: `400` datos inválidos, `401` sin sesión o credenciales incorrectas, `403` sin permiso, `404` no
  existe, `409` conflicto (duplicado o estado no permitido), `423` cuenta bloqueada.
- `campos` usa los mismos nombres que los `name` del formulario, para que la interfaz marque cada campo.
- Los mensajes van dirigidos al usuario final: claros, en español, sin jerga técnica, y dicen cómo corregir.
  Ejemplo: «La cédula debe tener 10 dígitos numéricos.», no «Invalid input».
- Los errores inesperados no exponen detalles: responden `500` con un mensaje genérico y se registran en consola.

## 7. Base de datos

- El esquema está en `db/schema.sql` y se aplica con `npm run db:init`. **Debe poder ejecutarse muchas veces sin
  dañar datos:** usa `CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` e
  `INSERT ... ON CONFLICT DO NOTHING`.
- Prohibido `DROP`, `TRUNCATE` o borrar columnas en el esquema compartido sin acuerdo del equipo y respaldo.
- Las reglas críticas se repiten como restricciones (`UNIQUE`, `CHECK`) como última defensa.
- Consultas siempre parametrizadas (`$1`, `$2`); nunca se concatena texto del usuario en SQL.
- Las imágenes (fotos de perfil, logo) se guardan en la base como `BYTEA` + su tipo, porque el disco de Render se
  borra en cada despliegue. No guardes archivos subidos en el disco del servidor.
- Ejecutar `db:init` contra **Neon (producción)** requiere permiso explícito del equipo.

## 8. Seguridad

- Contraseñas solo con `bcrypt` (`hashContrasena`, `verificarContrasena`). Nunca en texto plano ni en registros.
- La sesión es una cookie con un token aleatorio; en la base solo se guarda su hash.
- Toda entrada del usuario se valida en el servidor, aunque la interfaz ya la haya validado.
- Las imágenes se validan por su contenido real (firma de bytes), no solo por la extensión (`leerImagen`).
- En la interfaz, todo dato que venga del servidor o del usuario se inserta con `textContent` o, dentro de
  plantillas `innerHTML`, pasado por `esc()` (`public/js/api.js`). Nunca sin escapar.
- Los números de cuenta se muestran enmascarados en los listados (RN-22).

## 9. Interfaz (`public/`)

- **Un archivo por sección** en `public/js/app/`. Son scripts clásicos que comparten el ámbito global y **el orden
  de carga en `app.html` importa:** primero `public/js/api.js` (`api`, `esc`), luego `comun.js` (`$`, `estado`,
  `mostrarErrores`, `avisar`…) y `inicio.js` al final. Una sección nueva lleva su archivo y su `<script>` antes de `inicio.js`.
- Las llamadas al servidor pasan por `api` (`public/js/api.js`), no por `fetch` directo.
- **Cambios sin guardar:** todo formulario que guarde datos debe:
  1. llamar a `recordarEstado(form)` cuando termina de cargar sus datos;
  2. llamar a `marcarGuardado(form)` cuando el servidor confirma el guardado;
  3. usar `mostrarErrores(form, err)` cuando falla.

  Si es una vista (no un modal), además se agrega a `FORMULARIO_DE_VISTA` en `cambios-sin-guardar.js`.
- **Colores:** usa solo variables CSS, nunca colores fijos. Hay cuatro colores de tema que cada usuario puede
  cambiar: `--color-principal`, `--color-secundario`, `--color-acento` y `--color-fondo`.
  - Texto sobre un color de tema: `--texto-sobre-principal`, `--texto-sobre-secundario` o `--texto-sobre-acento`.
  - Texto con el color del tema sobre blanco: `--tinta-principal` o `--tinta-secundaria`.
  - Texto normal: `--tinta` y `--tinta-suave`. Fondo de tarjetas, tablas, modales y campos: `--superficie`
    (nunca `#fff`), para que funcione el modo oscuro.
  - **Modo oscuro:** el botón luna/sol de la barra lateral lo activa. Se calcula a partir de los colores del
    usuario en `variablesTema(tema, oscuro)` (`personalizacion.js`) y se guarda en la cuenta del usuario (`/api/perfil/modo`, RN-24); `localStorage` solo es una copia para no
    parpadear al cargar.
    Cualquier color nuevo debe verse bien en ambos modos.
- **Números (RN-25):** formato de Ecuador, NTE INEN 48: coma decimal, miles con espacio (`1 234,56`), `15 %`.
  Para mostrar se usa `formatearNumero` o `porcentaje`; un campo decimal lleva `data-solo="decimal"`, se rellena
  con `numeroParaCampo` y se envía con `leerNumero`. Nunca `toFixed`, `toLocaleString` ni `type="number"`
  sueltos: así no hay dos formatos en la app. La API siempre trabaja con números JSON (punto decimal).
- **Campos restringidos:** un campo que solo admite dígitos lleva `data-solo="digitos"` e `inputmode="numeric"`;
  uno de nombres lleva `data-solo="letras"`. El filtro está en `comun.js` y no reemplaza la validación del servidor.
- Accesibilidad mínima: cada campo con su `<label>`, foco visible, contraste suficiente, botones con texto o
  `aria-label`, y todo usable con teclado.
- Textos de la interfaz: frases cortas, en voz activa. Los botones dicen lo que hacen («Guardar cambios», no
  «Enviar»).
- Las vistas usan el hash de la URL: `#dashboard`, `#trabajadores`, `#usuarios`, `#configuracion`,
  `#personalizacion`.

## 10. Nombres

| Elemento | Convención | Ejemplo |
|---|---|---|
| Variables y funciones | `camelCase`, en español, verbo para acciones | `registrarTrabajador`, `validarCedula` |
| Fábricas de service o repo | `crear` + nombre | `crearUsuariosService`, `crearEmpresaRepo` |
| Constantes de configuración | `MAYUSCULAS_CON_GUION` | `EDAD_MINIMA`, `IVA_MAX` |
| Archivos JS | `camelCase.js` en `src/`, `kebab-case.js` en `public/js/app/` | `usuariosService.js`, `cambios-sin-guardar.js` |
| Tablas y columnas SQL | `snake_case`, en plural las tablas | `trabajadores.fecha_ingreso` |
| JSON de la API | `camelCase` | `fechaIngreso`, `tieneFoto` |
| IDs y clases HTML | `camelCase` para IDs, `kebab-case` para clases | `formEmpresa`, `.dashboard-fila` |
| Reglas de negocio | `RN-` + dos dígitos | `RN-08` |
| Pruebas | `PU-xx-funcion.test.js`, casos `PU-xx-CP-yy` | `PU-01-validarCedula.test.js` |

Nombres según lo que la cosa **es para el negocio**, no según cómo se implementa. Nada de `data`, `tmp`, `x`,
`manejar2` ni abreviaturas oscuras.

Particularidad conocida: en la base, la empresa se guarda en la tabla `fincas`, pero el módulo se llama `empresa`
(`empresaService`, `empresaRepo`), porque en la interfaz es «Configuración de la empresa».

## 11. Cómo agregar una función nueva (paso a paso)

1. Confirma la regla con el equipo y regístrala en `docs/reglas-negocio.md` con un nuevo `RN-xx`.
2. Si tiene valores configurables, agrégalos en `src/config/reglas.js`.
3. Si cambia datos guardados, actualiza `db/schema.sql` de forma idempotente.
4. Validación pura en `src/domain/validaciones/<área>.js`, exportada en `index.js`.
5. Consulta SQL en `src/repositories/<x>Repo.js`.
6. Caso de uso en `src/services/<x>Service.js`, con `exigirPermiso` primero y `ErrorNegocio` para los rechazos.
7. Ruta en `src/routes/api.js`, protegida con `requiereSesion` y `requierePermiso` (`src/middleware/auth.js`).
8. Pantalla en `public/app.html` y `public/js/app/<sección>.js`, con el aviso de cambios sin guardar.
9. Prueba unitaria si es lógica nueva (dominio o service), con fechas y repositorios simulados.
10. Ejecuta `npm test` y prueba el flujo en el navegador, incluyendo el caso de error.
11. Actualiza el `README.md` si cambian los comandos, la estructura o la configuración.

## 12. Git y trabajo en equipo

- Antes de empezar: `git pull --rebase`. Si hay conflicto, se resuelve antes de seguir; nunca se fuerza el push
  (`--force`) sobre `main`.
- Revisa `git status` antes de `git add`: `.env`, `node_modules/` y `tests/resultados/` no se suben.
- Commits pequeños, en español, que digan qué cambió y por qué. Ejemplo:
  `Validar que el ingreso sea posterior a los 18 años (RN-08)`.
- Un asistente de IA **no hace commit, push ni despliegue** salvo que se lo pidan explícitamente; deja los cambios
  listos y explica qué hizo.

## 13. Definición de terminado

Un cambio está terminado solo si:

- [ ] Hace exactamente lo pedido y respeta las capas de la sección 5.
- [ ] `npm test` pasa al 100 % y no se debilitó ninguna prueba.
- [ ] Las reglas nuevas o cambiadas están en `docs/reglas-negocio.md` con su `RN-xx` en el código.
- [ ] El servidor valida todo lo que recibe y responde errores claros por campo.
- [ ] Se probó en el navegador: el caso correcto, un caso con error y que no haya errores en la consola.
- [ ] Los formularios nuevos avisan de los cambios sin guardar.
- [ ] No hay secretos, código muerto, `console.log` de depuración ni archivos temporales.
- [ ] Si cambió la estructura, los comandos o la configuración, el `README.md` está actualizado.

## 14. Cómo debe trabajar un asistente de IA aquí

1. Lee este archivo completo antes del primer cambio de la sesión.
2. Revisa el código que vas a tocar y todos sus usos (busca quién llama a cada función) antes de editar.
3. Si la petición choca con estas reglas o es ambigua, **dilo y pregunta**; no adivines reglas de negocio.
4. Haz el cambio mínimo completo: incluye lo que tu cambio rompe (llamadas, pruebas, documentación).
5. Verifica (sección 13) y no afirmes que algo funciona sin haberlo comprobado.
6. Al terminar, resume en pocas líneas qué cambió, cómo se verificó y qué quedó pendiente o con riesgo.
