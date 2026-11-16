import { Router } from 'express';
import mongoose from 'mongoose';
import { Category, Product } from '../models/index.js';
import { productCreateSchema, productQuerySchema, productUpdateSchema } from '../schemas/index.js';
import { validate } from '../middleware/index.js';
import { HttpError, asyncHandler } from '../lib/http.js';
import { escapeRegex, normalizeText } from '../lib/text.js';

async function assertCategoryExists(slug) {
  const exists = await Category.exists({ slug });
  if (!exists) {
    throw new HttpError(400, 'La categoría indicada no existe.', [
      { path: 'category', message: `No hay una categoría con id "${slug}".` },
    ]);
  }
}

async function findProductOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Producto no encontrado.');
  const product = await Product.findById(id);
  if (!product) throw new HttpError(404, 'Producto no encontrado.');
  return product;
}

export function productsRouter({ requireAdmin }) {
  const router = Router();

  // REQ-1.1 … REQ-1.4
  router.get(
    '/',
    validate(productQuerySchema, 'query'),
    asyncHandler(async (req, res) => {
      const { category, q, available } = req.validatedQuery;
      const filter = {};
      if (category && category !== 'all') filter.category = category;
      if (available) filter.available = available === 'true';
      if (q) {
        const needle = normalizeText(q);
        if (needle) filter.searchText = { $regex: escapeRegex(needle) };
      }
      const products = await Product.find(filter).sort({ createdAt: -1, _id: -1 });
      res.json({ total: products.length, products });
    })
  );

  // REQ-1.5
  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      res.json({ product: await findProductOr404(req.params.id) });
    })
  );

  // REQ-3.1, 3.2, 3.3, 3.6, 3.7
  router.post(
    '/',
    requireAdmin,
    validate(productCreateSchema),
    asyncHandler(async (req, res) => {
      await assertCategoryExists(req.body.category);
      const product = await Product.create(req.body);
      res.status(201).json({ message: 'Producto creado exitosamente.', product });
    })
  );

  // REQ-3.4, 3.6, 3.7
  router.put(
    '/:id',
    requireAdmin,
    validate(productUpdateSchema),
    asyncHandler(async (req, res) => {
      const product = await findProductOr404(req.params.id);
      if (req.body.category) await assertCategoryExists(req.body.category);
      const changes = { ...req.body };
      if (changes.tag === '') {
        changes.tag = undefined; // vaciar la etiqueta
      }
      product.set(changes);
      await product.save(); // dispara pre('save') → recalcula searchText
      res.json({ message: 'Producto actualizado exitosamente.', product });
    })
  );

  // REQ-3.5
  router.delete(
    '/:id',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const product = await findProductOr404(req.params.id);
      await product.deleteOne();
      res.json({ message: 'Producto eliminado correctamente.' });
    })
  );

  return router;
}
