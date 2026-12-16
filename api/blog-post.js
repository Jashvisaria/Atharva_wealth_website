// Server-rendered blog article page (so every post has real <title>, meta, Open Graph and JSON-LD for crawlers).
import { send } from './_lib/http.js';
import { sb } from './_lib/supabase.js';
import { renderBody, esc } from './_lib/content.js';
import { documentShell, seoBlock, breadcrumb, articleSchema, organizationGraph, abs } from './_lib/layout.js';
import { getSession } from './_lib/auth.js';
import { SITE, BLOG_DISCLAIMER } from './_lib/site.js';

const fmt = d => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '');

function notFound(res) {
  const main = `<main class="pt-36 pb-24 min-h-[60vh]"><div class="container mx-auto px-6 text-center max-w-xl">
    <h1 class="text-4xl font-bold text-white mb-4">Article not found</h1>
    <p class="text-gray-400 mb-8">This article may have been moved, unpublished or never existed.</p>
    <a href="/blog" class="btn btn-gold px-8 py-3 text-sm">Back to the blog</a></div></main>`;
  const seo = seoBlock({ title: 'Article not found | Atharva Wealth', description: 'This article could not be found.', path: '/blog', noindex: true });
  send(res, 404, documentShell({ seo, active: 'blog', main }), { 'Cache-Control': 'no-store' });
}

export default async function handler(req, res) {
  const slug = String(req.query.slug || '').toLowerCase();
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return notFound(res);
  try {
    let preview = false;
    if (req.query.preview === '1') { try { preview = Boolean(getSession(req)); } catch { preview = false; } }
    const rows = await sb(`blog_posts?select=*&slug=eq.${encodeURIComponent(slug)}${preview ? '' : '&status=eq.published'}&limit=1`);
    if (!rows.length) return notFound(res);
    const p = rows[0];
    const url = `${SITE.url}/blog/${p.slug}`;
    const related = p.category
      ? await sb(`blog_posts?select=title,slug,summary,cover_image_url,cover_image_alt,reading_minutes&status=eq.published&category=eq.${encodeURIComponent(p.category)}&slug=neq.${encodeURIComponent(p.slug)}&order=published_at.desc&limit=3`).catch(() => [])
      : [];

    const title = `${p.meta_title || p.title} | Atharva Wealth`;
    const desc = p.meta_description || p.summary || `${p.title} - insights from Atharva Wealth.`;
    const seo = seoBlock({
      title, description: desc, path: `/blog/${p.slug}`, ogType: 'article', image: p.cover_image_url || undefined, noindex: p.status !== 'published',
      jsonld: [...organizationGraph(), articleSchema(p, url), breadcrumb([{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }, { name: p.title, path: `/blog/${p.slug}` }])],
    });

    const relatedHtml = related.length ? `<section class="mt-16"><h2 class="text-2xl font-bold text-white mb-6">Related reading</h2><div class="grid md:grid-cols-3 gap-6">${related.map(r => `
      <a href="/blog/${esc(r.slug)}" class="glass-card rounded-xl p-5 block"><h3 class="text-white font-semibold mb-2">${esc(r.title)}</h3><p class="text-gray-400 text-sm line-clamp-3">${esc(r.summary || '')}</p><p class="text-gold-500 text-xs mt-3">${r.reading_minutes || 1} min read</p></a>`).join('')}</div></section>` : '';

    const main = `<main class="pt-32 pb-20"><article class="container mx-auto px-6 max-w-3xl">
      <nav aria-label="Breadcrumb" class="text-xs text-gray-500 mb-6"><a href="/" class="hover:text-gold-400">Home</a> / <a href="/blog" class="hover:text-gold-400">Blog</a> / <span class="text-gray-400">${esc(p.title)}</span></nav>
      ${p.status !== 'published' ? '<p class="mb-4 px-4 py-2 rounded-lg bg-yellow-500/10 border border-yellow-500/40 text-yellow-300 text-sm">Draft preview - not visible to the public.</p>' : ''}
      ${p.category ? `<a href="/blog?category=${encodeURIComponent(p.category)}" class="inline-block text-gold-400 text-xs tracking-[0.25em] uppercase mb-4">${esc(p.category)}</a>` : ''}
      <h1 class="text-4xl md:text-5xl font-black text-white leading-tight mb-5">${esc(p.title)}</h1>
      <p class="text-gray-500 text-sm mb-8">${esc(p.author || SITE.name)} &middot; <time datetime="${esc(p.published_at || p.created_at)}">${fmt(p.published_at || p.created_at)}</time> &middot; ${p.reading_minutes || 1} min read</p>
      ${p.cover_image_url ? `<img src="${esc(p.cover_image_url)}" alt="${esc(p.cover_image_alt || p.title)}" class="w-full rounded-2xl mb-10 border border-gold-500/20" style="aspect-ratio:16/9;object-fit:cover">` : ''}
      <div class="prose-aw">${renderBody(p.body)}</div>
      <aside class="mt-12 p-5 rounded-xl border border-gray-800 bg-black/40"><p class="text-gray-500 text-xs leading-relaxed"><strong class="text-gray-400">Disclaimer:</strong> ${esc(BLOG_DISCLAIMER)}</p></aside>
      <div class="mt-10 glass-card rounded-2xl p-8 text-center"><h2 class="text-2xl font-bold text-white mb-2">Talk to us about your goals</h2><p class="text-gray-400 mb-5 text-sm">Book a free consultation with the Atharva Wealth team.</p><a href="/contact" class="btn btn-gold px-8 py-3 text-sm">Book Consultation</a></div>
      ${relatedHtml}
    </article></main>`;

    send(res, 200, documentShell({ seo, active: 'blog', main }), { 'Cache-Control': preview ? 'no-store' : 'public, s-maxage=60, stale-while-revalidate=300' });
  } catch (e) {
    console.error('blog-post:', e.message);
    send(res, 503, '<!DOCTYPE html><meta charset="utf-8"><title>Temporarily unavailable</title><body style="font-family:sans-serif;background:#0D0D0D;color:#ddd;padding:3rem"><h1>Temporarily unavailable</h1><p><a style="color:#C5A059" href="/blog">Back to the blog</a></p></body>', { 'Cache-Control': 'no-store' });
  }
}
