# Requisitos — Backend API (E3 / E2 / E5)

> Spec SDD estilo Kiro. Notación **EARS** (Easy Approach to Requirements Syntax):
> `CUANDO <evento> EL SISTEMA DEBERÁ <respuesta>` · `SI <condición indeseada> ENTONCES EL SISTEMA DEBERÁ …` ·
> `MIENTRAS <estado> …` · `EL SISTEMA DEBERÁ …` (ubicuo).
> Cada criterio tiene un ID `REQ-x.y`. **Todo ID debe estar cubierto por al menos un test** (`npm run trace`).
>
> Trazabilidad con el proyecto: entregables **E2** (panel), **E3** (API y base de datos), **E5** (pedido por WhatsApp);
> objetivos **O4** y **O5**; riesgos **R4** (despliegue serverless), **R6** (Ley 25.326), **R7** (seguridad).

---

## Requisito 1 — Catálogo público

**Historia:** Como visitante, quiero ver y buscar el catálogo desde el celular, para elegir productos y armar mi pedido.

1. **REQ-1.1** CUANDO un visitante solicita `GET /api/products` EL SISTEMA DEBERÁ responder `200` con `{ total, products }`, ordenados del más reciente al más antiguo.
2. **REQ-1.2** CUANDO la solicitud incluye `category=<slug>` EL SISTEMA DEBERÁ devolver solo los productos de esa categoría.
3. **REQ-1.3** CUANDO la solicitud incluye `q=<texto>` EL SISTEMA DEBERÁ devolver los productos cuyo nombre, descripción o etiqueta contengan el texto **sin distinguir mayúsculas ni acentos**, tratando el texto como literal (sin interpretar caracteres especiales de regex).
4. **REQ-1.4** CUANDO la solicitud incluye `available=true` EL SISTEMA DEBERÁ devolver solo productos disponibles.
5. **REQ-1.5** CUANDO un visitante solicita `GET /api/products/:id` EL SISTEMA DEBERÁ devolver el producto; SI el id no existe o está mal formado ENTONCES DEBERÁ responder `404`.
6. **REQ-1.6** EL SISTEMA DEBERÁ exponer cada producto con los campos `id, name, category, price, description, available, image, tag, featured` y **nunca** `_id`, `__v` ni `searchText` (contrato compatible con el frontend actual).

## Requisito 2 — Categorías

**Historia:** Como propietaria, quiero administrar las categorías, para ordenar el catálogo sin pedirle ayuda al equipo.

1. **REQ-2.1** CUANDO un visitante solicita `GET /api/categories` EL SISTEMA DEBERÁ devolver `{ categories }` ordenadas por `order` y luego por nombre, cada una con `id` (slug), `name` y `order`.
2. **REQ-2.2** CUANDO la administradora crea una categoría con `slug` válido (`^[a-z0-9-]{2,40}$`) y `name` EL SISTEMA DEBERÁ responder `201` con la categoría.
3. **REQ-2.3** SI el slug ya existe ENTONCES EL SISTEMA DEBERÁ responder `409`.
4. **REQ-2.4** CUANDO la administradora edita una categoría EL SISTEMA DEBERÁ actualizar `name` y/o `order` (el slug es inmutable); SI no existe ENTONCES `404`.
5. **REQ-2.5** SI se intenta borrar una categoría que tiene productos ENTONCES EL SISTEMA DEBERÁ responder `409` sin borrarla; si no tiene productos DEBERÁ borrarla y responder `200`.

## Requisito 3 — Gestión de productos (panel)

**Historia:** Como propietaria, quiero dar de alta, editar, borrar y marcar como agotado un producto en menos de 5 minutos (O5).

