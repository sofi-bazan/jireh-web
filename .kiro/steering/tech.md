---
inclusion: always
---

# Tecnología (steering)

## Stack fijado en la Etapa 2 (A.3) — no cambiar sin ADR
- **Runtime**: Node.js ≥ 20, ESM (`"type": "module"`), JavaScript (sin TypeScript).
- **API**: Express 4 empaquetado como **Netlify Function** (`serverless-http`).
- **DB**: MongoDB Atlas M0 + Mongoose 9.
- **Imágenes**: Cloudinary, **subida firmada directa desde el navegador** (el backend solo firma).
- **Auth**: JWT HS256 + bcrypt (bcryptjs), un único usuario administrador.
- **Validación**: Zod en el borde HTTP. Ninguna ruta toca la DB con `req.body` sin validar.
- **Tests**: Vitest + Supertest + MongoDB real (`mongodb-memory-server` o `MONGODB_TEST_URI`).

## Restricciones de serverless (Netlify Free)
- Sin estado en memoria entre requests: nada de caches/contadores en variables globales salvo la
  **conexión a Mongo**, que se reutiliza entre invocaciones "tibias".
- Cuerpo de request ≤ 6 MB → por eso las imágenes NO pasan por la función.
- Timeout 10 s → `serverSelectionTimeoutMS` ≤ 5 s.
- El rate-limit del login se guarda en Mongo (no en memoria).

## Comandos (los usa el agente y la CI)
| Comando | Qué hace |
|---|---|
| `npm run dev` | API + Vite en `http://localhost:3000` |
| `npm test` | Suite de tests de la API |
| `npm run trace` | Verifica que cada `REQ-x.y` de la spec tenga al menos un test |
| `npm run check` | `trace` + `test` + `build` → **gate obligatorio antes de dar una tarea por terminada** |
| `npm run seed` | Carga categorías y productos iniciales (idempotente) |
| `npm run create-admin -- <usuario>` | Crea/actualiza el admin (pide contraseña por stdin o `ADMIN_PASSWORD`) |

## Variables de entorno
Ver `.env.example`. Secretos **solo** en `.env` local o en Netlify → Site settings → Environment.
