# Plan de implementación — Backend API

> Cada tarea es chica, verificable y referencia sus requisitos. Regla del harness: una tarea se marca
> `[x]` **solo** cuando `npm run check` pasa en verde. El agente ejecuta UNA tarea por vez y se detiene.

- [x] 1. Base del servidor
  - [x] 1.1 `server/config.js`: leer y validar entorno con Zod; fallar en producción sin `JWT_SECRET` ≥ 32. _Requisitos: REQ-7.6_
  - [x] 1.2 `server/db.js`: `connectDB()` cacheada, `getDbStatus()` sin datos sensibles. _Requisitos: REQ-7.1_
  - [x] 1.3 `server/app.js`: `createApp()` con helmet, `express.json({ limit: '100kb' })`, 404 JSON y `errorHandler`. _Requisitos: REQ-7.2, REQ-7.4, REQ-7.5, REQ-7.7_
  - [x] 1.4 Eliminar `/api/db-connect` y el formulario de URI del panel. _Requisitos: REQ-7.3_

- [x] 2. Modelos y datos iniciales
  - [x] 2.1 Modelos `Category`, `Product` (con `searchText`), `AdminUser`, `StoreConfig`, `LoginAttempt` con `toJSON` limpio. _Requisitos: REQ-1.6, REQ-4.4_
  - [x] 2.2 `seedDatabase()` idempotente + `npm run seed`; mover imágenes a `public/images`. _Requisitos: REQ-8.1_
  - [x] 2.3 `upsertAdmin()` + `npm run create-admin`. _Requisitos: REQ-8.2, REQ-4.4_

- [x] 3. Autenticación
  - [x] 3.1 `POST /api/auth/login` con bcrypt y JWT (`sub`, `tv`, exp 8 h). _Requisitos: REQ-4.1, REQ-4.2_
  - [x] 3.2 Rate-limit persistido en `loginattempts`. _Requisitos: REQ-4.5_
  - [x] 3.3 Middleware `requireAdmin` + `GET /api/auth/me`. _Requisitos: REQ-4.3, REQ-4.6, REQ-4.7_

- [x] 4. Catálogo
  - [x] 4.1 `GET /api/products` con filtros `category`, `q`, `available`. _Requisitos: REQ-1.1, REQ-1.2, REQ-1.3, REQ-1.4_
  - [x] 4.2 `GET /api/products/:id`. _Requisitos: REQ-1.5_
  - [x] 4.3 `POST/PUT/DELETE /api/products` con Zod y verificación de categoría. _Requisitos: REQ-3.1 … REQ-3.7_
  - [x] 4.4 CRUD de categorías con bloqueo de borrado si tiene productos. _Requisitos: REQ-2.1 … REQ-2.5_

- [x] 5. Configuración e imágenes
  - [x] 5.1 `GET/PUT /api/config` (singleton). _Requisitos: REQ-5.1, REQ-5.2, REQ-5.3_
  - [x] 5.2 `POST /api/uploads/signature`. _Requisitos: REQ-6.1, REQ-6.2_

- [x] 6. Despliegue
  - [x] 6.1 `netlify/functions/api.js` + `netlify.toml` (redirect `/api/*`). _Requisitos: R4 (riesgo)_
  - [x] 6.2 `openapi.yaml` sincronizado con las rutas.

- [x] 7. Integración con el frontend
  - [x] 7.1 `src/lib/api.js` (cliente con token) y login real en `AdminPanel`. _Requisitos: REQ-4.1, REQ-4.3_
  - [x] 7.2 Campo de imagen con subida a Cloudinary en el modal de producto. _Requisitos: REQ-6.1_

- [ ] 8. Pendiente — requiere a la propietaria / al equipo
  - [ ] 8.1 Crear clúster Atlas M0, usuario de DB y cargar `MONGODB_URI` en Netlify.
  - [ ] 8.2 Crear cuenta Cloudinary y cargar `CLOUDINARY_*` en Netlify.
  - [ ] 8.3 `npm run seed` y `npm run create-admin -- marisa` contra la base de producción.
  - [ ] 8.4 Prueba de usabilidad del panel con la propietaria (O5: alta de producto ≤ 5 min).

- [ ] 9. Renovación del catálogo con fotos en Cloudinary
  - [x] 9.1 `server/lib/resetCatalog.js` + `scripts/reset-catalog.js` + `scripts/catalog-photos.json` + tests. _Requisitos: REQ-9.1, REQ-9.2, REQ-9.3, REQ-9.4, REQ-9.5_
  - [x] 9.2 La propietaria/equipo corre `npm run reset-catalog -- --confirm` contra producción.
