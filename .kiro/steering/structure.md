---
inclusion: always
---

# Estructura y convenciones (steering)

```
server/
  app.js              createApp(): arma Express, sin listen() → testeable y reutilizable
  config.js           lee y valida process.env (Zod). Único lugar que toca process.env
  db.js               connectDB() cacheada para serverless + estado de conexión
  models/             Mongoose: Product, Category, AdminUser, StoreConfig, LoginAttempt
  schemas/            Zod: contratos de entrada de cada endpoint
  routes/             un router por recurso (products, categories, auth, config, uploads, health)
  middleware/         requireAdmin, validate, errorHandler, asyncHandler
  lib/                helpers puros (normalize, cloudinary, httpError)
netlify/functions/api.js   adaptador serverless → createApp()
scripts/              seed, create-admin, check-traceability
tests/                *.test.js — un archivo por área de requisitos
.kiro/specs/<feature>/     requirements.md · design.md · tasks.md
openapi.yaml          contrato HTTP público (fuente de verdad para el frontend)
```

## Convenciones
- Rutas: `/api/<recurso>` en plural, JSON siempre. Errores: `{ "error": string, "details"?: [...] }`.
- Respuestas exponen `id` (string), nunca `_id` ni `__v` (transform `toJSON` en cada modelo).
- Cada handler async va envuelto en `asyncHandler` (Express 4 no captura promesas rechazadas).
- Tests: el nombre de cada `it()` empieza con el ID del requisito que verifica, p. ej.
  `it('[REQ-4.2] login inválido devuelve 401 genérico', ...)`. `npm run trace` depende de esto.
- Comentarios y mensajes de error al usuario en **español rioplatense**.
- Nada de `console.log` con secretos; usar `maskMongoUri()` si hay que loguear la URI.
