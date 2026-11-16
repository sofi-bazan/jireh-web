---
inclusion: fileMatch
fileMatchPattern: "server/**/*.js"
---

# Seguridad (steering — se carga al tocar el backend)

Reglas no negociables. Cada una está cubierta por un test; si el agente rompe una, `npm run check` falla.

1. **Toda escritura requiere admin.** `POST/PUT/PATCH/DELETE` bajo `/api` pasan por `requireAdmin`
   excepto `POST /api/auth/login`. (REQ-4.3)
2. **Contraseñas**: solo hash bcrypt (cost ≥ 10). Nunca se devuelven ni se loguean. (REQ-4.4)
3. **Login**: mensaje genérico ante usuario o clave incorrectos (no revelar cuál falló); rate-limit
   persistido en Mongo. (REQ-4.2, REQ-4.5)
4. **JWT**: `JWT_SECRET` ≥ 32 caracteres; en producción el server no arranca sin él. El token lleva
   `tv` (tokenVersion) para poder invalidar sesiones al cambiar la clave. (REQ-4.7, REQ-7.6)
5. **Sin mass-assignment**: los schemas Zod descartan campos desconocidos. (REQ-3.7)
6. **No exponer infraestructura**: ni host del clúster, ni URI, ni stack traces en respuestas. (REQ-7.1, REQ-7.2)
7. **No existe** ningún endpoint que reciba una URI de base de datos (se eliminó `/api/db-connect`). (REQ-7.3)
8. **Búsqueda**: el texto del usuario se escapa antes de usarse en `$regex`. (REQ-1.3)
9. **Datos personales**: el backend no persiste datos de compradores (Ley 25.326).
