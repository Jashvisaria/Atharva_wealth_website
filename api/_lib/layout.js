// Shared page chrome (SEO head block, nav, footer, document shell). Used by the serverless blog renderer
// and by scripts/apply-site-chrome.mjs, which writes the same footer / SEO block into every static page.
import { SITE, MF_RISK_LINE, PAST_PERFORMANCE_LINE } from './site.js';
import { esc } from './content.js';

export const GTM_ID = 'GTM-PPHM4RW8';
export const GTM_HEAD = `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');</script>
<!-- End Google Tag Manager -->`;
export const GTM_BODY = `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`;

// Browser-tab / home-screen icons: gold-gradient "A" emblem matching the navbar logo. Bump ?v= to bust browser icon caches.
export const ICON_LINKS = `<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2">
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=2">
    <link rel="shortcut icon" href="/favicon.ico?v=2">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
    <link rel="manifest" href="/site.webmanifest?v=2">
    <meta name="theme-color" content="#0D0D0D">`;

export const abs = p => (/^https?:/.test(p) ? p : SITE.url + (p.startsWith('/') ? p : '/' + p));

/* ---------- Structured data ---------- */
export function organizationGraph() {
  const a = SITE.address;
  return [
    {
      '@type': ['Organization', 'FinancialService'],
      '@id': SITE.url + '/#organization',
      name: SITE.name,
      url: SITE.url + '/',
      logo: SITE.url + '/favicon.svg',
      image: SITE.ogImage,
      description: 'AMFI-registered mutual fund distributor in Mumbai offering mutual funds, goal-based planning, and access to PMS, AIF, bonds and insurance from third-party providers.',
      foundingDate: String(SITE.foundingYear),
      founder: SITE.founders.map(f => ({ '@type': 'Person', name: f.name, jobTitle: f.title, url: SITE.url + f.url })),
      telephone: SITE.phoneIntl,
      email: SITE.email,
      identifier: { '@type': 'PropertyValue', name: 'AMFI ARN', value: SITE.arn },
      address: {
        '@type': 'PostalAddress', streetAddress: a.street, addressLocality: a.locality,
        addressRegion: a.region, postalCode: a.postalCode, addressCountry: a.country,
      },
      areaServed: { '@type': 'Country', name: 'India' },
      contactPoint: { '@type': 'ContactPoint', telephone: SITE.phoneIntl, contactType: 'customer service', areaServed: 'IN', availableLanguage: ['en', 'hi', 'gu'] },
    },
  ];
}

