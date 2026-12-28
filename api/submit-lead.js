// Single server-side entry point for every lead form (contact, quiz, calculators).
// Secrets (Apps Script token, EmailJS keys) live in Vercel environment variables, never in page source.
import { send, methodNotAllowed, body, clientIp, rateLimited } from './_lib/http.js';

const seen = new Map(); // submissionId -> timestamp, to drop accidental double submits
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);

function summariseCalculators(c) {
  if (!c || typeof c !== 'object') return '';
  const parts = [];
  if (c.sip) parts.push(`SIP: Rs ${clean(c.sip.monthly, 12)}/month, ${clean(c.sip.rate, 6)}% return, ${clean(c.sip.stepUp, 6)}% step-up, ${clean(c.sip.years, 4)} yrs -> ${clean(c.sip.total, 30)}`);
  if (c.retirement) parts.push(`Retirement: age ${clean(c.retirement.currentAge, 4)} -> ${clean(c.retirement.retireAge, 4)}, expense Rs ${clean(c.retirement.monthlyExpense, 12)}/month, existing Rs ${clean(c.retirement.existing, 14)}, corpus ${clean(c.retirement.corpus, 30)}, SIP needed ${clean(c.retirement.sipNeeded, 30)}`);
  if (c.tax) parts.push(`Tax (FD vs Arbitrage): Rs ${clean(c.tax.amount, 14)}, ${clean(c.tax.bracket, 4)}% slab, ${clean(c.tax.holding, 10)}, FD ${clean(c.tax.fdRate, 6)}% vs Arb ${clean(c.tax.arbRate, 6)}%`);
  return parts.join(' | ');
}

// Google Sheets treats a leading + = - @ as a formula (so "+91 90290 05170" becomes #ERROR!).
// A single leading apostrophe makes Sheets store the value as text. Never double-prefix.
const sheetSafe = v => {
  const t = String(v ?? '');
  return /^[=+\-@\t\r]/.test(t) ? `'${t}` : t;
};

async function toSheet(raw) {
  const row = { ...raw };
  for (const k of ['name', 'whatsapp', 'portfolio', 'message', 'investorProfile', 'calculatorData', 'source']) row[k] = sheetSafe(row[k]);
  const url = process.env.GOOGLE_APPS_SCRIPT_URL;
  if (!url) return { configured: false };
  const r = await fetch(url, {
    method: 'POST',
    redirect: 'manual', // Apps Script runs doPost on the first hop and then redirects to the response body
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ formToken: process.env.FORM_SECRET || '', ...row }),
  });
  return { configured: true, ok: r.status < 400 };
}

async function toEmail(row) {
  const { EMAILJS_SERVICE_ID: s, EMAILJS_TEMPLATE_ID: t, EMAILJS_PUBLIC_KEY: u, EMAILJS_PRIVATE_KEY: k } = process.env;
  if (!s || !t || !u) return { configured: false };
  const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: s, template_id: t, user_id: u, accessToken: k || undefined,
      template_params: {
        from_name: row.name, whatsapp: row.whatsapp, portfolio: row.portfolio,
        message: [row.message, row.investorProfile && `Investor profile: ${row.investorProfile}`, row.calculatorData && `Calculators: ${row.calculatorData}`].filter(Boolean).join(' | '), investor_profile: row.investorProfile, calculator_data: row.calculatorData, source: row.source, to_email: process.env.LEAD_NOTIFY_EMAIL || 'atharvawealth2011@gmail.com',
      },
    }),
  });
  return { configured: true, ok: r.ok };
}

export default async function handler(req, res) {
  // Not a page: crawlers that GET it should see a plain 404.
  if (req.method === 'GET' || req.method === 'HEAD') return send(res, 404, { error: 'Not found' });
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  const ip = clientIp(req);
  if (rateLimited('lead:' + ip, 6, 10 * 60 * 1000)) return send(res, 429, { error: 'Too many requests. Please try again shortly.' });

  const b = body(req);
  if (clean(b.website, 100)) return send(res, 200, { ok: true }); // honeypot: pretend success

  const name = clean(b.name, 100);
  const rawPhone = clean(b.whatsapp, 25);
  const CODES = ['+971', '+91', '+65', '+61', '+44', '+1'];
  const countryCode = clean(b.countryCode, 5) || (rawPhone.startsWith('+') ? CODES.find(c => rawPhone.startsWith(c)) : '') || '+91';
  let local = rawPhone.replace(/[^\d]/g, '');
  if (rawPhone.startsWith('+') && local.startsWith(countryCode.slice(1))) local = local.slice(countryCode.length - 1);
  if (countryCode === '+91') {
    if (local.length === 12 && local.startsWith('91')) local = local.slice(2);
    else if (local.length === 11 && local.startsWith('0')) local = local.slice(1);
  }
  const validPhone = countryCode === '+91' ? /^[6-9]\d{9}$/.test(local) : /^\d{7,15}$/.test(local);
  if (name.length < 2) return send(res, 400, { error: 'Please enter your name.' });
  if (!validPhone) return send(res, 400, { error: 'Please enter a valid WhatsApp number.' });

  const id = clean(b.submissionId, 64);
  if (id) {
    const now = Date.now();
    for (const [k, v] of seen) if (now - v > 600000) seen.delete(k);
    if (seen.has(id)) return send(res, 200, { ok: true, duplicate: true });
    seen.set(id, now);
  }

  const dna = clean(b.investorDna, 60);
  // Sheet columns (in order): Timestamp | Full Name | WhatsApp (country code + number) | Portfolio Size | Message | Investor Profile | Calculator Data | Source
  // Each has its own key so nothing is mixed into "message".
  const row = {
    timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    name,
    whatsapp: `${countryCode} ${local}`,
    portfolio: clean(b.portfolio, 60) || 'Not Specified',
    message: clean(b.message, 1500),
    investorProfile: dna ? `${dna}${b.dnaScore ? ` (score ${clean(b.dnaScore, 4)}/15)` : ''}` : '',
    calculatorData: summariseCalculators(b.calculators),
    source: clean(b.source, 60) || 'Website',
  };

  try {
    const [sheet, email] = await Promise.allSettled([toSheet(row), toEmail(row)]).then(r => r.map(x => (x.status === 'fulfilled' ? x.value : { configured: true, ok: false })));
    if (!sheet.configured && !email.configured) return send(res, 503, { error: 'Lead capture is not configured. Please contact us on WhatsApp.' });
    if (!(sheet.ok || email.ok)) return send(res, 502, { error: 'We could not record your request. Please try again or WhatsApp us.' });
    return send(res, 200, { ok: true });
  } catch (e) {
    console.error('submit-lead failed:', e.message);
    return send(res, 502, { error: 'We could not record your request. Please try again or WhatsApp us.' });
  }
}
