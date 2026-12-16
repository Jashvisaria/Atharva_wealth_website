import { send } from '../_lib/http.js';
import { getSession } from '../_lib/auth.js';

export default function handler(req, res) {
  try {
    const s = getSession(req);
    return send(res, 200, { authenticated: Boolean(s), user: s ? s.u : null }, { 'Cache-Control': 'no-store' });
  } catch {
    return send(res, 200, { authenticated: false }, { 'Cache-Control': 'no-store' });
  }
}