export function breadcrumb(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function articleSchema(post, url) {
  return {
    '@type': 'BlogPosting',
    '@id': url + '#article',
    headline: post.title,
    description: post.meta_description || post.summary || '',
    image: post.cover_image_url ? [abs(post.cover_image_url)] : [SITE.ogImage],
    datePublished: post.published_at || post.created_at,
    dateModified: post.updated_at || post.published_at || post.created_at,
    articleSection: post.category || undefined,
    author: { '@type': 'Organization', name: post.author || SITE.name, url: SITE.url + '/' },
    publisher: { '@id': SITE.url + '/#organization' },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    inLanguage: 'en-IN',
  };
}

export function jsonLdScript(nodes) {
  const graph = { '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) };
  // "<" is escaped so content can never close the script element.
  return `<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>`;
}

/* ---------- SEO head block (title + meta + OG + canonical + JSON-LD) ---------- */
export function seoBlock({ title, description, path, ogType = 'website', image, noindex = false, jsonld = [] }) {
  const url = abs(path);
  const img = image ? abs(image) : SITE.ogImage;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    noindex ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow, max-image-preview:large">',
    `<link rel="canonical" href="${esc(url)}">`,
    '<meta property="og:site_name" content="Atharva Wealth">',
    '<meta property="og:locale" content="en_IN">',
    `<meta property="og:type" content="${ogType}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(img)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${esc(img)}">`,
    jsonld.length ? jsonLdScript(jsonld) : '',
  ].filter(Boolean).join('\n    ');
}

/* ---------- Footer (identical on every page) ---------- */
const L = 'text-gray-500 hover:text-gold-400 text-sm transition-colors';
export function footerHtml() {
  const a = SITE.address;
  return `<footer id="site-footer" class="py-12" style="background: #000000 !important; position: relative; z-index: 50;">
        <div class="container mx-auto px-6">
            <div class="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
                <div>
                    <a href="/" class="flex items-center gap-3 mb-4">
                        <div class="w-8 h-8 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center"><span class="text-obsidian font-bold text-sm">A</span></div>
                        <span class="text-lg font-bold tracking-wider text-white">ATHARVA <span class="text-gold-500">WEALTH</span></span>
                    </a>
                    <p class="text-gray-500 text-sm leading-relaxed">AMFI-Registered Mutual Fund Distributor (${SITE.arn}). We provide access to third-party investment products.</p>
                </div>
                <div>
                    <h4 class="text-white font-semibold mb-4 text-sm uppercase tracking-wide">Quick Links</h4>
                    <ul class="space-y-2">
                        <li><a href="/" class="${L}">Home</a></li>
                        <li><a href="/services" class="${L}">Services</a></li>
                        <li><a href="/about" class="${L}">About Us</a></li>
                        <li><a href="/insights" class="${L}">Insights</a></li>
                        <li><a href="/blog" class="${L}">Blog</a></li>
                        <li><a href="/tools" class="${L}">Financial Tools</a></li>
                        <li><a href="/contact" class="${L}">Contact</a></li>
                    </ul>
                </div>
                <div>
                    <h4 class="text-white font-semibold mb-4 text-sm uppercase tracking-wide">Our Services</h4>
                    <ul class="space-y-2">
                        <li><a href="/services/mutual-funds" class="${L}">Mutual Funds</a></li>
                        <li><a href="/services/goal-planning" class="${L}">Goal-Based Planning</a></li>
                        <li><a href="/services/pms" class="${L}">Portfolio Management (PMS)</a></li>
                        <li><a href="/services/aif-equity" class="${L}">Alternative Investment Funds</a></li>
                        <li><a href="/services/dsc" class="${L}">Digital Signature (DSC)</a></li>
                        <li><a href="/services" class="${L}">All Services</a></li>
                        <li><a href="/founder" class="${L}">Our Founder</a></li>
                    </ul>
                </div>
                <div>
                    <h4 class="text-white font-semibold mb-4 text-sm uppercase tracking-wide">Contact &amp; Grievances</h4>
                    <address class="not-italic text-gray-500 text-sm leading-relaxed space-y-2">
                        <p>${esc(a.street)}, ${esc(a.locality)} ${a.postalCode}, ${esc(a.region)}</p>
                        <p><a href="tel:${SITE.phoneIntl}" class="hover:text-gold-400">${SITE.phone}</a></p>
                        <p><a href="mailto:${SITE.email}" class="hover:text-gold-400">${SITE.email}</a></p>
                    </address>
                    <p class="text-gray-600 text-xs leading-relaxed mt-3">Grievances: write to the email above. If unresolved, you may approach <a href="https://www.amfiindia.com" target="_blank" rel="noopener" class="underline hover:text-gold-400">AMFI</a> or lodge a complaint on <a href="https://scores.sebi.gov.in" target="_blank" rel="noopener" class="underline hover:text-gold-400">SEBI SCORES</a>.</p>
                </div>
            </div>
            <div class="border-t border-gray-900 pt-6 space-y-3">
                <p class="text-gray-500 text-xs leading-relaxed"><strong class="text-gray-400">${MF_RISK_LINE}</strong> ${PAST_PERFORMANCE_LINE}</p>
                <p class="text-gray-600 text-xs leading-relaxed">Atharva Wealth is an AMFI-registered mutual fund distributor (${SITE.arn}) and distributes third-party products, for which it may receive commission from product providers. PMS, AIF, bonds, NCDs, insurance and other products are offered by their respective issuers or providers, carry their own risks and eligibility conditions, and may be illiquid; read the offer documents before investing. Registration with AMFI does not guarantee performance of any product or the returns of any scheme.</p>
                <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-2">
                    <p class="text-gray-600 text-sm">&copy; ${new Date().getFullYear()} Atharva Wealth. All rights reserved. AMFI-Registered Mutual Fund Distributor (${SITE.arn}).</p>
                    <nav aria-label="Legal" class="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                        <a href="/privacy" class="text-gray-500 hover:text-gold-400">Privacy Policy</a>
                        <a href="/terms" class="text-gray-500 hover:text-gold-400">Terms &amp; Conditions</a>
                        <a href="/admin" rel="nofollow" class="text-gray-700 hover:text-gold-400">Staff Login</a>
                    </nav>
                </div>
            </div>
        </div>
    </footer>`;
}

/* ---------- Nav (single template used on every page; see scripts/apply-site-chrome.mjs) ---------- */
// Desktop menu shows from 1024px (lg). Below that the hamburger drawer is used, so items never wrap or clip.
export const NAV_ITEMS = [
  ['/#home', 'Home', 'home'], ['/services', 'Services', 'services'], ['/about', 'About Us', 'about'],
  ['/insights', 'Insights', 'insights'], ['/blog', 'Blog', 'blog'], ['/tools', 'Tools', 'tools'], ['/contact', 'Contact', 'contact'],
];
export function navKeyFor(path) {
  if (path === '/') return 'home';
  if (path.startsWith('/services')) return 'services';
  if (['/about', '/founder', '/meghna'].includes(path)) return 'about';
  const k = path.slice(1);
  return NAV_ITEMS.some(i => i[2] === k) ? k : '';
}
export function navHtml(active = '') {
  const item = ([href, label, key]) =>
    `<a href="${href}" class="whitespace-nowrap text-[13px] xl:text-sm font-medium tracking-wide transition-colors ${active === key ? 'text-gold-400' : 'text-gray-400 hover:text-gold-400'}">${label}</a>`;
  const m = ([href, label, key]) =>
    `<a href="${href}" class="py-2 ${active === key ? 'text-gold-400' : 'text-gray-300 hover:text-gold-400'}">${label}</a>`;
  return `<nav class="fixed top-0 left-0 right-0 z-50" style="background: rgba(13, 13, 13, 0.92); backdrop-filter: blur(20px); border-bottom: 1px solid rgba(197, 160, 89, 0.1);">
        <div class="mx-auto w-full max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-3 lg:py-4">
            <div class="flex items-center justify-between gap-4 lg:gap-6">
                <a href="/" class="flex items-center gap-2.5 flex-shrink-0 whitespace-nowrap" aria-label="Atharva Wealth home">
                    <div class="w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center flex-shrink-0"><span class="text-obsidian font-bold text-base lg:text-lg">A</span></div>
                    <span class="text-base lg:text-lg xl:text-xl font-bold tracking-wider text-white">ATHARVA <span class="text-gold-500">WEALTH</span></span>
                </a>
                <div class="hidden lg:flex items-center justify-center gap-5 xl:gap-8 min-w-0">
                    ${NAV_ITEMS.map(item).join('\n                    ')}
                </div>
                <div class="hidden lg:flex items-center flex-shrink-0"><a href="/contact" class="btn btn-gold whitespace-nowrap px-4 xl:px-6 py-2 text-[11px] xl:text-xs">Book Consultation</a></div>
                <button class="lg:hidden text-white p-2 flex-shrink-0" aria-label="Open menu" aria-controls="mobile-menu" onclick="document.getElementById('mobile-menu').classList.toggle('hidden')">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 6h16M4 12h16M4 18h16" /></svg>
                </button>
            </div>
        </div>
        <div id="mobile-menu" class="hidden lg:hidden bg-obsidian border-t border-gold-500/10 max-h-[80vh] overflow-y-auto">
            <div class="px-4 sm:px-6 py-4 flex flex-col gap-3">
                ${NAV_ITEMS.map(m).join('\n                ')}
                <a href="/contact" class="btn btn-gold w-full py-2 text-xs mt-2">Book Consultation</a>
            </div>
        </div>
    </nav>`;
}

/* ---------- Document shell for generated pages ---------- */
export const BASE_HEAD = `<meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    ${ICON_LINKS}
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdn.jsdelivr.net/npm/daisyui@4.12.14/dist/full.min.css" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700;800;900&family=Montserrat:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <script>
        tailwind.config = { theme: { extend: {
            colors: { obsidian: '#0D0D0D', gold: { 50: '#FBF8F3', 100: '#F5EFE3', 200: '#EBD9BE', 300: '#DFBF94', 400: '#D4A56B', 500: '#C5A059', 600: '#A88545', 700: '#8B6B38', 800: '#6F542D', 900: '#524024' } },
            fontFamily: { serif: ['Playfair Display', 'serif'], sans: ['Montserrat', 'sans-serif'] }
        } } }
    </script>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        body { font-family: 'Montserrat', sans-serif; background-color: #0D0D0D; color: #E5E5E5; }
        h1, h2, h3, h4, h5, h6 { font-family: 'Playfair Display', serif; }
        .grid-pattern { background-image: linear-gradient(rgba(197,160,89,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(197,160,89,0.02) 1px, transparent 1px); background-size: 30px 30px; }
        .glass-card { background: linear-gradient(145deg, rgba(45,45,45,0.4) 0%, rgba(20,20,20,0.6) 100%); backdrop-filter: blur(20px); border: 1px solid rgba(197,160,89,0.15); transition: all 0.4s; }
        .glass-card:hover { border-color: rgba(197,160,89,0.5); box-shadow: 0 0 40px rgba(197,160,89,0.15), 0 20px 60px rgba(0,0,0,0.4); }
        .btn-gold { background: linear-gradient(135deg, #C5A059 0%, #D4A56B 50%, #C5A059 100%); border: none; color: #0D0D0D; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; transition: all 0.3s ease; border-radius: 0.5rem; display: inline-flex; align-items: center; justify-content: center; }
        .btn-gold:hover { transform: translateY(-2px); box-shadow: 0 10px 40px rgba(197,160,89,0.4); }
        .btn-ghost-gold { background: transparent; border: 1px solid rgba(197,160,89,0.5); color: #C5A059; font-weight: 500; letter-spacing: 0.1em; text-transform: uppercase; transition: all 0.3s ease; border-radius: 0.5rem; display: inline-flex; align-items: center; justify-content: center; }
        .btn-ghost-gold:hover { background: rgba(197,160,89,0.1); border-color: #C5A059; color: #EBD9BE; }
        .form-input { background: #1a1a1a; color: #E5E5E5; border: 1px solid rgba(197,160,89,0.3); border-radius: 0.5rem; padding: 0.75rem 1rem; width: 100%; }
        .form-input:focus { outline: none; border-color: #C5A059; }
        .prose-aw { color: #d1d5db; line-height: 1.85; font-size: 1.05rem; }
        .prose-aw h2 { font-size: 1.75rem; color: #fff; font-weight: 700; margin: 2.2rem 0 0.9rem; }
        .prose-aw h3 { font-size: 1.3rem; color: #EBD9BE; font-weight: 600; margin: 1.8rem 0 0.7rem; }
        .prose-aw p { margin: 0 0 1.2rem; }
        .prose-aw a { color: #D4A56B; text-decoration: underline; }
        .prose-aw ul, .prose-aw ol { margin: 0 0 1.2rem 1.4rem; }
        .prose-aw ul { list-style: disc; } .prose-aw ol { list-style: decimal; }
        .prose-aw li { margin-bottom: 0.4rem; }
        .prose-aw blockquote { border-left: 3px solid #C5A059; padding: 0.4rem 0 0.4rem 1.1rem; color: #EBD9BE; font-style: italic; margin: 0 0 1.2rem; }
        .prose-aw figure img { width: 100%; border-radius: 0.75rem; margin: 0.5rem 0 1.4rem; }
        .prose-aw strong { color: #fff; }
        .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    </style>`;

export function documentShell({ seo, active = '', main, scripts = '', headExtra = '' }) {
  return `<!DOCTYPE html>
<html lang="en" data-theme="luxury">
<head>
${GTM_HEAD}
    ${BASE_HEAD}
    ${seo}
    ${headExtra}
</head>
<body class="bg-obsidian grid-pattern">
${GTM_BODY}
    ${navHtml(active)}
    ${main}
    ${footerHtml()}
    ${scripts}
</body>
</html>`;
}
