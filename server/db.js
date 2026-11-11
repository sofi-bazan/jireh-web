/**
 * ============================================================================
 * ARCHIVO DE CONEXIÓN A MONGODB (server/db.js) - EN JAVASCRIPT PURO
 * Proyecto: E-commerce Jireh Regalería
 * ============================================================================
 * 
 * Este archivo se encarga exclusivamente de la conexión con MongoDB usando Mongoose.
 * 
 * ¿QUÉ ES MONGOOSE?
 * Mongoose es una biblioteca que facilita conectar Node.js con MongoDB.
 * Te permite definir cómo se estructuran tus datos y comunicarte con la base
 * de datos sin escribir comandos complejos de bajo nivel.
 * 
 * ¿CÓMO ES UNA CADENA DE CONEXIÓN (URI)?
 * 1) En MongoDB Atlas (la nube gratuita):
 *    "mongodb+srv://usuario:password@cluster0.abcde.mongodb.net/jireh_regaleria?retryWrites=true&w=majority"
 * 
 * 2) En tu computadora (MongoDB Local):
 *    "mongodb://localhost:27017/jireh_regaleria"
 * 
 * ¿DÓNDE SE CONFIGURA?
 * Se lee desde la variable de entorno MONGODB_URI en el archivo .env.
 * ============================================================================
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Carga las variables de entorno del archivo .env a process.env
dotenv.config();

// Objeto en JavaScript que almacena el estado actual de la conexión
export const connectionState = {
  status: 'disconnected', // 'connected' | 'connecting' | 'disconnected' | 'error'
  message: 'Conexión a MongoDB no inicializada.',
  host: null,
  databaseName: null,
  lastChecked: new Date().toISOString(),
  hasEnvUri: Boolean(process.env.MONGODB_URI),
};

/**
 * Función principal para conectar a MongoDB
 * @param {string} [customUri] - URI personalizada opcional (ej: para probar desde el panel)
 */
export async function connectToMongoDB(customUri) {
  // Tomamos la URI pasada por parámetro o la que esté en las variables de entorno
  const uri = customUri || process.env.MONGODB_URI;

  connectionState.hasEnvUri = Boolean(uri);
  connectionState.lastChecked = new Date().toISOString();

  // PASO 1: Comprobar si hay una URI válida
  if (!uri || uri.includes('tu_usuario') || uri.includes('MY_MONGODB_URI')) {
    connectionState.status = 'disconnected';
    connectionState.message = 
      'No se encontró una variable MONGODB_URI válida en el archivo .env. ' +
      'Puedes configurar un clúster gratuito M0 en MongoDB Atlas (mongodb.com) ' +
      'o ingresar tu cadena de conexión en el panel de administración.';
    console.warn(`[MongoDB] ⚠️ ${connectionState.message}`);
    return connectionState;
  }

  // PASO 2: Si ya había una conexión previa, la cerramos antes de reconectar
  if (mongoose.connection.readyState === 1) {
    try {
      await mongoose.disconnect();
    } catch {
      // Ignorar errores al desconectar
    }
  }

  // PASO 3: Intentar conectarse a MongoDB con mongoose.connect()
  try {
    connectionState.status = 'connecting';
    connectionState.message = 'Intentando establecer conexión con el servidor de MongoDB...';
    console.log('[MongoDB] 🔄 Conectando a:', maskMongoUri(uri));

    // Conectamos indicando un tiempo límite de espera de 5 segundos
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    // PASO 4: Conexión lograda exitosamente
    const host = mongoose.connection.host || 'remoto';
    const dbName = mongoose.connection.name || 'jireh_regaleria';

    connectionState.status = 'connected';
    connectionState.message = `Conectado exitosamente a MongoDB en el clúster "${host}" (Base de datos: "${dbName}").`;
    connectionState.host = host;
    connectionState.databaseName = dbName;
    connectionState.lastChecked = new Date().toISOString();

    console.log(`[MongoDB] ✅ ¡Conexión establecida con éxito! Base de datos: ${dbName}`);
  } catch (error) {
    // PASO 5: Si falla la conexión, capturamos el error
    connectionState.status = 'error';
    connectionState.message = `Error al conectar a MongoDB: ${error.message || 'Error desconocido'}`;
    connectionState.lastChecked = new Date().toISOString();

    console.error('[MongoDB] ❌ Error de conexión:', error.message);
  }

  return connectionState;
}

// EVENTOS AUTOMÁTICOS DE MONGOOSE:
// Mongoose avisa cuando la conexión cambia de estado
mongoose.connection.on('connected', () => {
  connectionState.status = 'connected';
  connectionState.message = 'Mongoose está conectado activamente.';
  connectionState.lastChecked = new Date().toISOString();
});

mongoose.connection.on('error', (err) => {
  connectionState.status = 'error';
  connectionState.message = `Error en el socket de MongoDB: ${err.message}`;
  connectionState.lastChecked = new Date().toISOString();
});

mongoose.connection.on('disconnected', () => {
  if (connectionState.status !== 'error') {
    connectionState.status = 'disconnected';
    connectionState.message = 'La conexión con MongoDB se ha cerrado o pausado.';
    connectionState.lastChecked = new Date().toISOString();
  }
});

/**
 * Devuelve el estado actual de la conexión
 */
export function getMongoStatus() {
  const readyState = mongoose.connection.readyState;
  
  // Estados numéricos de Mongoose: 0=desconectado, 1=conectado, 2=conectando, 3=desconectando
  if (readyState === 1) {
    connectionState.status = 'connected';
    connectionState.host = mongoose.connection.host;
    connectionState.databaseName = mongoose.connection.name;
  } else if (readyState === 2) {
    connectionState.status = 'connecting';
  } else if (readyState === 0 && connectionState.status === 'connected') {
    connectionState.status = 'disconnected';
  }

  connectionState.lastChecked = new Date().toISOString();
  return connectionState;
}

/**
 * Enmascara la contraseña de la URI para proteger la seguridad en logs y respuestas
 */
export function maskMongoUri(rawUri) {
  try {
    return rawUri.replace(/:\/\/([^:]+):([^@]+)@/, '://$1:******@');
  } catch {
    return '***cadena protegida***';
  }
}
