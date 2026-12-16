import { PAGES } from './_lib/pages.js';
import { SITE } from './_lib/site.js';
import { sb } from './_lib/supabase.js';
import { esc } from './_lib/content.js';

export default async function handler(req, res) {
  let posts = [];
  try { posts = await sb('blog_posts?select=slug,updated_at,published_at&status=eq.published&order=published_at.desc&limit=1000'); } catch { /* sitemap still serves static pages */ }
  const day = d => (d ? new Date(d).toISOString().slice(0, 10) : null);
  const url = (loc, lastmod, priority) => `  <url><loc>${esc(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}${priority ? `<priority>${priority}</priority>` : ''}</url>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.filter(p => p.sitemap !== false).map(p => url(SITE.url + (p.path === '/' ? '/' : p.path), null, p.priority)).join('\n')}
${posts.map(p => url(`${SITE.url}/blog/${p.slug}`, day(p.updated_at || p.published_at), '0.6')).join('\n')}
</urlset>
`;
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.end(xml);
}
