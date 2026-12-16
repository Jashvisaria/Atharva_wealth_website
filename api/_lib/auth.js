import crypto from 'node:crypto';
import { send } from './http.js';

const COOKIE = 'aw_staff';
const SESSION_SECONDS = 60 * 60 * 12;

function secret() {
  const s = process.env.SESSION_SECRET || '';
  if (s.length < 32) {
    const e = new Error('SESSION_SECRET must be set to at least 32 characters.');
    e.status = 503;
    throw e;
  }
  return s;
}

export function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verify(token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
}

export function credentialsMatch(username, password) {
  const u = String(process.env.ADMIN_USERNAME || process.env.ADMIN_NAME || '').trim();
  const p = String(process.env.ADMIN_PASSWORD || '');
  if (!u || !p) {
    const e = new Error('ADMIN_USERNAME (or ADMIN_NAME) / ADMIN_PASSWORD are not configured.');
    e.status = 503;
    throw e;
  }
  // Evaluate both to keep timing uniform.
  const okU = safeEqual(String(username).trim(), u), okP = safeEqual(password, p);
  return okU && okP;
}

export function startSession(res, username) {
  const token = sign({ u: username, exp: Date.now() + SESSION_SECONDS * 1000 });
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_SECONDS}`);
}

export function endSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`);
}

export function getSession(req) {
  const m = String(req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return m ? verify(m[1]) : null;
}

// Returns the session, or sends 401/403 and returns null.
export function requireStaff(req, res) {
  const s = getSession(req);
  if (!s) { send(res, 401, { error: 'Not signed in' }); return null; }
  if (!['GET', 'HEAD'].includes(req.method) && req.headers['x-requested-with'] !== 'aw-admin') {
    send(res, 403, { error: 'Missing request header' });
    return null;
  }
  return s;
}
