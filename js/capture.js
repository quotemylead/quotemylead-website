/* Waitlist, free guide and newsletter forms, plus the back office's site settings.
   - GET  /api/public/site    → waitlist copy and fields, whether the guide PDF exists, booking hours, taken times
   - POST /api/public/capture → { kind: waitlist | ebook | newsletter, email, ... }
   - POST /api/public/view    → one page view, only after the visitor allows analytics (no cookies, no IDs)
   With no API (preview mode) the forms say so instead of pretending to send. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var api = (window.QML_API || '').replace(/\/+$/, '');
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim()); };
  var attribution = function () {
    return {
      params: Object.fromEntries(Array.from(new URLSearchParams(location.search)).filter(function (p) { return /^(utm_|gclid$|fbclid$|msclkid$)/i.test(p[0]); }).map(function (p) { return [p[0], p[1].slice(0, 200)]; })),
      referrer: (document.referrer || '').slice(0, 500), page: location.pathname + location.hash
    };
  };
  var post = function (path, body) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 15000);
    return fetch(api + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (data) { clearTimeout(t); return { res: res, data: data }; }); })
      .catch(function () { clearTimeout(t); return { res: null, data: {} }; });
  };
  var problem = function (r) {
    return !r.res ? 'We couldn’t reach our server. Try again, or email hello@quotemylead.com.'
      : r.res.status === 429 ? 'Too many tries from this connection. Please email hello@quotemylead.com.'
      : r.res.status === 410 ? (r.data.error || 'This list is closed right now.')
      : r.res.status === 400 ? ((r.data.fields && r.data.fields.email) || 'Please check the highlighted fields.')
      : 'Something went wrong on our side. Try again, or email hello@quotemylead.com.';
  };

  /* ---------- Back office settings ---------- */
  var wl = $('#wlForm'), guide = $('#ebookForm'), news = $('#newsForm');
  function applySite(c) {
    if (c.waitlist && wl) {
      var w = c.waitlist;
      ['eyebrow', 'headline', 'body', 'cta'].forEach(function (k) { var el = $('[data-wl="' + k + '"]'); if (el && w[k]) { el.textContent = w[k]; if (k === 'cta') el.dataset.label = w[k]; } });
      Object.keys(w.ask || {}).forEach(function (k) { var f = $('[data-ask="' + k + '"]', wl); if (f) f.hidden = !w.ask[k]; });
      if (!w.open) {
        $('.wl-fields', wl).innerHTML = '<div class="sent wl-closed"><h3>The waitlist is closed for now.</h3><p>You can still <a class="text-link" style="color:#fff" href="#book">book a demo</a> or email <a class="text-link" style="color:#fff" href="mailto:hello@quotemylead.com">hello@quotemylead.com</a>.</p></div>';
      }
    }
    if (guide && c.ebook && c.ebook.available) { $('[data-ebook-title]', guide).textContent = c.ebook.title; guide.hidden = false; }
    window.dispatchEvent(new CustomEvent('qml:site', { detail: c }));
  }
  if (api) fetch(api + '/api/public/site').then(function (r) { return r.ok ? r.json() : null; }).then(function (c) { if (c) applySite(c); }).catch(function () { /* fallback copy stays */ });

  /* ---------- Waitlist ---------- */
  if (wl) {
    var bad = function (name, msg) { var i = wl.elements[name]; if (!i) return; var f = i.closest('.field'); f.classList.add('bad'); $('.err', f).textContent = msg; };
    wl.addEventListener('input', function (e) { var f = e.target.closest('.field'); if (f) { f.classList.remove('bad'); var er = $('.err', f); if (er) er.textContent = ''; } });
    wl.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('button[type="submit"]', wl), err = $('.form-err', wl), label = $('.fancy-label', wl);
      if (!btn || btn.disabled) return;
      err.hidden = true;
      var v = Object.fromEntries(new FormData(wl));
      Array.prototype.forEach.call(wl.querySelectorAll('[data-ask][hidden] input, [data-ask][hidden] select, [data-ask][hidden] textarea'), function (i) { delete v[i.name]; });
      var ok = true;
      if (!String(v.name || '').trim()) { bad('name', 'Add your name.'); ok = false; }
      if (!emailOk(v.email)) { bad('email', 'Enter an email like you@yourshop.com.'); ok = false; }
      if (!ok) return;
      var done = function (position, already) {
        $('[data-wl-spot]', wl).textContent = position ? '#' + position : '#—';
        wl.classList.add('in');
        $('.wl-fields', wl).innerHTML = '<div class="sent" role="status"><h3>' + (already ? 'You’re already on the list' : 'You’re on the list') + ', ' + esc(String(v.name).trim().split(' ')[0]) + '.</h3>' +
          (position ? '<p>Your spot: <b>#' + position + '</b>. ' : '<p>') + 'We’ll email <b>' + esc(String(v.email).trim()) + '</b> when we can set you up.</p>' +
          '<p class="sent-links"><a class="text-link" style="color:#fff" href="#book">Can’t wait? Book a demo →</a></p></div>';
      };
      if (!api) {
        // No server: say plainly that nothing was saved. No spot, no "you're on the list".
        $('.wl-fields', wl).innerHTML = '<div class="sent" role="status"><h3>Not saved: preview mode</h3>' +
          '<p class="pv">This page isn’t connected to a server yet, so your details weren’t saved and you’re not on the list.</p>' +
          '<p class="sent-links"><a class="text-link" style="color:#fff" href="mailto:hello@quotemylead.com">Email us instead →</a></p></div>';
        return;
      }
      btn.disabled = true; label.textContent = 'Saving…';
      post('/api/public/capture', Object.assign({ kind: 'waitlist' }, v, { attribution: attribution() })).then(function (r) {
        btn.disabled = false; label.textContent = label.dataset.label;
        if (r.res && r.res.ok) { done(r.data.position, r.data.already, false); return; }
        if (r.res && r.res.status === 400 && r.data.fields) Object.keys(r.data.fields).forEach(function (k) { bad(k, r.data.fields[k]); });
        err.textContent = problem(r); err.hidden = false;
      });
    });
  }

  /* ---------- Free guide and newsletter: one email field each ---------- */
  function emailOnly(form, kind, msgSel, success) {
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('button', form), msg = $(msgSel, form), v = Object.fromEntries(new FormData(form));
      if (btn.disabled) return;
      if (!emailOk(v.email)) { msg.textContent = 'Enter an email like you@yourshop.com.'; msg.className = msgSel.slice(1) + ' bad'; return; }
      if (!api) { msg.textContent = 'Preview mode: this page isn’t connected to a server yet, so nothing was sent.'; msg.className = msgSel.slice(1); return; }
      btn.disabled = true; msg.textContent = 'Sending…'; msg.className = msgSel.slice(1);
      post('/api/public/capture', { kind: kind, email: v.email, hp: v.hp, attribution: attribution() }).then(function (r) {
        btn.disabled = false;
        if (r.res && r.res.ok) { msg.innerHTML = success(r.data); form.classList.add('in'); return; }
        msg.textContent = problem(r); msg.className = msgSel.slice(1) + ' bad';
      });
    });
  }
  emailOnly(guide, 'ebook', '.wl-guide-msg', function (d) {
    return d.url ? 'Here it is: <a class="text-link" href="' + esc(d.url) + '" target="_blank" rel="noopener">download ' + esc(d.title || 'the guide') + ' (PDF)</a>. The link works for 24 hours.' : 'Thanks. The guide isn’t available right now; we’ll email it when it is.';
  });
  emailOnly(news, 'newsletter', '.news-msg', function (d) { return d.already ? 'You’re already subscribed. Thanks!' : 'Subscribed. Thanks!'; });

  /* ---------- Page views: only with analytics allowed ---------- */
  var sent = false;
  function view() {
    if (sent || !api || !window.qmlConsent || !window.qmlConsent.get().analytics) return;
    sent = true;
    var src = new URLSearchParams(location.search).get('utm_source');
    var body = JSON.stringify({ page: location.pathname, utm_source: src ? src.slice(0, 80) : undefined });
    if (navigator.sendBeacon) navigator.sendBeacon(api + '/api/public/view', new Blob([body], { type: 'text/plain' }));
  }
  window.addEventListener('qml:consent', view);
  window.addEventListener('load', view);
})();
