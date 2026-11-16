import bcrypt from 'bcryptjs';
import { AdminUser } from '../models/index.js';

export const BCRYPT_COST = 12;

/**
 * Crea la administradora o le cambia la contraseña. (REQ-8.2, REQ-4.4)
 * Al cambiarla incrementa tokenVersion → todos los JWT emitidos antes dejan de valer (REQ-4.7).
 */
export async function upsertAdmin(username, password) {
  const name = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,40}$/.test(name)) {
    throw new Error('El usuario debe tener 3 a 40 caracteres: minúsculas, números, punto, guion o guion bajo.');
  }
  if (!password || password.length < 10) {
    throw new Error('La contraseña debe tener al menos 10 caracteres.');
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const existing = await AdminUser.findOne({ username: name });
  if (existing) {
    existing.passwordHash = passwordHash;
    existing.tokenVersion += 1;
    await existing.save();
    return { user: existing, created: false };
  }
  const user = await AdminUser.create({ username: name, passwordHash });
  return { user, created: true };
}
