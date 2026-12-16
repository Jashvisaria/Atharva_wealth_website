import { send, methodNotAllowed } from '../_lib/http.js';
import { endSession } from '../_lib/auth.js';

export default function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  endSession(res);
  return send(res, 200, { ok: true });
}
