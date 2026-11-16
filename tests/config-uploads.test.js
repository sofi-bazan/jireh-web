import crypto from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { DEFAULT_STORE_CONFIG } from '../server/models/index.js';
import { clearDb, loginToken, makeApp, startTestDb, stopTestDb } from './helpers.js';

const CLOUDINARY = {
  CLOUDINARY_CLOUD_NAME: 'jireh-demo',
  CLOUDINARY_API_KEY: '123456789',
  CLOUDINARY_API_SECRET: 'abcd-secreto-cloudinary',
};

const app = makeApp(CLOUDINARY);
const appWithoutCloudinary = makeApp();
let token;
const auth = () => ({ Authorization: `Bearer ${token}` });

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await clearDb();
  token = await loginToken(app);
});

describe('Configuración de la tienda', () => {
  it('[REQ-5.1] sin configuración guardada devuelve los valores por defecto', async () => {
    const res = await request(app).get('/api/config').expect(200);
    expect(res.body).toEqual({ ...DEFAULT_STORE_CONFIG });
  });

  it('[REQ-5.2] guarda solo los dígitos del WhatsApp y valida la longitud', async () => {
    const res = await request(app).put('/api/config').set(auth()).send({ whatsappNumber: '+54 9 261 555-0000' }).expect(200);
    expect(res.body.config.whatsappNumber).toBe('5492615550000');
    await request(app).put('/api/config').set(auth()).send({ whatsappNumber: '123' }).expect(400);
    await request(app).put('/api/config').set(auth()).send({ whatsappNumber: '1234567890123456' }).expect(400);
  });

  it('[REQ-5.3] responde { message, config } y el GET posterior refleja el cambio', async () => {
    const res = await request(app).put('/api/config').set(auth()).send({ notice: 'Retiro en Tunuyán los sábados' }).expect(200);
    expect(res.body.message).toMatch(/guardada/i);
    expect(res.body.config.notice).toBe('Retiro en Tunuyán los sábados');
    const after = await request(app).get('/api/config').expect(200);
    expect(after.body).toMatchObject({ notice: 'Retiro en Tunuyán los sábados', storeName: DEFAULT_STORE_CONFIG.storeName });
  });
});

describe('Subida de imágenes', () => {
  it('[REQ-6.1] devuelve una firma válida de Cloudinary sin exponer el secreto', async () => {
    const res = await request(app).post('/api/uploads/signature').set(auth()).expect(200);
    const { cloudName, apiKey, folder, timestamp, signature, uploadUrl } = res.body;
    expect({ cloudName, apiKey, folder }).toEqual({ cloudName: 'jireh-demo', apiKey: '123456789', folder: 'jireh/productos' });
    expect(uploadUrl).toBe('https://api.cloudinary.com/v1_1/jireh-demo/image/upload');
    expect(Math.abs(timestamp - Date.now() / 1000)).toBeLessThan(5);
    const expected = crypto
      .createHash('sha1')
      .update(`folder=${folder}&timestamp=${timestamp}${CLOUDINARY.CLOUDINARY_API_SECRET}`)
      .digest('hex');
    expect(signature).toBe(expected);
    expect(JSON.stringify(res.body)).not.toContain(CLOUDINARY.CLOUDINARY_API_SECRET);
  });

  it('[REQ-6.2] 503 con mensaje claro si Cloudinary no está configurado', async () => {
    const res = await request(appWithoutCloudinary).post('/api/uploads/signature').set(auth()).expect(503);
    expect(res.body.error).toMatch(/CLOUDINARY/);
  });
});
