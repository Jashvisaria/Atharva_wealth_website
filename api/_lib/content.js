// Slugs, reading time, and a small safe "markdown-lite" renderer (everything is HTML-escaped first).
import { sb } from './supabase.js';

export function slugify(t) {
  const s = String(t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/g, '');
  return s || 'post';
}

export async function uniqueSlug(base, excludeId) {
  let slug = base;
  for (let i = 2; i < 200; i++) {
    const rows = await sb(`blog_posts?select=id&slug=eq.${encodeURIComponent(slug)}&limit=1`);
    if (!rows.length || (excludeId && rows[0].id === excludeId)) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

export function readingMinutes(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function inline(escaped) {
  return escaped
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, (m, t, u) =>
      /^https?:/.test(u)
        ? `<a href="${u}" target="_blank" rel="noopener nofollow">${t}</a>`
        : `<a href="${u}">${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
}

export function renderBody(src) {
  const blocks = String(src || '').replace(/\r\n/g, '\n').split(/\n{2,}/);
  return blocks.map(raw => {
    const b = raw.trim();
    if (!b) return '';
    const e = esc(b);
    let m;
    if ((m = /^!\[([^\]]*)\]\((https:\/\/[^\s)]+|\/[^\s)]+)\)$/.exec(e))) return `<figure><img src="${m[2]}" alt="${m[1]}" loading="lazy"></figure>`;
    if (e.startsWith('### ')) return `<h3>${inline(e.slice(4))}</h3>`;
    if (e.startsWith('## ')) return `<h2>${inline(e.slice(3))}</h2>`;
    const lines = e.split('\n');
    if (lines.every(l => /^[-*] /.test(l))) return `<ul>${lines.map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    if (lines.every(l => /^\d+\. /.test(l))) return `<ol>${lines.map(l => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    if (lines.every(l => /^&gt; ?/.test(l))) return `<blockquote>${inline(lines.map(l => l.replace(/^&gt; ?/, '')).join(' '))}</blockquote>`;
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('\n');
}

export function cleanPostInput(input, { partial = false } = {}) {
  const out = {};
  const str = (k, max) => { if (input[k] !== undefined) out[k] = String(input[k] ?? '').trim().slice(0, max); };
  str('title', 160); str('category', 60); str('summary', 400); str('meta_title', 70);
  str('meta_description', 200); str('body', 60000); str('author', 80); str('cover_image_url', 600);
  if (input.cover_image_alt !== undefined) out.cover_image_alt = String(input.cover_image_alt).trim().slice(0, 200);
  if (input.status !== undefined) out.status = input.status === 'published' ? 'published' : 'draft';
  if (out.cover_image_url && !/^(https:\/\/|\/)/.test(out.cover_image_url)) out.cover_image_url = '';
  if (!partial) {
    if (!out.title) throw Object.assign(new Error('Title is required'), { status: 400 });
    if (!out.body) throw Object.assign(new Error('Body is required'), { status: 400 });
  } else {
    if (out.title === '') throw Object.assign(new Error('Title cannot be empty'), { status: 400 });
    if (out.body === '') throw Object.assign(new Error('Body cannot be empty'), { status: 400 });
  }
  return out;
}
