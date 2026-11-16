# Informe técnico — Backend de Jireh Regalería con SDD + Harness Engineering

> **Para:** Sofía, Milagros y Julián (equipo del proyecto E-commerce Jireh Regalería)
> **Fecha:** 15/11/2026
> **Alcance de este informe:** todo lo que se hizo sobre el repositorio `jireh-web-real` para construir el backend definitivo, la metodología aplicada (Spec Driven Development estilo Kiro + Harness Engineering), cómo verificarlo, cómo desplegarlo y qué queda pendiente.

---

## Índice

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Punto de partida: diagnóstico del repositorio](#2-punto-de-partida-diagnóstico-del-repositorio)
3. [Conceptos: qué es SDD y qué es Harness Engineering](#3-conceptos-qué-es-sdd-y-qué-es-harness-engineering)
4. [SDD aplicado: todo lo que se hizo, paso a paso](#4-sdd-aplicado-todo-lo-que-se-hizo-paso-a-paso)
5. [Harness aplicado: guías, sensores y límites](#5-harness-aplicado-guías-sensores-y-límites)
6. [Arquitectura del backend](#6-arquitectura-del-backend)
7. [Estructura de carpetas y archivo por archivo](#7-estructura-de-carpetas-y-archivo-por-archivo)
8. [Modelo de datos](#8-modelo-de-datos)
9. [API: endpoints y contrato](#9-api-endpoints-y-contrato)
10. [Seguridad](#10-seguridad)
11. [Tests y trazabilidad](#11-tests-y-trazabilidad)
12. [Cambios en el frontend](#12-cambios-en-el-frontend)
13. [Verificación realizada](#13-verificación-realizada)
14. [Cómo correrlo en local](#14-cómo-correrlo-en-local)
15. [Cómo desplegarlo en Netlify](#15-cómo-desplegarlo-en-netlify)
16. [Cómo seguir trabajando con este método](#16-cómo-seguir-trabajando-con-este-método)
17. [Pendientes, limitaciones y riesgos](#17-pendientes-limitaciones-y-riesgos)
18. [Relación con el informe de la cátedra (Etapas 1–3)](#18-relación-con-el-informe-de-la-cátedra-etapas-13)
19. [Glosario](#19-glosario)

---

## 1. Resumen ejecutivo

- Se reemplazó el `server.js` original (que guardaba todo **en memoria**) por un **backend real y persistente**, respetando el stack definido en la Etapa 2 (A.3):
  **Node.js + Express** ejecutado como **Netlify Function**, **MongoDB Atlas + Mongoose**, **JWT + bcrypt** para el panel y **Cloudinary** para imágenes.
- Se trabajó con **Spec Driven Development (SDD) al estilo Kiro**: primero se escribieron los requisitos (39 criterios con IDs `REQ-x.y` en notación EARS), después el diseño y después el plan de tareas; recién entonces el código.
- Se armó un **harness** (arnés) alrededor del repositorio para que cualquier agente de IA (Claude Code, Kiro, Cursor, Copilot) o persona del equipo trabaje dentro de reglas verificables: archivos de contexto, hooks automáticos, un chequeo de trazabilidad spec↔tests, CI en GitHub y permisos restringidos.
- Resultado verificado: **42 tests automáticos en verde**, **39/39 requisitos cubiertos**, build de Vite OK, prueba de punta a punta con servidor real (seed → crear admin → login → alta de producto) y prueba visual del panel en Chrome.
- Se corrigieron **problemas de seguridad graves** del código anterior (contraseña del panel en el frontend, endpoint que permitía conectar el servidor a cualquier base de datos, escrituras sin autenticación).

**Números:** ~1.800 líneas de JavaScript nuevas (backend, scripts, tests, cliente API) · 15 endpoints · 5 colecciones · 5 archivos de test · 4 documentos de steering · 3 documentos de spec · 2 hooks de Kiro · 1 hook de Claude Code · 1 workflow de CI.

---

## 2. Punto de partida: diagnóstico del repositorio

Antes de escribir nada se revisaron el repo y el PDF de la Etapa 3. Hallazgos:

| # | Problema encontrado | Impacto | Cómo quedó |
|---|---|---|---|
| 1 | `server.js` guardaba productos y configuración en variables (`let productsDatabase = [...]`). | Todo cambio de la propietaria se perdía al reiniciar. En Netlify (serverless) se perdería **entre requests**. | Persistencia en MongoDB con Mongoose. |
| 2 | MongoDB se conectaba pero **no se usaba** para nada. | Falsa sensación de que E3 estaba completo. | Todos los endpoints leen/escriben en Mongo. |
| 3 | Contraseña del panel **hardcodeada en el frontend**: `jireh2026`, `admin` o `marisa`, y además la pista se mostraba en pantalla. | Cualquiera que abriera el código del navegador entraba al panel. | Login real contra el backend con bcrypt + JWT. |
| 4 | Los endpoints `POST/PUT/DELETE` **no tenían autenticación**. | Cualquiera podía borrar o cambiar precios con un `curl`. | Todas las escrituras exigen JWT válido. |
| 5 | `POST /api/db-connect` recibía una URI y conectaba el servidor a esa base, sin auth. | Riesgo serio (redirigir datos a una base ajena / SSRF). | **Eliminado**, y el formulario del panel también. |
| 6 | Las imágenes usaban rutas `/src/assets/images/...`. | Esas rutas solo existen con el servidor de desarrollo de Vite; **en producción daban 404**. | Imágenes copiadas a `public/images/` y rutas actualizadas. |
| 7 | El modal de producto **no tenía campo de imagen**. | E2 exige "crear un producto **con imagen** en ≤ 5 min". | Botón de subida de foto a Cloudinary. |
| 8 | El panel "guardaba localmente" si la API fallaba. | La propietaria veía cambios que en realidad no se habían guardado. | La pantalla solo cambia si el servidor confirmó. |
| 9 | `npm install` fallaba por un conflicto `esbuild ^0.25` vs `vite 8`. | No se podía instalar con npm. | `esbuild` actualizado a `^0.28`. |
| 10 | Convivían `bun.lock` desactualizado y npm. | Ambigüedad de gestor de paquetes en Netlify/CI. | Se eliminó `bun.lock`; se usa **npm** (`package-lock.json`). |

> Nota: el informe de la Etapa 3 marca "3.2 Backend: API de productos" y "3.3 Backend: autenticación" al 100 %. Con este trabajo esas actividades quedan realmente completas (antes la API era en memoria y la autenticación estaba en el cliente).

---

## 3. Conceptos: qué es SDD y qué es Harness Engineering

### 3.1 Spec Driven Development (SDD) al estilo Kiro

**Kiro** es un IDE de AWS orientado a agentes de IA que popularizó un flujo de trabajo donde **la especificación es el artefacto principal** y el código se deriva de ella. Cada funcionalidad tiene una carpeta `.kiro/specs/<feature>/` con tres documentos, que se escriben **en orden** y se aprueban antes de pasar al siguiente:

| Documento | Responde | Contenido |
|---|---|---|
| `requirements.md` | **¿QUÉ** debe hacer el sistema? | Historias de usuario + criterios de aceptación en notación **EARS**. |
| `design.md` | **¿CÓMO** lo va a hacer? | Arquitectura, modelo de datos, contrato de API, decisiones y estrategia de pruebas. |
| `tasks.md` | **¿EN QUÉ PASOS?** | Lista de tareas chicas, verificables, cada una vinculada a sus requisitos. |

Además existe el **steering** (`.kiro/steering/*.md`): documentos de contexto **permanente** (producto, stack, estructura, reglas) que el agente carga siempre o cuando toca ciertos archivos, para no tener que repetirlos en cada pedido.

**EARS** (Easy Approach to Requirements Syntax) es una forma estandarizada de escribir requisitos sin ambigüedad. Patrones usados:

| Patrón | Plantilla | Ejemplo del proyecto |
|---|---|---|
| Evento | CUANDO `<evento>` EL SISTEMA DEBERÁ `<respuesta>` | CUANDO un visitante solicita `GET /api/products` EL SISTEMA DEBERÁ responder 200… |
| Condición indeseada | SI `<condición>` ENTONCES EL SISTEMA DEBERÁ… | SI el slug ya existe ENTONCES EL SISTEMA DEBERÁ responder 409. |
| Estado | MIENTRAS `<estado>`… | MIENTRAS `NODE_ENV=production`, SI falta `JWT_SECRET`… NO DEBERÁ iniciar. |
| Ubicuo | EL SISTEMA DEBERÁ… | EL SISTEMA DEBERÁ ignorar campos no definidos en el contrato. |

### 3.2 Harness Engineering

Un **harness** (arnés) es todo lo que rodea al modelo de IA para que trabaje bien: **el modelo es el motor; el harness es el chasis, los frenos y el tablero**. En la práctica se compone de:

| Componente | Función | Ejemplo en este repo |
|---|---|---|
| **Guías** (feedforward) | Dar contexto y reglas **antes** de que el agente actúe. | `AGENTS.md`, `CLAUDE.md`, `.kiro/steering/*`, `openapi.yaml`. |
| **Sensores** (feedback) | Detectar errores **después** de que actúa, de forma determinística. | Tests, `npm run trace`, build, CI. |
| **Bucle de corrección** | Devolver el error al agente como próxima instrucción. | Hooks post-edición (exit code 2 → feedback al agente). |
| **Límites** | Impedir acciones peligrosas. | Permisos `deny` (no leer `.env`, no seed en prod, no `push --force`). |
| **Definición de terminado** | Criterio objetivo de "listo". | `npm run check` en verde. |

### 3.3 Por qué combinarlos

- **SDD sin harness**: hay una spec linda, pero nada garantiza que el código la cumpla; con el tiempo spec y código se separan.
- **Harness sin SDD**: los tests verifican *algo*, pero no está claro *qué* debía hacerse ni por qué.
- **Juntos**: cada requisito tiene un ID → cada test cita ese ID → un script verifica que no falte ninguno → los hooks y la CI corren ese script siempre. **La spec se vuelve ejecutable.**

```
  requirements.md ──(IDs REQ-x.y)──► tests/*.test.js ──► npm run trace ──┐
        │                                                                 ├─► npm run check ──► CI / hooks
  design.md ──► código en server/ ──► npm test (Mongo real) ─────────────┤
        │                                                                 │
  tasks.md ──► una tarea por vez ──► vite build ─────────────────────────┘
```

---

## 4. SDD aplicado: todo lo que se hizo, paso a paso

### Paso 0 — Recolección de contexto
- Lectura del PDF de Etapas 1–3: alcance definitivo (1.2), entregables E1–E10 (1.3), límites (1.4), stack (A.3), objetivos SMART (A.1), riesgos (R1–R10).
- Lectura del código: `server.js`, `server/db.js`, `App.jsx`, `AdminPanel.jsx`, `OrderDrawer.jsx`, `initialProducts.js`.
- Se identificó el **contrato que el frontend ya usaba** (`{ total, products }`, campos `id, name, category, price…`) para no romperlo.

### Paso 1 — Steering (`.kiro/steering/`)
Cuatro documentos de contexto permanente:

| Archivo | Cuándo se carga | Qué dice |
|---|---|---|
| `product.md` | Siempre | Qué es Jireh, usuarios (visitante y propietaria), objetivos O3/O4/O5, y **lo que está fuera de alcance** (pagos, envíos, registro de clientes, inventario numérico, multi-admin). Instrucción explícita: *si una tarea lo necesita, frenar y proponer una spec*. |
| `tech.md` | Siempre | Stack fijado (no se cambia sin ADR), restricciones de Netlify Free (6 MB, 10 s, sin estado en memoria), tabla de comandos, variables de entorno. |
| `structure.md` | Siempre | Árbol de carpetas, convenciones (rutas en plural, formato de error único, `id` en vez de `_id`, `asyncHandler`, nombres de test con `[REQ-x.y]`, mensajes en español rioplatense). |
| `security.md` | Solo al tocar `server/**/*.js` | 9 reglas no negociables, cada una con el REQ que la verifica. |

El front-matter (`inclusion: always` / `inclusion: fileMatch`) es el formato de Kiro para decidir cuándo cargar cada documento.

### Paso 2 — Requisitos (`.kiro/specs/backend-api/requirements.md`)
**8 requisitos, 39 criterios EARS.** Cada requisito empieza con una historia de usuario y cada criterio tiene ID:

| Requisito | Historia | Criterios |
|---|---|---|
| **1. Catálogo público** | Como visitante, quiero ver y buscar el catálogo desde el celular. | REQ-1.1 listado ordenado · 1.2 filtro por categoría · 1.3 búsqueda sin mayúsculas/acentos y sin inyección de regex · 1.4 filtro de disponibles · 1.5 detalle y 404 · 1.6 forma del JSON sin campos internos |
| **2. Categorías** | Como propietaria, quiero administrar las categorías. | REQ-2.1 listado ordenado · 2.2 alta con slug válido · 2.3 409 si se repite · 2.4 edición (slug inmutable) · 2.5 no borrar si tiene productos |
| **3. Gestión de productos** | Como propietaria, quiero dar de alta/editar/borrar/marcar agotado en < 5 min (O5). | REQ-3.1 alta · 3.2 validación con detalle por campo · 3.3 categoría inexistente · 3.4 edición parcial · 3.5 borrado · 3.6 imagen https o ruta relativa · 3.7 ignorar campos extra |
| **4. Autenticación** | Como propietaria, quiero que solo yo pueda modificar el catálogo (R7). | REQ-4.1 login OK · 4.2 mismo 401 para usuario o clave mala · 4.3 escrituras sin token → 401 · 4.4 solo hash bcrypt · 4.5 bloqueo a los 5 fallos · 4.6 `/auth/me` · 4.7 invalidar tokens al cambiar clave |
| **5. Configuración** | Como propietaria, quiero cambiar el WhatsApp sin tocar código (E5). | REQ-5.1 valores por defecto · 5.2 sanitizar y validar el número · 5.3 persistencia |
| **6. Imágenes** | Como propietaria, quiero subir la foto desde el celular. | REQ-6.1 firma Cloudinary sin exponer el secreto · 6.2 503 si no está configurado |
| **7. Operación y seguridad** | (transversal) | REQ-7.1 health sin datos sensibles · 7.2 errores sin stack · 7.3 no existe `/db-connect` · 7.4 cabeceras de seguridad · 7.5 límite de 100 KB · 7.6 no arrancar sin `JWT_SECRET` en prod · 7.7 404 JSON |
| **8. Datos iniciales** | (operación) | REQ-8.1 seed idempotente · 8.2 `create-admin` rota la clave y cierra sesiones |

Al final del documento hay una sección **"Fuera de esta spec"** con candidatas a specs futuras (contador anónimo de pedidos para medir O1/O2, borrar la imagen de Cloudinary al borrar un producto, cambio de contraseña desde el panel). Esto es SDD aplicado al **control de alcance** (riesgo R3).

### Paso 3 — Diseño (`.kiro/specs/backend-api/design.md`)
Contiene:
1. **Diagrama de arquitectura** (navegador → Netlify Function → Atlas; subida directa a Cloudinary; armado del mensaje de WhatsApp en el frontend).
2. **Modelo de datos**: 5 colecciones con campos e índices (ver sección 8).
3. **Tabla de endpoints** con auth y requisitos que cubre cada uno.
4. **7 decisiones (mini-ADRs)** con la alternativa descartada y el motivo:

| # | Decisión | Descartado | Motivo |
|---|---|---|---|
| D1 | Subida **firmada directa** a Cloudinary | Pasar el archivo por la función | Límite de 6 MB / 10 s de Netlify Functions. |
| D2 | Rate-limit del login **guardado en Mongo** | `express-rate-limit` en memoria | En serverless cada instancia tiene su propia memoria → el límite no funcionaría. |
| D3 | `tokenVersion` dentro del JWT | Lista negra de tokens | Permite cerrar todas las sesiones al cambiar la clave con una sola lectura. |
| D4 | Admin en la colección `adminusers` | Hash en variable de entorno | Cambiar la clave no exige redeploy. |
| D5 | **Eliminar** `/api/db-connect` | Protegerlo con JWT | No es un caso de uso del negocio; es pura superficie de ataque. |
| D6 | Búsqueda con `searchText` normalizado + regex escapado | Índice `$text` de Mongo | `$text` no encuentra palabras parciales ("bibl" → "Biblia"); para ~40–200 productos alcanza. |
| D7 | Imágenes del seed en `public/images/` | Dejar `/src/assets/` | Esas rutas daban 404 en producción. |

5. **Manejo de errores** (qué error se traduce a qué código HTTP).
6. **Estrategia de pruebas** y **3 propiedades de corrección** (invariantes):
   - **P1**: ninguna respuesta contiene `_id`, `__v`, `passwordHash` ni `searchText`.
   - **P2**: ninguna escritura sin JWT válido modifica la base (se cuentan documentos antes y después).
   - **P3**: correr el seed dos veces es igual que correrlo una vez.

### Paso 4 — Plan de tareas (`.kiro/specs/backend-api/tasks.md`)
8 bloques de tareas con checkboxes; cada subtarea lista sus requisitos (`_Requisitos: REQ-x.y_`):

1. Base del servidor (config, db, app, eliminar `/db-connect`)
2. Modelos y datos iniciales (modelos, seed, create-admin)
3. Autenticación (login, rate-limit, middleware, `/me`)
4. Catálogo (listado con filtros, detalle, CRUD de productos y categorías)
5. Configuración e imágenes
6. Despliegue (Netlify Function, `netlify.toml`, `openapi.yaml`)
7. Integración con el frontend (cliente API, login real, subida de fotos)
8. **Pendiente — requiere a la propietaria / al equipo** (Atlas, Cloudinary, seed en producción, prueba de usabilidad)

Bloques 1–7 marcados `[x]` (con `npm run check` en verde); el bloque 8 queda abierto.

### Paso 5 — Implementación guiada por la spec
- Por cada criterio se escribió un test cuyo nombre empieza con el ID (`it('[REQ-4.2] mismo 401 …')`).
- El código vive en `server/` siguiendo `structure.md`.
- El contrato HTTP se volcó a **`openapi.yaml`** (OpenAPI 3.1), que es la fuente de verdad para el frontend.

### Paso 6 — Verificación
- `npm run trace` → 39 requisitos, 39 cubiertos.
- `npm test` → 42 tests en verde contra una MongoDB real.
- **Prueba de mutación manual**: se rompió el código a propósito (se quitó la protección de un `DELETE` y se dejó de escapar el regex de búsqueda) y los tests **fallaron** como correspondía. Esto confirma que los tests realmente vigilan lo que dicen vigilar.
- Prueba punta a punta y prueba visual (sección 13).

---

## 5. Harness aplicado: guías, sensores y límites

### 5.1 Guías (contexto antes de actuar)

| Archivo | Para quién | Contenido |
|---|---|---|
| `AGENTS.md` | Cualquier agente (estándar abierto que leen Claude Code, Cursor, Copilot, etc.) | 1) Qué leer antes de codificar · 2) Reglas mientras implementa (una tarea por vez, test primero, no cambiar el stack, actualizar `openapi.yaml`) · 3) **Definición de terminado** = `npm run check` · 4) Límites duros · 5) Mapa rápido de archivos. |
| `CLAUDE.md` | Claude Code | Importa `AGENTS.md` (`@AGENTS.md`) y agrega: los hooks corren solos; para tareas grandes, usar un subagente revisor que vea solo la spec y el diff. |
| `.kiro/steering/*` | Kiro (y legible por cualquiera) | Ver Paso 1. |
| `openapi.yaml` | Agentes y frontend | Contrato exacto de cada endpoint. |
| `README.md` | Personas | Puesta en marcha, despliegue, resumen del método. |

### 5.2 Sensores (verificación determinística)

| Comando | Qué verifica | Cuándo corre |
|---|---|---|
| `npm run trace` (`scripts/check-traceability.js`) | 1) Todo `REQ-x.y` de la spec tiene al menos un test. 2) Ningún test cita un REQ inexistente (detecta IDs mal tipeados o tests huérfanos). 3) Toda tarea `[x]` de `tasks.md` cita requisitos existentes. | Hooks, CI, `check` |
| `npm test` (Vitest + Supertest) | Comportamiento HTTP real contra **MongoDB real** (no mocks). | Hooks, CI, `check` |
| `npm run build` | Que el frontend compile. | CI, `check` |
| `npm run check` | Los tres anteriores en cadena. **Gate obligatorio.** | Manual, CI |

### 5.3 Bucle de corrección (hooks)

| Hook | Herramienta | Disparador | Acción |
|---|---|---|---|
| `.kiro/hooks/spec-trace-on-save.kiro.hook` | Kiro | Guardar `server/**`, `tests/**` o `.kiro/specs/**` | Pide al agente correr `trace` + `test` y corregir sin desactivar tests. |
| `.kiro/hooks/security-review.kiro.hook` | Kiro | Guardar `server/routes/**` o `server/middleware/**` | Pide revisar contra `security.md` y reportar hallazgos (sin cambiar código sin confirmación). |
| `.claude/settings.json` → `scripts/hooks/post-edit.js` | Claude Code | Cada `Edit`/`Write` | Si el archivo es de `server/`, `tests/` o la spec, corre `trace` y los tests; si fallan, sale con **código 2** y Claude Code le devuelve el error al agente como feedback inmediato. Se probó: ignora archivos ajenos (exit 0) y corre la suite sobre archivos del backend. |

### 5.4 Límites (permisos)
En `.claude/settings.json` → `permissions.deny`:
- No leer `.env` ni `.env.*` (los secretos no entran al contexto del agente).
- No `git push --force`.
- No `npm run seed` ni `npm run create-admin` (son operaciones sobre datos reales: las hace una persona).

### 5.5 CI (`.github/workflows/ci.yml`)
En cada push a `main` y en cada Pull Request: `npm ci` → cache del binario de MongoDB → `npm run check`. En GitHub los tests usan `mongodb-memory-server` (descarga un MongoDB temporal).

---

## 6. Arquitectura del backend

```
 Navegador (React/Vite)                    Netlify
 ┌──────────────────────┐   /api/*   ┌────────────────────────────────┐      ┌──────────────────┐
 │ Catálogo / Pedido    │──────────▶│ netlify/functions/api.js        │─────▶│ MongoDB Atlas M0 │
 │ Panel admin (JWT)    │           │  serverless-http → createApp()  │      └──────────────────┘
 └─────────┬────────────┘           └────────────────────────────────┘
           │ 1) POST /api/uploads/signature (con JWT) → el backend firma
           │ 2) POST directo a https://api.cloudinary.com/... con la firma
           ▼
     ┌───────────┐  devuelve secure_url → PUT/POST /api/products { image }
     │ Cloudinary│
     └───────────┘
 WhatsApp: el frontend arma https://wa.me/<whatsappNumber>?text=... con datos de /api/config y /api/products
```

**Idea clave — una sola app, tres entornos:** `server/app.js` exporta `createApp()` **sin** `listen()`. La usan:
1. `server.js` → desarrollo local (API + Vite en el mismo puerto 3000).
2. `netlify/functions/api.js` → producción (vía `serverless-http`).
3. `tests/` → Supertest le pega directo a la app.

Así lo que se prueba es exactamente lo que se despliega (mitiga el riesgo **R4**, curva de aprendizaje de Netlify Functions).

**Conexión a Mongo en serverless:** `connectDB()` guarda la *promesa* de conexión a nivel de módulo; las invocaciones "tibias" la reutilizan. Pool chico (`maxPoolSize: 5`), timeout de selección de 5 s (Netlify corta a 10 s) y `bufferCommands: false` para fallar rápido en vez de colgarse.

**Rutas duplicadas a propósito:** la API se monta en `/api` **y** en `/.netlify/functions/api`, porque según la configuración Netlify puede invocar la función con la ruta original o con la reescrita. Se probó con eventos simulados de ambas formas.

---

## 7. Estructura de carpetas y archivo por archivo

```
jireh-web-real/
├── AGENTS.md                         ← guía del harness para agentes de IA
├── CLAUDE.md                         ← específico de Claude Code (importa AGENTS.md)
├── README.md                         ← puesta en marcha y despliegue
├── openapi.yaml                      ← contrato HTTP (OpenAPI 3.1)
├── netlify.toml                      ← build, funciones, redirects /api/* y SPA
├── vitest.config.js                  ← config de tests
├── .env.example                      ← variables documentadas (sin secretos)
├── .claude/settings.json             ← hooks y permisos de Claude Code
├── .github/workflows/ci.yml          ← CI: npm run check en cada push/PR
├── .kiro/
│   ├── steering/  product.md · tech.md · structure.md · security.md
│   ├── specs/backend-api/  requirements.md · design.md · tasks.md
│   └── hooks/  spec-trace-on-save.kiro.hook · security-review.kiro.hook
├── docs/INFORME-BACKEND-SDD.md       ← este documento
├── netlify/functions/api.js          ← adaptador serverless
├── server.js                         ← servidor local (dev/preview)
├── server/
│   ├── app.js                        ← createApp(): helmet, json 100kb, routers, 404, errores
│   ├── config.js                     ← único lugar que lee process.env (validado con Zod)
│   ├── db.js                         ← connectDB() cacheada, getDbStatus(), maskMongoUri()
│   ├── models/index.js               ← Category, Product, AdminUser, StoreConfig, LoginAttempt
│   ├── schemas/index.js              ← contratos de entrada (Zod)
│   ├── middleware/index.js           ← validate, requireAdmin, errorHandler
│   ├── routes/
│   │   ├── products.js               ← GET lista/detalle, POST, PUT, DELETE
│   │   ├── categories.js             ← GET, POST, PUT, DELETE
│   │   ├── auth.js                   ← POST /login (con rate-limit), GET /me
│   │   └── misc.js                   ← /health, /db-status, /config, /uploads/signature
│   └── lib/
│       ├── http.js                   ← HttpError, asyncHandler
│       ├── text.js                   ← normalizeText (sin acentos), escapeRegex
│       ├── cloudinary.js             ← firma SHA-1 para subida directa
│       ├── seed.js                   ← seedDatabase() idempotente
│       └── admin.js                  ← upsertAdmin() con bcrypt cost 12
├── scripts/
│   ├── seed.js                       ← npm run seed
│   ├── create-admin.js               ← npm run create-admin -- <usuario>
│   ├── check-traceability.js         ← npm run trace (sensor spec↔tests)
│   └── hooks/post-edit.js            ← hook PostToolUse de Claude Code
├── tests/
│   ├── helpers.js                    ← Mongo de prueba, app, login, aserción P1
│   ├── products.test.js              ← REQ-1.x y REQ-3.x (14 tests)
│   ├── categories.test.js            ← REQ-2.x (5 tests)
│   ├── auth.test.js                  ← REQ-4.x (7 tests)
│   ├── config-uploads.test.js        ← REQ-5.x y REQ-6.x (5 tests)
│   └── platform.test.js              ← REQ-7.x y REQ-8.x (11 tests)
├── public/images/                    ← 4 imágenes del catálogo inicial (antes en src/assets)
└── src/
    ├── lib/api.js                    ← NUEVO: cliente HTTP con token, login, subida de fotos
    ├── App.jsx                       ← MODIFICADO: operaciones admin vía api()
    ├── components/AdminPanel.jsx     ← MODIFICADO: login real, subida de foto, sin form de URI
    ├── components/HeroSection.jsx    ← MODIFICADO: ruta de imagen
    └── data/initialProducts.js       ← MODIFICADO: rutas /images/...
```

### Scripts de `package.json`

| Script | Qué hace |
|---|---|
| `npm run dev` | API + frontend en `http://localhost:3000` |
| `npm run build` | Build de producción del frontend (`dist/`) |
| `npm start` | Servidor local en modo producción (sirve `dist/`) |
| `npm test` | Tests de la API |
| `npm run trace` | Chequeo de trazabilidad spec↔tests |
| `npm run check` | `trace` + `test` + `build` |
| `npm run seed` | Carga 7 categorías + 40 productos + configuración |
| `npm run create-admin -- marisa` | Crea/actualiza la administradora |

### Dependencias agregadas
- **Producción:** `jsonwebtoken`, `bcryptjs`, `zod`, `helmet`, `serverless-http` (+ `express@4` y `mongoose@9`, que ya estaban).
- **Desarrollo:** `vitest`, `supertest`, `mongodb-memory-server`.
- `esbuild` subido a `^0.28` para resolver el conflicto con Vite 8.
- (Quedó `express-rate-limit` instalado pero **no se usa**, por la decisión D2; se puede desinstalar.)

---

## 8. Modelo de datos

| Colección | Campos | Índices / notas |
|---|---|---|
| `categories` | `slug` (único), `name`, `order` | Se expone como `{ id: slug, name, order }`. |
| `products` | `sku?`, `name`, `category` (slug), `price` (entero ARS), `description`, `available`, `image`, `imagePublicId?`, `tag?`, `featured`, `searchText`, `createdAt`, `updatedAt` | Índices en `category`, `createdAt` y `sku` (único, *sparse*). `searchText` = nombre + descripción + etiqueta, en minúsculas y sin acentos; se recalcula al guardar. Se expone solo: `id, name, category, price, description, available, image, tag, featured`. |
| `adminusers` | `username` (único, minúsculas), `passwordHash`, `tokenVersion` | `toJSON` devuelve solo `{ username }`. |
| `storeconfigs` | `key: 'main'`, `whatsappNumber`, `ownerName`, `storeName`, `city`, `notice` | Documento único (singleton). |
| `loginattempts` | `key` (IP), `count`, `expiresAt` | Índice TTL: Atlas borra solo los vencidos. |

**Decisiones de modelado:**
- `category` en el producto es el **slug** (no un ObjectId): el frontend ya filtraba por slug y se evitan joins.
- `price` es **entero** (pesos sin centavos), como maneja el negocio.
- `sku` guarda el id original del catálogo (`bib-01`, `mat-02`…) para que el seed sea idempotente.
- **No hay colección de clientes ni de pedidos**: el sitio no guarda datos personales (Ley 25.326, riesgo **R6**).

---

## 9. API: endpoints y contrato

| Método | Ruta | Auth | Respuesta OK | Errores | REQ |
|---|---|---|---|---|---|
| GET | `/api/health` (alias `/api/db-status`) | — | `{ status, message, lastChecked, api }` | — | 7.1 |
| GET | `/api/products?category&q&available` | — | `{ total, products[] }` | 400 | 1.1–1.4, 1.6 |
| GET | `/api/products/:id` | — | `{ product }` | 404 | 1.5 |
| POST | `/api/products` | JWT | 201 `{ message, product }` | 400, 401 | 3.1–3.3, 3.6, 3.7 |
| PUT | `/api/products/:id` | JWT | `{ message, product }` | 400, 401, 404 | 3.4, 3.6, 3.7 |
| DELETE | `/api/products/:id` | JWT | `{ message }` | 401, 404 | 3.5 |
| GET | `/api/categories` | — | `{ categories[] }` | — | 2.1 |
| POST | `/api/categories` | JWT | 201 `{ message, category }` | 400, 401, 409 | 2.2, 2.3 |
| PUT | `/api/categories/:slug` | JWT | `{ message, category }` | 400, 401, 404 | 2.4 |
| DELETE | `/api/categories/:slug` | JWT | `{ message }` | 401, 404, 409 | 2.5 |
| POST | `/api/auth/login` | — | `{ token, expiresIn, user }` | 400, 401, 429 | 4.1, 4.2, 4.5 |
| GET | `/api/auth/me` | JWT | `{ user }` | 401 | 4.6, 4.7 |
| GET | `/api/config` | — | `{ whatsappNumber, ownerName, storeName, city, notice }` | — | 5.1 |
| PUT | `/api/config` | JWT | `{ message, config }` | 400, 401 | 5.2, 5.3 |
| POST | `/api/uploads/signature` | JWT | `{ cloudName, apiKey, folder, timestamp, signature, uploadUrl }` | 401, 503 | 6.1, 6.2 |

**Formato de error único:**
```json
{ "error": "Hay datos inválidos en la solicitud.",
  "details": [ { "path": "price", "message": "El precio no puede ser negativo." } ] }
```

**Ejemplos con curl:**
```bash
# Login
curl -X POST https://<dominio>/api/auth/login -H "Content-Type: application/json" \
     -d '{"username":"marisa","password":"********"}'

# Crear producto
curl -X POST https://<dominio>/api/products -H "Authorization: Bearer <TOKEN>" \
     -H "Content-Type: application/json" \
     -d '{"name":"Taza Mágica Salmo 23","category":"tazas","price":9500}'

# Marcar como agotado
curl -X PUT https://<dominio>/api/products/<ID> -H "Authorization: Bearer <TOKEN>" \
     -H "Content-Type: application/json" -d '{"available":false}'

# Buscar
curl "https://<dominio>/api/products?q=biblia&available=true"
```

El contrato completo está en `openapi.yaml` (se puede pegar en <https://editor.swagger.io> para verlo navegable).

---

## 10. Seguridad

| Medida | Implementación | REQ / riesgo |
|---|---|---|
| Escrituras protegidas | Middleware `requireAdmin` en todo `POST/PUT/DELETE` salvo el login. | REQ-4.3, R7 |
| Contraseñas | Solo hash **bcrypt cost 12**; nunca se devuelve ni se loguea. Mínimo 10 caracteres. | REQ-4.4 |
| JWT | HS256, vence en 8 h, `JWT_SECRET` ≥ 32 caracteres obligatorio en producción. Se rechazan tokens con `alg: none`, firmados con otro secreto o vencidos (testeado). | REQ-4.3, 7.6 |
| Invalidación de sesiones | `tokenVersion` en el token; `create-admin` lo incrementa al cambiar la clave. | REQ-4.7 |
| Fuerza bruta | 5 intentos fallidos por IP cada 15 min → 429 con `Retry-After`; el contador vive en Mongo. Se usa la cabecera `x-nf-client-connection-ip` de Netlify. | REQ-4.5 |
| Enumeración de usuarios | Mismo mensaje y tiempo de respuesta similar (se compara contra un hash falso si el usuario no existe). | REQ-4.2 |
| Mass assignment | Zod descarta campos desconocidos (`_id`, `createdAt`, `isAdmin`…). | REQ-3.7 |
| Inyección en búsqueda | El texto se escapa antes de usarlo en `$regex`. | REQ-1.3 |
| Imágenes | Solo `https://` o rutas `/…`; se rechazan `javascript:`, `data:`, `http:` y `//`. | REQ-3.6 |
| Fuga de información | Health sin host/base/URI; errores 500 sin stack; respuestas sin `_id`/`passwordHash`. | REQ-7.1, 7.2, P1 |
| Superficie de ataque | `/api/db-connect` eliminado. | REQ-7.3 |
| Cabeceras | `helmet` (incluye `X-Content-Type-Options: nosniff`), sin `X-Powered-By`. | REQ-7.4 |
| Tamaño de requests | Límite de 100 KB → 413. | REQ-7.5 |
| Secretos | Solo en `.env` (ignorado por git) o en Netlify; el agente no puede leer `.env`. | — |
| Cloudinary | El `api_secret` nunca sale del servidor; el navegador recibe solo la firma. | REQ-6.1 |
| Datos personales | No se almacenan datos de compradores. | R6 (Ley 25.326) |
| Token en el navegador | Se guarda en `sessionStorage` (se borra al cerrar la pestaña). | — |

---

## 11. Tests y trazabilidad

**Herramientas:** Vitest + Supertest contra **MongoDB real**:
- En la CI de GitHub: `mongodb-memory-server` (descarga un `mongod` temporal).
- En local se puede apuntar a una Mongo ya levantada con `MONGODB_TEST_URI=mongodb://127.0.0.1:27017`.
- Cada archivo de test crea su propia base con nombre aleatorio y la borra al final.

**Cobertura por archivo:**

| Archivo | Tests | Qué cubre |
|---|---|---|
| `products.test.js` | 14 | Orden, filtros, búsqueda sin acentos, regex literal, detalle/404, forma del JSON, alta, validaciones, categoría inexistente, edición parcial y recálculo de búsqueda, borrado, URLs de imagen permitidas/prohibidas, campos extra ignorados. |
| `categories.test.js` | 5 | Orden, alta, slug inválido, duplicado 409, slug inmutable, bloqueo de borrado con productos. |
| `auth.test.js` | 7 | Login OK (verifica el contenido del JWT), 401 idéntico, bloqueo a los 5 fallos + reinicio + otra IP no bloqueada, **8 endpoints × 5 tipos de token inválido** sin modificar la base (P2), hash bcrypt, `/me`, invalidación por cambio de clave. |
| `config-uploads.test.js` | 5 | Defaults, sanitización del WhatsApp (`+54 9 261 555-0000` → `5492615550000`), límites de longitud, persistencia, firma Cloudinary recalculada en el test, 503 sin config. |
| `platform.test.js` | 11 | Health sin datos sensibles, health sin URI, 500 sin stack, JSON roto, `/db-connect` 404, cabeceras, 413, arranque en producción sin secreto, 404 JSON, ruta `/.netlify/functions/api`, seed idempotente (y que no pisa ediciones de la propietaria), `create-admin` rota hash y `tokenVersion`. |
| **Total** | **42** | **39/39 requisitos** |

**Convención obligatoria:** el nombre de cada test empieza con el ID: `it('[REQ-2.5] no borra categorías con productos; sí las vacías', …)`. Sin eso, `npm run trace` falla.

**Salida esperada de `npm run check`:**
```
Trazabilidad: 39 requisitos · 39 cubiertos por tests
✅ Spec y tests sincronizados.
 Test Files  5 passed (5)
      Tests  42 passed (42)
✓ built in ~0.3s
```

---

## 12. Cambios en el frontend

Se tocó lo mínimo necesario para que el panel funcione con el backend real:

| Archivo | Cambio |
|---|---|
| `src/lib/api.js` (nuevo) | `api(path, { method, body, auth })` con manejo de errores uniforme; `login`, `logout`, `restoreSession` (retoma la sesión si el token sigue válido); `uploadImage(file)` → pide firma, sube a Cloudinary y devuelve la URL optimizada (`f_auto,q_auto,w_800`). Valida tipo de archivo y tamaño máx. 10 MB. |
| `src/App.jsx` | Las operaciones de admin usan `api(..., { auth: true })`. **Solo se actualiza la pantalla si el servidor confirma**. Si la sesión vence, aviso "Tu sesión venció". Se quitó `handleConnectMongo`. |
| `src/components/AdminPanel.jsx` | Login con **usuario + contraseña** contra la API (se quitaron las claves hardcodeadas y la pista). Botón "Cerrar sesión" borra el token. **Campo "Foto del producto"** con vista previa y botón "Subir foto desde el celular o la compu". El modal solo se cierra si el guardado fue exitoso. La pestaña "Conexión MongoDB" pasó a llamarse **"Estado del sistema"** y se eliminó el formulario para pegar una URI. |
| `src/data/initialProducts.js`, `HeroSection.jsx` | Rutas de imagen `/src/assets/images/x_123.jpg` → `/images/x.jpg`. |

**No cambió:** catálogo público, búsqueda/filtros del cliente, carrito, mensaje de WhatsApp (`OrderDrawer.jsx`), diseño visual.

---

## 13. Verificación realizada

| Verificación | Resultado |
|---|---|
| `npm run trace` | 39/39 requisitos con test. |
| `npm test` | 42/42 en verde. |
| Prueba de mutación (romper código a propósito) | Quitar `requireAdmin` del DELETE → falla REQ-4.3. Quitar `escapeRegex` → falla REQ-1.3. Restaurado → 42/42. |
| `vite build` | OK (~304 KB JS, 90 KB gzip). |
| Seed dos veces seguidas | 7 categorías y 40 productos ambas veces (idempotente). |
| Servidor en modo producción + `curl` | Health conectado, búsqueda "biblia" → 10 resultados, login → token, alta de producto → 201, DELETE sin token → 401, `/db-connect` → 404, SPA → 200, imagen `/images/...` → 200. |
| Netlify Function simulada (eventos tipo Lambda) | `/api/products` y `/.netlify/functions/api/products` → 200; login → 200. |
| Navegador real (Chrome headless) | Login con clave mala → "Usuario o contraseña incorrectos." Login correcto → panel. "Nuevo Producto" → modal con campo de foto. Guardar → producto persistido en la base. |
| Hook de Claude Code | Archivo ajeno → no hace nada. Archivo de `server/` → corre trace + tests. |

**No verificado todavía:** la subida real a Cloudinary (los tests verifican la firma con el algoritmo documentado de Cloudinary, pero falta un intento con la cuenta real) y la CI en GitHub (el workflow está escrito pero corre cuando se haga push).

---

## 14. Cómo correrlo en local

Requisitos: **Node.js 20+** y una MongoDB (Atlas gratis o local).

```bash
npm install
cp .env.example .env
# Editar .env:
#   MONGODB_URI=mongodb+srv://...  (o mongodb://127.0.0.1:27017/jireh_regaleria)
#   JWT_SECRET=  ← generar con:
#   node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
#   CLOUDINARY_* (opcional en local; sin esto no se suben fotos)

npm run seed                     # carga el catálogo inicial
npm run create-admin -- marisa   # pide contraseña (mín. 10 caracteres)
npm run dev                      # http://localhost:3000
```

Para correr los tests: `npm test` (la primera vez descarga MongoDB temporal) o, con una Mongo local, `MONGODB_TEST_URI=mongodb://127.0.0.1:27017 npm test`.

---

## 15. Cómo desplegarlo en Netlify

1. **MongoDB Atlas**: crear clúster M0 → usuario de base → *Network Access* `0.0.0.0/0` (las funciones de Netlify no tienen IP fija) → copiar la URI con base `jireh_regaleria`.
2. **Cloudinary**: crear cuenta gratuita → *Dashboard → API Keys* → anotar `cloud name`, `API key`, `API secret`.
3. **Netlify**: *Add new site → Import from GitHub*. `netlify.toml` ya define build (`npm run build`), carpeta `dist`, funciones en `netlify/functions` y los redirects.
4. **Variables de entorno** en *Site configuration → Environment variables*: `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
5. **Datos**: desde una compu con un `.env` que apunte a la base de producción: `npm run seed` y `npm run create-admin -- marisa` (que Marisa elija su contraseña).
6. **Verificar**: `https://<dominio>/api/health` → `"status":"connected"`; entrar al panel y cargar un producto con foto.
7. **Dominio `.com.ar`**: configurar en Netlify → *Domain management* (HTTPS automático).

---

## 16. Cómo seguir trabajando con este método

### Para una funcionalidad nueva (ej.: contador anónimo de pedidos para medir O1/O2)
1. Crear `.kiro/specs/order-metrics/requirements.md` con historias y criterios EARS con IDs nuevos (p. ej. `REQ-9.1`, `REQ-9.2`…).
2. Revisarlo en equipo (y con Marisa si afecta al negocio). **Sin aprobación no se sigue.**
3. Escribir `design.md` (modelo, endpoint, decisiones).
4. Escribir `tasks.md`.
5. Implementar **una tarea por vez**: primero el test `it('[REQ-9.1] …')` que falla, después el código.
6. `npm run check` en verde → marcar la tarea `[x]`.
7. Actualizar `openapi.yaml` si cambió un endpoint.

### Para un bug
1. ¿Contradice un requisito existente? → escribir un test con ese `REQ` que reproduzca el bug y arreglarlo.
2. ¿No lo cubre ningún requisito? → falta un criterio: agregarlo a `requirements.md` primero.

### Usando un agente de IA
- **Kiro**: abre `.kiro/` automáticamente (steering, specs y hooks).
- **Claude Code**: lee `CLAUDE.md` → `AGENTS.md`; los hooks corren solos.
- **Cursor / Copilot / otros**: leen `AGENTS.md`.
- Prompt sugerido: *"Implementá la tarea 4.2 de `.kiro/specs/backend-api/tasks.md` siguiendo AGENTS.md. Detenete al terminar y mostrame la salida de `npm run check`."*

### Reglas del equipo
- No se mergea a `main` con la CI en rojo.
- No se desactivan tests ni se relajan validaciones para que pase el check.
- Los secretos nunca van al repo ni al chat con la IA.

---

## 17. Pendientes, limitaciones y riesgos

### Pendientes (tarea 8 de `tasks.md`)
- [ ] Crear clúster Atlas M0 y cargar `MONGODB_URI` en Netlify.
- [ ] Crear cuenta Cloudinary y cargar `CLOUDINARY_*` en Netlify.
- [ ] `npm run seed` y `npm run create-admin -- marisa` contra producción.
- [ ] **Probar la subida real de una foto** con la cuenta de Cloudinary.
- [ ] Hacer push y confirmar que la CI de GitHub pasa en verde.
- [ ] Prueba de usabilidad con la propietaria (O5: alta de producto ≤ 5 min).

### Limitaciones conocidas
- **Categorías en el frontend**: el backend ya tiene CRUD de categorías, pero el frontend todavía usa la lista fija de `initialProducts.js` (`CATEGORIES`). Falta conectarlo a `GET /api/categories` y agregar una pestaña de categorías al panel.
- **Fallback del catálogo**: si la API no responde, la tienda muestra el catálogo inicial embebido (los clientes pueden seguir pidiendo por WhatsApp, pero con precios del seed).
- **Imágenes huérfanas**: al borrar un producto no se borra su foto en Cloudinary (spec futura).
- **Cambio de contraseña**: solo por `create-admin` (spec futura para hacerlo desde el panel).
- **Rate-limit por IP**: si varias personas comparten IP (misma red), comparten el contador.
- **TTL de `loginattempts`**: la limpieza automática depende del índice TTL de Atlas; la lógica de bloqueo no depende de eso.
- `@google/genai` y `express-rate-limit` están en `package.json` pero no se usan; se pueden quitar.
- Muchos archivos del frontend ya aparecían como **modificados en git antes de este trabajo** (cambios previos sin commitear del equipo); conviene revisar `git diff` antes de commitear.

### Relación con el registro de riesgos
| Riesgo | Efecto de este trabajo |
|---|---|
| **R4** Curva de aprendizaje Netlify Functions + Atlas | Mitigado: misma app en local, tests y función; adaptador probado con eventos simulados; conexión preparada para serverless. |
| **R5** Límites de planes gratuitos | Mitigado: imágenes no pasan por la función; pool de conexiones chico; respuestas livianas. |
| **R6** Ley 25.326 | Evitado: no se guardan datos de compradores. |
| **R7** Seguridad | Mitigado con las medidas de la sección 10, cada una con test. |
| **R3** Ampliación del alcance | Controlado: "Fuera de alcance" en steering y "Fuera de esta spec" en requisitos. |

---

## 18. Relación con el informe de la cátedra (Etapas 1–3)

| Elemento del informe | Dónde quedó cubierto |
|---|---|
| **E2** Panel de administración | Login real, CRUD de productos con foto, disponibilidad, WhatsApp. |
| **E3** API REST y base de datos | 15 endpoints documentados en `openapi.yaml` y probados; modelo en MongoDB. |
| **E4** Catálogo inicial ≥ 40 productos | `npm run seed` carga 40 productos (verificado por test). |
| **E5** Pedido por WhatsApp | `GET/PUT /api/config` alimenta el número usado en el mensaje. |
| **E6** Sistema desplegado | `netlify.toml` + función listos; falta configurar cuentas (sección 15). |
| **E9** Documentación técnica y casos de prueba | `README.md`, `openapi.yaml`, specs, este informe y 42 casos automatizados. |
| **O5** Autonomía de la propietaria | Subida de foto desde el celular, validaciones con mensajes en español. |
| **A.3** Stack tecnológico | Respetado sin cambios. |
| **4.2** Pruebas funcionales y de seguridad | Automatizadas y trazadas a requisitos (pueden citarse en el informe final). |

---

## 19. Glosario

| Término | Significado |
|---|---|
| **SDD** | *Spec Driven Development*: la especificación guía y precede al código. |
| **Kiro** | IDE de AWS con agentes de IA que usa `.kiro/specs` y `.kiro/steering`. |
| **Steering** | Documentos de contexto permanente que el agente carga siempre o por patrón de archivos. |
| **EARS** | Sintaxis para escribir requisitos sin ambigüedad (CUANDO / SI / MIENTRAS / DEBERÁ). |
| **Harness** | Entorno de guías, sensores, hooks y límites alrededor de un agente de IA. |
| **Hook** | Acción automática que se dispara ante un evento (ej. guardar un archivo). |
| **Trazabilidad** | Poder seguir cada requisito hasta el test que lo verifica. |
| **ADR** | *Architecture Decision Record*: registro de una decisión técnica con alternativas y motivo. |
| **JWT** | Token firmado que prueba que la usuaria inició sesión. |
| **bcrypt** | Algoritmo de hash lento, diseñado para guardar contraseñas. |
| **Serverless** | El código corre en funciones que se crean bajo demanda (Netlify Functions), sin servidor propio. |
| **Idempotente** | Ejecutarlo varias veces produce el mismo resultado que una sola vez. |
| **Slug** | Identificador legible en minúsculas con guiones (ej. `mates`, `juegos-de-mesa`). |
| **Mass assignment** | Vulnerabilidad: el cliente manda campos que no debería poder cambiar. |
| **Prueba de mutación** | Romper el código a propósito para comprobar que los tests lo detectan. |
