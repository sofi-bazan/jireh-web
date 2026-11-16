/**
 * Netlify Function: expone la API de Express en /api/* (ver netlify.toml).
 * La app y la conexión a Mongo se crean una sola vez por instancia y se reutilizan.
 */
import serverless from 'serverless-http';
import { createApp } from '../../server/app.js';

const app = createApp();
const expressHandler = serverless(app);

export const handler = async (event, context) => {
  // No esperar a que se vacíe el event loop (la conexión de Mongo queda abierta a propósito).
  context.callbackWaitsForEmptyEventLoop = false;
  return expressHandler(event, context);
};
