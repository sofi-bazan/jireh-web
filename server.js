/**
 * ============================================================================
 * SERVIDOR EXPRESS (server.js) - EN JAVASCRIPT PURO
 * Proyecto: E-commerce Jireh Regalería
 * ============================================================================
 * 
 * Este archivo crea el servidor HTTP con Node.js y Express en JavaScript nativo.
 * Maneja:
 * 1) Las rutas API REST (/api/*) para el catálogo y configuración.
 * 2) El estado de la conexión a MongoDB con Mongoose.
 * 3) La integración con Vite para servir la aplicación de React.
 * ============================================================================
 */

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { connectToMongoDB, getMongoStatus, maskMongoUri } from './server/db.js';
import { INITIAL_PRODUCTS, INITIAL_STORE_CONFIG } from './src/data/initialProducts.js';

// Carga las variables de entorno desde el archivo .env
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Middleware para procesar cuerpos de petición en formato JSON
app.use(express.json());

// Base de datos en memoria para el catálogo y la configuración
let productsDatabase = [...INITIAL_PRODUCTS];
let storeConfig = { ...INITIAL_STORE_CONFIG };

// ============================================================================
// 1. ENDPOINTS DE ESTADO Y CONEXIÓN A MONGODB
// ============================================================================

/**
 * GET /api/db-status
 * Devuelve el estado actual de la conexión de MongoDB y ayuda didáctica.
 */
app.get('/api/db-status', (_req, res) => {
  const status = getMongoStatus();
  res.json({
    ...status,
    help: {
      instruction: 'Para conectar tu base de datos real en la nube:',
      step1: '1. Crea una cuenta gratuita en mongodb.com (MongoDB Atlas).',
      step2: '2. Crea un clúster gratuito M0 y un usuario de base de datos.',
      step3: '3. En Network Access, permite la IP 0.0.0.0/0 (acceso desde cualquier red).',
      step4: '4. Copia la cadena de conexión (URI) y colócala en tu archivo .env como MONGODB_URI=...',
      exampleUri: 'mongodb+srv://usuario:password@cluster0.abcde.mongodb.net/jireh_regaleria?retryWrites=true&w=majority',
    },
  });
});

/**
 * POST /api/db-connect
 * Permite probar o actualizar una cadena de conexión MONGODB_URI desde el panel.
 */
app.post('/api/db-connect', async (req, res) => {
  const { uri } = req.body;
  if (!uri || typeof uri !== 'string') {
    return res.status(400).json({
      error: 'Debes proporcionar una cadena de conexión URI válida (ej. mongodb+srv://...)',
    });
  }

  console.log(`[API] 📡 Probando conexión a: ${maskMongoUri(uri)}`);
  const result = await connectToMongoDB(uri);

  return res.json({
    success: result.status === 'connected',
    state: result,
  });
});

// ============================================================================
// 2. ENDPOINTS DEL CATÁLOGO DE PRODUCTOS (CRUD)
// ============================================================================

/**
 * GET /api/products - Lista completa de productos
 */
app.get('/api/products', (_req, res) => {
  res.json({
    total: productsDatabase.length,
    products: productsDatabase,
  });
});

/**
 * POST /api/products - Dar de alta un nuevo producto
 */
app.post('/api/products', (req, res) => {
  const { name, category, price, description, available, image, tag } = req.body;

  if (!name || !price || !category) {
    return res.status(400).json({ error: 'Nombre, precio y categoría son obligatorios.' });
  }

  const newProduct = {
    id: `prod-${Date.now()}`,
    name: String(name).trim(),
    category: String(category).trim(),
    price: Number(price) || 0,
    description: String(description || '').trim(),
    available: available !== undefined ? Boolean(available) : true,
    image: image || '/src/assets/images/category_gifts_stationery_1794419264665.jpg',
    tag: tag ? String(tag).trim() : undefined,
    featured: false,
  };

  productsDatabase.unshift(newProduct);
  console.log(`[API] ➕ Producto agregado: "${newProduct.name}" - $${newProduct.price}`);

  return res.status(201).json({
    message: 'Producto creado exitosamente.',
    product: newProduct,
  });
});

/**
 * PUT /api/products/:id - Editar producto existente o cambiar stock
 */
app.put('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const index = productsDatabase.findIndex((p) => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Producto no encontrado.' });
  }

  const current = productsDatabase[index];
  const updated = {
    ...current,
    name: req.body.name !== undefined ? String(req.body.name).trim() : current.name,
    category: req.body.category !== undefined ? String(req.body.category).trim() : current.category,
    price: req.body.price !== undefined ? Number(req.body.price) : current.price,
    description: req.body.description !== undefined ? String(req.body.description).trim() : current.description,
    available: req.body.available !== undefined ? Boolean(req.body.available) : current.available,
    image: req.body.image !== undefined ? String(req.body.image) : current.image,
    tag: req.body.tag !== undefined ? String(req.body.tag) : current.tag,
    featured: req.body.featured !== undefined ? Boolean(req.body.featured) : current.featured,
  };

  productsDatabase[index] = updated;
  return res.json({
    message: 'Producto actualizado exitosamente.',
    product: updated,
  });
});

/**
 * DELETE /api/products/:id - Eliminar un producto
 */
app.delete('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const initialCount = productsDatabase.length;
  productsDatabase = productsDatabase.filter((p) => p.id !== id);

  if (productsDatabase.length === initialCount) {
    return res.status(404).json({ error: 'Producto no encontrado.' });
  }

  return res.json({ message: 'Producto eliminado correctamente.' });
});

// ============================================================================
// 3. ENDPOINTS DE CONFIGURACIÓN (WhatsApp & Datos)
// ============================================================================

app.get('/api/config', (_req, res) => {
  res.json(storeConfig);
});

app.put('/api/config', (req, res) => {
  const { whatsappNumber, ownerName, storeName, city, notice } = req.body;

  if (whatsappNumber !== undefined) {
    const sanitizedNumber = String(whatsappNumber).replace(/[^\d]/g, '');
    if (sanitizedNumber.length < 8) {
      return res.status(400).json({ error: 'El número de WhatsApp debe tener al menos 8 dígitos.' });
    }
    storeConfig.whatsappNumber = sanitizedNumber;
  }

  if (ownerName !== undefined) storeConfig.ownerName = String(ownerName);
  if (storeName !== undefined) storeConfig.storeName = String(storeName);
  if (city !== undefined) storeConfig.city = String(city);
  if (notice !== undefined) storeConfig.notice = String(notice);

  console.log(`[API] ⚙️ Teléfono de WhatsApp actualizado: +${storeConfig.whatsappNumber}`);
  return res.json({
    message: 'Configuración guardada correctamente.',
    config: storeConfig,
  });
});

// ============================================================================
// 4. ARRANQUE DEL SERVIDOR & INTEGRACIÓN CON VITE
// ============================================================================

async function startServer() {
  console.log('[Server] 🚀 Arrancando servidor de Jireh Regalería (JavaScript)...');

  // Intentamos la conexión inicial a MongoDB
  connectToMongoDB().catch((err) => {
    console.warn('[MongoDB] Aviso inicial:', err.message);
  });

  // En modo desarrollo, Vite maneja el frontend React en tiempo real
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // En producción, servimos la carpeta dist construida
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] ✨ Servidor escuchando en http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('[Server] Error fatal al iniciar:', error);
});
