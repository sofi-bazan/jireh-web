import { Router } from 'express';
import { Category, Product } from '../models/index.js';
import { categoryCreateSchema, categoryUpdateSchema } from '../schemas/index.js';
import { validate } from '../middleware/index.js';
import { HttpError, asyncHandler } from '../lib/http.js';

export function categoriesRouter({ requireAdmin }) {
  const router = Router();

  // REQ-2.1
  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      const categories = await Category.find().sort({ order: 1, name: 1 });
      res.json({ categories });
    })
  );

  // REQ-2.2, REQ-2.3
  router.post(
    '/',
    requireAdmin,
    validate(categoryCreateSchema),
    asyncHandler(async (req, res) => {
      if (await Category.exists({ slug: req.body.slug })) {
        throw new HttpError(409, `Ya existe una categoría con id "${req.body.slug}".`);
      }
      const category = await Category.create(req.body);
      res.status(201).json({ message: 'Categoría creada.', category });
    })
  );

  // REQ-2.4 (el slug es inmutable: no está en el schema de update)
  router.put(
    '/:slug',
    requireAdmin,
    validate(categoryUpdateSchema),
    asyncHandler(async (req, res) => {
      const category = await Category.findOne({ slug: req.params.slug.toLowerCase() });
      if (!category) throw new HttpError(404, 'Categoría no encontrada.');
      category.set(req.body);
      await category.save();
      res.json({ message: 'Categoría actualizada.', category });
    })
  );

  // REQ-2.5
  router.delete(
    '/:slug',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const slug = req.params.slug.toLowerCase();
      const category = await Category.findOne({ slug });
      if (!category) throw new HttpError(404, 'Categoría no encontrada.');
      const inUse = await Product.countDocuments({ category: slug });
      if (inUse > 0) {
        throw new HttpError(
          409,
          `No se puede borrar: la categoría tiene ${inUse} producto(s). Movelos o borralos primero.`
        );
      }
      await category.deleteOne();
      res.json({ message: 'Categoría eliminada.' });
    })
  );

  return router;
}
