// Lesley's sign-in for /admin: one password, no accounts.
//   ADMIN_PASSWORD        the password (Rhys sets it in Vercel). Never committed, logged or sent back. Compared in constant time.
//   ADMIN_SESSION_SECRET  signs the session cookie and the CSRF token (at least 32 characters).
// Session: an HttpOnly, Secure, SameSite=Strict cookie, signed with the secret, that ends after 12 hours. It is only sent to /api/admin.
// CSRF: every POST must carry the token that belongs to the session (X-CSRF-Token) and come from this site (Origin).
// Sign-in attempts: 5 per IP address in 15 minutes, counted in the store under a keyed hash of the address (no raw IP is kept).
import { createHmac, createHash, timingSafeEqual, randomBytes } from 'node:crypto';

export const COOKIE = 'wcs_admin';
export const SESSION_SECONDS = 12 * 60 * 60;
export const LOGIN_LIMIT = 5;
export const LOGIN_WINDOW_SECONDS = 15 * 60;

export function authSettings(env = process.env) {
  const password = env.ADMIN_PASSWORD ?? '';
  const secret = env.ADMIN_SESSION_SECRET ?? '';
  if (!password || secret.length < 32) return null;
  return { password, secret };
}

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const mac = (secret, text) => createHmac('sha256', secret).update(text).digest('base64url');
/** Equal, without leaking how much matched or how long the strings are. */
export function sameSecret(a, b) {
  const x = createHash('sha256').update(String(a ?? '')).digest();
  const y = createHash('sha256').update(String(b ?? '')).digest();
  return timingSafeEqual(x, y);
}

export function signSession(secret, now = Date.now()) {
  const body = `${Math.floor(now / 1000) + SESSION_SECONDS}.${b64(randomBytes(18))}`;
  return `${body}.${mac(secret, `session.${body}`)}`;
}
/** The session's nonce if the token is genuine and not expired, else null. */
export function readSession(secret, token, now = Date.now()) {
  const parts = typeof token === 'string' ? token.split('.') : [];
  if (parts.length !== 3 || !/^\d{1,12}$/.test(parts[0]) || !/^[\w-]{16,64}$/.test(parts[1])) return null;
  const body = `${parts[0]}.${parts[1]}`;
  if (!sameSecret(mac(secret, `session.${body}`), parts[2])) return null;
  if (Number(parts[0]) * 1000 <= now) return null;
  return parts[1];
}
export const csrfFor = (secret, nonce) => mac(secret, `csrf.${nonce}`);

export function cookieValue(req) {
  const raw = String(req.headers?.cookie ?? '');
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === COOKIE) return v.join('=');
  }
  return '';
}
export const sessionCookie = (token) => `${COOKIE}=${token}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`;
export const clearedCookie = () => `${COOKIE}=; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

/** Did this request come from this site? Browsers send Origin on every POST. */
export function sameOrigin(req, extra = []) {
  const origin = String(req.headers?.origin ?? '');
  if (!origin) return false;
  try { if (new URL(origin).host === String(req.headers?.host ?? '')) return true; } catch { return false; }
  return extra.includes(origin);
}

export const clientIp = (req) => String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim() || 'unknown';
const ipKey = (secret, ip) => `wcs:rl:${mac(secret, `ip.${ip}`).slice(0, 32)}`;

/** Count a sign-in attempt. True when this address has used up its 5 tries for the next 15 minutes. */
export async function overLoginLimit(store, secret, ip) {
  const key = ipKey(secret, ip);
  const n = Number(await store.cmd('INCR', key));
  if (n === 1) await store.cmd('EXPIRE', key, String(LOGIN_WINDOW_SECONDS));
  return n > LOGIN_LIMIT;
}
