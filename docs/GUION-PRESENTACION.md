# Guion de presentación — Jireh Regalería (full-stack) · 15–20 min

> Sin PowerPoint: todo se muestra desde VS Code, la terminal y el navegador.
> Tener este archivo abierto en una segunda pantalla o impreso.

---

## ✅ Checklist para HOY a la noche (con internet)

1. `npm install`
2. `npm run demo` → la **primera vez** descarga el motor de MongoDB (~1 min). Esperar a ver:
   ```
   🌱 Datos cargados: 7 categorías, 40 productos.
   🔑 Panel de administración →  usuario: marisa   contraseña: jireh-demo-2026
   [Jireh] ✨ http://localhost:3000
   ```
3. Abrir <http://localhost:3000>, entrar al panel con `marisa` / `jireh-demo-2026`, crear y borrar un producto. Cortar con `Ctrl+C`.
4. Instalar en VS Code la extensión **REST Client** (autor: Huachao Mao) y probar `api-demo.http`.
5. `npm test` → debe terminar con `Tests 42 passed`.
6. **Plan B** si `npm run demo` falla: crear un clúster gratis en MongoDB Atlas y correr
   `DEMO_MONGODB_URI="mongodb+srv://…/jireh_demo" npm run demo` (en Windows PowerShell:
   `$env:DEMO_MONGODB_URI="…"; npm run demo`).

## ✅ Mañana, 5 minutos antes

- Terminal 1: `npm run demo` (dejarla visible: ahí se ve el **servidor**).
- Navegador: <http://localhost:3000> y las DevTools abiertas en la pestaña **Network**, filtro `Fetch/XHR`.
- VS Code con estas pestañas en este orden:
  `server.js` · `server/app.js` · `server/routes/products.js` · `server/routes/auth.js` · `server/middleware/index.js` · `server/models/index.js` · `src/App.jsx` · `src/lib/api.js` · `src/components/OrderDrawer.jsx` · `api-demo.http` · `tests/auth.test.js`
- Zoom de VS Code más grande (`Ctrl` + `+`), tema claro si el proyector es malo.

---

## Mapa: dónde está cada parte de lo que pide el profesor

| Pide | Dónde está en el proyecto |
|---|---|
| **Servidor (Node)** | `server.js` (arranca y escucha en el puerto 3000) + carpeta `server/` (Express, rutas, modelos, middleware). En producción: `netlify/functions/api.js`. |
| **API** | 15 endpoints REST bajo `/api/*`: `server/routes/*.js`. Contrato documentado en `openapi.yaml`. Se prueba en vivo con `api-demo.http`. |
| **Interfaz de usuario (cliente)** | React en `src/`: `App.jsx` (catálogo, carrito), `components/AdminPanel.jsx` (panel), `components/OrderDrawer.jsx` (pedido por WhatsApp). |
| **Cliente interactuando con el servidor** | `src/App.jsx` línea 69 (`fetch('/api/products')`), `src/lib/api.js` (todas las llamadas con token), visible en la pestaña Network. |
| **Base de datos** | MongoDB con Mongoose: `server/models/index.js`, conexión en `server/db.js`. |

---

## Guion minuto a minuto

### 0:00 – 2:00 · El problema y la solución (sin código)
- Jireh Regalería vende artículos cristianos por un canal de WhatsApp: sin catálogo ordenado ni control de disponibilidad.
- Hicimos un e-commerce **full-stack**: catálogo online + pedido estructurado por WhatsApp + panel para que Marisa administre sola.
- Stack: **React + Vite** (cliente) · **Node.js + Express** (servidor/API) · **MongoDB** (datos) · **JWT + bcrypt (hashing)** (seguridad) · **Netlify** (despliegue).
- Arquitectura en una frase: *"El navegador nunca toca la base: le pide todo a la API por HTTP y la API habla con MongoDB."*

```
Navegador (React)  ──HTTP /api/*──►  Servidor Node/Express  ──Mongoose──►  MongoDB
        ▲                                     │
        └────────────── JSON ◄────────────────┘
```

### 2:00 – 5:00 · Demo de la interfaz (navegador)
1. Mostrar la terminal con `npm run demo` corriendo: *"este es el servidor"*.
2. En el navegador: catálogo, filtrar por categoría, buscar "biblia".
3. Señalar la pestaña **Network**: aparece `GET /api/products` → respuesta JSON con `total` y `products`. *"Acá se ve al cliente hablando con el servidor."*
4. Agregar 2 productos al pedido → abrir el carrito → **Enviar por WhatsApp**: se abre `wa.me` con el mensaje armado (productos, cantidades, total).

### 5:00 – 8:00 · Demo del panel (escritura en el servidor)
1. Abrir el panel → probar **clave incorrecta** → "Usuario o contraseña incorrectos" (en Network: `POST /api/auth/login` → **401**).
2. Entrar con `marisa` / `jireh-demo-2026` → Network: **200** con el `token`.
3. **Nuevo Producto** → completar → Guardar → Network: `POST /api/products` → **201**.
4. Marcar un producto como **agotado** → `PUT /api/products/:id`.
5. Recargar la página (F5): **el cambio sigue** → *"no está en el navegador, quedó guardado en la base"*.

### 8:00 – 14:00 · Recorrido por el código del servidor (VS Code)
Ir pestaña por pestaña, ~1 min cada una:

