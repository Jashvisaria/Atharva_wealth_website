// Applies shared site chrome to every static page so facts never drift between files:
//   * SEO head block (title, description, canonical, Open Graph, Twitter, JSON-LD) from api/_lib/pages.js
//   * the shared footer (ARN, risk + past-performance disclaimers, grievance info, legal + staff links)
//   * clean, root-absolute internal links (/about, /services/pms, ...)
//   * generation of blog / admin / privacy / terms / 404 from scripts/page-src
// Idempotent: safe to re-run. Usage: node scripts/apply-site-chrome.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES } from '../api/_lib/pages.js';
import { servicePageMain, SERVICE_SCRIPTS } from '../api/_lib/service-page.js';
import { SERVICE_BY_SLUG } from '../api/_lib/services.js';
import { ICON_LINKS, seoBlock, footerHtml, navHtml, navKeyFor, documentShell } from '../api/_lib/layout.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'scripts', 'page-src');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(root, f), s);

const CLEAN = {
  'index': '/', 'about': '/about', 'services': '/services', 'insights': '/insights', 'tools': '/tools', 'contact': '/contact',
  'founder': '/founder', 'meghna': '/meghna', 'success': '/success', 'pms': '/services/pms', 'aif': '/services/aif-equity',
  'mutual-funds': '/services/mutual-funds', 'goal-planning': '/services/goal-planning', 'dsc': '/services/dsc',
  'blog': '/blog', 'privacy': '/privacy', 'terms': '/terms',
};
const linkRe = new RegExp('(["\'(=`])(' + Object.keys(CLEAN).join('|') + ')\\.html(#[\\w-]*)?(?=["\')\\s>?`])', 'g');
const cleanLinks = html => html.replace(linkRe, (_, pre, name, hash = '') => pre + (name === 'index' ? '/' : CLEAN[name]) + hash);

const meta = file => PAGES.find(p => p.file === file);
const seoFor = p => seoBlock({ title: p.title, description: p.description, path: p.path, noindex: p.noindex, jsonld: p.schema(p) });
const generated = fs.existsSync(srcDir) ? fs.readdirSync(srcDir).filter(f => f.endsWith('.html')) : [];

// 1) generated pages
for (const file of generated) {
  const p = meta(file);
  if (!p) throw new Error(`No PAGES entry for ${file}`);
  const [main, scripts = ''] = fs.readFileSync(path.join(srcDir, file), 'utf8').split('<!--SCRIPTS-->');
  write(file, documentShell({ seo: seoFor(p), active: navKeyFor(p.path), main: main.trim(), scripts: scripts.trim() }) + '\n');
  console.log('generated', file);
}

// 1b) dedicated service pages (services/<slug>.html), rendered from api/_lib/services.js
for (const p of PAGES.filter(p => p.generatedService)) {
  fs.mkdirSync(path.join(root, 'services'), { recursive: true });
  write(p.file, documentShell({ seo: seoFor(p), active: 'services', main: servicePageMain(SERVICE_BY_SLUG[p.generatedService]), scripts: SERVICE_SCRIPTS }) + '\n');
  console.log('generated', p.file);
}

// 2) existing static pages
for (const p of PAGES.filter(p => !generated.includes(p.file) && !p.generatedService)) {
  let html = read(p.file);
  const block = `<!-- SEO:START -->\n    ${seoFor(p)}\n    ${ICON_LINKS}\n    <!-- SEO:END -->`;
  if (html.includes('<!-- SEO:START -->')) {
    html = html.replace(/<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/, () => block);
  } else {
    html = html.replace(/<meta name="robots"[^>]*>\s*/g, '');
    if (!/<title>[\s\S]*?<\/title>/.test(html)) throw new Error(`${p.file}: no <title>`);
    html = html.replace(/<title>[\s\S]*?<\/title>/, () => block);
  }
  const navs = html.match(/<nav class="fixed[\s\S]*?<\/nav>/g) || [];
  if (navs.length > 1) throw new Error(`${p.file}: expected at most 1 fixed nav, found ${navs.length}`);
  if (navs.length === 1) html = html.replace(/<nav class="fixed[\s\S]*?<\/nav>/, () => navHtml(navKeyFor(p.path)));
  const footers = html.match(/<footer[\s\S]*?<\/footer>/g) || [];
  if (footers.length > 1) throw new Error(`${p.file}: expected at most 1 footer, found ${footers.length}`);
  if (footers.length === 1) html = html.replace(/<footer[\s\S]*?<\/footer>/, () => footerHtml());
  html = cleanLinks(html);
  write(p.file, html);
  console.log('updated  ', p.file);
}
