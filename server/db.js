/**
 * Conexión a MongoDB pensada para serverless (Netlify Functions).
 *
 * Una función "tibia" reutiliza el mismo proceso entre invocaciones, así que guardamos la
 * PROMESA de conexión a nivel de módulo: la primera request conecta y las siguientes la reutilizan.
 * Si la conexión falla, se descarta la promesa para reintentar en la próxima request.
 */
import mongoose from 'mongoose';

mongoose.set('strictQuery', true);

let connectionPromise = null;
let lastError = null;

export async function connectDB(uri) {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!uri) {
    throw Object.assign(new Error('MONGODB_URI no está configurada.'), { status: 503 });
  }
  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 5000, // Netlify corta a los 10 s
        socketTimeoutMS: 45000,
        maxPoolSize: 5, // M0 admite 500 conexiones; muchas instancias × pool chico
        bufferCommands: false, // fallar rápido en vez de colgar la función
      })
      .then((m) => {
        lastError = null;
        return m.connection;
      })
      .catch((err) => {
        connectionPromise = null;
        lastError = err;
        throw Object.assign(new Error('No se pudo conectar a la base de datos.'), {
          status: 503,
          cause: err,
        });
      });
  }
  return connectionPromise;
}

export async function disconnectDB() {
  connectionPromise = null;
  await mongoose.disconnect();
}

const STATES = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

/** Estado público de la base. NO incluye host, nombre de base ni URI. (REQ-7.1) */
export function getDbStatus() {
  const state = STATES[mongoose.connection.readyState] ?? 'disconnected';
  const status = state === 'disconnected' && lastError ? 'error' : state;
  const messages = {
    connected: 'Base de datos conectada.',
    connecting: 'Conectando con la base de datos…',
    disconnecting: 'Cerrando la conexión con la base de datos…',
    disconnected: 'Base de datos sin conexión activa (se conecta con la primera consulta).',
    error: 'No se pudo conectar a la base de datos. Revisá MONGODB_URI y el acceso de red en Atlas.',
  };
  return { status, message: messages[status], lastChecked: new Date().toISOString() };
}

/** Enmascara la contraseña de una URI para poder loguearla. */
export function maskMongoUri(rawUri = '') {
  return String(rawUri).replace(/:\/\/([^:/@]+):([^@]+)@/, '://$1:******@');
}
