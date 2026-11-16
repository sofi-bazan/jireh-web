# AGENTS.md — Cómo trabaja un agente de IA en este repo

> Este archivo es el punto de entrada del **harness**. Lo leen Claude Code, Kiro, Cursor, Copilot, etc.
> Es corto a propósito: apunta a la información, no la repite.

## 1. Antes de escribir código
1. Leé el steering: `.kiro/steering/product.md`, `tech.md`, `structure.md` y, si tocás `server/`, `security.md`.
2. Ubicá la spec de la funcionalidad en `.kiro/specs/<feature>/`:
   `requirements.md` (QUÉ, en EARS con IDs `REQ-x.y`) → `design.md` (CÓMO) → `tasks.md` (PASOS).
3. **Si no hay spec, no hay código.** Para algo nuevo, primero escribí `requirements.md` y esperá
   aprobación humana; después `design.md`; después `tasks.md`. Recién ahí implementá.

## 2. Mientras implementás
- Ejecutá **una tarea de `tasks.md` por vez**. Al terminarla, detenete y reportá.
- Test primero: escribí el `it('[REQ-x.y] …')` que falla, después el código que lo hace pasar.
- No cambies el stack ni agregues dependencias sin una decisión nueva en `design.md` (sección Decisiones).
- No implementes nada de "Fuera de alcance" (`product.md`). Si una tarea lo necesita, frená y avisá.
- Si cambiás un endpoint, actualizá `openapi.yaml` en el mismo cambio.

## 3. Definición de terminado (gate obligatorio)
```bash
npm run check   # trace (spec↔tests) + test (API contra Mongo real) + build (frontend)
```
Una tarea se marca `[x]` en `tasks.md` **solo** con `npm run check` en verde. Si falla, el
mensaje del error es tu próxima instrucción: corregí y volvé a correr. No desactives tests ni
bajes validaciones para que pase.

## 4. Límites duros
- Nunca commitees `.env` ni secretos. Nunca muestres `MONGODB_URI`, `JWT_SECRET` o `CLOUDINARY_API_SECRET` en logs o respuestas.
- Nunca corras `npm run seed` ni `create-admin` contra producción sin confirmación humana explícita.
- Nunca hagas `git push --force` ni borres colecciones de una base que no sea de test.

## 5. Mapa rápido
| Necesito… | Archivo |
|---|---|
| Contrato HTTP | `openapi.yaml` |
| Armar la app Express | `server/app.js` (`createApp`) |
| Validación de entrada | `server/schemas/index.js` |
| Modelos | `server/models/index.js` |
| Ayudas para tests | `tests/helpers.js` |
| Despliegue | `netlify.toml`, `netlify/functions/api.js` |
