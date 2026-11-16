import jwt from 'jsonwebtoken';
import { ZodError } from 'zod';
import { AdminUser } from '../models/index.js';
import { HttpError } from '../lib/http.js';

/** Valida req.body / req.query con un schema Zod y reemplaza el valor por el parseado. */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  try {
    const parsed = schema.parse(req[source] ?? {});
    if (source === 'query') req.validatedQuery = parsed; // req.query es de solo lectura en algunos entornos
    else req[source] = parsed;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Exige un JWT válido de la administradora. (REQ-4.3, REQ-4.7)
 * Verifica firma, vencimiento y que `tv` coincida con el tokenVersion actual del usuario.
 */
export const requireAdmin = (config) => async (req, _res, next) => {
  try {
    const header = req.get('authorization') || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Necesitás iniciar sesión.');

    let payload;
    try {
      payload = jwt.verify(token, config.jwt.secret, { algorithms: ['HS256'] });
    } catch {
      throw new HttpError(401, 'La sesión no es válida o venció. Iniciá sesión de nuevo.');
    }

    const user = await AdminUser.findById(payload.sub).lean();
    if (!user || user.tokenVersion !== payload.tv) {
      throw new HttpError(401, 'La sesión no es válida o venció. Iniciá sesión de nuevo.');
    }
    req.admin = { id: String(user._id), username: user.username };
    next();
  } catch (err) {
    next(err);
  }
};

/** Traduce cualquier error a { error, details? } sin filtrar internals. (REQ-7.2) */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Hay datos inválidos en la solicitud.',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...(err.details && { details: err.details }) });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la solicitud no es un JSON válido.' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'La solicitud es demasiado grande.' });
  }
  if (err?.name === 'CastError') {
    return res.status(404).json({ error: 'Recurso no encontrado.' });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: 'Ya existe un registro con ese identificador.' });
  }
  if (err?.status === 503) {
    console.error('[API] Servicio no disponible:', err.cause?.message || err.message);
    return res.status(503).json({ error: 'El servicio no está disponible en este momento. Probá de nuevo en unos minutos.' });
  }
  console.error('[API] Error no controlado:', err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
}