1. **REQ-3.1** CUANDO la administradora envía `POST /api/products` con datos válidos EL SISTEMA DEBERÁ persistirlo y responder `201` con `{ message, product }`.
2. **REQ-3.2** SI faltan campos obligatorios (`name`, `category`, `price`) o son inválidos (nombre 2–120 caracteres, precio entero 0–100.000.000) ENTONCES EL SISTEMA DEBERÁ responder `400` con `{ error, details[] }` indicando cada campo.
3. **REQ-3.3** SI la categoría indicada no existe ENTONCES EL SISTEMA DEBERÁ responder `400`.
4. **REQ-3.4** CUANDO la administradora envía `PUT /api/products/:id` con un subconjunto de campos (p. ej. solo `available`) EL SISTEMA DEBERÁ actualizar solo esos campos y responder `200` con `{ message, product }`; SI no existe ENTONCES `404`.
5. **REQ-3.5** CUANDO la administradora envía `DELETE /api/products/:id` EL SISTEMA DEBERÁ borrarlo y responder `200` con `{ message }`; SI no existe ENTONCES `404`.
6. **REQ-3.6** SI `image` no es una URL `https://` ni una ruta relativa que empiece con `/` ENTONCES EL SISTEMA DEBERÁ responder `400`.
7. **REQ-3.7** EL SISTEMA DEBERÁ ignorar campos no definidos en el contrato (p. ej. `_id`, `createdAt`, `isAdmin`).

## Requisito 4 — Autenticación de la administradora

**Historia:** Como propietaria, quiero que solo yo pueda modificar el catálogo, para que nadie altere precios ni productos (R7).

1. **REQ-4.1** CUANDO se envía `POST /api/auth/login` con credenciales correctas EL SISTEMA DEBERÁ responder `200` con `{ token, expiresIn, user: { username } }`.
2. **REQ-4.2** SI el usuario no existe o la contraseña es incorrecta ENTONCES EL SISTEMA DEBERÁ responder `401` con **el mismo mensaje** en ambos casos.
3. **REQ-4.3** SI una operación de escritura (`POST/PUT/PATCH/DELETE`, salvo el login) llega sin token, con token inválido o vencido ENTONCES EL SISTEMA DEBERÁ responder `401` sin modificar datos.
4. **REQ-4.4** EL SISTEMA DEBERÁ almacenar la contraseña únicamente como hash bcrypt (cost ≥ 10) y nunca incluirla (ni su hash) en una respuesta.
5. **REQ-4.5** SI una misma IP acumula 5 intentos fallidos en 15 minutos ENTONCES EL SISTEMA DEBERÁ responder `429` a nuevos intentos hasta que expire la ventana; un login exitoso DEBERÁ reiniciar el contador.
6. **REQ-4.6** CUANDO se solicita `GET /api/auth/me` con token válido EL SISTEMA DEBERÁ responder `{ user: { username } }`; sin token, `401`.
7. **REQ-4.7** SI el token fue emitido antes de un cambio de contraseña (tokenVersion distinto) ENTONCES EL SISTEMA DEBERÁ rechazarlo con `401`.

## Requisito 5 — Configuración de la tienda (WhatsApp)

**Historia:** Como propietaria, quiero cambiar el número de WhatsApp que recibe los pedidos, sin tocar código (E5).

1. **REQ-5.1** CUANDO un visitante solicita `GET /api/config` EL SISTEMA DEBERÁ devolver `whatsappNumber, ownerName, storeName, city, notice`; SI no hay configuración guardada ENTONCES DEBERÁ devolver los valores por defecto.
2. **REQ-5.2** CUANDO la administradora envía `PUT /api/config` con un número de WhatsApp EL SISTEMA DEBERÁ guardar solo sus dígitos; SI quedan menos de 8 o más de 15 dígitos ENTONCES `400`.
3. **REQ-5.3** CUANDO la configuración se guarda EL SISTEMA DEBERÁ responder `{ message, config }` y los siguientes `GET /api/config` DEBERÁN reflejar el cambio.

## Requisito 6 — Imágenes (Cloudinary)

**Historia:** Como propietaria, quiero subir la foto del producto desde el celular, sin pasar por intermediarios.

