/* Service-page "Get Started / Request Callback" forms. Every form with [data-lead-form] posts through
   AW.submitLead (-> /api/submit-lead -> Google Sheets / email), the same pipeline as the contact page.
   The service name travels in `source` ("Service: PMS") and at the start of `message`. Requires /aw-lead.js first. */
(function () {
  function init(form) {
    var service = form.getAttribute('data-service') || document.title;
    var status = form.querySelector('[data-form-status]');
    var btn = form.querySelector('button[type="submit"]');
    function say(msg, ok) {
      if (!status) return;
      status.textContent = msg;
      status.className = 'text-sm mt-3 ' + (ok ? 'text-green-400' : 'text-red-400');
      status.classList.remove('hidden');
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, val = function (n) { return f[n] ? String(f[n].value || '').trim() : ''; };
      var name = val('name'), phone = val('phone'), email = val('email'), range = val('range'), interest = val('interest');
      if (name.length < 2) return say('Please enter your name.', false);
      if (!phone) return say('Please enter your phone / WhatsApp number.', false);
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say('Please enter a valid email address.', false);
      var note = ['Enquiry: ' + service];
      if (interest) note.push('Interest: ' + interest);
      if (email) note.push('Email: ' + email);
      note.push('Page: ' + location.pathname);
      var label = btn && btn.textContent;
      if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
      window.AW.submitLead({
        name: name, whatsapp: phone, portfolio: range, message: note.join(' | '),
        source: ('Service: ' + service).slice(0, 60), website: val('website'),
      }).then(function () {
        form.reset(); say('Thank you. Our team will call you shortly.', true);
        window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'service_lead_submitted', service: service });
      }).catch(function (err) { say(err.message, false); })
        .then(function () { if (btn) { btn.disabled = false; btn.textContent = label; } });
    });
  }
  document.querySelectorAll('form[data-lead-form]').forEach(init);
})();