| Archivo | Línea | Qué decir |
|---|---|---|
| `server.js` | 15, 27 | "Acá se crea la app y se pone a **escuchar en el puerto 3000**. En desarrollo también sirve el frontend con Vite." |
| `server/app.js` | 16–55 | "`createApp()` arma Express: `helmet` (cabeceras de seguridad), `express.json` con límite de 100 KB, y **monta un router por recurso**: `/auth`, `/products`, `/categories`, `/config`, `/uploads`. Al final, 404 en JSON y el manejador de errores." |
| `server/routes/products.js` | 29 / 55 / 67 / 85 | "Las 4 operaciones del CRUD: **GET** (con filtros y búsqueda), **POST**, **PUT**, **DELETE**. Fíjense que las de escritura tienen `requireAdmin` y `validate(...)` antes del handler." |
| `server/schemas/index.js` | 41 | "Validación con **Zod**: nombre de 2 a 120 caracteres, precio entero no negativo… Si no cumple, el servidor responde 400 con el detalle de cada campo." |
| `server/models/index.js` | 39 | "El **modelo de MongoDB** con Mongoose. Exponemos `id` y escondemos campos internos como `_id`." |
| `server/routes/auth.js` | 52, 65, 73 | "Login: busca la usuaria, compara la clave con **bcrypt** (nunca guardamos la clave, solo el hash) y firma un **JWT** que vence en 8 h. Bloquea después de 5 intentos fallidos." |
| `server/middleware/index.js` | 22, 48 | "`requireAdmin` verifica el token en cada escritura. `errorHandler` traduce todos los errores al mismo formato `{ error, details }`." |
| `server/db.js` | 15 | "Conexión a MongoDB pensada para serverless: se reutiliza entre requests." |

### 14:00 – 16:00 · El cliente que consume la API (VS Code)
| Archivo | Línea | Qué decir |
|---|---|---|
| `src/App.jsx` | 69 | "Al cargar la página, React hace `fetch('/api/products')` y guarda la respuesta en el estado." |
| `src/lib/api.js` | 33, 54 | "Un cliente HTTP propio: agrega el **token** en `Authorization: Bearer …`, maneja errores y guarda la sesión." |
| `src/App.jsx` | 161, 189 | "Guardar o marcar agotado llama a la API; **la pantalla solo cambia si el servidor confirmó**." |
| `src/components/OrderDrawer.jsx` | 42, 55 | "Con los datos de la API se arma el mensaje de WhatsApp: productos, cantidades y total." |

### 16:00 – 18:30 · La API sola, sin interfaz (`api-demo.http`)
Hacer clic en **Send Request** en este orden y mostrar el código de respuesta:
- **1** health → `connected`
- **7** crear sin login → **401**
- **9** login → token
- **10** crear con token → **201**
- **11** datos inválidos → **400** con detalle
- **12** marcar agotado → **200**
- **16** `/db-connect` → **404** (*"había un endpoint inseguro y lo eliminamos"*)

### 18:30 – 20:00 · Calidad y cierre
- Terminal 2: `npm test` → **42 tests en verde** contra una MongoDB real.
- Mostrar `tests/auth.test.js` línea 65: *"este test prueba los 8 endpoints de escritura con 5 tipos de token inválido y verifica que la base no cambie"*.
- Mencionar: API documentada en `openapi.yaml`, especificación de requisitos en `.kiro/specs/`, CI en GitHub, despliegue preparado para Netlify (`netlify.toml`).
- Cierre: *"Cliente React, servidor Node/Express con API REST, base MongoDB, autenticación con JWT, todo probado."*

---

## Preguntas probables del profesor (y respuesta corta)

| Pregunta | Respuesta |
|---|---|
| ¿Dónde está el servidor? | `server.js` + `server/`. Es Express sobre Node; escucha en el 3000. |
| ¿Cómo se comunica el cliente con el servidor? | HTTP con `fetch` a `/api/*`, intercambiando JSON (mostrar Network). |
| ¿Es REST? | Sí: recursos en plural (`/products`, `/categories`), verbos HTTP (GET/POST/PUT/DELETE) y códigos de estado (200, 201, 400, 401, 404, 409, 429). |
| ¿Cómo protegen el panel? | Login con bcrypt + JWT; middleware `requireAdmin` en toda escritura; bloqueo tras 5 fallos. |
| ¿Por qué MongoDB? | Catálogo chico con atributos variables; plan gratuito M0 de Atlas; el equipo ya lo conocía. |
| ¿Dónde guardan la contraseña? | Solo el hash bcrypt en la colección `adminusers`; nunca la clave. |
| ¿Qué pasa si mando datos inválidos? | Zod los rechaza con 400 y detalle por campo (pedido 11 del `.http`). |
| ¿Cómo lo despliegan? | Netlify: el frontend como estático y la API como función serverless (`netlify/functions/api.js` reusa la misma app). |
| ¿Por qué no cobran online? | Fuera de alcance (Etapa 2, 1.4): el pedido se confirma por WhatsApp, como ya trabaja la propietaria. |
| ¿Guardan datos de clientes? | No, a propósito (Ley 25.326): el sitio no registra compradores. |
| ¿Cómo saben que funciona? | 42 tests automáticos que cubren los 39 requisitos de la especificación. |

---

## Si algo falla en vivo

| Síntoma | Solución rápida |
|---|---|
| `npm run demo` se queda descargando | Usar el plan B con Atlas (`DEMO_MONGODB_URI`). |
| Puerto 3000 ocupado | `PORT=3001 npm run demo` (Windows PowerShell: `$env:PORT=3001; npm run demo`) y cambiar `@base` en `api-demo.http`. |
| Login dice "Demasiados intentos" | Cortar y volver a correr `npm run demo` (la base de demo se reinicia). |
| Error "token" en `api-demo.http` | Volver a ejecutar el pedido **9** (login) antes del 10. |
| Subir foto da error | Es esperado sin Cloudinary configurado: decir que en producción usa Cloudinary y seguir. |
