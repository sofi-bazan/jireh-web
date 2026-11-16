import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AdminUser, LoginAttempt } from '../models/index.js';
import { loginSchema } from '../schemas/index.js';
import { validate } from '../middleware/index.js';
import { HttpError, asyncHandler } from '../lib/http.js';

const INVALID_CREDENTIALS = 'Usuario o contraseña incorrectos.';
// Hash de una clave aleatoria: se compara cuando el usuario no existe para que la respuesta
// tarde lo mismo y no se pueda adivinar qué usuarios existen. (REQ-4.2)
const DUMMY_HASH = bcrypt.hashSync('no-es-una-clave-real-' + Math.random(), 10);

/** IP del cliente. En Netlify la cabecera la fija el edge; en local cae a req.ip. */
const clientKey = (req) => `ip:${req.get('x-nf-client-connection-ip') || req.ip || 'desconocida'}`;

export function authRouter({ config, requireAdmin }) {
  const router = Router();
  const { maxAttempts, windowMs } = config.login;

  async function assertNotLocked(key) {
    const attempt = await LoginAttempt.findOne({ key, expiresAt: { $gt: new Date() } }).lean();
    if (attempt && attempt.count >= maxAttempts) {
      const retryAfter = Math.max(1, Math.ceil((attempt.expiresAt - Date.now()) / 1000));
      const err = new HttpError(
        429,
        `Demasiados intentos fallidos. Probá de nuevo en ${Math.ceil(retryAfter / 60)} minuto(s).`
      );
      err.retryAfter = retryAfter;
      throw err;
    }
  }

  async function registerFailure(key) {
    const now = new Date();
    const updated = await LoginAttempt.findOneAndUpdate(
      { key, expiresAt: { $gt: now } },
      { $inc: { count: 1 } },
      { returnDocument: 'after' }
    );
    if (!updated) {
      await LoginAttempt.updateOne(
        { key },
        { $set: { count: 1, expiresAt: new Date(now.getTime() + windowMs) } },
        { upsert: true }
      );
    }
  }

  // REQ-4.1, REQ-4.2, REQ-4.5
  router.post(
    '/login',
    validate(loginSchema),
    asyncHandler(async (req, res) => {
      const key = clientKey(req);
      try {
        await assertNotLocked(key);
      } catch (err) {
        if (err.retryAfter) res.set('Retry-After', String(err.retryAfter));
        throw err;
      }

      const { username, password } = req.body;
      const user = await AdminUser.findOne({ username });
      const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

      if (!user || !ok) {
        await registerFailure(key);
        throw new HttpError(401, INVALID_CREDENTIALS);
      }

      await LoginAttempt.deleteOne({ key });
      const token = jwt.sign({ sub: String(user._id), tv: user.tokenVersion }, config.jwt.secret, {
        algorithm: 'HS256',
        expiresIn: config.jwt.expiresIn,
      });
      res.json({ token, expiresIn: config.jwt.expiresIn, user });
    })
  );

  // REQ-4.6
  router.get('/me', requireAdmin, (req, res) => {
    res.json({ user: { username: req.admin.username } });
  });

  return router;
}
