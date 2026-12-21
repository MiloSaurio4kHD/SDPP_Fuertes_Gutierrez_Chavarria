# Sistema web parametrizable de gestión de labores y pagos para fincas

Proyecto del Grupo 4 de Verificación y Validación de Software (UTEQ, quinto semestre, paralelo B).
Integrantes: Chavarría Cuenca Tahiny Mel, Fuertes Arraes Edson Daniel y Gutiérrez Ortega Génesis Adriana.

**Módulo actual:** usuarios, roles y trabajadores. Incluye inicio de sesión con bloqueo por intentos fallidos,
roles con permisos, registro de trabajadores con su cuenta bancaria y un resumen con cifras.

**Tecnologías:** Node.js, Express 5, PostgreSQL, bcrypt, Bootstrap 5, JavaScript, Jest.

---

## Índice

1. [¿Qué necesito según lo que quiero hacer?](#1-qué-necesito-según-lo-que-quiero-hacer)
2. [Instalar los programas](#2-instalar-los-programas)
3. [Instalar el servidor de base de datos (PostgreSQL)](#3-instalar-el-servidor-de-base-de-datos-postgresql)
4. [Crear la base de datos](#4-crear-la-base-de-datos)
5. [Descargar el proyecto e instalar dependencias](#5-descargar-el-proyecto-e-instalar-dependencias)
6. [Configurar el archivo .env](#6-configurar-el-archivo-env)
7. [Crear las tablas y el administrador](#7-crear-las-tablas-y-el-administrador)
8. [Iniciar la aplicación](#8-iniciar-la-aplicación)
9. [Pruebas unitarias](#9-pruebas-unitarias)
10. [Trabajo en equipo con Git](#10-trabajo-en-equipo-con-git)
11. [Versión en línea con Neon y Render](#11-versión-en-línea-con-neon-y-render-opcional)
12. [Solución de problemas](#12-solución-de-problemas)
13. [Estructura del proyecto](#13-estructura-del-proyecto)
14. [Reglas pendientes de confirmar](#14-reglas-pendientes-de-confirmar)
15. [Verificación y validación (primer corte)](#15-verificación-y-validación-primer-corte)

---

## 1. ¿Qué necesito según lo que quiero hacer?

| Quiero... | Necesito | Pasos de esta guía |
|---|---|---|
| Solo ejecutar las **pruebas unitarias** | Git y Node.js | 2, 5 y 9 |
| Ejecutar la **aplicación completa** en mi computador | Git, Node.js y PostgreSQL | 2 a 8 |
| Ver la aplicación sin instalar nada | Solo un navegador y la dirección en línea | 11 |

Las pruebas unitarias **no usan la base de datos ni el servidor**. Si solo vas a probar código, no instales PostgreSQL.

---

## 2. Instalar los programas

### Git

1. Descarga el instalador desde https://git-scm.com/downloads.
2. Instálalo dejando las opciones por defecto.
3. Abre PowerShell y verifica:

   ```
   git --version
   ```

### Node.js

1. Descarga la versión **LTS** desde https://nodejs.org/. Se necesita la versión 20 o superior (el proyecto se desarrolló con la 22).
2. Instálalo dejando las opciones por defecto. Se instala junto con `npm`.
3. **Cierra y vuelve a abrir PowerShell** y verifica:

   ```
   node -v
   npm -v
   ```

Si algún comando dice que "no se reconoce", cierra todas las ventanas de PowerShell y abre una nueva. Si persiste, reinicia el computador.

---

## 3. Instalar el servidor de base de datos (PostgreSQL)

Solo hace falta para ejecutar la aplicación completa con base local. Si usarás únicamente la base en la nube (Neon), puedes saltar al paso 5.

1. Descarga el instalador para Windows desde https://www.postgresql.org/download/windows/ (botón *Download the installer*, de EDB). Se recomienda la versión 16 o superior.
2. Ejecuta el instalador. En la lista de componentes deja marcados:
   - **PostgreSQL Server**
   - **pgAdmin 4** (programa visual para ver la base de datos)
   - **Command Line Tools**
3. Cuando pida **la contraseña del superusuario `postgres`**, escribe una y **anótala**: la necesitarás en el archivo `.env`. Si la olvidas, hay que reinstalar o restablecerla.
4. En **Port** deja `5432`.
5. En **Locale** deja el valor por defecto.
6. Termina la instalación. Al final puede abrirse **Stack Builder**: es opcional, **cancélalo**.

PostgreSQL queda instalado como un servicio de Windows que **se inicia solo** con el computador. Para comprobarlo:

1. Pulsa `Windows + R`, escribe `services.msc` y Enter.
2. Busca `postgresql-x64-XX` (XX es la versión) y verifica que su estado sea **En ejecución**.
3. Si está detenido, clic derecho → **Iniciar**.

---

## 4. Crear la base de datos

La aplicación espera una base llamada **`sistema_fincas`**, vacía. Las tablas las crea el paso 7.

### Con pgAdmin (recomendado)

1. Abre **pgAdmin 4**. La primera vez te pide una contraseña maestra propia de pgAdmin (distinta de la de PostgreSQL); elige una y guárdala.
2. En el panel izquierdo, clic derecho en **Servers** → **Register** → **Server...**
3. Pestaña **General**: en *Name* escribe `Local`.
4. Pestaña **Connection**:
   - *Host name/address*: `localhost`
   - *Port*: `5432`
   - *Maintenance database*: `postgres`
   - *Username*: `postgres`
   - *Password*: la que elegiste en el paso 3
5. Pulsa **Save**.
6. Despliega `Local` → clic derecho en **Databases** → **Create** → **Database...**
7. En *Database* escribe `sistema_fincas` y pulsa **Save**.

### Con la línea de comandos (alternativa)

Si `psql` está en tu PATH:

```
psql -U postgres -c "CREATE DATABASE sistema_fincas;"
```

Te pedirá la contraseña del paso 3. Si dice que `psql` no se reconoce, usa pgAdmin.

---

## 5. Descargar el proyecto e instalar dependencias

1. Abre PowerShell en la carpeta donde guardarás el proyecto y clona el repositorio:

   ```
   git clone https://github.com/MiloSaurio4kHD/SDPP_Fuertes_Gutierrez_Chavarria.git
   cd SDPP_Fuertes_Gutierrez_Chavarria
   ```

2. Instala las dependencias (crea la carpeta `node_modules`, que no se sube a GitHub):

   ```
   npm install
   ```

   Pueden aparecer avisos de `npm warn`; no son errores. Si termina sin la palabra `ERR`, está bien.

> Si solo querías ejecutar las pruebas, ya puedes ir al [paso 9](#9-pruebas-unitarias).

---

## 6. Configurar el archivo .env

El archivo `.env` guarda los datos de conexión y **es personal: nunca se sube a GitHub** (ya está en `.gitignore`).

1. Crea tu `.env` a partir de la plantilla:

   ```
   Copy-Item .env.example .env
   notepad .env
   ```

2. Completa estos valores:

   | Variable | Qué poner |
   |---|---|
   | `PORT` | `3000` (puerto donde corre la aplicación) |
   | `PGHOST` | `localhost` |
   | `PGPORT` | `5432` |
   | `PGDATABASE` | `sistema_fincas` |
   | `PGUSER` | `postgres` |
   | `PGPASSWORD` | La contraseña de PostgreSQL del paso 3 |
   | `FINCA_NOMBRE` | Nombre de la finca inicial (ej. `Finca de prueba`) |
   | `ADMIN_NOMBRE` | Nombre del primer administrador |
   | `ADMIN_CORREO` | Correo con el que ingresarás (ej. `admin@finca.local`) |
   | `ADMIN_CONTRASENA` | Contraseña del administrador (elige una segura) |

3. Guarda el archivo. **No pongas comillas ni espacios** alrededor de los valores.

**Notas importantes**

- Si el `.env` tiene una línea `DATABASE_URL=...` (conexión a Neon), la aplicación usa **esa base en la nube** y **ignora** las variables `PG*`. Para trabajar con tu PostgreSQL local, borra esa línea o ponle `#` al inicio.
- La contraseña del administrador debe cumplir la política de contraseñas del sistema. Si no la cumple, el paso 7 mostrará el motivo.

---

## 7. Crear las tablas y el administrador

Con el servidor PostgreSQL en ejecución y el `.env` listo:

```
npm run db:init
```

Debe mostrar:

```
Base de datos lista.
Administrador creado: admin@finca.local
```

Este comando:
- crea todas las tablas (`db/schema.sql`),
- crea los roles base (Administrador y Trabajador),
- crea la finca inicial,
- crea el primer administrador con el correo y la contraseña del `.env`.

Se puede ejecutar varias veces sin duplicar datos. **Si el administrador ya existía, no cambia su contraseña.** Para cambiarla, usa el script de restablecimiento:

```
node db/restablecer-admin.js
```

Restablece la contraseña del administrador con la que esté en `ADMIN_CONTRASENA` y además quita el bloqueo por intentos fallidos.

---

## 8. Iniciar la aplicación

```
npm start
```

Abre http://localhost:3000 e ingresa con `ADMIN_CORREO` y `ADMIN_CONTRASENA`.

- **Deja esa ventana de PowerShell abierta** mientras uses la aplicación. Para detenerla, pulsa `Ctrl+C`.
- Si cambias el `.env`, **detén y vuelve a iniciar** el servidor: solo lo lee al arrancar.

### Modo desarrollo

```
npm run dev
```

Reinicia el servidor automáticamente cuando cambias código del backend. Los cambios en `public/` (HTML, CSS y JavaScript del navegador) se ven recargando la página con `F5`.

### Ver la base de datos

En pgAdmin: `Servers` → `Local` → `Databases` → `sistema_fincas` → `Schemas` → `public` → `Tables`. Clic derecho en una tabla → **View/Edit Data** → **All Rows**.

---

## 9. Pruebas unitarias

No necesitan PostgreSQL, ni la base de datos, ni el servidor encendido.

| Comando | Qué hace |
|---|---|
| `npm test` | Ejecuta todas las pruebas y muestra cada caso con su tiempo. |
| `npm run test:reporte` | Igual, y guarda `tests/resultados/resultados.json` con el estado y la duración de cada caso. |
| `npm run test:cobertura` | Mide qué parte del código ejecutan las pruebas (informe en `tests/resultados/cobertura/index.html`). |
| `npx jest tests/PU-01` | Ejecuta solo los archivos de la unidad PU-01. |
| `npm run lint` | Análisis estático del código con ESLint (configuración en `eslint.config.js`). |

Las pruebas van en `tests/` con nombres como `PU-01-validarCedula.test.js`, y cada caso lleva su ID en el nombre
(`PU-01-CP-01 ...`). Las 24 unidades (PU-01 a PU-24) y la forma de simular repositorios y fechas están en
[`tests/GUIA-PRUEBAS.md`](tests/GUIA-PRUEBAS.md).

Después de cambiar el código, se vuelve a ejecutar `npm test`: esa es la prueba de regresión.

---

## 10. Trabajo en equipo con Git

Las reglas de trabajo (arquitectura, nombres, reglas de negocio, pruebas y definición de terminado) están en
[`AGENTS.md`](AGENTS.md). Son obligatorias para todo el equipo y para cualquier asistente de IA.

Antes de empezar a trabajar:

```
git pull
```

Después de cambiar algo:

```
git status
git add .
git commit -m "Descripción corta del cambio"
git push
```

**Antes de `git add .`, revisa con `git status` que `.env` no aparezca en la lista.** Nunca se suben `.env` ni `node_modules`.

Si dos personas cambian el mismo archivo, Git avisará de un conflicto al hacer `git pull`; hay que resolverlo antes de continuar.

---

## 11. Versión en línea con Neon y Render (opcional)

Sirve para que el equipo vea la aplicación sin instalar nada. GitHub Pages **no** sirve: solo publica archivos estáticos y esta aplicación necesita servidor y base de datos.

Se usa **Neon** (base de datos PostgreSQL en la nube) y **Render** (servidor Node).

### 11.1 Base de datos en Neon

1. Crea una cuenta en https://neon.com y un proyecto nuevo.
2. Copia la cadena de conexión (*Connection string*). Tiene la forma `postgresql://usuario:clave@host/neondb?sslmode=require`.
3. En tu `.env` local agrega la línea `DATABASE_URL=` con esa cadena. En el mismo archivo, pon una `ADMIN_CONTRASENA` segura.
4. Ejecuta `npm run db:init`. Así se crean las tablas y el administrador en Neon.
5. Cuando quieras volver a la base local, comenta la línea `DATABASE_URL` en el `.env`.

> La cadena de conexión contiene tu contraseña de base de datos. **No la compartas, no la pegues en chats y no la subas a GitHub.**

### 11.2 Servidor en Render

1. Crea una cuenta en https://render.com e inicia sesión con GitHub.
2. Pulsa **New → Web Service** y elige este repositorio.
3. Configura:
   - *Build Command*: `npm install`
   - *Start Command*: `npm start`
   - *Instance Type*: **Free**
4. En *Environment* agrega:
   - `DATABASE_URL`: la misma cadena de Neon.
   - `NODE_ENV`: `production`
5. Pulsa **Create Web Service**. Render entrega una dirección `https://....onrender.com`.

Cada `git push` a la rama principal vuelve a publicar la aplicación automáticamente.

### Limitaciones del plan gratuito

- Render duerme el servicio tras 15 minutos sin visitas; la primera carga después tarda cerca de un minuto.
- Usa **solo datos ficticios**: la dirección es pública y cualquiera que la conozca puede ver la pantalla de ingreso.
- No uses la base de datos gratuita de Render: expira a los 30 días. Por eso se usa Neon.

---

## 12. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `node`, `npm` o `git` "no se reconoce" | La terminal se abrió antes de instalar | Cierra todas las ventanas de PowerShell y abre una nueva; si persiste, reinicia. |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL no está en ejecución | Abre `services.msc` e inicia el servicio `postgresql-x64-XX`. |
| `password authentication failed for user "postgres"` | `PGPASSWORD` incorrecta en el `.env` | Corrige la contraseña en el `.env` y reinicia el servidor. |
| `database "sistema_fincas" does not exist` | Falta crear la base | Haz el [paso 4](#4-crear-la-base-de-datos). |
| `Complete FINCA_NOMBRE, ADMIN_NOMBRE...` | Faltan variables en el `.env` | Revisa el [paso 6](#6-configurar-el-archivo-env). |
| `ADMIN_CONTRASENA: ...` | La contraseña no cumple la política | Usa una más larga y con mayúscula, minúscula y número. |
| `EADDRINUSE: address already in use :::3000` | Hay otro servidor usando el puerto 3000 | Ejecuta `taskkill /F /IM node.exe` y vuelve a iniciar. |
| La página sigue cargando aunque cerraste las terminales | Un servidor viejo quedó en segundo plano | Ejecuta `taskkill /F /IM node.exe`. |
| "La cuenta está bloqueada por intentos fallidos" | 5 intentos fallidos (se bloquea 15 minutos) | Ejecuta `node db/restablecer-admin.js` y haz un solo intento. |
| Ingresas y no coincide la contraseña | El servidor usa otra base distinta a la que inicializaste | Revisa si el `.env` tiene `DATABASE_URL`, reinicia el servidor y vuelve a ejecutar `node db/restablecer-admin.js`. |
| Advertencia `SECURITY WARNING: The SSL modes...` al usar Neon | Aviso de un cambio futuro de la librería `pg` | No es un error; se puede ignorar. |
| Cambié el `.env` y no hace efecto | El servidor lo lee solo al iniciar | Detén con `Ctrl+C` y ejecuta `npm start` otra vez. |

---

## 13. Estructura del proyecto

```
db/schema.sql                 Tablas de la base de datos
db/inicializar.js             Crea tablas, roles base, la finca y el primer administrador
db/restablecer-admin.js       Restablece la contraseña del administrador y quita el bloqueo
src/config/db.js              Conexión a PostgreSQL (variables PG* o DATABASE_URL)
src/config/reglas.js          Reglas de negocio configurables (límites, intentos, edad mínima)
src/domain/validaciones/       Validaciones por área: contacto, trabajadores, usuarios, empresa, apariencia
src/domain/                   Utilidades y seguridad (funciones puras)
src/repositories/             Consultas SQL
src/services/                 Reglas que consultan datos: autenticación, usuarios, trabajadores, empresa y permisos
src/middleware/               Autenticación y permisos
src/routes/api.js             Rutas REST bajo /api
public/js/app/                Interfaz web, un archivo por sección (comun.js primero, inicio.js al final)
docs/reglas-negocio.md        Catálogo de reglas de negocio (RN-xx) con su código y su prueba
tests/                        Pruebas unitarias (Jest) y su guía
docs/deberes/                 Actividades 1 a 6 de V&V del primer corte (PDF)
neon.ts                       Configuración de Neon (generada por la CLI de Neon)
.env.example                  Plantilla del archivo .env
```

---

## 14. Reglas pendientes de confirmar

En `src/config/reglas.js` hay valores marcados como SUPUESTO: política de contraseñas, bloqueo tras 5 intentos
durante 15 minutos, sesión de 8 horas y edad mínima de 18 años. Deben confirmarse con la administración de la finca.

---

## 15. Verificación y validación (primer corte)

Docente: Ing. José Steven Cordero Bazurto.

### Evidencias en el repositorio

| Ruta | Contenido |
|---|---|
| `tests/` | 24 pruebas unitarias (PU-01 a PU-24) con Jest |
| `tests/GUIA-PRUEBAS.md` | Guía para ejecutar e interpretar las pruebas |
| `tests/resultados/cobertura/` | Último informe de cobertura generado |
| `docs/reglas-negocio.md` | Catálogo de reglas de negocio con trazabilidad a las pruebas |
| `eslint.config.js` | Configuración de ESLint para el análisis estático |
| `docs/evidencias/` | Reportes de ESLint: inicial, tras configurar y final |
| `docs/deberes/` | Actividades 1 a 6: fundamentos, estrategia, métricas, verificación de requisitos y diseño, análisis estático y pruebas unitarias |

### Manejo de excepciones

- **Validaciones de dominio** (`src/domain/validaciones/`): revisan cada dato antes de guardarlo (cédula, celular, fechas, cuenta bancaria) y devuelven el error indicando el campo.
- **Servicios** (`src/services/`): lanzan `ErrorNegocio` (`src/utils/errores.js`) con su código HTTP: 400 dato inválido, 401 credenciales incorrectas, 403 sin permiso, 404 no existe, 409 duplicado y 423 cuenta bloqueada.
- **Manejador central** (`src/app.js`): devuelve al usuario un mensaje claro. Si el error es inesperado responde 500 con un mensaje genérico y deja el detalle solo en la consola del servidor.
- **Conexión a la base de datos** (`src/config/db.js`): `pool.on('error')` registra la caída de una conexión inactiva de PostgreSQL sin detener la aplicación.

### Gestión del proyecto

El trabajo se organizó con Scrum en Jira, en sprints semanales del 26 de octubre al 20 de diciembre de 2026:
https://sdpp-fuertes-gutierrez-chavarria.atlassian.net/jira/software/projects/SDPP/boards/1