/**
 * Configuración del backend. ÚNICO archivo que lee process.env.
 * Valida las variables con Zod para fallar temprano y con un mensaje claro. (REQ-7.6)
 */
import { z } from 'zod';

const DEV_FALLBACK_SECRET = 'dev-only-secret-no-usar-en-produccion-0000';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().optional(),
  JWT_SECRET: z.string().optional(),
  JWT_EXPIRES_IN: z.string().default('8h'),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_FOLDER: z.string().default('jireh/productos'),
  LOGIN_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  LOGIN_WINDOW_MINUTES: z.coerce.number().int().positive().default(15),
});

/**
 * Construye la configuración a partir de un objeto de entorno (process.env por defecto).
 * Recibir `env` como parámetro permite testear el arranque en "producción" sin tocar el proceso.
 */
export function loadConfig(env = process.env) {
  const parsed = envSchema.parse(env);
  const isProd = parsed.NODE_ENV === 'production';

  let jwtSecret = parsed.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32) {
    if (isProd) {
      throw new Error(
        'JWT_SECRET falta o tiene menos de 32 caracteres. ' +
          'Generá uno con: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'base64\'))"'
      );
    }
    jwtSecret = DEV_FALLBACK_SECRET;
  }

  const cloudinaryReady = Boolean(
    parsed.CLOUDINARY_CLOUD_NAME && parsed.CLOUDINARY_API_KEY && parsed.CLOUDINARY_API_SECRET
  );

  return Object.freeze({
    env: parsed.NODE_ENV,
    isProd,
    mongoUri: parsed.MONGODB_URI,
    jwt: { secret: jwtSecret, expiresIn: parsed.JWT_EXPIRES_IN },
    cloudinary: cloudinaryReady
      ? {
          cloudName: parsed.CLOUDINARY_CLOUD_NAME,
          apiKey: parsed.CLOUDINARY_API_KEY,
          apiSecret: parsed.CLOUDINARY_API_SECRET,
          folder: parsed.CLOUDINARY_FOLDER,
        }
      : null,
    login: {
      maxAttempts: parsed.LOGIN_MAX_ATTEMPTS,
      windowMs: parsed.LOGIN_WINDOW_MINUTES * 60 * 1000,
    },
  });
}
