/**
 * Firma para subida directa a Cloudinary desde el navegador. (REQ-6.1)
 * Esquema documentado por Cloudinary: ordenar alfabéticamente los parámetros a firmar,
 * unirlos como "clave=valor&clave=valor", concatenar el api_secret y calcular SHA-1 en hex.
 */
import crypto from 'node:crypto';

export function signParams(params, apiSecret) {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(toSign + apiSecret).digest('hex');
}

export function buildUploadSignature(cloudinary, now = Date.now()) {
  const timestamp = Math.floor(now / 1000);
  const params = { folder: cloudinary.folder, timestamp };
  return {
    cloudName: cloudinary.cloudName,
    apiKey: cloudinary.apiKey,
    folder: cloudinary.folder,
    timestamp,
    signature: signParams(params, cloudinary.apiSecret),
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudinary.cloudName}/image/upload`,
  };
}
