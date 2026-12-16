import { send, methodNotAllowed, body, clientIp, rateLimited } from '../_lib/http.js';
import { credentialsMatch, startSession } from '../_lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    if (rateLimited('login:' + clientIp(req), 8, 15 * 60 * 1000)) return send(res, 429, { error: 'Too many attempts. Try again in a few minutes.' });
    const { username, password } = body(req);
    if (!credentialsMatch(String(username || ''), String(password || ''))) {
      await new Promise(r => setTimeout(r, 700));
      return send(res, 401, { error: 'Invalid username or password.' });
    }
    startSession(res, String(username));
    return send(res, 200, { ok: true });
  } catch (e) {
    console.error('login:', e.message);
    return send(res, e.status || 500, { error: e.status === 503 ? 'Staff login is not configured on the server.' : 'Login failed.' });
  }
}
