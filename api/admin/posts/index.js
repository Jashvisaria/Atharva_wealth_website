import { send, methodNotAllowed, body, errorInfo } from '../../_lib/http.js';
import { requireStaff } from '../../_lib/auth.js';
import { sb } from '../../_lib/supabase.js';
import { cleanPostInput, slugify, uniqueSlug, readingMinutes } from '../../_lib/content.js';

export default async function handler(req, res) {
  if (!['GET', 'POST'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST']);
  try {
    if (!requireStaff(req, res)) return;
    if (req.method === 'GET') {
      const rows = await sb('blog_posts?select=id,title,slug,category,status,summary,cover_image_url,reading_minutes,published_at,created_at,updated_at&order=updated_at.desc&limit=500');
      return send(res, 200, { posts: rows }, { 'Cache-Control': 'no-store' });
    }
    const b = body(req);
    const input = cleanPostInput(b);
    const slug = await uniqueSlug(slugify(b.slug || input.title));
    const row = {
      ...input,
      slug,
      status: input.status || 'draft',
      reading_minutes: readingMinutes(input.body),
      published_at: input.status === 'published' ? new Date().toISOString() : null,
    };
    const created = await sb('blog_posts', { method: 'POST', body: row, prefer: 'return=representation' });
    return send(res, 201, { post: created[0] });
  } catch (e) {
    if (res.writableEnded) return;
    console.error('admin posts:', e.message);
    if (e.status === 400 || e.status === 409) return send(res, e.status, { error: e.message });
    return send(res, 500, { error: 'Could not complete the request.', ...errorInfo(e) });
  }
}