1. **REQ-6.1** CUANDO la administradora solicita `POST /api/uploads/signature` EL SISTEMA DEBERÁ devolver `{ cloudName, apiKey, timestamp, folder, signature, uploadUrl }`, donde `signature` es el SHA-1 de los parámetros ordenados más el `api_secret` (esquema de subida firmada de Cloudinary). El secreto nunca se devuelve.
2. **REQ-6.2** SI Cloudinary no está configurado ENTONCES EL SISTEMA DEBERÁ responder `503` con un mensaje claro.

## Requisito 7 — Operación y seguridad transversal

1. **REQ-7.1** CUANDO se solicita `GET /api/health` (o el alias `GET /api/db-status`) EL SISTEMA DEBERÁ responder con el estado de la base (`connected`, `connecting`, `disconnected`, `error`) **sin** exponer host, nombre de base ni URI.
2. **REQ-7.2** SI ocurre un error no controlado ENTONCES EL SISTEMA DEBERÁ responder `500` con `{ error }` sin stack trace; SI el JSON del cuerpo está mal formado ENTONCES `400`.
3. **REQ-7.3** EL SISTEMA NO DEBERÁ ofrecer ningún endpoint que reciba una URI de base de datos (`POST /api/db-connect` responde `404`).
4. **REQ-7.4** EL SISTEMA DEBERÁ enviar cabeceras de seguridad (`X-Content-Type-Options: nosniff`, sin `X-Powered-By`).
5. **REQ-7.5** SI el cuerpo supera 100 KB ENTONCES EL SISTEMA DEBERÁ responder `413`.
6. **REQ-7.6** MIENTRAS `NODE_ENV=production`, SI `JWT_SECRET` falta o tiene menos de 32 caracteres ENTONCES EL SISTEMA NO DEBERÁ iniciar.
7. **REQ-7.7** CUANDO se solicita una ruta inexistente bajo `/api` EL SISTEMA DEBERÁ responder `404` en JSON.

## Requisito 8 — Datos iniciales

1. **REQ-8.1** CUANDO se ejecuta el seed EL SISTEMA DEBERÁ cargar las 7 categorías y el catálogo inicial; ejecutarlo dos veces NO DEBERÁ duplicar datos.
2. **REQ-8.2** CUANDO se ejecuta `create-admin` sobre un usuario existente EL SISTEMA DEBERÁ reemplazar el hash e incrementar `tokenVersion` (cerrando sesiones previas).

## Requisito 9 — Renovación del catálogo (operación)

**Historia:** Como equipo, quiero reemplazar todo el catálogo de producción por el catálogo inicial con fotos alojadas en Cloudinary, para que cada producto tenga una foto propia sin guardar imágenes en el repositorio.

1. **REQ-9.1** CUANDO se ejecuta `npm run reset-catalog` sin `--confirm` EL SISTEMA NO DEBERÁ modificar la base ni Cloudinary y DEBERÁ informar cuántos productos se borrarían y cuántos se crearían.
2. **REQ-9.2** CUANDO se ejecuta con `--confirm` EL SISTEMA DEBERÁ subir a Cloudinary cada foto de `scripts/catalog-photos.json` desde su URL de origen como `<CLOUDINARY_FOLDER>/catalogo/<clave>` (sobrescribiendo si existe), borrar **todos** los productos y crear los del catálogo inicial, cada uno con la URL `https://` de Cloudinary de su foto.
3. **REQ-9.3** SI alguna foto falla al subir, o algún producto del catálogo no tiene foto asignada, ENTONCES EL SISTEMA NO DEBERÁ borrar ningún producto y DEBERÁ terminar con error.
4. **REQ-9.4** SI Cloudinary no está configurado ENTONCES EL SISTEMA DEBERÁ terminar con error sin tocar la base.
5. **REQ-9.5** EL SISTEMA NO DEBERÁ imprimir `MONGODB_URI` ni las credenciales de Cloudinary; solo el nombre de la base y los conteos.

---

## Fuera de esta spec (candidatas a specs futuras)
- `order-metrics`: contador anónimo de pedidos enviados por WhatsApp (sin datos personales) para medir **O1/O2** automáticamente.
- Borrado de la imagen en Cloudinary al eliminar un producto.
- Cambio de contraseña desde el panel.
