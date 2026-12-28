// Per-page SEO metadata + structured data. Consumed by scripts/apply-site-chrome.mjs and /api/sitemap.
import { SITE } from './site.js';
import { organizationGraph, breadcrumb, abs } from './layout.js';
import { SERVICES, GROUPS, servicePath } from './services.js';

const ORG = { '@id': SITE.url + '/#organization' };
const crumbs = (...items) => breadcrumb([{ name: 'Home', path: '/' }, ...items]);
const webPage = (type, p) => ({ '@type': type, '@id': abs(p.path) + '#webpage', url: abs(p.path), name: p.title, description: p.description, isPartOf: { '@id': SITE.url + '/#website' }, about: ORG, inLanguage: 'en-IN' });
const service = (p, serviceType) => ({ '@type': 'Service', name: p.name, serviceType, description: p.description, provider: ORG, areaServed: { '@type': 'Country', name: 'India' }, url: abs(p.path) });
const person = (f, p, sameBio) => ({ '@type': 'Person', '@id': abs(p.path) + '#person', name: f.name, jobTitle: f.title, url: abs(p.path), worksFor: ORG, description: sameBio });

// One dedicated page per item in the Equity / Debt / Insurance product tree (content in services.js).
const serviceDetail = (p, s) => ({ '@type': 'Service', '@id': abs(p.path) + '#service', name: s.name, serviceType: s.serviceType, category: GROUPS[s.group].label, description: s.description, provider: ORG, areaServed: { '@type': 'Country', name: 'India' }, url: abs(p.path), mainEntityOfPage: { '@id': abs(p.path) + '#webpage' } });
const faqPage = (p, s) => ({ '@type': 'FAQPage', '@id': abs(p.path) + '#faq', mainEntity: s.faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
const SERVICE_PAGES = SERVICES.map(s => ({
  file: `services/${s.slug}.html`, generatedService: s.slug, path: servicePath(s), name: s.name, priority: '0.7',
  title: `${s.title} | Atharva Wealth`, description: s.description,
  schema: p => [webPage('WebPage', p), serviceDetail(p, s), faqPage(p, s), crumbs({ name: 'Services', path: '/services' }, { name: s.name, path: p.path })],
}));

const f1 = SITE.founders[0], f2 = SITE.founders[1];

export const PAGES = [
  { file: 'index.html', path: '/', name: 'Home', priority: '1.0',
    title: 'Atharva Wealth | AMFI-Registered Mutual Fund Distributor, Mumbai',
    description: 'Mumbai-based AMFI-registered mutual fund distributor (ARN-359582) helping families plan goals and invest in mutual funds, PMS, AIF, bonds and insurance since 2012.',
    schema: p => [...organizationGraph(), { '@type': 'WebSite', '@id': SITE.url + '/#website', url: SITE.url + '/', name: SITE.name, publisher: ORG, inLanguage: 'en-IN' }, webPage('WebPage', p)] },
  { file: 'services.html', path: '/services', name: 'Services', priority: '0.9',
    title: 'Investment Services: Mutual Funds, PMS, AIF, Bonds | Atharva Wealth',
    description: 'Explore Atharva Wealth services: mutual funds, goal-based planning, access to PMS and AIF, bonds and NCDs, insurance and digital signature certificates.',
    schema: p => [webPage('CollectionPage', p), crumbs({ name: 'Services', path: p.path })] },
  { file: 'services/mutual-funds.html', path: '/services/mutual-funds', name: 'Mutual Funds', priority: '0.8',
    title: 'Mutual Fund Investing & SIPs in Mumbai | Atharva Wealth',
    description: 'Invest in mutual funds across equity, debt and hybrid categories through an AMFI-registered distributor. SIP and lump-sum guidance tailored to your goals.',
    schema: p => [webPage('WebPage', p), service(p, 'Mutual fund distribution'), crumbs({ name: 'Services', path: '/services' }, { name: 'Mutual Funds', path: p.path })] },
  { file: 'services/goal-planning.html', path: '/services/goal-planning', sitemap: false, name: 'Goal-Based Planning', priority: '0.8',
    title: 'Goal-Based Financial Planning | Atharva Wealth',
    description: 'Plan for retirement, education, a home or wealth creation with a structured, goal-based approach reviewed regularly as your life changes.',
    schema: p => [webPage('WebPage', p), service(p, 'Goal-based financial planning'), crumbs({ name: 'Services', path: '/services' }, { name: 'Goal-Based Planning', path: p.path })] },
  { file: 'services/pms.html', path: '/services/pms', name: 'Portfolio Management Services', priority: '0.7',
    title: 'Portfolio Management Services (PMS) Access | Atharva Wealth',
    description: 'Access Portfolio Management Services from SEBI-registered portfolio managers through Atharva Wealth. Minimum investment is regulated; PMS carries market risk.',
    schema: p => [webPage('WebPage', p), service(p, 'PMS referral and distribution'), crumbs({ name: 'Services', path: '/services' }, { name: 'PMS', path: p.path })] },
  { file: 'services/aif.html', path: '/services/aif', sitemap: false, name: 'Alternative Investment Funds', priority: '0.7',
    title: 'Alternative Investment Funds (AIF) Access | Atharva Wealth',
    description: 'Learn about Category I, II and III Alternative Investment Funds for eligible investors. Products are third-party, illiquid and carry significant risk.',
    schema: p => [webPage('WebPage', p), service(p, 'AIF referral and distribution'), crumbs({ name: 'Services', path: '/services' }, { name: 'AIF', path: p.path })] },
  { file: 'services/dsc.html', path: '/services/dsc', name: 'Digital Signature Certificates', priority: '0.6',
    title: 'Digital Signature Certificate (DSC) Services | Atharva Wealth',
    description: 'Get Class 3 Digital Signature Certificates for individuals and companies with quick registration, renewal and support from Atharva Wealth in Mumbai.',
    schema: p => [webPage('WebPage', p), service(p, 'Digital Signature Certificate registration and renewal'), crumbs({ name: 'Services', path: '/services' }, { name: 'DSC', path: p.path })] },
  { file: 'about.html', path: '/about', name: 'About', priority: '0.8',
    title: `About Atharva Wealth | Mumbai Wealth Partners Since ${SITE.foundingYear}`,
    description: `Founded in ${SITE.foundingYear}, Atharva Wealth is led by Devang Visaria and Meghna Visaria with ${SITE.experience} of market and client experience. Meet the team and our approach.`,
    schema: p => [webPage('AboutPage', p), crumbs({ name: 'About', path: p.path })] },
  { file: 'founder.html', path: '/founder', name: 'Devang Visaria', priority: '0.6',
    title: 'Devang Visaria, Founder | Atharva Wealth',
    description: `Devang Visaria, founder of Atharva Wealth, brings ${SITE.experience} of experience in markets and technical analysis. Finance post-graduate (SIMSR).`,
    schema: p => [webPage('ProfilePage', p), person(f1, p, `Founder of Atharva Wealth (${SITE.foundingYear}); ${SITE.experience} in markets and technical analysis; finance post-graduate (SIMSR).`), crumbs({ name: 'About', path: '/about' }, { name: f1.name, path: p.path })] },
  { file: 'meghna.html', path: '/meghna', name: 'Meghna Visaria', priority: '0.6',
    title: 'Meghna Visaria, Co-Founder & CEO | Atharva Wealth',
    description: `Meghna Visaria, co-founder and CEO of Atharva Wealth, leads client relationships with ${SITE.experience} of experience in wealth management.`,
    schema: p => [webPage('ProfilePage', p), person(f2, p, `Co-founder and CEO of Atharva Wealth; ${SITE.experience} in wealth management; commerce graduate (University of Mumbai).`), crumbs({ name: 'About', path: '/about' }, { name: f2.name, path: p.path })] },
  { file: 'tools.html', path: '/tools', name: 'Financial Tools', priority: '0.8',
    title: 'Free SIP, Retirement & FD vs Arbitrage Calculators | Atharva Wealth',
    description: 'Free SIP calculator with step-up and inflation, retirement planner and FD vs arbitrage fund tax comparison. Illustrative estimates, not guarantees.',
    schema: p => [webPage('WebPage', p), crumbs({ name: 'Tools', path: p.path })] },
  { file: 'insights.html', path: '/insights', name: 'Insights', priority: '0.7',
    title: 'Market Insights & Investment Education | Atharva Wealth',
    description: 'Educational insights on mutual funds, debentures, taxation and investing, with links to official sources. General information, not advice.',
    schema: p => [webPage('CollectionPage', p), crumbs({ name: 'Insights', path: p.path })] },
  { file: 'contact.html', path: '/contact', name: 'Contact', priority: '0.9',
    title: 'Contact Atharva Wealth | Book a Free Consultation, Mulund Mumbai',
    description: 'Book a free consultation with Atharva Wealth. Call +91 90290 05170 or visit our office in Mulund West, Mumbai. Take the 30-second Investor DNA assessment.',
    schema: p => [webPage('ContactPage', p), crumbs({ name: 'Contact', path: p.path })] },
  { file: 'blog.html', path: '/blog', name: 'Blog', priority: '0.8',
    title: 'Atharva Wealth Blog | Mutual Funds, Tax & Planning Articles',
    description: 'Read articles from Atharva Wealth on mutual funds, tax, retirement and financial planning. Search by topic and category.',
    schema: p => [{ '@type': 'Blog', '@id': abs(p.path) + '#blog', url: abs(p.path), name: 'Atharva Wealth Blog', publisher: ORG, inLanguage: 'en-IN' }, crumbs({ name: 'Blog', path: p.path })] },
  { file: 'privacy.html', path: '/privacy', name: 'Privacy Policy', priority: '0.3',
    title: 'Privacy Policy | Atharva Wealth',
    description: 'How Atharva Wealth collects, uses and protects the personal information you share through this website.',
    schema: p => [webPage('WebPage', p), crumbs({ name: 'Privacy Policy', path: p.path })] },
  { file: 'terms.html', path: '/terms', name: 'Terms & Conditions', priority: '0.3',
    title: 'Terms & Conditions | Atharva Wealth',
    description: 'Terms of use, disclaimers and risk disclosures for the Atharva Wealth website, calculators and content.',
    schema: p => [webPage('WebPage', p), crumbs({ name: 'Terms & Conditions', path: p.path })] },
  { file: 'success.html', path: '/success', name: 'Request received', noindex: true, sitemap: false,
    title: 'Request Received | Atharva Wealth', description: 'Your request has been received. The Atharva Wealth team will contact you shortly.', schema: () => [] },
  { file: 'admin.html', path: '/admin', name: 'Staff Login', noindex: true, sitemap: false,
    title: 'Staff Login | Atharva Wealth', description: 'Atharva Wealth staff area.', schema: () => [] },
  { file: '404.html', path: '/404', name: 'Not found', noindex: true, sitemap: false,
    title: 'Page Not Found | Atharva Wealth', description: 'The page you were looking for could not be found.', schema: () => [] },
  ...SERVICE_PAGES,
];
