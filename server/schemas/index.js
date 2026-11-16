/**
 * Contratos de entrada (Zod). z.object() descarta por defecto las claves desconocidas,
 * lo que evita mass-assignment de `_id`, `createdAt`, etc. (REQ-3.7)
 */
import { z } from 'zod';

const trimmed = (min, max, label) =>
  z
    .string({ error: `${label} es obligatorio.` })
    .trim()
    .min(min, `${label} debe tener al menos ${min} caracteres.`)
    .max(max, `${label} admite hasta ${max} caracteres.`);

const imageField = z
  .string()
  .trim()
  .max(500)
  .refine((v) => /^https:\/\/\S+$/i.test(v) || /^\/(?!\/)\S*$/.test(v), {
    message: 'La imagen debe ser una URL https:// o una ruta que empiece con "/".',
  });

const priceField = z.coerce
  .number({ error: 'El precio debe ser un número.' })
  .int('El precio debe ser un número entero (pesos, sin centavos).')
  .min(0, 'El precio no puede ser negativo.')
  .max(100_000_000, 'El precio es demasiado alto.');

const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9-]{2,40}$/, 'El identificador solo admite minúsculas, números y guiones (2 a 40).');

const optionalTag = z
  .string()
  .trim()
  .max(40, 'La etiqueta admite hasta 40 caracteres.')
  .optional()
  .transform((v) => (v ? v : undefined));

export const productCreateSchema = z.object({
  name: trimmed(2, 120, 'El nombre'),
  category: slugField,
  price: priceField,
  description: z.string().trim().max(2000).default(''),
  available: z.boolean().default(true),
  image: imageField.optional(),
  imagePublicId: z.string().trim().max(200).optional(),
  tag: optionalTag,
  featured: z.boolean().default(false),
});

export const productUpdateSchema = z
  .object({
    name: trimmed(2, 120, 'El nombre'),
    category: slugField,
    price: priceField,
    description: z.string().trim().max(2000),
    available: z.boolean(),
    image: imageField,
    imagePublicId: z.string().trim().max(200),
    tag: z.string().trim().max(40),
    featured: z.boolean(),
  })
  .partial();

export const productQuerySchema = z.object({
  category: z.string().trim().toLowerCase().max(40).optional(),
  q: z.string().trim().max(80).optional(),
  available: z.enum(['true', 'false']).optional(),
});

export const categoryCreateSchema = z.object({
  slug: slugField,
  name: trimmed(2, 60, 'El nombre'),
  order: z.coerce.number().int().min(0).max(999).default(0),
});

export const categoryUpdateSchema = z
  .object({
    name: trimmed(2, 60, 'El nombre'),
    order: z.coerce.number().int().min(0).max(999),
  })
  .partial();

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1).max(60),
  password: z.string().min(1).max(200),
});

export const configUpdateSchema = z
  .object({
    whatsappNumber: z
      .union([z.string(), z.number()])
      .transform((v) => String(v).replace(/\D/g, ''))
      .refine((v) => v.length >= 8 && v.length <= 15, {
        message: 'El número de WhatsApp debe tener entre 8 y 15 dígitos (con código de país, sin +).',
      }),
    ownerName: z.string().trim().max(80),
    storeName: z.string().trim().max(80),
    city: z.string().trim().max(120),
    notice: z.string().trim().max(300),
  })
  .partial();
