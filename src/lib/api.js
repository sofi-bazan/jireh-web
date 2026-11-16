/**
 * Cliente HTTP del frontend para la API de Jireh.
 * El token del panel se guarda en sessionStorage: se borra al cerrar la pestaña.
 */
const TOKEN_KEY = 'jireh_admin_token';

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const getToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

const setToken = (token) => {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* modo privado: la sesión dura lo que dure la página */
  }
};

/** fetch a /api con JSON, token opcional y errores normalizados. */
export async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth) setToken(null);
    const detail = data.details?.map((d) => d.message).join(' · ');
    throw new ApiError(res.status, detail ? `${data.error} ${detail}` : data.error || 'Error de red.', data.details);
  }
  return data;
}

export async function login(username, password) {
  const data = await api('/auth/login', { method: 'POST', body: { username, password } });
  setToken(data.token);
  return data.user;
}

export function logout() {
  setToken(null);
}

/** Devuelve el usuario si hay una sesión válida guardada; si no, null. */
export async function restoreSession() {
  if (!getToken()) return null;
  try {
    const { user } = await api('/auth/me', { auth: true });
    return user;
  } catch {
    return null;
  }
}

/**
 * Sube una imagen directo a Cloudinary con una firma pedida al backend (D1).
 * Devuelve { url, publicId }.
 */
export async function uploadImage(file) {
  if (!file.type.startsWith('image/')) throw new ApiError(400, 'El archivo debe ser una imagen.');
  if (file.size > 10 * 1024 * 1024) throw new ApiError(400, 'La imagen supera los 10 MB.');
  const sig = await api('/uploads/signature', { method: 'POST', auth: true });
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', String(sig.timestamp));
  form.append('signature', sig.signature);
  form.append('folder', sig.folder);
  const res = await fetch(sig.uploadUrl, { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error?.message || 'No se pudo subir la imagen.');
  // Entrega optimizada: formato y calidad automáticos, ancho máx. 800 px.
  const url = data.secure_url.replace('/upload/', '/upload/f_auto,q_auto,w_800/');
  return { url, publicId: data.public_id };
}
