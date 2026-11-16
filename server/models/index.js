/**
 * Modelos Mongoose. Todos exponen `id` y ocultan `_id`, `__v` y campos internos. (REQ-1.6, REQ-4.4)
 */
import mongoose from 'mongoose';
import { normalizeText } from '../lib/text.js';

const { Schema } = mongoose;

function cleanJSON(hidden = []) {
  return {
    virtuals: false,
    versionKey: false,
    transform(_doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      for (const key of hidden) delete ret[key];
      return ret;
    },
  };
}

// ---------------------------------------------------------------- Category
const categorySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);
categorySchema.set('toJSON', {
  versionKey: false,
  transform(_doc, ret) {
    return { id: ret.slug, name: ret.name, order: ret.order };
  },
});

// ---------------------------------------------------------------- Product
const productSchema = new Schema(
  {
    sku: { type: String, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, lowercase: true, trim: true, index: true },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, default: '', trim: true },
    available: { type: Boolean, default: true },
    image: { type: String, default: '/images/category_gifts_stationery.jpg' },
    imagePublicId: { type: String },
    tag: { type: String, trim: true },
    featured: { type: Boolean, default: false },
    searchText: { type: String, select: true },
  },
  { timestamps: true }
);
productSchema.index({ createdAt: -1 });
productSchema.index({ sku: 1 }, { unique: true, sparse: true });

export function buildSearchText({ name = '', description = '', tag = '' }) {
  return normalizeText(`${name} ${description} ${tag}`);
}

productSchema.pre('save', function () {
  this.searchText = buildSearchText(this);
});

productSchema.set(
  'toJSON',
  cleanJSON(['searchText', 'createdAt', 'updatedAt', 'imagePublicId', 'sku'])
);

// ---------------------------------------------------------------- AdminUser
const adminUserSchema = new Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);
adminUserSchema.set('toJSON', {
  versionKey: false,
  transform(_doc, ret) {
    return { username: ret.username };
  },
});

// ---------------------------------------------------------------- StoreConfig (singleton)
export const DEFAULT_STORE_CONFIG = Object.freeze({
  whatsappNumber: '5492615551234',
  ownerName: 'Marisa López',
  storeName: 'Jireh Regalería',
  city: 'Gran Mendoza y Tunuyán, Mendoza',
  notice: 'Envíos y entregas a coordinar en Gran Mendoza y Tunuyán. Consulta personalizada.',
});

const storeConfigSchema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    whatsappNumber: String,
    ownerName: String,
    storeName: String,
    city: String,
    notice: String,
  },
  { timestamps: true }
);
storeConfigSchema.set('toJSON', {
  versionKey: false,
  transform(_doc, ret) {
    const { whatsappNumber, ownerName, storeName, city, notice } = ret;
    return { whatsappNumber, ownerName, storeName, city, notice };
  },
});

// ---------------------------------------------------------------- LoginAttempt (rate-limit, D2)
const loginAttemptSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});
// Atlas borra solo los documentos vencidos (limpieza; la lógica no depende de esto).
loginAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);

export const Category = model('Category', categorySchema);
export const Product = model('Product', productSchema);
export const AdminUser = model('AdminUser', adminUserSchema);
export const StoreConfig = model('StoreConfig', storeConfigSchema);
export const LoginAttempt = model('LoginAttempt', loginAttemptSchema);
