/* Shared lead helpers: one submission path (/api/submit-lead), one Investor DNA scoring scale,
   and calculator-to-contact hand-off. No secrets live here; the server holds all credentials. */
(function () {
  var AW = (window.AW = window.AW || {});
  var KEY = 'aw_calculators_v1';

  // Five questions scored 1-3 each (range 5-15). Same bands on every page.
  AW.classifyDna = function (score) {
    if (score <= 7) return { type: 'CONSERVATIVE', title: 'Conservative Investor' };
    if (score <= 11) return { type: 'BALANCED', title: 'Balanced Investor' };
    return { type: 'AGGRESSIVE', title: 'Aggressive Investor' };
  };

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2);
  }

  AW.submitLead = function (payload) {
    payload.submissionId = payload.submissionId || uuid();
    return fetch('/api/submit-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error(d.error || 'We could not record your request. Please try again or WhatsApp us.');
        return d;
      });
    });
  };

  AW.saveCalculators = function (ctx) {
    try { sessionStorage.setItem(KEY, JSON.stringify(ctx)); } catch (e) { /* storage unavailable */ }
  };
  AW.loadCalculators = function () {
    try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  };
  AW.clearCalculators = function () {
    try { sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  };

  // Human-readable one-liners for the contact page banner.
  AW.describeCalculators = function (c) {
    var out = [];
    if (!c) return out;
    if (c.sip) out.push('SIP: ₹' + Number(c.sip.monthly).toLocaleString('en-IN') + '/month for ' + c.sip.years + ' yrs at ' + c.sip.rate + '% → ' + c.sip.total);
    if (c.retirement) out.push('Retirement: age ' + c.retirement.currentAge + ' → ' + c.retirement.retireAge + ', corpus ' + c.retirement.corpus + ', SIP needed ' + c.retirement.sipNeeded);
    if (c.tax) out.push('FD vs Arbitrage: ₹' + Number(c.tax.amount).toLocaleString('en-IN') + ' at ' + c.tax.bracket + '% slab');
    return out;
  };

  // Latest blog posts teaser (home + insights). The section stays hidden until at least one post exists.
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  AW.renderLatestPosts = function (sectionId, gridId, limit) {
    var section = document.getElementById(sectionId), grid = document.getElementById(gridId);
    if (!section || !grid) return;
    fetch('/api/blogs?limit=' + (limit || 3)).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.posts || !d.posts.length) return;
      grid.innerHTML = d.posts.map(function (p) {
        var img = /^(https:\/\/|\/)/.test(p.cover_image_url || '') ? p.cover_image_url : '';
        return '<a href="/blog/' + encodeURIComponent(p.slug) + '" class="glass-card rounded-2xl overflow-hidden flex flex-col block">' +
          (img ? '<img src="' + esc(img) + '" alt="' + esc(p.cover_image_alt || p.title) + '" loading="lazy" class="w-full object-cover" style="aspect-ratio:16/9">' : '') +
          '<div class="p-6">' + (p.category ? '<span class="text-yellow-500 text-[11px] tracking-[0.25em] uppercase">' + esc(p.category) + '</span>' : '') +
          '<h3 class="text-lg font-bold text-white mt-2 mb-2 leading-snug">' + esc(p.title) + '</h3>' +
          '<p class="text-gray-400 text-sm mb-3" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">' + esc(p.summary || '') + '</p>' +
          '<p class="text-gray-500 text-xs">' + (p.reading_minutes || 1) + ' min read</p></div></a>';
      }).join('');
      section.classList.remove('hidden');
    }).catch(function () { /* blog unavailable: keep section hidden */ });
  };
})();
