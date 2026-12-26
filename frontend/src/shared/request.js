const UNREACHABLE = 'unreachable';
// In production (Vercel) VITE_API_URL points to the Render backend, e.g. https://my-api.onrender.com.
// In local development it is empty, so /api goes through the Vite proxy.
// A trailing /api is removed too, because the paths below already start with /api/.
const API_BASE = (import.meta.env.VITE_API_URL ?? '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

/** Fails with a code; its text is under "errors" in shared/i18n. */
export async function request(path, options) {
  let response, body;
  try {
    response = await fetch(`${API_BASE}/api/${path}`, options);
    body = response.status === 204 ? null : await response.json();
  } catch {
    throw new Error(UNREACHABLE);
  }
  if (!response.ok) throw new Error(body?.error ?? UNREACHABLE);
  return body;
}

/** Sends `body` as JSON. */
export const send = (method, path, body, signal) =>
  request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
