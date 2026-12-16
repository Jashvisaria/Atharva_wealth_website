// Public, read-only blog API. Only published posts are ever returned.
import { send, methodNotAllowed } from './_lib/http.js';
import { sb } from './_lib/supabase.js';

const LIST_FIELDS = 'id,title,slug,category,summary,cover_image_url,cover_image_alt,author,published_at,reading_minutes';
const CACHE = { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' };

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const { slug, category, q, limit, offset } = req.query;
    if (slug) {
      const rows = await sb(`blog_posts?select=*&status=eq.published&slug=eq.${encodeURIComponent(String(slug))}&limit=1`);
      if (!rows.length) return send(res, 404, { error: 'Not found' });
      return send(res, 200, { post: rows[0] }, CACHE);
    }
    const lim = Math.min(Math.max(parseInt(limit, 10) || 9, 1), 24);
    const off = Math.max(parseInt(offset, 10) || 0, 0);
    let filter = 'status=eq.published';
    if (category) filter += `&category=eq.${encodeURIComponent(String(category))}`;
    if (q) {
      const term = String(q).replace(/[^\p{L}\p{N}\s-]/gu, ' ').trim().slice(0, 60);
      if (term) filter += `&or=(title.ilike.*${encodeURIComponent(term)}*,summary.ilike.*${encodeURIComponent(term)}*,category.ilike.*${encodeURIComponent(term)}*)`;
    }
    const [rows, cats] = await Promise.all([
      sb(`blog_posts?select=${LIST_FIELDS}&${filter}&order=published_at.desc.nullslast&limit=${lim + 1}&offset=${off}`),
      sb('blog_posts?select=category&status=eq.published&category=not.is.null'),
    ]);
    const categories = [...new Set(cats.map(c => c.category).filter(Boolean))].sort();
    return send(res, 200, { posts: rows.slice(0, lim), hasMore: rows.length > lim, categories }, CACHE);
  } catch (e) {
    console.error('blogs api:', e.message);
    return send(res, e.status === 503 ? 503 : 502, { error: 'Blog is temporarily unavailable.', posts: [], categories: [], hasMore: false });
  }
}
