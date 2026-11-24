# Diseño — Backend API

## 1. Visión general

```
 Navegador (React/Vite)                    Netlify
 ┌──────────────────────┐   /api/*   ┌────────────────────────────────┐      ┌──────────────────┐
 │ Catálogo / Pedido    │──────────▶│ netlify/functions/api.js        │─────▶│ MongoDB Atlas M0 │
 │ Panel admin (JWT)    │           │  serverless-http → createApp()  │      └──────────────────┘
 └─────────┬────────────┘           └────────────────────────────────┘
           │ 1) POST /api/uploads/signature (JWT)        ▲
           │ 2) POST https://api.cloudinary.com/...      │ firma (no secreto)
           ▼                                              │
     ┌───────────┐  secure_url  ─────▶ PUT /api/products/:id { image }
     │ Cloudinary│
     └───────────┘
 WhatsApp: el frontend arma `https://wa.me/<whatsappNumber>?text=...` con /api/config + /api/products
```

- `server/app.js` exporta `createApp()` **sin** `listen()`. La usan: `server.js` (dev con Vite),
  la Netlify Function y los tests. Un solo código, tres entornos → menos sorpresas en el despliegue (R4).
- La conexión a Mongo se crea una vez por instancia (`connectDB()` cachea la promesa) y el
  middleware `ensureDb` la espera antes de cada ruta que usa datos.

## 2. Modelo de datos (Mongoose)

| Colección | Campos | Índices / notas |
|---|---|---|
| `categories` | `slug` (string, único), `name`, `order` (int) | `slug` único. Se expone `id = slug`. |
| `products` | `sku?`, `name`, `category` (slug), `price` (int ARS), `description`, `available` (bool), `image`, `imagePublicId?`, `tag?`, `featured` (bool), `searchText`, timestamps | `category`, `createdAt`, `sku` único *sparse*. `searchText` = nombre+descripción+tag en minúsculas y sin acentos, recalculado en `pre('save')`/`pre('findOneAndUpdate')`. |
| `adminusers` | `username` (único, minúsculas), `passwordHash`, `tokenVersion` (int) | `toJSON` elimina `passwordHash`. |
| `storeconfigs` | `key: 'main'`, `whatsappNumber`, `ownerName`, `storeName`, `city`, `notice` | Documento único (singleton). |
| `loginattempts` | `key` (IP), `count`, `expiresAt` | Índice TTL sobre `expiresAt` para limpieza automática en Atlas. |

`category` en producto es el **slug** (no ObjectId): el frontend ya filtra por slug y evita joins.

## 3. Contrato HTTP

Fuente de verdad: [`openapi.yaml`](../../../openapi.yaml). Resumen:

| Método | Ruta | Auth | Requisitos |
|---|---|---|---|
| GET | `/api/health`, `/api/db-status` | — | 7.1 |
| GET | `/api/products?category&q&available` | — | 1.1–1.4, 1.6 |
| GET | `/api/products/:id` | — | 1.5 |
| POST | `/api/products` | JWT | 3.1–3.3, 3.6, 3.7 |
| PUT | `/api/products/:id` | JWT | 3.4, 3.6, 3.7 |
| DELETE | `/api/products/:id` | JWT | 3.5 |
| GET | `/api/categories` | — | 2.1 |
| POST | `/api/categories` | JWT | 2.2, 2.3 |
| PUT | `/api/categories/:slug` | JWT | 2.4 |
| DELETE | `/api/categories/:slug` | JWT | 2.5 |
| POST | `/api/auth/login` | — | 4.1, 4.2, 4.5 |
| GET | `/api/auth/me` | JWT | 4.6, 4.7 |
| GET | `/api/config` | — | 5.1 |
| PUT | `/api/config` | JWT | 5.2, 5.3 |
| POST | `/api/uploads/signature` | JWT | 6.1, 6.2 |

**Formato de error único:** `{ "error": "mensaje en español", "details": [{ "path": "price", "message": "..." }] }`.

## 4. Decisiones (mini-ADRs)

| # | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| D1 | Subida **firmada directa** a Cloudinary | Subir el archivo a la función y reenviarlo | Límite de 6 MB y 10 s de Netlify Functions; menos costo y menos código. |
| D2 | Rate-limit del login en **Mongo** | `express-rate-limit` en memoria | En serverless cada instancia tiene su memoria → el límite sería ineficaz. |
| D3 | `tokenVersion` en el JWT | Lista negra de tokens | Permite "cerrar todas las sesiones" al cambiar la clave con 1 lectura por request admin. |
| D4 | Admin en la colección `adminusers` | Hash en variable de entorno | Cambiar la clave no requiere redeploy; el script `create-admin` lo resuelve. |
| D5 | Eliminar `/api/db-connect` | Protegerlo con JWT | Cambiar la base en caliente no es un caso de uso del negocio; es superficie de ataque (SSRF/exfiltración). |
| D6 | Búsqueda con `searchText` normalizado + `$regex` escapado | Índice `$text` de Mongo | `$text` no hace coincidencias parciales ("bibl" → "Biblia") y para ~40–200 productos el regex es suficiente. |
| D7 | Imágenes del seed en `public/images/` | Dejar `/src/assets/...` | Las rutas `/src/...` solo existen con el dev server de Vite; en el build de producción daban 404. |
| D8 | `reset-catalog`: Cloudinary descarga cada foto **desde su URL de origen** (`cloudinary.v2.uploader.upload(url)`, SDK ya instalado) y el repo guarda solo `scripts/catalog-photos.json` | Commitear las fotos en `public/images/` | Las fotos quedan solo en producción (pedido de la propietaria) y el repo no crece. La lógica vive en `server/lib/resetCatalog.js` con el *uploader* inyectable → se testea sin red. Todas las fotos se suben **antes** de borrar (REQ-9.3); el borrado + alta no es transaccional (M0 lo permitiría, mongodb-memory-server no): si el alta fallara, se vuelve a correr el script. |

## 5. Manejo de errores
- `HttpError(status, message, details)` para errores esperados.
- `ZodError` → 400 con `details`. `CastError` de Mongoose → 404 (id mal formado). Duplicado (`E11000`) → 409.
- `SyntaxError` de `express.json` → 400; `entity.too.large` → 413.
- Cualquier otro → 500 `{ error: 'Error interno del servidor.' }` y log en consola (visible en Netlify logs).

## 6. Estrategia de pruebas
- **Integración HTTP** con Supertest contra `createApp()` y una base Mongo real y descartable:
  `MONGODB_TEST_URI` si está definida; si no, `mongodb-memory-server` (CI de GitHub).
- Cada `it()` lleva el ID del requisito → `npm run trace` falla si un `REQ-x.y` queda sin test.
- **Propiedades de corrección** (invariantes que todo cambio debe preservar):
  - P1: ninguna respuesta de la API contiene las claves `_id`, `__v`, `passwordHash`, `searchText`.
  - P2: ninguna escritura sin JWT válido modifica la base (se verifica contando documentos antes/después).
  - P3: `seed(); seed()` ≡ `seed()`.
