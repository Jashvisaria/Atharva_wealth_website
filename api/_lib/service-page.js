// Renders the <main> body of a dedicated service page from an entry in services.js.
import { SITE } from './site.js';
import { esc } from './content.js';
import { GROUPS, groupRisk, relatedInfo, SERVICES, servicePath } from './services.js';

const IN = 'w-full px-4 py-3 bg-obsidian/50 border border-gold-500/20 rounded-lg text-white placeholder-gray-500 focus:border-gold-500 focus:outline-none';
const RANGES = ['Under ₹10 Lakhs', '₹10 - ₹25 Lakhs', '₹25 - ₹50 Lakhs', '₹50 Lakhs - ₹1 Crore', '₹1 - ₹5 Crores', 'Above ₹5 Crores'];
export const SERVICE_SCRIPTS = '<script src="/aw-lead.js"></script>\n    <script src="/aw-service-form.js"></script>';
function leadForm(s, isIns) {
  return `<form class="space-y-4" data-lead-form data-service="${esc(s.name)}" novalidate>
                    <div class="grid gap-4 md:grid-cols-2">
                        <input type="text" name="name" required placeholder="Your Name" autocomplete="name" class="${IN}">
                        <input type="tel" name="phone" required placeholder="Phone / WhatsApp Number" autocomplete="tel" class="${IN}">
                        <input type="email" name="email" placeholder="Email Address (optional)" autocomplete="email" class="${IN}">
                        ${isIns ? '' : `<select name="range" class="w-full px-4 py-3 bg-obsidian/50 border border-gold-500/20 rounded-lg text-gray-400 focus:border-gold-500 focus:outline-none"><option value="">Approx. Investment Range</option>${RANGES.map(r => `<option value="${r}" class="text-white">${r}</option>`).join('')}</select>`}
                    </div>
                    <input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0;height:0;width:0">
                    <button type="submit" class="btn btn-gold px-8 py-3 text-xs">Request Callback</button>
                    <p data-form-status role="status" class="hidden text-sm"></p>
                </form>`;
}

const li = items => items.map(t => `<li>${esc(t)}</li>`).join('');
const check = '<svg class="w-4 h-4 text-gold-500 flex-shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>';
const warn = '<svg class="w-4 h-4 text-red-400 flex-shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>';
const rows = (items, icon) => items.map(t => `<li class="flex gap-3 text-gray-300 text-sm leading-relaxed">${icon}<span>${esc(t)}</span></li>`).join('\n                    ');

