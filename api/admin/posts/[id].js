import { send, methodNotAllowed, body, errorInfo } from '../../_lib/http.js';
import { requireStaff } from '../../_lib/auth.js';
import { sb } from '../../_lib/supabase.js';
import { cleanPostInput, slugify, uniqueSlug, readingMinutes } from '../../_lib/content.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function handler(req, res) {
  if (!['GET', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return methodNotAllowed(res, ['GET', 'PUT', 'PATCH', 'DELETE']);
  try {
    if (!requireStaff(req, res)) return;
    const id = String(req.query.id || '');
    if (!UUID.test(id)) return send(res, 400, { error: 'Invalid post id' });
    const q = `blog_posts?id=eq.${id}`;

    if (req.method === 'GET') {
      const rows = await sb(`${q}&select=*&limit=1`);
      return rows.length ? send(res, 200, { post: rows[0] }, { 'Cache-Control': 'no-store' }) : send(res, 404, { error: 'Not found' });
    }
    if (req.method === 'DELETE') {
      const gone = await sb(q, { method: 'DELETE', prefer: 'return=representation' });
      return gone.length ? send(res, 200, { ok: true }) : send(res, 404, { error: 'Not found' });
    }

    const existing = (await sb(`${q}&select=id,slug,status,published_at,body&limit=1`))[0];
    if (!existing) return send(res, 404, { error: 'Not found' });
    const b = body(req);

    let patch;
    if (req.method === 'PATCH') {
      // Publish / unpublish toggle
      if (!['draft', 'published'].includes(b.status)) return send(res, 400, { error: 'status must be draft or published' });
      patch = { status: b.status };
    } else {
      patch = cleanPostInput(b, { partial: true });
      if (b.slug !== undefined && String(b.slug).trim()) {
        const wanted = slugify(b.slug);
        if (wanted !== existing.slug) patch.slug = await uniqueSlug(wanted, id);
      }
      if (patch.body !== undefined) patch.reading_minutes = readingMinutes(patch.body);
    }
    if (patch.status === 'published' && !existing.published_at) patch.published_at = new Date().toISOString();
    patch.updated_at = new Date().toISOString();

    const updated = await sb(q, { method: 'PATCH', body: patch, prefer: 'return=representation' });
    return send(res, 200, { post: updated[0] });
  } catch (e) {
    if (res.writableEnded) return;
    console.error('admin post:', e.message);
    if (e.status === 400 || e.status === 409) return send(res, e.status, { error: e.message });
    return send(res, 500, { error: 'Could not complete the request.', ...errorInfo(e) });
  }
}
