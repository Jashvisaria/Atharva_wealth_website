// Cover-image upload to a public Supabase Storage bucket. The browser sends a (pre-resized) data URL.
import crypto from 'node:crypto';
import { send, methodNotAllowed, body, errorInfo } from '../_lib/http.js';
import { requireStaff } from '../_lib/auth.js';
import { uploadPublicImage } from '../_lib/supabase.js';

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const SIGS = {
  'image/jpeg': b => b[0] === 0xff && b[1] === 0xd8,
  'image/png': b => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  'image/webp': b => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP',
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    if (!requireStaff(req, res)) return;
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(body(req).dataUrl || ''));
    if (!m) return send(res, 400, { error: 'Upload a JPG, PNG or WebP image.' });
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 3 * 1024 * 1024) return send(res, 413, { error: 'Image is too large (max 3 MB).' });
    if (!SIGS[m[1]](buf)) return send(res, 400, { error: 'File content does not match its type.' });
    const name = `${new Date().toISOString().slice(0, 10)}-${crypto.randomBytes(6).toString('hex')}.${TYPES[m[1]]}`;
    const url = await uploadPublicImage(name, buf, m[1]);
    return send(res, 200, { url });
  } catch (e) {
    if (res.writableEnded) return;
    console.error('upload:', e.message);
    return send(res, 500, { error: 'Upload failed.', ...errorInfo(e) });
  }
}