export function servicePageMain(s) {
  const g = GROUPS[s.group];
  const sameGroup = SERVICES.filter(x => x.group === s.group && x.slug !== s.slug);
  const related = s.related.map(relatedInfo).filter(Boolean);
  const isIns = s.group === 'insurance';
  return `<main class="pt-28 pb-20">
        <section class="container mx-auto px-6 max-w-4xl">
            <nav aria-label="Breadcrumb" class="text-xs text-gray-500 mb-6">
                <a href="/" class="hover:text-gold-400">Home</a> <span class="mx-1">/</span>
                <a href="/services" class="hover:text-gold-400">Services</a> <span class="mx-1">/</span>
                <span class="text-gray-400">${esc(s.name)}</span>
            </nav>
            <p class="text-gold-500 text-sm tracking-[0.3em] uppercase mb-3">${esc(g.label)} &middot; ${esc(g.tag)}</p>
            <h1 class="text-4xl md:text-5xl font-black text-white mb-5">${esc(s.name)}</h1>
            <p class="text-gray-300 text-lg leading-relaxed mb-8">${esc(s.intro)}</p>
            <div class="flex flex-wrap gap-3 mb-12">
                <a href="#get-started" class="btn btn-gold px-6 py-3 text-xs">Request a Callback</a>
                <a href="tel:${SITE.phoneIntl}" class="btn btn-ghost-gold px-6 py-3 text-xs">Call ${esc(SITE.phone)}</a>
            </div>
        </section>

        <section class="container mx-auto px-6 max-w-4xl grid gap-8 md:grid-cols-2 mb-12">
            <div class="glass-card rounded-2xl p-7">
                <h2 class="text-xl font-bold text-white mb-4">What you get</h2>
                <ul class="space-y-3">
                    ${rows(s.features, check)}
                </ul>
            </div>
            <div class="glass-card rounded-2xl p-7">
                <h2 class="text-xl font-bold text-white mb-4">Who it suits</h2>
                <ul class="space-y-3">
                    ${rows(s.who, check)}
                </ul>
            </div>
        </section>

        <section class="container mx-auto px-6 max-w-4xl mb-12">
            <div class="glass-card rounded-2xl p-7" style="border-color: rgba(248,113,113,0.25);">
                <h2 class="text-xl font-bold text-white mb-4">Key risks and limitations</h2>
                <ul class="space-y-3">
                    ${rows(s.risks, warn)}
                </ul>
            </div>
        </section>

        <section class="container mx-auto px-6 max-w-4xl mb-12">
            <h2 class="text-2xl font-bold text-white mb-5">How we work with you</h2>
            <ol class="grid gap-4 md:grid-cols-3">
                <li class="glass-card rounded-xl p-5"><p class="text-gold-500 font-bold mb-1">1. Understand</p><p class="text-gray-400 text-sm leading-relaxed">A free conversation about your goals, time horizon, existing holdings and risk comfort.</p></li>
                <li class="glass-card rounded-xl p-5"><p class="text-gold-500 font-bold mb-1">2. Compare</p><p class="text-gray-400 text-sm leading-relaxed">We shortlist ${isIns ? 'insurers and plans' : 'providers and options'}, and explain costs, terms and risks in plain language.</p></li>
                <li class="glass-card rounded-xl p-5"><p class="text-gold-500 font-bold mb-1">3. Act &amp; review</p><p class="text-gray-400 text-sm leading-relaxed">We help with paperwork and onboarding, then review it with you as your life changes.</p></li>
            </ol>
        </section>

        <section id="get-started" class="container mx-auto px-6 max-w-4xl mb-12">
            <div class="glass-card rounded-2xl p-7">
                <h2 class="text-2xl font-bold text-white mb-2">Get started with ${esc(s.name)}</h2>
                <p class="text-gray-400 text-sm mb-5">Share your details and our team will call you to discuss ${esc(s.name)} for free. No obligation.</p>
                ${leadForm(s, isIns)}
            </div>
        </section>

        <section class="container mx-auto px-6 max-w-4xl mb-12">
            <h2 class="text-2xl font-bold text-white mb-5">Frequently asked questions</h2>
            <div class="space-y-3">
                ${s.faqs.map(f => `<details class="glass-card rounded-xl p-5"><summary class="cursor-pointer text-white font-semibold">${esc(f.q)}</summary><p class="text-gray-400 text-sm leading-relaxed mt-3">${esc(f.a)}</p></details>`).join('\n                ')}
            </div>
        </section>

        <section class="container mx-auto px-6 max-w-4xl mb-12">
            <h2 class="text-2xl font-bold text-white mb-5">Related services</h2>
            <div class="grid gap-4 md:grid-cols-3">
                ${related.map(r => `<a href="${r.path}" class="glass-card rounded-xl p-5 block"><p class="text-white font-semibold">${esc(r.name)}</p><p class="text-gold-500 text-xs mt-2">Learn more &rarr;</p></a>`).join('\n                ')}
            </div>
            <p class="text-gray-500 text-sm mt-6">More in ${esc(g.label)}: ${sameGroup.map(x => `<a href="${servicePath(x)}" class="text-gold-400 hover:underline">${esc(x.name)}</a>`).join(' &middot; ')}. <a href="/services" class="text-gold-400 hover:underline">See all services</a>.</p>
        </section>

        <section class="container mx-auto px-6 max-w-4xl">
            <div class="rounded-xl border border-gray-800 p-5 bg-black/30">
                <p class="text-gray-500 text-xs leading-relaxed"><strong class="text-gray-400">Important:</strong> ${esc(groupRisk(s.group))} This page is general information, not personalised advice or an offer. Atharva Wealth is an AMFI-registered mutual fund distributor (${SITE.arn}); products described here are issued by third parties and may carry commission to us.</p>
            </div>
        </section>
    </main>`;
}
