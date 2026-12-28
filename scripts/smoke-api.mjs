// Offline smoke test for the serverless code: stubs fetch (Supabase, Apps Script) and exercises handlers.
import assert from 'node:assert/strict';
process.env.SUPABASE_URL = 'https://stub.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'stub-service-key';
process.env.ADMIN_USERNAME = 'staff';
process.env.ADMIN_PASSWORD = 'correct horse battery';
process.env.SESSION_SECRET = 'x'.repeat(40);
process.env.GOOGLE_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/STUB/exec';
process.env.FORM_SECRET = 'server-side-token';

const db = []; const calls = [];
globalThis.fetch = async (url, opts = {}) => {
  calls.push({ url: String(url), opts });
  const u = String(url);
  if (u.startsWith('https://script.google.com')) return new Response('', { status: 302 });
  if (u.includes('/rest/v1/blog_posts')) {
    const method = opts.method || 'GET';
    if (method === 'POST') { const row = { id: '11111111-1111-4111-8111-111111111111', created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...JSON.parse(opts.body) }; db.push(row); return Response.json([row], { status: 201 }); }
    if (method === 'PATCH') { Object.assign(db[0], JSON.parse(opts.body)); return Response.json([db[0]]); }
    if (method === 'DELETE') { const g = db.splice(0); return Response.json(g); }
    if (u.includes('select=category')) return Response.json(db.filter(r => r.status === 'published').map(r => ({ category: r.category })));
    if (u.includes('slug=eq.') && u.includes('select=id&')) return Response.json(db.filter(r => u.includes('slug=eq.' + r.slug + '&')).map(r => ({ id: r.id })));
    let rows = db;
    if (u.includes('status=eq.published')) rows = rows.filter(r => r.status === 'published');
    const m = /slug=eq\.([a-z0-9-]+)/.exec(u); if (m) rows = rows.filter(r => r.slug === m[1]);
    return Response.json(rows);
  }
  if (u.includes('/storage/v1/object/') && !u.includes('/public/')) {
    if (globalThis.__alwaysRls) return Response.json({ statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' }, { status: 400 });
    if (globalThis.__bearerOnly) return opts.headers.Authorization ? Response.json({ Key: 'ok' }) : Response.json({ statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' }, { status: 400 });
    if (globalThis.__storageFail) return Response.json({ statusCode: '404', error: 'Bucket not found', message: 'Bucket not found sb_secret_LEAKME123' }, { status: 404 });
    return Response.json({ Key: 'ok' });
  }
  throw new Error('unexpected fetch ' + u);
};
const mkRes = () => { const r = { headers: {}, statusCode: 200, body: '', setHeader(k, v) { r.headers[k.toLowerCase()] = v; }, end(b) { r.body = b ?? ''; r.writableEnded = true; } }; return r; };
const call = async (h, req) => { const res = mkRes(); await h({ headers: {}, query: {}, method: 'GET', socket: {}, ...req }, res); return res; };
const { default: lead } = await import('../api/submit-lead.js');
const { default: login } = await import('../api/admin/login.js');
const { default: posts } = await import('../api/admin/posts/index.js');
const { default: post1 } = await import('../api/admin/posts/[id].js');
const { default: blogs } = await import('../api/blogs.js');
const { default: page } = await import('../api/blog-post.js');
const { default: sitemap } = await import('../api/sitemap.js');
const { renderBody, slugify } = await import('../api/_lib/content.js');

// leads
let r = await call(lead, { method: 'POST', body: { name: 'A', whatsapp: '9029005170' } });
assert.equal(r.statusCode, 400);
r = await call(lead, { method: 'POST', body: { name: 'Asha Shah', whatsapp: '12345' } });
assert.equal(r.statusCode, 400);
r = await call(lead, { method: 'POST', body: { name: 'Asha Shah', whatsapp: '+919029005170', portfolio: '₹10 - ₹25 Lakhs', investorDna: 'Balanced Investor', dnaScore: 9, source: 'Test', submissionId: 'abc', calculators: { sip: { monthly: 25000, rate: 12, stepUp: 10, years: 15, total: '₹1.2 Cr' } } } });
assert.equal(r.statusCode, 200, r.body);
const sent = JSON.parse(calls.find(c => c.url.startsWith('https://script')).opts.body);
assert.deepEqual(Object.keys(sent).sort(), ['calculatorData', 'formToken', 'investorProfile', 'message', 'name', 'portfolio', 'source', 'timestamp', 'whatsapp']);
assert.equal(sent.formToken, 'server-side-token'); assert.equal(sent.name, 'Asha Shah'); assert.equal(sent.whatsapp, "'+91 9029005170"); assert.equal(sent.portfolio, '₹10 - ₹25 Lakhs'); assert.equal(sent.source, 'Test');
assert.equal(sent.investorProfile, 'Balanced Investor (score 9/15)'); assert.match(sent.calculatorData, /^SIP: Rs 25000\/month/); assert.equal(sent.message, '');
r = await call(lead, { method: 'POST', body: { name: '=HYPERLINK(\"x\")', whatsapp: '9029005170', message: '-2+3', source: 'Test2', submissionId: 'formula' } });
{ const f = JSON.parse(calls.filter(c => c.url.startsWith('https://script')).pop().opts.body);
  assert.equal(f.name, "'=HYPERLINK(\"x\")"); assert.equal(f.message, "'-2+3"); assert.equal(f.whatsapp, "'+91 9029005170"); assert.equal(f.portfolio, 'Not Specified'); assert.equal(f.source, 'Test2'); }
r = await call(lead, { method: 'POST', body: { name: 'Asha Shah', whatsapp: '9029005170', submissionId: 'abc' } });
assert.equal(JSON.parse(r.body).duplicate, true);
r = await call(lead, { method: 'POST', body: { name: 'Bot', whatsapp: '9029005170', website: 'http://spam' } });
assert.equal(r.statusCode, 200); // honeypot: silently dropped
for (const method of ['GET', 'HEAD']) assert.equal((await call(lead, { method })).statusCode, 404);
assert.equal((await call(lead, { method: 'PUT' })).statusCode, 405);

// admin auth
assert.equal((await call(posts, { method: 'GET' })).statusCode, 401);
assert.equal((await call(login, { method: 'POST', body: { username: 'staff', password: 'nope' } })).statusCode, 401);
r = await call(login, { method: 'POST', body: { username: 'staff', password: 'correct horse battery' } });
assert.equal(r.statusCode, 200); const cookie = r.headers['set-cookie'].split(';')[0];
assert.match(r.headers['set-cookie'], /HttpOnly; Secure; SameSite=Strict/);
const auth = { 'x-requested-with': 'aw-admin', cookie };
assert.equal((await call(posts, { method: 'POST', headers: { cookie }, body: { title: 'x', body: 'y' } })).statusCode, 403); // CSRF header required
assert.equal((await call(posts, { method: 'POST', headers: { cookie: cookie.slice(0, -2) + 'zz', 'x-requested-with': 'aw-admin' }, body: { title: 'x', body: 'y' } })).statusCode, 401); // tampered cookie

// ADMIN_NAME is accepted when ADMIN_USERNAME is unset (value trimmed)
{ const keep = process.env.ADMIN_USERNAME; delete process.env.ADMIN_USERNAME; process.env.ADMIN_NAME = '  staff2  ';
  assert.equal((await call(login, { method: 'POST', body: { username: 'staff2', password: 'correct horse battery' } })).statusCode, 200);
  assert.equal((await call(login, { method: 'POST', body: { username: 'staff', password: 'correct horse battery' } })).statusCode, 401);
  delete process.env.ADMIN_NAME; process.env.ADMIN_USERNAME = keep; }

// create / publish / read
r = await call(posts, { method: 'POST', headers: auth, body: { title: 'SIP vs Lumpsum: What Works in 2026?', body: '## Heading\n\nHello **world** <script>alert(1)</script> [site](https://example.com)\n\n- a\n- b', category: 'Mutual Funds', summary: 'A short summary.', status: 'draft' } });
assert.equal(r.statusCode, 201, r.body);
const created = JSON.parse(r.body).post; assert.equal(created.slug, 'sip-vs-lumpsum-what-works-in-2026'); assert.equal(created.status, 'draft'); assert.equal(created.published_at, null);
assert.equal(JSON.parse((await call(blogs, {})).body).posts.length, 0); // drafts never public
assert.equal((await call(page, { query: { slug: created.slug } })).statusCode, 404);
r = await call(post1, { method: 'PATCH', headers: auth, query: { id: created.id }, body: { status: 'published' } });
assert.equal(r.statusCode, 200); assert.ok(db[0].published_at);
assert.equal(JSON.parse((await call(blogs, {})).body).posts.length, 1);
r = await call(page, { query: { slug: created.slug } });
assert.equal(r.statusCode, 200);
assert.ok(!r.body.includes('<script>alert(1)</script>'), 'body must be escaped');
assert.match(r.body, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
assert.match(r.body, /<link rel="canonical" href="https:\/\/www\.atharvawealth\.com\/blog\/sip-vs-lumpsum-what-works-in-2026">/);
assert.match(r.body, /"@type":"BlogPosting"/); assert.match(r.body, /property="og:type" content="article"/); assert.match(r.body, /Mutual fund investments are subject to market risks/);
r = await call(sitemap, {}); assert.match(r.body, /https:\/\/www\.atharvawealth\.com\/blog\/sip-vs-lumpsum/); assert.ok(!r.body.includes('/success') && !r.body.includes('/admin'));
r = await call(post1, { method: 'DELETE', headers: auth, query: { id: created.id } }); assert.equal(r.statusCode, 200);

assert.equal(slugify('  Tax & Planning: 2026 — FAQ!! '), 'tax-and-planning-2026-faq');
assert.ok(renderBody('![x](javascript:alert(1))').includes('<p>'), 'js: image URLs are not turned into <img>');
assert.ok(!renderBody('[a](javascript:alert(1))').includes('<a '), 'js: links are not turned into anchors');
// Supabase key styles: legacy JWT -> apikey + Bearer; new sb_secret_ -> apikey only
const { default: upload } = await import('../api/admin/upload.js');
const lastCall = () => calls[calls.length - 1];
const png = 'data:image/png;base64,' + Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(32)]).toString('base64');
process.env.SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOi.legacy.jwt';
r = await call(upload, { method: 'POST', headers: auth, body: { dataUrl: png } });
assert.equal(r.statusCode, 200, r.body); assert.match(JSON.parse(r.body).url, /\/storage\/v1\/object\/public\/blog-images\/.+\.png$/);
assert.equal(lastCall().opts.headers.Authorization, 'Bearer eyJhbGciOi.legacy.jwt'); assert.equal(lastCall().opts.headers.apikey, 'eyJhbGciOi.legacy.jwt');
process.env.SUPABASE_SERVICE_ROLE_KEY = ' "sb_secret_abc123"\n';
r = await call(upload, { method: 'POST', headers: auth, body: { dataUrl: png } });
assert.equal(r.statusCode, 200, r.body);
assert.equal(lastCall().opts.headers.apikey, 'sb_secret_abc123'); assert.equal(lastCall().opts.headers.Authorization, undefined, 'sb_secret keys must not be sent as Bearer');
await call(posts, { method: 'GET', headers: auth }); assert.equal(lastCall().opts.headers.Authorization, undefined);
// failure surfaces sanitized detail (and never the key)
globalThis.__storageFail = true;
r = await call(upload, { method: 'POST', headers: auth, body: { dataUrl: png } });
assert.equal(r.statusCode, 500); const j = JSON.parse(r.body);
assert.match(j.detail, /Bucket not found/); assert.match(j.detail, /404/); assert.equal(j.upstreamStatus, 404); assert.ok(!r.body.includes('LEAKME123'), 'keys must be redacted');
globalThis.__storageFail = false;
// RLS rejection with apikey-only -> automatic retry with Bearer succeeds
globalThis.__bearerOnly = true;
r = await call(upload, { method: 'POST', headers: auth, body: { dataUrl: png } });
assert.equal(r.statusCode, 200, r.body);
// if both modes fail, both are reported
globalThis.__bearerOnly = false; globalThis.__alwaysRls = true;
r = await call(upload, { method: 'POST', headers: auth, body: { dataUrl: png } });
assert.match(JSON.parse(r.body).detail, /apikey-only: HTTP 400.*apikey\+bearer: HTTP 400.*row-level security/);
globalThis.__alwaysRls = false;
// PostgREST: an sb_ key refused as apikey-only is retried with Bearer; a legacy JWT is not retried
{
  const { sb } = await import('../api/_lib/supabase.js');
  const stub = globalThis.fetch; let seen = [];
  const run = async (key, answer) => {
    seen = []; process.env.SUPABASE_SERVICE_ROLE_KEY = key;
    globalThis.fetch = async (u, o) => { seen.push(o.headers.Authorization); return answer(o.headers); };
    return sb('blog_posts?select=id');
  };
  const refused = m => Response.json({ message: m }, { status: 401 });
  for (const status of [401, 403]) {
    assert.deepEqual(await run('sb_secret_abc123', h => (h.Authorization ? Response.json([]) : Response.json({}, { status }))), []);
    assert.deepEqual(seen, [undefined, 'Bearer sb_secret_abc123']);
  }
  await assert.rejects(run('sb_secret_abc123', h => refused(h.Authorization ? 'Invalid JWT' : 'first answer')), /first answer/);
  await assert.rejects(run('eyJhbGciOi.legacy.jwt', () => refused('nope')), /nope/); assert.equal(seen.length, 1);
  globalThis.fetch = stub; process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_abc123';
}
// optional dedicated storage key
process.env.SUPABASE_STORAGE_KEY = 'eyJhbGciOi.storage.jwt';
r = await call(upload, { method: 'POST', headers: auth, body: { dataUrl: png } });
assert.equal(lastCall().opts.headers.Authorization, 'Bearer eyJhbGciOi.storage.jwt'); delete process.env.SUPABASE_STORAGE_KEY;
// not signed in: no detail leaks
assert.equal((await call(upload, { method: 'POST', body: { dataUrl: png } })).statusCode, 401);

// ---- dedicated service pages: one per Equity / Debt / Insurance item ----
{
  const fs = await import('node:fs'); const { SERVICES } = await import('../api/_lib/services.js'); const { PAGES } = await import('../api/_lib/pages.js');
  const vite = fs.readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
  assert.equal(SERVICES.length, 19);
  const sm = (await call(sitemap, {})).body;
  const titles = new Set(), descs = new Set();
  for (const sv of SERVICES) {
    const url = `https://www.atharvawealth.com/services/${sv.slug}`;
    const html = fs.readFileSync(new URL(`../services/${sv.slug}.html`, import.meta.url), 'utf8');
    assert.equal((html.match(/<title>/g) || []).length, 1, sv.slug);
    const title = html.match(/<title>([^<]+)<\/title>/)[1], desc = html.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(!titles.has(title) && !descs.has(desc), `duplicate title/description: ${sv.slug}`); titles.add(title); descs.add(desc);
    assert.ok(desc.length >= 80 && desc.length <= 170, `${sv.slug} description length ${desc.length}`);
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`), `${sv.slug} canonical`);
    for (const og of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) assert.ok(html.includes(`property="${og}"`), `${sv.slug} ${og}`);
    assert.ok(html.includes(`<meta property="og:url" content="${url}">`));
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const types = ld['@graph'].map(n => n['@type']); for (const t of ['WebPage', 'Service', 'FAQPage', 'BreadcrumbList']) assert.ok(types.includes(t), `${sv.slug} ${t}`);
    assert.ok(/<h1[^>]*>[^<]+<\/h1>/.test(html), `${sv.slug} h1`);
    assert.ok(sm.includes(`<loc>${url}</loc>`), `${sv.slug} in sitemap`);
    assert.ok(vite.includes('services/${s.slug}') || vite.includes('SERVICES'), 'vite entry');
    assert.ok(PAGES.some(p => p.path === `/services/${sv.slug}` && !p.noindex));
  }
  // every product-tree card on /services and the homepage points at a page that exists
  const svc = fs.readFileSync(new URL('../services.html', import.meta.url), 'utf8'), home = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const hrefs = [...svc.matchAll(/<a href="(\/services\/[a-z0-9-]+)" class="product-item/g)].map(m => m[1]);
  assert.equal(hrefs.length, 21); assert.equal(new Set(hrefs).size, 21);
  for (const h of [...hrefs, ...SERVICES.map(x => '/services/' + x.slug)]) {
    assert.ok(PAGES.some(p => p.path === h), `${h} has no page`);
    assert.ok(home.includes(`href="${h}"`), `homepage missing link to ${h}`);
  }
}

// ---- service-page lead forms post through /api/submit-lead; every page carries the gold emblem icons ----
{
  const fs = await import('node:fs'); const { SERVICES } = await import('../api/_lib/services.js');
  const files = [...SERVICES.map(x => `services/${x.slug}.html`), ...['pms', 'aif', 'mutual-funds', 'goal-planning'].map(x => `services/${x}.html`)];
  for (const f of files) {
    const h = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.ok(/<form[^>]*data-lead-form[^>]*data-service="[^"]+"/.test(h), `${f} form not wired`);
    assert.ok(!/<form class="space-y-4">/.test(h) && !/type="button" class="btn btn-gold[^>]*>\s*Request Callback/.test(h), `${f} has a dead form`);
    assert.ok(h.includes('/aw-lead.js') && h.includes('/aw-service-form.js'), `${f} scripts`);
  }
  for (const f of fs.readdirSync(new URL('..', import.meta.url)).filter(x => x.endsWith('.html')).concat(fs.readdirSync(new URL('../services', import.meta.url)).map(x => 'services/' + x))) {
    const h = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.ok(h.includes('rel="apple-touch-icon"') && h.includes('/favicon.svg?v=2') && h.includes('/site.webmanifest'), `${f} icons`);
  }
  assert.ok(!/#863bff|#7e14ff|#47bfff/i.test(fs.readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')), 'favicon still purple');
  for (const f of ['favicon.ico', 'favicon-32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'site.webmanifest']) assert.ok(fs.existsSync(new URL('../public/' + f, import.meta.url)), f);
  // the form script submits to the shared endpoint with the service as context
  const js = fs.readFileSync(new URL('../public/aw-service-form.js', import.meta.url), 'utf8');
  assert.ok(js.includes('AW.submitLead') && js.includes("'Service: '"));
  const r2 = await call((await import('../api/submit-lead.js')).default, { method: 'POST', headers: { 'x-forwarded-for': '203.0.113.77' }, body: { name: 'Test User', whatsapp: '9876543210', portfolio: '', message: 'Enquiry: PMS | Page: /services/pms', source: 'Service: PMS' } });
  assert.equal(r2.statusCode, 200, r2.body);
  const sent = JSON.parse(lastCall().opts.body); assert.equal(sent.source, 'Service: PMS'); assert.match(sent.message, /Enquiry: PMS/);
}
// ---- SEO routing: 301 only, no chains, 410s, exact sitemap ----
{
  const fs = await import('node:fs'); const { PAGES } = await import('../api/_lib/pages.js');
  const cfg = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.ok(!('cleanUrls' in cfg) && !('trailingSlash' in cfg), 'these run before custom redirects and create 2-hop chains');
  const paths = new Set(PAGES.filter(p => !p.noindex).map(p => p.path));
  for (const x of cfg.redirects) {
    assert.equal(x.statusCode, 301, x.source);
    assert.ok(x.destination === '/:path' || paths.has(x.destination), `redirect target is not a live page: ${x.destination}`);
  }
  assert.equal(new Set(cfg.redirects.map(x => x.source)).size, cfg.redirects.length, 'duplicate redirect');
  assert.ok(!cfg.headers.some(h => h.has), 'parameter URLs rely on their canonical, not noindex');
  for (const f of ['services.html', 'services/goal-planning.html', 'services/mutual-funds.html', 'index.html']) {
    assert.ok(!fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').includes('href="/services/aif"'), `${f} links the old AIF page`);
  }
  const r3 = await call((await import('../api/gone.js')).default, {});
  assert.equal(r3.statusCode, 410);
  const xml = (await call(sitemap, {})).body;
  const locs = [...xml.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>/g)].map(m => m[1].replace('https://www.atharvawealth.com', '')).filter(l => !l.startsWith('/blog/'));
  const want = ['/', '/services', '/contact', '/about', '/founder', '/meghna', '/insights', '/tools', '/blog', '/terms', '/privacy',
    ...['mutual-funds', 'pms', 'aif-equity', 'direct-equity-broking', 'sif', 'unlisted-equity', 'private-equity', 'startup-investing', 'listed-ncds', 'unlisted-ncds', 'real-estate-ncd', 'p2p-lending', 'aif-debt', 'bonds', 'invoice-discounting', 'life-insurance', 'general-insurance', 'health-insurance', 'travel-insurance', 'critical-illness-cover', 'group-insurance', 'dsc'].map(s => '/services/' + s)];
  assert.deepEqual(locs.sort(), want.sort());
}
console.log('API smoke tests passed');
