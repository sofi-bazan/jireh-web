# Jireh Regalería — E-commerce

Catálogo online con pedido por WhatsApp y panel de administración para la propietaria.
Frontend React + Vite + Tailwind · API Express en **Netlify Functions** · **MongoDB Atlas** · **Cloudinary**.

## Demo rápida (sin configurar nada)

```bash
npm install
npm run demo      # MongoDB en memoria + catálogo + admin marisa / jireh-demo-2026 → http://localhost:3000
```

Guion de presentación: [`docs/GUION-PRESENTACION.md`](docs/GUION-PRESENTACION.md) · Pedidos de ejemplo a la API: [`api-demo.http`](api-demo.http).
## Puesta en marcha local

```bash
npm install
cp .env.example .env          # completar MONGODB_URI y JWT_SECRET (Cloudinary es opcional en local)
npm run seed                  # 7 categorías + 40 productos + configuración (idempotente)
npm run create-admin -- marisa   # pide la contraseña (mín. 10 caracteres)
npm run dev                   # http://localhost:3000
```

## Despliegue en Netlify

1. Conectar el repo de GitHub en Netlify (lee `netlify.toml`: build `npm run build`, funciones en `netlify/functions`).
2. Cargar en **Site configuration → Environment variables**: `MONGODB_URI`, `JWT_SECRET`,
   `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
3. En Atlas → Network Access permitir `0.0.0.0/0` (las funciones de Netlify no tienen IP fija).
4. Desde una compu con el `.env` de producción: `npm run seed` y `npm run create-admin -- marisa`.
5. Verificar `https://<dominio>/api/health` → `"status":"connected"`.

### Renovar el catálogo en producción (fotos en Cloudinary)

`npm run reset-catalog` reemplaza **todos** los productos por el catálogo inicial, cada uno con su foto.
Las fotos (Unsplash, licencia libre) están listadas en `scripts/catalog-photos.json`; Cloudinary las descarga
desde esas URLs a `<CLOUDINARY_FOLDER>/catalogo/`, así que no se guardan imágenes en el repo.

```bash
npm run reset-catalog              # muestra cuántos productos borraría (no toca nada)
npm run reset-catalog -- --confirm # sube las fotos, borra TODOS los productos y carga los nuevos
```

⚠️ Borra también los productos cargados a mano desde el panel. Requiere `MONGODB_URI` y `CLOUDINARY_*` de producción en `.env`.
Si una foto falla al subir, no se borra nada.

## API

Contrato completo en [`openapi.yaml`](openapi.yaml) (se puede abrir en <https://editor.swagger.io>).

| Público | Con sesión de administradora (JWT) |
|---|---|
| `GET /api/products?category&q&available` | `POST/PUT/DELETE /api/products[/:id]` |
| `GET /api/products/:id` | `POST/PUT/DELETE /api/categories[/:slug]` |
| `GET /api/categories` | `PUT /api/config` |
| `GET /api/config` | `POST /api/uploads/signature` |
| `GET /api/health` · `POST /api/auth/login` | `GET /api/auth/me` |

## Cómo se desarrolla este repo (SDD + harness)

- **Specs** en `.kiro/specs/<feature>/`: `requirements.md` (EARS, IDs `REQ-x.y`) → `design.md` → `tasks.md`.
- **Steering** en `.kiro/steering/`: contexto permanente del producto, stack, estructura y seguridad.
- **Gate**: `npm run check` = trazabilidad spec↔tests + tests de la API (Mongo real) + build. Corre en la CI de GitHub y en los hooks del agente.
- Instrucciones para agentes de IA: [`AGENTS.md`](AGENTS.md).

```bash
npm test          # tests de la API (usa mongodb-memory-server, o MONGODB_TEST_URI si está definida)
npm run trace     # ¿cada requisito tiene su test?
npm run check     # todo junto
```
