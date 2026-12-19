/* QuoteMyLead blog prototype · shared behaviour (nav, footer, cookie bar, covers, modules, panel, reader card).
   Design only: nothing is sent anywhere. Copy is verbatim from the live site where 02/03 say so. */
(function () {
  'use strict';
  var Q = window.QML, D = Q.data, LIVE = D.LIVE;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var params = new URLSearchParams(location.search);
  var STORAGE_OFF = params.get('storage') === 'off';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var uid = 0; function nid(p) { uid += 1; return (p || 'q') + uid; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function h(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  var ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  function fancy(label, cls, attrs) { return '<button class="fancy ' + (cls || '') + '" ' + (attrs || '') + '><span class="fancy-dot">' + ARROW + '</span><span class="fancy-label">' + label + '</span></button>'; }
  function fancyA(label, href, cls) { return '<a class="fancy ' + (cls || '') + '" href="' + href + '"><span class="fancy-dot">' + ARROW + '</span><span class="fancy-label">' + label + '</span></a>'; }
  var STAR = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 2Q21.4 14.6 34 18Q21.4 21.4 18 34Q14.6 21.4 2 18Q14.6 14.6 18 2Z"/></svg>';

  /* ---------- Storage (try/catch, ?storage=off throws) ---------- */
  var mem = {};
  function store(kind) {
    return {
      get: function (k) { try { if (STORAGE_OFF) throw new Error('off'); return window[kind].getItem(k); } catch (e) { return mem[kind + k] === undefined ? null : mem[kind + k]; } },
      set: function (k, v) { try { if (STORAGE_OFF) throw new Error('off'); window[kind].setItem(k, v); } catch (e) { mem[kind + k] = v; } }
    };
  }
  var LS = store('localStorage'), SS = store('sessionStorage');

  /* ---------- Tiny event bus ---------- */
  var subs = {};
  function on(n, f) { (subs[n] = subs[n] || []).push(f); }
  function emit(n, a) { (subs[n] || []).forEach(function (f) { f(a); }); }

  /* ---------- Consent (same shape as site/js/consent.js) + analytics gate (02 §4) ---------- */
  var consent = {
    get: function () { try { var c = JSON.parse(LS.get('qml-consent') || 'null'); if (c && c.v === 1) return { analytics: !!c.analytics, marketing: !!c.marketing, set: true }; } catch (e) {} return { analytics: false, marketing: false, set: false }; },
    write: function (a, m) { LS.set('qml-consent', JSON.stringify({ v: 1, analytics: a, marketing: m, ts: Date.now() })); emit('consent'); }
  };
  window.qmlConsent = consent;
  window.qmlEvents = [];
  function track(name, props) {
    if (!consent.get().analytics) return;
    var w = innerWidth;
    var ev = Object.assign({ event: name, page_type: document.body.dataset.page, reader_role: Q.role || 'unknown', viewport: w >= 1200 ? 'desktop' : w >= 768 ? 'tablet' : 'mobile' }, props || {});
    if (Q.postSlug) ev.post_slug = Q.postSlug;
    window.qmlEvents.push(ev);
  }

  /* ---------- Reader role ---------- */
  var ROLES = { owner: 1, office: 1, not_hvac: 1 };
  Q.role = ROLES[LS.get('qml-reader')] ? LS.get('qml-reader') : null;
  function setRole(r, persist) { Q.role = r; if (persist) LS.set('qml-reader', r); emit('role', r); }
  function captured() { return !Q.isolate && SS.get('qml-captured') === '1'; }

  /* ---------- Live region + toast ---------- */
  var live;
  function say(msg) { if (!live) return; live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 30); }

  /* ---------- Covers (04b §10): inline SVG from covers/, placeholder until the file exists ---------- */
  var listing = null, cache = {}, used = {};
  function available() {
    if (!listing) { var m = {}; (D.COVER_FILES || []).forEach(function (f) { m[f] = 1; }); listing = Promise.resolve(m); }
    return listing;
  }
  function reprefix(txt, suf) {
    var ids = []; txt.replace(/\bid="([^"]+)"/g, function (m, id) { ids.push(id); return m; });
    ids.forEach(function (id) {
      var e = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      txt = txt.replace(new RegExp('id="' + e + '"', 'g'), 'id="' + id + suf + '"').replace(new RegExp('#' + e + '(?![\\w-])', 'g'), '#' + id + suf);
    });
    return txt;
  }
  var scopeN = 0;
  function scopeCSS(css, sc) {
    css = css.replace(/\/\*[\s\S]*?\*\//g, '');
    return css.replace(/(^|[{}])([^{}@]+)\{/g, function (m, pre, sel) {
      if (/^\s*(from|to|\d[\d.]*%)\s*$/.test(sel)) return m;
      return pre + sel.split(',').map(function (x) {
        x = x.trim(); if (!x) return x;
        if (/^#/.test(x)) return x; /* already scoped by the file's own root id (unique per instance after reprefix) */
        if (/^\.cw-/.test(x)) return '.' + sc + x;
        if (/^svg\b/.test(x)) return 'svg.' + sc + x.slice(3);
        if (/^(:root|html|body)\b/.test(x)) return '.' + sc;
        return '.' + sc + ' ' + x;
      }).join(',') + '{';
    });
  }
  Q._scopeCSS = scopeCSS;
  function placeholder(o) {
    return '<div class="cph cw-' + o.cw + (o.wide ? ' wide' : '') + '" role="img" aria-label="' + esc(o.idea) + '">' +
      '<b>' + esc(o.slot) + '</b><code>' + esc(o.file) + '</code>' + (o.wide ? '<p>Cover in progress: ' + esc(o.idea) + '</p>' : '') + '</div>';
  }
  function coverHTML(o) {
    /* o: {file, cw, slot, idea, ratio, cls, fit, wide} */
    return '<figure class="cover ' + (o.cls || '') + ' r-' + o.ratio + '" data-file="' + o.file + '" data-cw="' + o.cw + '" data-fit="' + (o.fit || 'xMidYMid slice') + '">' + placeholder(o) + '</figure>';
  }
  function mountCovers(root) {
    $$('figure.cover[data-file]:not([data-mounted])', root).forEach(function (el) {
      el.setAttribute('data-mounted', '1');
      var file = el.dataset.file;
      available().then(function (s) {
        if (!s[file]) return;
        if (!cache[file]) cache[file] = fetch('covers/' + file).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; });
        return cache[file].then(function (txt) {
          if (!txt || txt.indexOf('<svg') < 0) return;
          used[file] = (used[file] || 0) + 1;
          if (used[file] > 1) txt = reprefix(txt, '-u' + used[file]);
          var doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
          var svg = doc.documentElement;
          if (!svg || svg.nodeName.toLowerCase() !== 'svg') return;
          var label = el.firstElementChild && el.firstElementChild.getAttribute('aria-label');
          /* Scope the file's own <style> to this one instance: inlined styles are document-wide. */
          scopeN += 1; var sc = 'cv' + scopeN;
          $$('style', svg).forEach(function (st) { st.textContent = scopeCSS(st.textContent, sc); });
          var own = (svg.getAttribute('class') || '').trim();
          svg.setAttribute('class', sc + ' ' + (el.dataset.cw === 'field' ? own : 'cw-' + el.dataset.cw));
          svg.setAttribute('preserveAspectRatio', el.dataset.fit);
          svg.removeAttribute('width'); svg.removeAttribute('height');
          svg.setAttribute('role', 'img');
          if (!svg.getAttribute('aria-label') && label) svg.setAttribute('aria-label', label);
          el.replaceChildren(document.importNode(svg, true));
          el.classList.add('loaded');
        });
      });
    });
  }

  /* ---------- Nav (live labels, 03 U1) ---------- */
  function renderNav() {
    var host = $('#nav'); if (!host) return;
    host.className = 'nav';
    host.innerHTML =
      '<div class="wrap nav-in">' +
      '<a class="logo" href="' + LIVE + '/" aria-label="QuoteMyLead home"><img class="lc" src="assets/quotemylead-logo-horizontal.svg" alt="QuoteMyLead"><img class="lw" src="assets/quotemylead-logo-horizontal-white.svg" alt="QuoteMyLead"></a>' +
      '<nav class="nav-links" aria-label="Main">' +
      '<a href="' + LIVE + '/#how">How it works</a>' +
      '<div class="prod"><button type="button" class="lnk" aria-expanded="false" aria-controls="prodPanel">Product <svg class="chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 4l3 3 3-3"/></svg></button>' +
      '<div class="prod-panel" id="prodPanel" hidden>' +
      '<a href="' + LIVE + '/#demo"><span>01</span><b>Instant estimates</b><small>Prices from your invoices, on your website</small></a>' +
      '<a href="' + LIVE + '/online-booking.html"><span>02</span><b>Online booking</b><small>Home visits and calls, texted back in 60 seconds</small></a>' +
      '<a href="' + LIVE + '/branded-estimates.html"><span>03</span><b>Estimates, contracts &amp; invoices</b><small>Your logo on the paperwork, signed online</small></a>' +
      '<a class="tour" href="' + LIVE + '/#product">Take the product tour →</a></div></div>' +
      '<a href="' + LIVE + '/#pricing">Pricing</a><a href="' + LIVE + '/#faq">FAQ</a>' +
      '<a href="index.html" aria-current="page">Blog</a></nav>' +
      '<div class="nav-cta"><a class="link-demo" href="' + LIVE + '/#demo">See the HVAC demo</a>' +
      '<button type="button" class="ghost" data-open="demo">Book a demo</button>' +
      '<button type="button" class="burger" aria-expanded="false" aria-controls="mmenu" aria-label="Menu"><i></i><i></i></button></div></div>';
    var mm = h('<div class="mmenu" id="mmenu" hidden>' +
      '<a href="' + LIVE + '/#how">How it works</a><a href="' + LIVE + '/#product">Product</a>' +
      '<a class="sub" href="' + LIVE + '/#demo">Instant estimates</a><a class="sub" href="' + LIVE + '/online-booking.html">Online booking</a><a class="sub" href="' + LIVE + '/branded-estimates.html">Estimates, contracts &amp; invoices</a><a class="sub" href="' + LIVE + '/#product">Product tour</a>' +
      '<a href="' + LIVE + '/#pricing">Pricing</a><a href="' + LIVE + '/#faq">FAQ</a><a href="index.html" aria-current="page">Blog</a>' +
      '<div class="mm-cta"><a class="ghost lg" href="' + LIVE + '/#demo">See the HVAC demo</a><button type="button" class="ghost lg" data-open="demo">Book a demo</button></div></div>');
    host.after(mm);
    var pb = $('.prod button', host), pp = $('#prodPanel');
    function closeProd() { pb.setAttribute('aria-expanded', 'false'); pp.hidden = true; }
    pb.addEventListener('click', function () { var o = pb.getAttribute('aria-expanded') === 'true'; pb.setAttribute('aria-expanded', String(!o)); pp.hidden = o; });
    document.addEventListener('click', function (e) { if (!e.target.closest('.prod')) closeProd(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pp.hidden) { closeProd(); pb.focus(); } });
    var bg = $('.burger', host);
    bg.addEventListener('click', function () { var o = bg.getAttribute('aria-expanded') === 'true'; bg.setAttribute('aria-expanded', String(!o)); mm.hidden = o; document.body.style.overflow = o ? '' : 'hidden'; });
    mm.addEventListener('click', function (e) { if (e.target.closest('a,button')) { bg.setAttribute('aria-expanded', 'false'); mm.hidden = true; document.body.style.overflow = ''; } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mm.hidden) { bg.click(); bg.focus(); } });
  }
  var navState = { over: true, tone: 'dark' };
  function navOver(overEl) {
    var nav = $('#nav'); if (!nav) return;
    function upd() {
      var lim = overEl ? overEl.getBoundingClientRect().bottom - 72 : -1;
      navState.over = lim > 0;
      nav.classList.toggle('over', navState.over);
      nav.classList.toggle('tone-dark', navState.tone === 'dark');
      nav.classList.toggle('on-dark', navState.over && navState.tone === 'dark');
    }
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    return function (tone) { navState.tone = tone; upd(); };
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-open]'); if (!b) return;
    e.preventDefault(); openModule(b.getAttribute('data-open'), b);
  });

  /* ---------- Footer (live copy) ---------- */
  function renderFooter() {
    var f = $('#foot'); if (!f) return;
    f.className = 'foot on-dark';
    f.innerHTML = '<div class="wrap">' +
      '<div class="foot-top"><div class="foot-brand"><img src="assets/quotemylead-logo-horizontal-white.svg" alt="QuoteMyLead">' +
      '<p class="stmt">Hot leads. Cool <em>replies.</em></p><p>Your HVAC technology and growth partner.</p>' +
      '<a class="mail" href="mailto:hello@quotemylead.com">hello@quotemylead.com</a></div>' +
      '<div class="foot-cols">' +
      '<div><b>Product</b><a href="' + LIVE + '/#demo">Instant estimates</a><a href="' + LIVE + '/online-booking.html">Online booking</a><a href="' + LIVE + '/branded-estimates.html">Estimates, contracts &amp; invoices</a><a href="' + LIVE + '/#product">Product tour</a><a href="' + LIVE + '/#pricing">Pricing</a></div>' +
      '<div><b>Growth services</b><a href="' + LIVE + '/#plan-partner">Google &amp; Meta ads</a><a href="' + LIVE + '/#plan-partner">Local SEO</a><a href="' + LIVE + '/#plan-partner">Websites &amp; landing pages</a><a href="' + LIVE + '/#plan-partner">Google Business Profile</a></div>' +
      '<div><b>Learn</b><a href="index.html">Blog</a><a href="' + LIVE + '/#how">How it works</a><a href="' + LIVE + '/#faq">FAQ</a></div>' +
      '<div><b>Company</b><a href="' + LIVE + '/#pricing">Set up your plan</a><a href="' + LIVE + '/sitemap.html">Sitemap</a><a href="mailto:hello@quotemylead.com">Contact</a></div>' +
      '<div><b>Connect with us</b><button type="button" data-open="demo">Book a demo</button>' +
      '<a href="sms:+15550100170">Text us <span class="tnum">(555) 010-0170</span></a><small>Placeholder number</small>' +
      '<button type="button" class="copynum">Copy number</button>' +
      '<a href="mailto:hello@quotemylead.com">Email</a><a href="' + LIVE + '/">Visit the product</a></div>' +
      '</div></div>' +
      '<p class="foot-nl"><a href="#updates" class="text-link" style="color:inherit;border-color:rgba(246,244,236,.3)" data-nl>Tips for HVAC shops, about once a month →</a></p>' +
      '<div class="wordmark">' + STAR + '<img src="assets/quotemylead-wordmark-white.svg" alt="QuoteMyLead"></div>' +
      '<div class="foot-legal"><p>© 2026 QuoteMyLead · Made for shops that pick up the phone.</p><nav aria-label="Legal">' +
      '<a href="' + LIVE + '/privacy.html">Privacy</a><a href="' + LIVE + '/accessibility.html">Accessibility</a><a href="' + LIVE + '/terms.html">Terms of Service</a><a href="' + LIVE + '/security.html">Security</a><button type="button" data-ck-prefs>Cookie Preferences</button></nav></div></div>';
    var cn = $('.copynum', f);
    cn.addEventListener('click', function () { copyText('(555) 010-0170', cn, 'Number copied.'); });
    $('[data-nl]', f).addEventListener('click', function (e) { if ($('#updates') || $('#e2')) { e.preventDefault(); openModule('subscribe'); } else { e.preventDefault(); location.href = 'index.html#updates'; } });
  }

  /* ---------- Copy / share ---------- */
  function copyText(text, btn, okMsg) {
    var done = function () { status(btn, okMsg || 'Link copied.'); };
    var fail = function () {
      var st = status(btn, 'Couldn’t copy. Select the link and copy it.', true);
      var inp = h('<input class="inp" readonly aria-label="Link" style="margin-top:8px;height:40px;font-size:14px">'); inp.value = text; st.after(inp); inp.focus(); inp.select();
    };
    try { if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fail); else fail(); } catch (e) { fail(); }
  }
  function status(btn, msg, keep) {
    var host = btn.closest('.linkrow') || btn.parentNode;
    var old = host.parentNode.querySelector('.cp-st'); if (old) { if (old.nextElementSibling && old.nextElementSibling.readOnly) old.nextElementSibling.remove(); old.remove(); }
    var st = h('<p class="cp-st hint" role="status"></p>'); st.textContent = msg; host.after(st);
    if (!keep) setTimeout(function () { if (st.parentNode) st.remove(); }, D.TIMING.toast);
    return st;
  }
  /* Share dock: one copy pill that shows the link it copies, then round buttons for the places owners actually pass things on. */
  var SI = {
    link: '<svg viewBox="0 0 20 20" class="st"><path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.8-2.8a3 3 0 0 0-4.2-4.2l-1 1"/><path d="M11.5 8.5a3 3 0 0 0-4.2 0l-2.8 2.8a3 3 0 0 0 4.2 4.2l1-1"/></svg>',
    ok: '<svg viewBox="0 0 20 20" class="st"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>',
    linkedin: '<svg viewBox="0 0 20 20"><circle cx="5" cy="5" r="1.7"/><rect x="3.5" y="8" width="3" height="9" rx=".4"/><path d="M8.8 8h2.8v1.3c.5-.9 1.6-1.6 3-1.6 2.6 0 3.4 1.7 3.4 4.1V17h-2.9v-4.6c0-1.1-.3-2-1.5-2s-1.9.9-1.9 2V17H8.8z"/></svg>',
    facebook: '<svg viewBox="0 0 20 20"><path d="M11.3 18v-6.4h2.2l.3-2.6h-2.5V7.4c0-.7.2-1.3 1.3-1.3h1.3V3.8c-.2 0-1-.1-1.9-.1-1.9 0-3.3 1.2-3.3 3.4V9H6.5v2.6h2.2V18z"/></svg>',
    x: '<svg viewBox="0 0 20 20"><path d="M3.5 3.5h4l3.2 4.4 3.8-4.4h1.9l-4.8 5.6 5.4 7.4h-4l-3.4-4.7-4.1 4.7H3.6l5.1-5.9z"/></svg>',
    email: '<svg viewBox="0 0 20 20" class="st"><rect x="3" y="5" width="14" height="10" rx="1.5"/><path d="M3.5 6l6.5 5 6.5-5"/></svg>',
    text: '<svg viewBox="0 0 20 20" class="st"><path d="M4 5.5h12a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H9l-3.5 3v-3H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1z"/></svg>',
    more: '<svg viewBox="0 0 20 20" class="st"><path d="M10 3v9M6.5 6.5L10 3l3.5 3.5"/><path d="M5 10v6h10v-6"/></svg>'
  };
  function shareRow(url, title, opts) {
    opts = opts || {};
    var short = url.replace(/^https?:\/\//, '').replace(/[?#].*$/, '');

    var e = encodeURIComponent, out = 'target="_blank" rel="noopener noreferrer"';
    var row = h('<div class="sdock">' + (opts.label ? '<p class="sd-lbl">' + opts.label + '</p>' : '') + '<div class="sd-row">' +
      '<button type="button" class="sd-copy" data-m="copy" aria-label="Copy link: ' + esc(url) + '"><span class="sd-i">' + SI.link + '</span><span class="sd-url">' + esc(short) + '</span><span class="sd-cta">Copy</span></button>' +
      '<span class="sd-sep" aria-hidden="true"></span>' +
      '<a class="sd-ic" data-m="linkedin" ' + out + ' href="https://www.linkedin.com/sharing/share-offsite/?url=' + e(url) + '" aria-label="Share on LinkedIn" title="LinkedIn">' + SI.linkedin + '</a>' +
      '<a class="sd-ic" data-m="facebook" ' + out + ' href="https://www.facebook.com/sharer/sharer.php?u=' + e(url) + '" aria-label="Share on Facebook" title="Facebook">' + SI.facebook + '</a>' +
      '<a class="sd-ic" data-m="x" ' + out + ' href="https://x.com/intent/post?url=' + e(url) + '&text=' + e(title) + '" aria-label="Share on X" title="X">' + SI.x + '</a>' +
      '<a class="sd-ic" data-m="email" href="mailto:?subject=' + e(title) + '&body=' + e(url) + '" aria-label="Send by email" title="Email">' + SI.email + '</a>' +
      '<a class="sd-ic" data-m="text" href="sms:?&body=' + e(title + ' ' + url) + '" aria-label="Send by text message" title="Text">' + SI.text + '</a>' +
      (navigator.share ? '<button type="button" class="sd-ic" data-m="native" aria-label="More ways to share" title="More">' + SI.more + '</button>' : '') +
      '</div><p class="sd-st" role="status"></p></div>');
    var st = $('.sd-st', row), copyBtn = $('.sd-copy', row), t = 0;
    row.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-m]'); if (!b) return;
      track('share_click', { method: b.dataset.m });
      if (b.dataset.m === 'native') { ev.preventDefault(); navigator.share({ title: title, url: url }).catch(function () {}); return; }
      if (b.dataset.m !== 'copy') return;
      var ok = function () {
        copyBtn.classList.add('ok'); $('.sd-i', copyBtn).innerHTML = SI.ok; $('.sd-cta', copyBtn).textContent = 'Copied'; st.textContent = 'Link copied.';
        clearTimeout(t); t = setTimeout(function () { copyBtn.classList.remove('ok'); $('.sd-i', copyBtn).innerHTML = SI.link; $('.sd-cta', copyBtn).textContent = 'Copy'; st.textContent = ''; }, 2000);
      };
      var bad = function () { st.innerHTML = 'Couldn’t copy. Select the link: <input class="inp" readonly aria-label="Link" value="' + esc(url) + '">'; var i = $('input', st); i.focus(); i.select(); };
      try { if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(ok, bad); else bad(); } catch (x) { bad(); }
    });
    return row;
  }

  /* Product nudge v2: the poster language (forest, hot→cool lines converging on one lime dot).
     Three steps the homeowner takes meet in one booked visit on the contractor's own calendar. */
  function nudge(placement) {
    /* Converge field (poster "converge"): a grid of ticks, each turning to face one lime point, the booked visit.
       Near ticks are lime pins, far ones fade to grey. Each tick starts a quarter turn off and swings into place on view. */
    var W = 720, H = 220, cx = 540, cy = 110, g = 30, ticks = '';
    for (var y = 15; y < H; y += g) for (var x = 15; x < W; x += g) {
      var dx = cx - x, dy = cy - y, d = Math.sqrt(dx * dx + dy * dy); if (d < 16) continue;
      var ang = Math.atan2(dy, dx) * 180 / Math.PI, near = d < 96, op = near ? 1 : Math.max(0.08, 0.5 - d / 900);
      ticks += '<g transform="translate(' + x + ' ' + y + ')"><g class="tk' + (near ? ' nr' : '') + '" style="--a:' + ang.toFixed(1) + 'deg;--d:' + Math.round(d * 2) + 'ms;opacity:' + op.toFixed(2) + '">' +
        '<line x1="-6" y1="0" x2="6" y2="0"/>' + (near ? '<circle cx="6.5" cy="0" r="2"/>' : '') + '</g></g>';
    }
    var svg = '<svg class="ng2-art" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">' + ticks +
      '<circle class="ng2-ring" cx="' + cx + '" cy="' + cy + '" r="12"/><circle class="ng2-dot" cx="' + cx + '" cy="' + cy + '" r="6"/></svg>';
    var el = h('<aside class="ng2" data-placement="' + placement + '" aria-labelledby="ng' + placement + '">' +
      '<div class="ng2-copy"><p class="ng2-k">QuoteMyLead · here for your business</p>' +
      '<p class="ng2-h" id="ng' + placement + '">Price shown. Visit booked. <em>On your schedule.</em></p>' +
      '<p class="ng2-s">Homeowners get an instant range on your site and pick a visit window from your calendar. No phone tag, no chasing.</p>' +
      '<div class="ng2-a"><a class="ng2-btn" href="' + LIVE + '/#demo">See the HVAC demo<span aria-hidden="true">' + ARROW + '</span></a><a class="ng2-link" href="' + LIVE + '/#how">How it works</a></div></div>' +
      svg + '</aside>');
    el.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a) track('cta_click', { cta: a.textContent.trim(), placement: 'nudge_' + placement }); });
    if (reduce.matches || !('IntersectionObserver' in window)) el.classList.add('in');
    else new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { el.classList.add('in'); o.disconnect(); } }, { threshold: 0.4 }).observe(el);
    return el;
  }

  /* ---------- Cookie bar (R11, 03 §4.15) ---------- */
  var ck, ckd;
  function cookieBar() {
    ckd = h('<dialog class="ckd" aria-labelledby="ckT"><form method="dialog">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:16px"><h2 id="ckT">Cookie Preferences</h2><button type="button" class="icon-btn" data-ck="close" aria-label="Close"><svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15"/></svg></button></div>' +
      '<p class="hint" style="margin:8px 0 16px">Choose what this site may store in your browser. You can change this any time from the footer.</p>' +
      '<div class="crow"><div><b id="ckNecL">Necessary</b><p>Remembers your color theme and this choice. The site needs these to work.</p></div><div style="text-align:right"><input type="checkbox" checked disabled aria-labelledby="ckNecL"><small class="hint">Always on</small></div></div>' +
      '<div class="crow"><div><b id="ckAnaL">Analytics</b><p>Counts visits to each page on our own server, so we can see which pages are useful. No cookies and no ID that could recognize you.</p><p class="ph-tag" style="margin-top:6px">Reword before events ship</p></div><input type="checkbox" id="ckAna" aria-labelledby="ckAnaL"></div>' +
      '<div class="crow"><div><b id="ckMktL">Marketing</b><p>Would measure our ads on other sites. Not in use today.</p></div><input type="checkbox" id="ckMkt" aria-labelledby="ckMktL"></div>' +
      '<div class="foot-acts"><button type="button" class="ghost" data-ck="none">Only necessary</button><button type="button" class="ghost" data-ck="save">Save choices</button></div></form></dialog>');
    document.body.appendChild(ckd);
    ck = h('<section class="ck" aria-label="Cookie notice"><p><b>Cookies, kept simple.</b> We only store what this site needs, like your color theme. If we ever add analytics or marketing cookies, they stay off until you say yes. <a href="' + LIVE + '/privacy.html">Privacy Policy</a></p>' +
      '<div class="acts"><button type="button" class="ghost" data-ck="all">Accept all</button><button type="button" class="ghost" data-ck="none">Only necessary</button><button type="button" class="textbtn" data-ck="prefs">Preferences</button></div></section>');
    var skip = $('.skip'); skip.after(ck);
    ck.hidden = consent.get().set;
    Q.cookieOpen = function () { return !ck.hidden; };
    var opener = null;
    function close(saved) {
      if (ckd.open) ckd.close();
      if (saved) { ck.hidden = true; emit('consent'); var m = $('main'); m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); }
    }
    function act(e) {
      var b = e.target.closest('[data-ck]'); if (!b) return;
      var k = b.dataset.ck;
      if (k === 'all') { consent.write(true, true); close(true); }
      else if (k === 'none') { consent.write(false, false); close(true); }
      else if (k === 'save') { consent.write($('#ckAna').checked, $('#ckMkt').checked); close(true); }
      else if (k === 'prefs') openPrefs(b);
      else if (k === 'close') { ckd.close(); }
    }
    function openPrefs(from) { opener = from; var c = consent.get(); $('#ckAna').checked = c.analytics; $('#ckMkt').checked = c.marketing; ckd.showModal(); }
    ck.addEventListener('click', act); ckd.addEventListener('click', act);
    ckd.addEventListener('close', function () { if (opener && document.contains(opener) && !opener.closest('[hidden]')) opener.focus(); });
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-ck-prefs]'); if (b) openPrefs(b); });
  }

  /* ================= Modules ================= */
  var SLEEP = D.TIMING.submit;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function digits(s) { return String(s).replace(/\D/g, ''); }
  function fmtUS(d) { return '+1 (' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6); }
  function busy(btn, label) {
    var lab = $('.fancy-label', btn) || btn; var old = lab.textContent;
    lab.textContent = label; btn.disabled = true; btn.setAttribute('aria-busy', 'true');
    return function () { lab.textContent = old; btn.disabled = false; btn.removeAttribute('aria-busy'); };
  }
  function setErr(input, errEl, msg) {
    if (msg) { errEl.textContent = msg; errEl.hidden = false; if (input) input.setAttribute('aria-invalid', 'true'); }
    else { errEl.textContent = ''; errEl.hidden = true; if (input) input.removeAttribute('aria-invalid'); }
  }
  function nextStep(placement) {
    var r = Q.role, first = D.POSTS[0];
    var html = '<div class="linkrow" style="margin-top:16px"><span>Next:</span><a class="textbtn" href="article.html?p=' + first.slug + '">Read the latest</a>';
    if (document.body.dataset.page === 'article') html += '<a class="textbtn" href="index.html">Back to the journal</a>';
    if (r === 'owner') html += '<a class="textbtn" href="' + LIVE + '/#pricing">Put it on my site</a>';
    if (r === 'office' && SS.get('qml-guide') !== '1') html += '<button type="button" class="textbtn" data-open="guide">Get the guide</button>';
    if (r === 'not_hvac') html += '<a class="textbtn" href="index.html#updates">Tell us your trade</a>';
    return html + '</div>';
  }

  /* ---- R1: channel-toggle capture ---- */
  function captureModule(placement) {
    var id = nid('cap');
    var el = h('<div class="cap">' +
      '<form novalidate>' +
      '<fieldset><legend class="lbl-t">Send it by</legend><div class="segctl">' +
      '<label><input type="radio" name="' + id + 'ch" value="email" checked><span>Email</span></label>' +
      '<label><input type="radio" name="' + id + 'ch" value="sms"><span>SMS</span></label>' +
      '<label><input type="radio" name="' + id + 'ch" value="whatsapp"><span>WhatsApp<small>Design only</small></span></label></div></fieldset>' +
      '<p class="hint get" aria-live="polite">Tips for HVAC shops, about once a month</p>' +
      '<div class="field-row c-email"><label class="lbl-t" for="' + id + 'e">Email</label><input class="inp" id="' + id + 'e" type="email" autocomplete="email" placeholder="you@yourshop.com" aria-describedby="' + id + 'ee"><span class="err" id="' + id + 'ee" hidden></span></div>' +
      '<div class="field-row c-sms" hidden><label class="lbl-t" for="' + id + 's">Mobile number</label><div class="prefix"><span aria-hidden="true">+1</span><input class="inp" id="' + id + 's" type="tel" autocomplete="tel-national" inputmode="tel" placeholder="(555) 010-0142" aria-describedby="' + id + 'sh ' + id + 'se"></div><span class="hint" id="' + id + 'sh">US and Canada numbers</span><span class="err" id="' + id + 'se" hidden></span></div>' +
      '<div class="field-row c-wa" hidden><label class="lbl-t" for="' + id + 'w">Mobile number</label><div class="prefix"><select class="inp" aria-label="Country code"><option>+1 US</option><option>+44 UK</option><option>+61 AU</option><option>+92 PK</option><option>+52 MX</option></select><input class="inp" id="' + id + 'w" type="tel" autocomplete="tel" inputmode="tel" aria-describedby="' + id + 'wh ' + id + 'we"></div><span class="hint" id="' + id + 'wh">Design only: the country list is a sample.</span><span class="err" id="' + id + 'we" hidden></span></div>' +
      '<div class="field-row freq"><p class="hint" style="margin:0"><span class="fq-now">About once a month</span> · <button type="button" class="textbtn fq-ch">Change</button></p>' +
      '<fieldset class="fq-set" hidden><legend class="lbl-t">How often</legend><div class="opts">' +
      '<label class="opt"><input type="radio" name="' + id + 'fq" value="month" checked><span>About once a month</span></label>' +
      '<label class="opt"><input type="radio" name="' + id + 'fq" value="big"><span>Only the big ones</span></label></div></fieldset></div>' +
      '<div class="field-row consent" hidden><label class="check"><input type="checkbox" id="' + id + 'c" aria-describedby="' + id + 'ce"><span class="ph ctext"></span></label><span class="err" id="' + id + 'ce" hidden></span></div>' +
      '<input class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" name="hp">' +
      '<div class="actions">' + fancy('Subscribe', 'sm', 'type="submit"') + '</div>' +
      '<div class="form-err" role="alert"></div>' +
      '<p class="fine c-fine">One email when there’s news. No spam, and you can ask us to delete your details any time. Unsubscribe from any email. <a href="' + LIVE + '/privacy.html">Privacy policy</a></p>' +
      '</form><div class="done" hidden></div><div class="done-line" hidden>You’re on the list. <button type="button" class="textbtn">Change how often</button></div></div>');
    var form = $('form', el), done = $('.done', el), dl = $('.done-line', el);
    var ch = 'email', mine = false;
    var GET = { email: 'Tips for HVAC shops, about once a month', sms: 'Short tips by text, about once a month. Reply STOP to leave.', whatsapp: 'Design only: WhatsApp isn’t part of QuoteMyLead.' };
    var CONS = { sms: 'Text me QuoteMyLead tips at this number, about once a month. Msg & data rates may apply. Reply STOP to leave, HELP for help. Consent isn’t a condition of any purchase.', whatsapp: 'Design only. Message me on WhatsApp. Reply STOP to leave.' };
    var inputs = { email: $('#' + id + 'e', el), sms: $('#' + id + 's', el), whatsapp: $('#' + id + 'w', el) };
    var errs = { email: $('#' + id + 'ee', el), sms: $('#' + id + 'se', el), whatsapp: $('#' + id + 'we', el) };
    var cbox = $('#' + id + 'c', el), cerr = $('#' + id + 'ce', el), ferr = $('.form-err', el);
    function clearErrs() { Object.keys(errs).forEach(function (k) { setErr(inputs[k], errs[k], ''); }); setErr(cbox, cerr, ''); ferr.textContent = ''; }
    function setCh(v) {
      ch = v; clearErrs();
      $('.c-email', el).hidden = v !== 'email'; $('.c-sms', el).hidden = v !== 'sms'; $('.c-wa', el).hidden = v !== 'whatsapp';
      $('.get', el).textContent = GET[v];
      $('.consent', el).hidden = v === 'email'; cbox.checked = false; $('.ctext', el).textContent = CONS[v] || '';
      $('.c-fine', el).hidden = v !== 'email';
      track('capture_channel_select', { channel: v, placement: placement });
    }
    $$('input[name="' + id + 'ch"]', el).forEach(function (r) { r.addEventListener('change', function () { setCh(r.value); }); });
    $('.fq-ch', el).addEventListener('click', function () { $('.fq-set', el).hidden = false; $('.fq-ch', el).parentNode.hidden = true; $('input[name="' + id + 'fq"]:checked', el).focus(); });
    $$('input[name="' + id + 'fq"]', el).forEach(function (r) { r.addEventListener('change', function () { $('.fq-now', el).textContent = r.value === 'big' ? 'Only the big ones' : 'About once a month'; }); });
    function validate(show) {
      var v = inputs[ch].value.trim(), msg = '';
      if (ch === 'email') { if (!EMAIL_RE.test(v)) msg = 'Enter an email like you@yourshop.com.'; }
      else if (ch === 'sms') { var d = digits(v); if (d.length === 11 && d[0] === '1') d = d.slice(1); if (d.length !== 10) msg = 'Enter a 10-digit phone number.'; }
      else { var w = digits(v); if (w.length < 8 || w.length > 15) msg = 'Enter the full number, area code included.'; }
      var cm = '';
      if (ch !== 'email' && !cbox.checked) cm = ch === 'sms' ? 'Tick the box so we can text you. No box, no texts.' : 'Tick the box first. No box, no messages.';
      if (show) { setErr(inputs[ch], errs[ch], msg); setErr(cbox, cerr, cm); }
      return { msg: msg, cm: cm };
    }
    Object.keys(inputs).forEach(function (k) { inputs[k].addEventListener('input', function () { if (inputs[k].getAttribute('aria-invalid')) { var r = validate(false); setErr(inputs[k], errs[k], r.msg); } }); });
    cbox.addEventListener('change', function () { if (cbox.checked) setErr(cbox, cerr, ''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('button[type="submit"]', form); if (btn.disabled) return;
      ferr.textContent = '';
      var r = validate(true);
      if (r.msg || r.cm) { (r.msg ? inputs[ch] : cbox).focus(); track('capture_error', { channel: ch, error_type: r.msg ? 'format' : 'consent' }); return; }
      var freq = $('input[name="' + id + 'fq"]:checked', el).value;
      if ($('.hp', el).value) { success('confirmed', inputs[ch].value.trim(), freq); return; }
      track('capture_submit', { channel: ch, frequency: freq, placement: placement });
      var undo = busy(btn, 'Sending…');
      var v = inputs[ch].value.trim().toLowerCase(), d = digits(v);
      setTimeout(function () {
        undo();
        if (/^error@/.test(v) || (ch !== 'email' && /0000$/.test(d))) { ferr.innerHTML = '<span class="err">We couldn’t reach our server. Try again, or email hello@quotemylead.com.</span>'; track('capture_error', { channel: ch, error_type: 'server' }); return; }
        if (/^busy@/.test(v)) { ferr.innerHTML = '<span class="err">Too many tries from this connection. Please email hello@quotemylead.com.</span>'; track('capture_error', { channel: ch, error_type: 'rate_limit' }); return; }
        if (/^already@/.test(v) || (ch !== 'email' && /1111$/.test(d))) { success('already', inputs[ch].value.trim(), freq); return; }
        success(ch === 'whatsapp' ? 'wa' : 'pending', inputs[ch].value.trim(), freq);
      }, SLEEP);
    });
    function show(html) {
      form.hidden = true; done.hidden = false; done.innerHTML = html;
      var hd = $('.done-h', done); hd.setAttribute('tabindex', '-1'); hd.focus();
    }
    function success(kind, value, freq) {
      var first = freq === 'big' ? 'when there’s a big one' : 'about once a month';
      var demo = '<p class="demo-line">Demo · nothing was sent</p>';
      if (kind === 'already') {
        show('<div role="status"><p class="done-h">You’re already subscribed. Thanks!</p><p><button type="button" class="textbtn" data-act="freq">Change how often</button></p>' + demo + '</div>');
        track('capture_success', { channel: ch, status: 'already', placement: placement });
      } else if (kind === 'wa') {
        show('<div role="status"><p class="done-h">Design only: WhatsApp isn’t part of QuoteMyLead, so nothing was sent.</p><p><button type="button" class="textbtn" data-act="back">Pick email or SMS instead</button></p></div>');
        return;
      } else if (ch === 'email') {
        show('<div role="status"><p class="done-h">Check your inbox.</p><p>We sent a confirm link to <b>' + esc(value) + '</b>. Click it and you’re in. Nothing arrives until you do.</p>' +
          '<div class="actions"><button type="button" class="ghost" data-act="confirm">Open the confirm email (demo)</button><button type="button" class="textbtn" data-act="back">Wrong address? Change it</button></div>' + demo + '</div>');
        track('capture_success', { channel: 'email', status: 'pending', placement: placement });
      } else {
        var d = digits(value); if (d.length === 11) d = d.slice(1);
        show('<div role="status"><p class="done-h">Check your phone.</p><p>We texted <span class="tnum">' + fmtUS(d) + '</span>. Reply YES to confirm. Reply STOP to leave, any time.</p>' +
          '<div class="sms-bubble">QuoteMyLead: Reply YES for HVAC tips about once a month. Reply STOP to leave.<small>Simulated text</small></div>' +
          '<div class="actions"><button type="button" class="textbtn" data-act="back">Wrong number? Change it</button></div>' + demo + '</div>');
        track('capture_success', { channel: 'sms', status: 'pending', placement: placement });
      }
      mine = true; if (!Q.isolate) SS.set('qml-captured', '1'); emit('captured');
      done.dataset.first = first;
    }
    done.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var a = b.dataset.act;
      if (a === 'back' || a === 'freq') { done.hidden = true; form.hidden = false; if (a === 'freq') { $('.fq-ch', el).click(); } else inputs[ch].focus(); }
      if (a === 'confirm') { show('<div role="status"><p class="done-h">Subscribed. Thanks!</p><p>The first one lands ' + (done.dataset.first || 'about once a month') + '.</p>' + nextStep(placement) + '<p class="demo-line">Demo · nothing was sent</p></div>'); track('capture_success', { channel: 'email', status: 'confirmed', placement: placement }); }
    });
    function sync() { var other = captured() && !mine; dl.hidden = !other; if (other) { form.hidden = true; done.hidden = true; } }
    $('button', dl).addEventListener('click', function () { mine = true; dl.hidden = true; form.hidden = false; $('.fq-ch', el).click(); });
    on('captured', sync); sync();
    return { el: el, focus: function () { if (!form.hidden) $('input[name="' + id + 'ch"]:checked', el).focus(); else (dl.hidden ? $('.done-h', done) : $('button', dl)).focus(); } };
  }

  /* ---- R1b: Get the guide (email only) ---- */
  function guideModule(placement, kind) {
    var id = nid('gd');
    var asset = kind === 'checklist' ? 'the lead leak checklist' : '5 quiet lead leaks';
    var el = h('<div class="cap"><form novalidate>' +
      '<div class="field-row"><label class="lbl-t" for="' + id + 'e">Work email</label><input class="inp" id="' + id + 'e" type="email" autocomplete="email" placeholder="you@yourshop.com" aria-describedby="' + id + 'ee"><span class="err" id="' + id + 'ee" hidden></span></div>' +
      '<label class="check"><input type="checkbox"><span>Also email me about early access</span></label>' +
      '<input class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="actions">' + fancy('Get the guide', 'sm', 'type="submit"') + '</div><div class="form-err" role="alert"></div>' +
      '<p class="fine">We’ll email it to you. Unsubscribe any time. <a href="' + LIVE + '/privacy.html">Privacy policy</a></p>' +
      '</form><div class="done" hidden></div><div class="done-line" hidden>You’re on the list. The guide link is in your inbox.</div></div>');
    var form = $('form', el), done = $('.done', el), inp = $('#' + id + 'e', el), err = $('#' + id + 'ee', el), ferr = $('.form-err', el), mine = false;
    inp.addEventListener('input', function () { if (inp.getAttribute('aria-invalid') && EMAIL_RE.test(inp.value.trim())) setErr(inp, err, ''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var btn = $('button[type="submit"]', form); if (btn.disabled) return; ferr.textContent = '';
      var v = inp.value.trim();
      if (!EMAIL_RE.test(v)) { setErr(inp, err, 'Enter an email like you@yourshop.com.'); inp.focus(); track('capture_error', { channel: 'email', error_type: 'format' }); return; }
      setErr(inp, err, '');
      if ($('.hp', el).value) return fin('<p class="done-h">Here it is: download ' + asset + ' (PDF).</p>');
      track('capture_submit', { channel: 'email', frequency: 'guide', placement: placement });
      var undo = busy(btn, 'Sending…'), lv = v.toLowerCase();
      setTimeout(function () {
        undo();
        if (/^error@/.test(lv)) { ferr.innerHTML = '<span class="err">We couldn’t reach our server. Try again, or email hello@quotemylead.com.</span>'; return; }
        if (/^busy@/.test(lv)) { ferr.innerHTML = '<span class="err">Too many tries from this connection. Please email hello@quotemylead.com.</span>'; return; }
        if (/^unavailable@/.test(lv)) return fin('<p class="done-h">Thanks. The guide isn’t available right now; we’ll email it when it is.</p>');
        if (/^already@/.test(lv)) return fin('<p class="done-h">You’ve already got it. Here’s the link again.</p><p><a href="#" class="text-link" aria-disabled="true" data-inert>Download ' + asset + ' (PDF)</a></p>', 'already');
        fin('<p class="done-h">Here it is: <a href="#" class="text-link" aria-disabled="true" data-inert>download ' + asset + ' (PDF)</a>.</p><p>The link works for 24 hours.</p>');
      }, SLEEP);
    });
    function fin(html, st) {
      form.hidden = true; done.hidden = false;
      done.innerHTML = '<div role="status">' + html + nextStep(placement) + '<p class="demo-line">Demo · nothing was sent</p></div>';
      var hd = $('.done-h', done); hd.setAttribute('tabindex', '-1'); hd.focus();
      mine = true; if (!Q.isolate) SS.set('qml-captured', '1'); if (!Q.isolate) SS.set('qml-guide', '1'); emit('captured');
      track('capture_success', { channel: 'email', status: st || 'confirmed', placement: placement });
    }
    done.addEventListener('click', function (e) { if (e.target.closest('[data-inert]')) e.preventDefault(); });
    function sync() { var other = captured() && !mine; $('.done-line', el).hidden = !other; if (other) { form.hidden = true; done.hidden = true; } }
    on('captured', sync); sync();
    return { el: el, focus: function () { if (!form.hidden) inp.focus(); } };
  }

  /* ---- R3: Book a demo (20-minute call) ---- */
  var TZS = [['America/New_York', 'Eastern Time', 'New York'], ['America/Chicago', 'Central Time', 'Chicago'], ['America/Denver', 'Mountain Time', 'Denver'], ['America/Phoenix', 'Mountain Time', 'Phoenix'], ['America/Los_Angeles', 'Pacific Time', 'Los Angeles'], ['America/Anchorage', 'Alaska Time', 'Anchorage'], ['Pacific/Honolulu', 'Hawaii Time', 'Honolulu']];
  function tzLabel(zone) {
    for (var i = 0; i < TZS.length; i++) if (TZS[i][0] === zone) return TZS[i][1] + ' · ' + TZS[i][2];
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'long' }).formatToParts(new Date()).filter(function (x) { return x.type === 'timeZoneName'; })[0].value;
      return p.replace(/ (Standard|Daylight)/, '') + ' · ' + zone.split('/').pop().replace(/_/g, ' ');
    } catch (e) { return 'Eastern Time'; }
  }
  function nextSlots() {
    var out = [], d = new Date(), times = [[10, 0], [11, 30], [14, 0]];
    for (var k = 0; k < 14 && out.length < 3; k++) {
      var day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + k);
      if (day.getDay() === 0 || day.getDay() === 6) continue;
      times.forEach(function (t) { var s = new Date(day); s.setHours(t[0], t[1], 0, 0); if (s > d && out.length < 3) out.push(s); });
    }
    return out;
  }
  function slotText(s) {
    return s.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + s.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  function callModule(placement, opts) {
    opts = opts || {};
    var id = nid('call');
    var zone = 'America/New_York'; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || zone; } catch (e) {}
    var slots = params.get('slots') === 'none' || opts.noSlots ? [] : nextSlots();
    var known = TZS.some(function (t) { return t[0] === zone; });
    var opts = (known ? '' : '<option value="' + zone + '">' + esc(tzLabel(zone)) + '</option>') + TZS.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + ' · ' + t[2] + '</option>'; }).join('');
    var el = h('<div class="cap">' +
      (slots.length ? '' : '<p class="hint" role="status" style="font-size:15px">No open times this week. Email <a href="mailto:hello@quotemylead.com">hello@quotemylead.com</a> and we’ll find one.</p>') +
      '<form novalidate' + (slots.length ? '' : ' hidden') + '>' +
      '<fieldset><legend class="lbl-t">Pick a time</legend><div class="opts slots">' +
      slots.map(function (s, i) { return '<label class="opt"><input type="radio" name="' + id + 's" value="' + i + '" aria-describedby="' + id + 'se"><span>' + slotText(s) + '</span></label>'; }).join('') +
      '</div><span class="err" id="' + id + 'se" hidden></span>' +
      '<p class="tz"><span class="tz-t">Times in ' + esc(tzLabel(zone)) + '.</span> <button type="button" class="textbtn">Change</button><select class="tz-s" aria-label="Time zone" hidden>' + opts + '</select></p></fieldset>' +
      '<div class="field-row"><label class="lbl-t" for="' + id + 'n">Your name</label><input class="inp" id="' + id + 'n" autocomplete="name" aria-describedby="' + id + 'ne"><span class="err" id="' + id + 'ne" hidden></span></div>' +
      '<div class="two"><div class="field-row"><label class="lbl-t" for="' + id + 'e">Work email</label><input class="inp" id="' + id + 'e" type="email" autocomplete="email" placeholder="you@yourshop.com" aria-describedby="' + id + 'ee"><span class="err" id="' + id + 'ee" hidden></span></div>' +
      '<div class="field-row"><label class="lbl-t" for="' + id + 'm">Mobile <span style="font-weight:400;color:var(--ink-2)">optional</span></label><input class="inp" id="' + id + 'm" type="tel" autocomplete="tel-national" aria-describedby="' + id + 'me"><span class="err" id="' + id + 'me" hidden></span></div></div>' +
      '<div class="actions">' + fancy('Confirm my call', 'sm', 'type="submit"') + '</div><div class="form-err" role="alert"></div>' +
      '<p class="fine">Design only: no calendar is connected. <a href="' + LIVE + '/privacy.html">Privacy policy</a></p>' +
      '</form><div class="done" hidden></div></div>');
    var form = $('form', el), done = $('.done', el);
    var tzSel = $('.tz-s', el); tzSel.value = zone;
    $('.tz .textbtn', el).addEventListener('click', function () { tzSel.hidden = false; this.hidden = true; tzSel.focus(); });
    tzSel.addEventListener('change', function () { zone = tzSel.value; $('.tz-t', el).textContent = 'Times in ' + tzLabel(zone) + '.'; track('call_slot_select', { tz_changed: true }); });
    var n = $('#' + id + 'n', el), em = $('#' + id + 'e', el), mo = $('#' + id + 'm', el);
    var ne = $('#' + id + 'ne', el), ee = $('#' + id + 'ee', el), me = $('#' + id + 'me', el), se = $('#' + id + 'se', el);
    $$('input[name="' + id + 's"]', el).forEach(function (r) { r.addEventListener('change', function () { setErr(null, se, ''); track('call_slot_select', { slot_index: +r.value + 1, tz_changed: false }); }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var btn = $('button[type="submit"]', form); if (btn.disabled) return; $('.form-err', el).textContent = '';
      var pick = $('input[name="' + id + 's"]:checked', el), bad = [];
      setErr(null, se, pick ? '' : 'Pick a time for the call.'); if (!pick) bad.push($('input[name="' + id + 's"]:not(:disabled)', el));
      setErr(n, ne, n.value.trim() ? '' : 'Add your name.'); if (!n.value.trim()) bad.push(n);
      var ok = EMAIL_RE.test(em.value.trim()); setErr(em, ee, ok ? '' : 'Enter an email like you@yourshop.com.'); if (!ok) bad.push(em);
      var md = digits(mo.value); if (md.length === 11 && md[0] === '1') md = md.slice(1);
      var mok = !mo.value.trim() || md.length === 10; setErr(mo, me, mok ? '' : 'Enter a 10-digit US number, or leave it blank.'); if (!mok) bad.push(mo);
      if (bad.length) { bad[0].focus(); return; }
      var undo = busy(btn, 'Booking…'), lv = em.value.trim().toLowerCase();
      setTimeout(function () {
        undo();
        if (/^error@/.test(lv)) { $('.form-err', el).innerHTML = '<span class="err">Something went wrong on our side. Try again, or email hello@quotemylead.com.</span>'; return; }
        if (/^taken@/.test(lv) && !pick.disabled) {
          pick.disabled = true; pick.checked = false; var sp = pick.nextElementSibling; sp.textContent = sp.textContent + ' · Taken';
          setErr(null, se, 'That time was just taken. Please pick another.');
          var free = $('input[name="' + id + 's"]:not(:disabled)', el); if (free) free.focus(); return;
        }
        var s = slots[+pick.value], first = n.value.trim().split(/\s+/)[0];
        var html = '<div role="status"><p class="done-h">You’re booked, ' + esc(first) + '.</p><p class="tnum" style="color:var(--ink);font-size:17px;margin-top:12px">' + slotText(s) + '</p><p>' + esc(tzLabel(zone)) + ' · 20 minutes</p><p>We’ll email ' + esc(em.value.trim()) + ' with the call details.</p>' + nextStep(placement) + '<p class="demo-line">Design only · nothing was booked, saved or sent</p></div>';
        if (!Q.isolate) SS.set('qml-booked', html);
        form.hidden = true; done.hidden = false; done.innerHTML = html; var hd = $('.done-h', done); hd.setAttribute('tabindex', '-1'); hd.focus();
        track('call_booked', { slot_index: +pick.value + 1, has_mobile: !!mo.value.trim() });
        emit('booked');
      }, SLEEP);
    });
    function sync() { var b = !Q.isolate && SS.get('qml-booked'); if (b && form.hidden === false && done.hidden) { form.hidden = true; done.hidden = false; done.innerHTML = b; } }
    on('booked', sync); sync();
    return { el: el, focus: function () { var f = form.hidden ? $('.done-h', done) : $('input[type="radio"]', form); if (f) f.focus(); } };
  }

  /* ---- R4: Quote peek (the site's demo price model) ---- */
  var TYPES = {
    ac: { name: 'Central AC', base: [4200, 950], spec: ['14.3 SEER2 · single-stage', '16 SEER2 · two-stage', '18+ SEER2 · variable speed'] },
    hp: { name: 'Heat pump', base: [5200, 1150], spec: ['14.3 SEER2 · 7.5 HSPF2', '16 SEER2 · 8.1 HSPF2', '18+ SEER2 · 9+ HSPF2'] },
    furn: { name: 'Gas furnace', base: [3300, 700], spec: ['80% AFUE · single-stage', '96% AFUE · two-stage', '98% AFUE · modulating'] },
    combo: { name: 'AC + furnace', base: [7000, 1500], spec: ['14.3 SEER2 + 80% AFUE', '16 SEER2 + 96% AFUE', '18+ SEER2 + 98% AFUE'] }
  };
  var TIERS = [['Good', 1], ['Better', 1.22], ['Best', 1.5]];
  var tonsFor = function (sq) { return Math.min(5, Math.max(1.5, Math.round(sq / 550 * 2) / 2)); };
  var btuFor = function (sq) { return Math.min(120000, Math.max(40000, Math.round(sq * 40 / 10000) * 10000)); };
  var r50 = function (n) { return Math.round(n / 50) * 50; };
  var money = function (n) { return '$' + n.toLocaleString('en-US'); };
  function priceRange(type, sq, mult) { var t = TYPES[type], mid = (t.base[0] + t.base[1] * tonsFor(sq)) * mult; return money(r50(mid * 0.96)) + '–' + money(r50(mid * 1.04)); }
  Q.priceRange = priceRange;
  var SIZES = [['Under 1,400 sq ft', 1100], ['1,400–2,000', 1850], ['2,000–2,800', 2400], ['Over 2,800', 3200]];
  function peekModule(placement) {
    var id = nid('pk'), st = { size: null, sys: null, heat: null }, step = 1;
    var el = h('<div class="cap peek"><div class="pk-in"></div></div>'), host = $('.pk-in', el);
    function total() { return st.sys === 'cool' ? 2 : 3; }
    function prog(i) { var t = total(), b = ''; for (var k = 1; k <= t; k++) b += '<b class="' + (k <= i ? 'on' : '') + '"></b>'; return '<div class="prog"><span>' + i + ' of ' + t + '</span><i aria-hidden="true">' + b + '</i></div>'; }
    function group(legend, name, list, val) {
      return '<fieldset><legend tabindex="-1">' + legend + '</legend><div class="opts peek-g">' + list.map(function (o) { return '<label class="opt"><input type="radio" name="' + id + name + '" value="' + o[0] + '"' + (val === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div><span class="err" role="alert" hidden></span></fieldset>';
    }
    function hint() {
      if (!st.size) return '';
      var sq = SIZES[st.size][1], furn = st.sys === 'heat' && st.heat !== 'elec';
      return furn ? 'We’d size this around ' + btuFor(sq) / 1000 + 'k BTU.' : 'We’d size this around ' + tonsFor(sq) + ' tons.';
    }
    function type() { if (st.sys === 'cool') return 'ac'; var gas = st.heat !== 'elec'; if (st.sys === 'heat') return gas ? 'furn' : 'hp'; return gas ? 'combo' : 'hp'; }
    function render(focus) {
      var html = '';
      if (step === 1) html = prog(1) + group('Home size', 's', SIZES.map(function (s, i) { return [String(i), s[0]]; }), st.size) + '<p class="hint sz" aria-live="polite">' + hint() + '</p>';
      if (step === 2) html = prog(2) + group('System', 'y', [['cool', 'Cooling'], ['heat', 'Heating'], ['both', 'Both']], st.sys);
      if (step === 3) html = prog(3) + group('Heat source', 'h', [['gas', 'Gas'], ['elec', 'Electric'], ['ns', 'Not sure']], st.heat);
      if (step < 4) html += '<div class="actions">' + fancy('Next', 'sm', 'type="button" data-a="next"') + (step > 1 ? '<button type="button" class="ghost" data-a="back">Back</button>' : '') + '</div>';
      if (step === 4) {
        var t = type(), sq = SIZES[st.size][1];
        track('quote_peek_complete', { size_band: st.size, system: st.sys, heat_source: st.heat || 'n/a', placement: placement });
        html = '<div role="status"><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><p class="done-h" tabindex="-1">' + TYPES[t].name + ' · ' + SIZES[st.size][0] + (st.size === '0' || st.size === '3' ? '' : ' sq ft') + '</p><span class="samp">Sample prices</span></div>' +
          '<div class="tickets">' + TIERS.map(function (ti, i) { return '<div class="qt' + (i === 1 ? ' better' : '') + '"><b>' + ti[0] + '</b><span class="pr">' + priceRange(t, sq, ti[1]) + '</span><span class="sp">' + TYPES[t].spec[i] + '</span></div>'; }).join('') + '</div>' +
          (st.heat === 'ns' ? '<p class="hint" style="margin-top:12px">We assumed gas. The visit confirms it.</p>' : '') +
          '<p class="fine">Example prices for a demo shop, for illustration only, not market prices. The final quote depends on the equipment, your home, labor, location and an on-site assessment.</p>' +
          '<p class="fine" style="margin-top:4px">Assumes existing ductwork, standard electrical and the indoor unit in a basement.</p>' +
          '<div class="actions">' + fancyA('Put it on my site', LIVE + '/#pricing', 'sm') + '<button type="button" class="ghost" data-a="back">Back</button><button type="button" class="textbtn" data-a="over">Start over</button></div></div>';
      }
      host.innerHTML = html;
      if (focus) { var f = step === 4 ? $('.done-h', host) : $('legend', host); if (f) f.focus(); }
    }
    host.addEventListener('change', function (e) {
      var r = e.target; if (r.type !== 'radio') return;
      var err = $('.err', host); if (err) { err.hidden = true; err.textContent = ''; }
      if (step === 1) { st.size = r.value; $('.sz', host).textContent = hint(); }
      if (step === 2) st.sys = r.value;
      if (step === 3) st.heat = r.value;
    });
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.dataset.a;
      if (a === 'next') {
        var cur = step === 1 ? st.size : step === 2 ? st.sys : st.heat;
        if (cur === null) { var err = $('.err', host); err.hidden = false; err.textContent = 'Pick one to keep going.'; $('input', host).focus(); return; }
        step = step === 2 && st.sys === 'cool' ? 4 : step + 1; render(true);
      } else if (a === 'back') { step = step === 4 ? (st.sys === 'cool' ? 2 : 3) : step - 1; render(true); }
      else if (a === 'over') { st = { size: null, sys: null, heat: null }; step = 1; render(true); }
    });
    render(false);
    return { el: el, focus: function () { var f = $('legend', host) || $('.done-h', host); if (f) f.focus(); } };
  }

  /* ---- Referral ---- */
  function referModule() {
    var url = location.origin + location.pathname.replace(/[^/]*$/, '') + 'index.html';
    var el = h('<div class="cap"><p class="hint" style="margin-bottom:10px">Send the journal to an HVAC shop you know.</p></div>');
    el.appendChild(shareRow(url, 'QuoteMyLead Blog'));
    return { el: el, focus: function () { $('button', el).focus(); } };
  }

  /* ================= Next-step panel (03 §4.7) ================= */
  var MODS = {
    subscribe: { row: 'Subscribe', small: 'Tips for HVAC shops, about once a month', h: 'Get it by email or text.', sub: '', make: captureModule },
    demo: { row: 'Book a demo', small: 'A 20-minute call. We’ll email you the details.', h: 'Book a demo', sub: 'A 20-minute call. We’ll email you the details.', make: callModule },
    peek: { row: 'Try the quote peek', small: 'Three questions, sample prices.', h: 'Three questions, sample prices.', sub: 'What a homeowner sees on your site, with a demo shop’s prices.', make: peekModule },
    guide: { row: 'Get the guide', small: 'Five leaks, one short guide.', h: 'Five leaks, one short guide.', sub: 'Where HVAC leads slip away between the first visit and the first call, and how to keep them with the website, phone and team you already have.', make: guideModule },
    refer: { row: 'Know an HVAC contractor? Send this.', small: 'Copy link · Email · Text', h: 'Know an HVAC contractor? Send this.', sub: '', make: referModule }
  };
  var panels = [];
  function panel(host, configFor, placement) {
    var cache = {}, list = h('<div class="panel"></div>'), open = null, extra = null;
    host.appendChild(list);
    function mod(key) {
      if (cache[key]) return cache[key];
      var m = MODS[key], bid = nid('mb');
      var node = h('<div class="mod" data-key="' + key + '"><button type="button" class="mod-row" aria-expanded="false" aria-controls="' + bid + '"><span>' + m.row + '<small>' + m.small + '</small></span><span class="plus" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M6 1v10M1 6h10"/></svg></span></button>' +
        '<div class="mod-body" id="' + bid + '" hidden><h3 tabindex="-1">' + m.h + '</h3>' + (m.sub ? '<p class="sub">' + m.sub + '</p>' : '') + '</div></div>');
      var inst = m.make(placement);
      $('.mod-body', node).appendChild(inst.el);
      $('.mod-row', node).addEventListener('click', function () { setOpen(key, true); });
      cache[key] = { node: node, inst: inst };
      return cache[key];
    }
    function setOpen(key, focus) {
      open = key;
      Object.keys(cache).forEach(function (k) {
        var c = cache[k], o = k === key;
        c.node.classList.toggle('open', o); $('.mod-row', c.node).setAttribute('aria-expanded', String(o)); $('.mod-body', c.node).hidden = !o;
      });
      if (focus) $('.mod-body h3', cache[key].node).focus();
    }
    function render() {
      var cfg = configFor(Q.role), keys = [cfg.open].concat(cfg.rows);
      if (extra && keys.indexOf(extra) < 0) keys.push(extra);
      list.replaceChildren(); keys.forEach(function (k) { list.appendChild(mod(k).node); });
      setOpen(keys.indexOf(open) >= 0 && open !== cfg.open && !Q._roleChanged ? open : cfg.open, false);
    }
    on('role', function () { Q._roleChanged = true; open = null; render(); Q._roleChanged = false; });
    render();
    var api = { host: host, open: function (key, focusFirst) { if (!cache[key] || !list.contains(cache[key].node)) { extra = key; render(); } setOpen(key, false); host.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' }); setTimeout(function () { if (focusFirst) cache[key].inst.focus(); else $('.mod-body h3', cache[key].node).focus({ preventScroll: true }); }, reduce.matches ? 0 : 450); } };
    panels.push(api);
    return api;
  }
  function openModule(key, from) {
    track('cta_click', { cta: key, placement: from && from.closest('#nav') ? 'nav' : from && from.closest('.sticky') ? 'sticky' : 'page' });
    if (key === 'subscribe' && Q.flowOpen) { Q.flowOpen(); return; }
    var p = panels[0];
    if (p && p.host.hidden) p.host.hidden = false;
    if (!p) { location.href = 'index.html?open=' + key + '#updates'; return; }
    p.open(key, true);
  }

  /* ================= Reader card (R2, 03 §4.6) ================= */
  var CONF = { owner: 'Got it. Owners’ picks first.', office: 'Got it. Picks for the office first.', not_hvac: 'Got it. Same system, any trade: tell us yours.' };
  function readerCard(placement) {
    var id = nid('rd'), el = h('<div class="reader" data-placement="' + placement + '"></div>'), settle = null, editing = false, initial = Q.role;
    function commit(val) { clearTimeout(settle); if (!val) return; LS.set('qml-reader', val); track('reader_card_answer', { answer: val, placement: placement, is_change: !!initial }); initial = val; }
    function full() {
      el.innerHTML = '<fieldset><legend>Who’s reading?</legend><p class="hint">One tap. It changes what we show you first, nothing else.</p><div class="opts">' +
        [['owner', 'I own an HVAC business'], ['office', 'I work at an HVAC company'], ['not_hvac', 'I run another trade']].map(function (o) { return '<label class="opt"><input type="radio" name="' + id + '" value="' + o[0] + '"' + (Q.role === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') +
        '</div></fieldset><p class="conf" role="status">' + (Q.role && editing ? CONF[Q.role] : '') + '</p><div class="rf"></div>' +
        '<p class="skiprow"><button type="button" class="textbtn" data-r="skip">Skip</button></p>';
      refer();
      $$('input', el).forEach(function (r) { r.addEventListener('change', function () {
        editing = true; setRole(r.value, false); $('.conf', el).textContent = CONF[r.value]; refer();
        clearTimeout(settle); settle = setTimeout(function () { commit(r.value); }, D.TIMING.settle);
      }); });
    }
    function refer() {
      var rf = $('.rf', el); if (!rf) return; rf.replaceChildren();
      if (Q.role === 'not_hvac') rf.appendChild(h('<div class="refer"><p>Run another trade? <a class="text-link" href="index.html#updates">Tell us which one</a></p></div>'));
    }
    el.addEventListener('focusout', function (e) { if (!el.contains(e.relatedTarget) && Q.role && settle) commit(Q.role); });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-r]'); if (!b) return;
      if (b.dataset.r === 'skip') { SS.set('qml-reader-skip', '1'); track('reader_card_dismiss', { placement: placement }); el.innerHTML = '<p class="reader-compact">Who’s reading? <button type="button" class="textbtn" data-r="open">Answer in one tap</button></p>'; $('button', el).focus(); emit('reader-skip'); }
      if (b.dataset.r === 'open' || b.dataset.r === 'change') { editing = true; full(); var c = $('input:checked', el) || $('input', el); c.focus(); }
    });
    function compact() { el.innerHTML = '<p class="reader-compact">' + CONF[Q.role] + ' <button type="button" class="textbtn" data-r="change">Change</button></p>'; }
    if (Q.role) compact(); else if (SS.get('qml-reader-skip') === '1') el.innerHTML = '<p class="reader-compact">Who’s reading? <button type="button" class="textbtn" data-r="open">Answer in one tap</button></p>'; else full();
    on('role', function () { if (!el.contains(document.activeElement) && !editing) { if (Q.role) compact(); } });
    return el;
  }

  /* ---------- Boot shared parts ---------- */
  function boot() {
    live = h('<div class="sr" aria-live="polite" id="live"></div>'); document.body.appendChild(live);
    renderNav(); renderFooter(); cookieBar();
  }

  Q.u = { $: $, $$: $$, h: h, esc: esc, fancy: fancy, fancyA: fancyA, STAR: STAR, LS: LS, SS: SS, on: on, emit: emit, track: track, say: say, reduce: reduce, params: params,
    coverHTML: coverHTML, mountCovers: mountCovers, navOver: navOver, panel: panel, readerCard: readerCard, shareRow: shareRow, nudge: nudge, copyText: copyText, setRole: setRole, captured: captured,
    modules: { capture: captureModule, guide: guideModule, call: callModule, peek: peekModule, refer: referModule }, openModule: openModule, boot: boot };
})();
