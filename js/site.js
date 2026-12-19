/* QuoteMyLead site behaviour. No dependencies. Motion lives in CSS; this file only adds classes,
   computes demo prices and handles the forms. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- Theme (system / light / dark) ---------- */
  var THEMES = ['system', 'light', 'dark'];
  function applyTheme(t) {
    if (t === 'light' || t === 'dark') doc.setAttribute('data-theme', t); else doc.removeAttribute('data-theme');
    var n = $('#themeName'); if (n) n.textContent = t;
  }
  var params = new URLSearchParams(location.search);
  var theme = params.get('theme') || store.get('qml-theme') || 'system';
  applyTheme(theme);
  var tb = $('#themeBtn');
  if (tb) tb.addEventListener('click', function () {
    theme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
    applyTheme(theme); store.set('qml-theme', theme === 'system' ? null : theme);
  });

  var still = reduce || params.has('still'); /* ?still shows every final state (used for screenshots) */
  if (!still) doc.classList.add('js');

  /* ---------- Header + mobile menu ---------- */
  var hdr = $('#hdr'), burger = $('#burger');
  function onScroll() { if (hdr) hdr.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (burger) burger.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  $$('#mnav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  /* "Try the live demo" scrolls to the widget and focuses the first control */
  $$('a[href="#demo"]').forEach(function (a) {
    a.addEventListener('click', function () {
      setTimeout(function () { var f = $('#widget input[name="svc"]:checked'); if (f) f.focus({ preventScroll: true }); }, reduce ? 0 : 500);
    });
  });
  /* Plan and pricing buttons pre-fill the booking topic and show it on the form */
  function setTopic(topic) {
    var t = $('#c-topic'), show = $('#cTopicShow');
    if (t) t.value = topic;
    if (show) { show.textContent = 'You picked: ' + topic; show.hidden = false; }
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-topic]');
    if (a) setTopic(a.dataset.topic);
  });

  /* ---------- Growth selector: monthly visitors -> recommended plan ---------- */
  /* One rule decides the plan, from the visitor number only:
     0 -> Starter · 1 to 19,999 -> Growth · 20,000 and up -> Growth Partner. */
  var PARTNER_MIN = 20000;
  function planFor(v) { return v <= 0 ? 'starter' : v < PARTNER_MIN ? 'growth' : 'partner'; }
  var PLANS = {
    starter: { name: 'Starter', price: '$0 · 15-day free trial', msg: 'Get your HVAC growth journey started.',
      cta: 'Start your free 15-day trial', href: 'billing.html?plan=starter', topic: '' },
    growth: { name: 'Growth', price: '$199/month', msg: 'Turn more of your existing website traffic into qualified HVAC leads.',
      cta: 'Explore the Growth plan', href: '#plan-growth', topic: '' },
    partner: { name: 'Growth Partner', price: '$999/month', msg: 'Your business deserves a complete technology and marketing growth partner.',
      cta: 'Book a strategy call', href: '#book', topic: 'Strategy call: Growth Partner' }
  };
  /* The slider runs 0-1000. Position 0 is exactly 0 visitors. The first three quarters are linear
     (1-5k, 5k-10k, 10k-20k), so position 750 is exactly 20,000. The last quarter is logarithmic
     from 20,000 to the 10,000,000 limit, so big sites still get fine control. */
  var MAX_VISITORS = 10000000;
  var KNOTS = [[0, 0], [250, 5000], [500, 10000], [750, 20000]];
  var LOG_SPAN = Math.log(MAX_VISITORS / PARTNER_MIN);
  function nice(v) {
    var step = v < 1000 ? 1 : v < 20000 ? 10 : v < 100000 ? 100 : v < 1000000 ? 1000 : 10000;
    return Math.round(v / step) * step;
  }
  function posToV(p) {
    if (p <= 0) return 0;
    if (p >= 1000) return MAX_VISITORS;
    if (p > 750) return Math.min(MAX_VISITORS, nice(PARTNER_MIN * Math.exp((p - 750) / 250 * LOG_SPAN)));
    for (var i = 1; i < KNOTS.length; i++) {
      var a = KNOTS[i - 1], b = KNOTS[i];
      if (p <= b[0]) return Math.max(1, nice(a[1] + (p - a[0]) / (b[0] - a[0]) * (b[1] - a[1])));
    }
    return PARTNER_MIN;
  }
  function vToPos(v) {
    if (v <= 0) return 0;
    if (v >= MAX_VISITORS) return 1000;
    if (v >= PARTNER_MIN) return Math.max(750, Math.min(1000, Math.round(750 + 250 * Math.log(v / PARTNER_MIN) / LOG_SPAN)));
    for (var i = 1; i < KNOTS.length; i++) {
      var a = KNOTS[i - 1], b = KNOTS[i];
      if (v <= b[1]) return Math.min(749, Math.max(1, Math.round(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0]))));
    }
    return 749;
  }
  var gs = $('#gs');
  if (gs) {
    var gsNum = $('#gsNum'), gsRange = $('#gsRange'), rail = $('#recRail'), gsCta = $('#gsCta'), gsLive = $('#gsLive');
    var fmt = function (n) { return n.toLocaleString('en-US'); };
    var curPlan = null, lastV = 0, svcs = [];
    /* "Meta Ads", "Meta Ads and Website", "Meta Ads, Website and 2 more" */
    var listText = function (a) { return a.length < 2 ? a.join('') : a.length === 2 ? a[0] + ' and ' + a[1] : a[0] + ', ' + a[1] + (a.length === 3 ? ' and ' + a[2] : ' and ' + (a.length - 2) + ' more'); };
    var gsRender = function (v, from) {
      lastV = v;
      /* Services in the pills are part of Growth Partner, so picking any of them recommends it */
      var bySvc = svcs.length > 0 && planFor(v) !== 'partner';
      var plan = svcs.length ? 'partner' : planFor(v), P = PLANS[plan];
      if (from !== 'num') gsNum.value = fmt(v);
      if (from !== 'range') gsRange.value = vToPos(v);
      gsRange.style.setProperty('--fill', (gsRange.value / 10) + '%');
      gsRange.setAttribute('aria-valuetext', fmt(v) + (v === 1 ? ' visitor' : ' visitors') + ' a month, ' + P.name + ' recommended');
      $$('.gs-ticks button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.v === v)); });
      $$('#plans .plan').forEach(function (card) {
        var on = card.dataset.plan === plan, flag = $('.rec-flag', card);
        card.classList.toggle('is-rec', on);
        if (flag) {
          flag.hidden = !on;
          if (on) $('.flag-t', flag).textContent = bySvc ? 'Our pick for the services you chose' : v <= 0 ? 'Our pick for a site with no traffic yet' : 'Our pick for ' + fmt(v) + (v === 1 ? ' visitor' : ' visitors') + ' a month';
        }
      });
      /* Billing links carry the visitor count so the billing page can show the same recommendation */
      $$('a[data-billing]').forEach(function (a) { a.setAttribute('href', 'billing.html?plan=' + a.dataset.billing + (v > 0 ? '&visitors=' + v : '')); });
      $('#gsMsg').textContent = plan === 'partner' && svcs.length
        ? listText(svcs) + (svcs.length > 1 ? ' come' : ' comes') + ' with Growth Partner, our complete growth plan.' : P.msg;
      var topic = P.topic && plan === 'partner' && svcs.length ? P.topic + ' (' + svcs.join(', ') + ')' : P.topic;
      if (topic) gsCta.dataset.topic = topic; else delete gsCta.dataset.topic;
      if (plan === curPlan) return;
      curPlan = plan;
      gs.dataset.plan = plan;
      $('#gsPlan').innerHTML = '<a href="#plan-' + plan + '">' + P.name + '</a>';
      var code = $('#gsCode'); if (code) code.textContent = { starter: 'Free trial', growth: 'Software', partner: 'Software + marketing' }[plan] || '';
      $('#gsPrice').textContent = P.price;
      var lab = $('.fancy-label', gsCta);
      lab.textContent = P.cta; lab.dataset.label = P.cta;
      gsCta.setAttribute('href', P.href);
      if (rail) {
        rail.dataset.plan = plan;
        if (!still) { rail.classList.remove('go'); void rail.offsetWidth; rail.classList.add('go'); }
      }
      gsLive.textContent = 'Recommended plan: ' + P.name + ', ' + P.price + '.';
    };
    gsRange.addEventListener('input', function () { gsRender(posToV(+gsRange.value), 'range'); });
    gsNum.addEventListener('input', function () {
      var d = gsNum.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 8);
      var v = d ? Math.min(MAX_VISITORS, parseInt(d, 10)) : 0;
      gsNum.value = d ? fmt(v) : '';
      gsRender(v, 'num');
    });
    gsNum.addEventListener('blur', function () { if (!gsNum.value) gsNum.value = '0'; });
    gsNum.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      var v = parseInt(gsNum.value.replace(/\D/g, '') || '0', 10), step = e.shiftKey ? 1000 : 100;
      gsRender(Math.min(MAX_VISITORS, Math.max(0, e.key === 'ArrowUp' ? v + step : v - step)));
    });
    $$('.gs-ticks button').forEach(function (b) { b.addEventListener('click', function () { gsRender(+b.dataset.v); }); });
    /* Service pills: pick any number; one or more recommends Growth Partner, none goes back to the visitor count */
    $$('#gsSvc button').forEach(function (b) {
      b.addEventListener('click', function () {
        b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
        svcs = $$('#gsSvc button[aria-pressed="true"]').map(function (x) { return x.textContent; });
        var cnt = $('#gsMoreN'); cnt.hidden = !svcs.length; cnt.textContent = svcs.length + ' picked';
        var before = curPlan;
        gsRender(lastV, 'svc');
        if (curPlan === before) gsLive.textContent = svcs.length ? 'Growth Partner covers ' + listText(svcs) + '.' : 'Recommended plan: ' + PLANS[curPlan].name + '.';
      });
    });
    /* The "Our pick" link and "Explore the Growth plan" bring the card into view and move focus to it */
    gs.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#plan-"]');
      if (!a) return;
      var card = $(a.getAttribute('href'));
      if (!card) return;
      e.preventDefault();
      card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      card.setAttribute('tabindex', '-1');
      card.focus({ preventScroll: true });
    });
    gsRender(0);

    /* Growth Partner service pills: one open at a time; the note says what it covers */
    var note = $('#svcNote'), noteDefault = note ? note.textContent : '';
    $$('#svc .pills button').forEach(function (b) {
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') !== 'true';
        $$('#svc .pills button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', String(on));
        if (note) note.textContent = on ? b.dataset.d : noteDefault;
      });
    });
  }

  /* ---------- Demo pricing (same model as the current site's main.js) ---------- */
  var TYPES = {
    ac: { name: 'central AC', base: [4200, 950], spec: ['14.3 SEER2 · single-stage', '16 SEER2 · two-stage', '18+ SEER2 · variable speed'] },
    hp: { name: 'heat pump', base: [5200, 1150], spec: ['14.3 SEER2 · 7.5 HSPF2', '16 SEER2 · 8.1 HSPF2', '18+ SEER2 · 9+ HSPF2'] },
    furn: { name: 'gas furnace', base: [3300, 700], spec: ['80% AFUE · single-stage', '96% AFUE · two-stage', '98% AFUE · modulating'] },
    combo: { name: 'AC + furnace', base: [7000, 1500], spec: ['14.3 SEER2 + 80% AFUE', '16 SEER2 + 96% AFUE', '18+ SEER2 + 98% AFUE'] }
  };
  var TIERS = { good: 1, better: 1.22, best: 1.5 };
  var LOC = { attic: 450, closet: 150, basement: 0 };
  var tonsFor = function (sq) { return Math.min(5, Math.max(1.5, Math.round(sq / 550 * 2) / 2)); };
  var btuFor = function (sq) { return Math.min(120000, Math.max(40000, Math.round(sq * 40 / 10000) * 10000)); };
  var r50 = function (n) { return Math.round(n / 50) * 50; };
  var money = function (n) { return '$' + n.toLocaleString('en-US'); };
  function range(type, sq, tier, loc) {
    var t = TYPES[type], mid = (t.base[0] + t.base[1] * tonsFor(sq)) * TIERS[tier] + LOC[loc];
    return money(r50(mid * 0.96)) + '–' + money(r50(mid * 1.04));
  }

  /* ---------- HVAC demo: service → home → estimate → book (front-end only, nothing is sent) ---------- */
  (function () {
    var w = $('#widget');
    if (!w) return;
    /* kind: replace (tiers from the price model), new (tiers + ductwork), repair (one range), maint (fixed price) */
    var SVC = {
      ac_repair: { name: 'AC repair', kind: 'repair', issue: 'Not cooling' },
      ac_repl: { name: 'AC replacement', kind: 'replace', type: 'ac', what: 'new central AC' },
      ac_new: { name: 'New AC installation', kind: 'new', type: 'ac', what: 'new central AC installation' },
      furn_repair: { name: 'Furnace repair', kind: 'repair', issue: 'Not heating' },
      furn_repl: { name: 'Furnace replacement', kind: 'replace', type: 'furn', what: 'new gas furnace' },
      hp: { name: 'Heat pump installation', kind: 'replace', type: 'hp', what: 'new heat pump' },
      maint: { name: 'HVAC maintenance', kind: 'maint', what: 'tune-up' }
    };
    /* Illustrative demo figures for the services the old price model did not cover */
    var REPAIR = { diag: 89, lo: 150, hi: 650 }, MAINT = { first: 129, more: 89 };
    var tierRange = function (type, sq, tier, loc, extra) {
      var t = TYPES[type], mid = (t.base[0] + t.base[1] * tonsFor(sq)) * TIERS[tier] + LOC[loc] + (extra || 0);
      return money(r50(mid * 0.96)) + '–' + money(r50(mid * 1.04));
    };
    var TITLES = { 1: 'What do you need help with?', 2: 'Tell us about the home', 3: 'Your estimated HVAC project', 4: 'Ready to get your HVAC project started?' };
    var val = function (n) { var el = $('input[name="' + n + '"]:checked', w); return el && el.value; };
    var sq = $('#sq'), step = 1, first = true;
    var cur = function () { return SVC[val('svc')]; };
    var extraFor = function (s) { return s.kind === 'new' ? (val('ducts') === 'need' ? r50(+sq.value * 3.4) : 900) : 0; };

    /* The demo panel follows the widget: it grows and shrinks with each step, eased (instant under reduced motion) */
    var panel = w.closest('.panel');
    function morph(fn) {
      if (!panel || reduce || !panel.animate) { fn(); return; }
      var h0 = panel.offsetHeight; fn(); var h1 = panel.offsetHeight;
      if (Math.abs(h1 - h0) > 2) panel.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 520, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    }
    function showStep(n, focus) { morph(function () { showStepNow(n, focus); }); }
    function showStepNow(n, focus) {
      step = n;
      $$('.w-step', w).forEach(function (el) { el.hidden = +el.dataset.step !== n; });
      $('#wDone').hidden = true;
      $$('.w-steps li', w).forEach(function (li) { var s = +li.dataset.s; li.classList.toggle('on', s === n); li.classList.toggle('done', s < n); });
      $('#w-title').textContent = TITLES[n];
      if (n === 3) renderEstimate();
      if (n === 4) renderBooking();
      if (focus) { $('#w-title').focus({ preventScroll: true }); var r = w.getBoundingClientRect(); if (r.top < 70) window.scrollBy({ top: r.top - 84, behavior: reduce ? 'auto' : 'smooth' }); }
    }

    function renderHome() {
      var s = cur(), size = +sq.value;
      $('#sqOut').textContent = size.toLocaleString('en-US') + ' sq ft';
      var hint = $('#tons');
      hint.hidden = !(s.kind === 'replace' || s.kind === 'new');
      if (!hint.hidden) hint.textContent = s.type === 'furn' ? 'We’d size this around ' + (btuFor(size) / 1000) + 'k BTU' : 'We’d size this around ' + tonsFor(size) + ' tons';
      $$('[data-for]', w).forEach(function (f) { f.hidden = f.dataset.for !== s.kind; });
    }

    function renderEstimate() {
      var s = cur(), size = +sq.value, com = val('prop') === 'com';
      var rows = [['Service', s.name], ['Property', com ? 'Commercial property' : 'Residential home'], ['Home size', size.toLocaleString('en-US') + ' sq ft'], ['ZIP code', $('#wZip').value]];
      if (s.kind === 'replace') rows.push(['Indoor unit', val('loc').charAt(0).toUpperCase() + val('loc').slice(1)]);
      if (s.kind === 'new') rows.push(['Ductwork', val('ducts') === 'need' ? 'Needs new ducts' : 'Already has ducts']);
      if (s.kind === 'repair') rows.push(['Issue', val('issue')]);
      if (s.kind === 'maint') rows.push(['Systems', val('units')]);
      $('#wSum').innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
      var tiers = !com && (s.kind === 'replace' || s.kind === 'new');
      $('#wTiers').hidden = !tiers;
      $('#wEst').hidden = tiers;
      if (tiers) {
        $$('.t-price', w).forEach(function (el) {
          var next = tierRange(s.type, size, el.dataset.tier, s.kind === 'new' ? 'attic' : val('loc'), extraFor(s));
          if (el.textContent === next) return;
          if (first || reduce) { el.textContent = next; return; }
          el.classList.add('flip');
          setTimeout(function () { el.textContent = next; el.classList.remove('flip'); }, 180);
        });
        $$('.t-spec', w).forEach(function (el) { el.textContent = TYPES[s.type].spec[+el.dataset.spec]; });
        first = false;
      } else if (com) {
        $('#wEstK').textContent = 'Commercial project'; $('#wEstV').textContent = 'Quoted on site';
        $('#wEstS').textContent = 'Commercial jobs are priced after an on-site assessment. Book one below.';
      } else if (s.kind === 'repair') {
        $('#wEstK').textContent = 'Typical repair range'; $('#wEstV').textContent = money(REPAIR.lo) + '–' + money(REPAIR.hi);
        $('#wEstS').textContent = 'Plus a ' + money(REPAIR.diag) + ' diagnostic visit. Most common fixes fall in this range.';
      } else {
        var n = +val('units'), price = MAINT.first + MAINT.more * (n - 1);
        $('#wEstK').textContent = 'Tune-up and safety check'; $('#wEstV').textContent = money(price);
        $('#wEstS').textContent = n === 1 ? 'For one system.' : 'For ' + n + ' systems: ' + money(MAINT.first) + ' for the first, ' + money(MAINT.more) + ' for each extra.';
      }
    }
    var priceLine = function () {
      var s = cur();
      if (val('prop') === 'com') return 'commercial assessment';
      if (s.kind === 'replace' || s.kind === 'new') { var tier = val('tier'); return s.what + ' (' + tier.charAt(0).toUpperCase() + tier.slice(1) + ', ' + $('.t-price[data-tier="' + tier + '"]', w).textContent + ')'; }
      if (s.kind === 'repair') return s.name.toLowerCase() + ' (' + val('issue').toLowerCase() + ')';
      return 'HVAC tune-up';
    };

    /* ----- Booking: demo availability for the next six weekdays ----- */
    var WINDOWS = ['8–10 am', '10 am–12 pm', '12–2 pm', '2–4 pm'];
    var CALLS = ['9:00 am', '10:00 am', '11:30 am', '1:00 pm', '2:30 pm', '4:00 pm'];
    var days = (function () {
      var out = [], d = new Date(); d.setHours(12, 0, 0, 0);
      while (out.length < 6) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) out.push(new Date(d)); }
      return out;
    })();
    var dayIdx = 0, slot = null;
    var taken = function (di, si) { return (di + si) % 4 === 1; };
    var dShort = function (d) { return d.toLocaleDateString('en-US', { weekday: 'short' }); };
    var dDate = function (d) { return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
    function renderBooking() {
      var visit = val('btype') === 'visit', list = visit ? WINDOWS : CALLS;
      $('#wTimesK').textContent = visit ? 'Arrival window' : 'Call time';
      $$('[data-for-b]', w).forEach(function (el) { el.hidden = el.dataset.forB !== val('btype'); });
      if (!$('#wZip2').value) $('#wZip2').value = $('#wZip').value;
      $('#wDays').innerHTML = days.map(function (d, i) {
        return '<button type="button" role="radio" aria-checked="' + (i === dayIdx) + '" tabindex="' + (i === dayIdx ? 0 : -1) + '" data-i="' + i + '"><small>' + dShort(d) + '</small>' + dDate(d) + '</button>';
      }).join('');
      $('#wTimes').innerHTML = list.map(function (t, i) {
        var off = taken(dayIdx, i), on = slot === t;
        return '<button type="button" role="radio" aria-checked="' + on + '"' + (off ? ' disabled aria-label="' + t + ', taken"' : '') + ' tabindex="' + (on || (!slot && i === 0) ? 0 : -1) + '" data-t="' + t + '">' + t + (off ? '<small>Taken</small>' : '') + '</button>';
      }).join('');
      var lab = $('#bookVisit');
      lab.textContent = visit ? 'Schedule my home visit' : 'Schedule my call';
    }
    $('#wDays').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; dayIdx = +b.dataset.i; slot = null; renderBooking(); var nb = $('#wDays button[data-i="' + dayIdx + '"]'); if (nb) nb.focus(); });
    $('#wTimes').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.disabled) return; slot = b.dataset.t; $('#wSlotErr').textContent = ''; renderBooking(); var nb = $('#wTimes button[data-t="' + slot + '"]'); if (nb) nb.focus(); });

    /* ----- Wiring ----- */
    w.addEventListener('change', function (e) {
      var n = e.target.name;
      if (n === 'svc') { var s = cur(); if (s.issue) { var r = $('input[name="issue"][value="' + s.issue + '"]', w); if (r) r.checked = true; } renderHome(); }
      if (n === 'loc' || n === 'ducts' || n === 'prop' || n === 'issue' || n === 'units') renderHome();
      if (n === 'btype') { slot = null; renderBooking(); }
    });
    sq.addEventListener('input', renderHome);
    $('#wZip').addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 5); $('#wZipErr').textContent = ''; });
    $('#wZip2').addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 5); });
    $('#wPhone').addEventListener('input', function () { var d = this.value.replace(/\D/g, '').slice(0, 10); this.value = d.length < 4 ? d : d.length < 7 ? '(' + d.slice(0, 3) + ') ' + d.slice(3) : '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6); $('#wPhoneErr').textContent = ''; });
    $('#wAddr').addEventListener('input', function () { $('#wAddrErr').textContent = ''; });
    w.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]');
      if (!b) return;
      var to = +b.dataset.go;
      if (step === 2 && to === 3 && !/^\d{5}$/.test($('#wZip').value)) { $('#wZipErr').textContent = 'Enter a 5-digit ZIP code.'; $('#wZip').focus(); return; }
      showStep(to, true);
    });
    $('#bookVisit').addEventListener('click', function () {
      var visit = val('btype') === 'visit', ok = true;
      if (!slot) { $('#wSlotErr').textContent = 'Pick a ' + (visit ? 'time window' : 'call time') + '.'; ok = false; }
      if ($('#wPhone').value.replace(/\D/g, '').length !== 10) { $('#wPhoneErr').textContent = 'Enter a 10-digit phone number.'; ok = false; }
      if (visit && !$('#wAddr').value.trim()) { $('#wAddrErr').textContent = 'Add the property address.'; ok = false; }
      if (!ok) return;
      var d = days[dayIdx], when = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      var name = ($('#wName').value.trim() || 'there').split(' ')[0];
      $('#wBooked').innerHTML = '<b>' + (visit ? 'On-site home assessment' : 'Phone consultation') + '</b><span>' + when + ' · ' + slot + '</span><span>' +
        (visit ? $('#wAddr').value.trim().replace(/[<>&"]/g, '') + ', ' + $('#wZip2').value : 'We’ll call ' + $('#wPhone').value) + '</span>';
      $('#smsText').textContent = 'Hi ' + name + ', thanks for choosing Northline! Your ' + (visit ? 'on-site assessment' : 'phone consultation') + ' for a ' + priceLine() + ' is ' + when + ', ' + slot +
        '. Reply C to confirm or R to reschedule.';
      morph(function () {
        $$('.w-step', w).forEach(function (el) { el.hidden = true; });
        $$('.w-steps li', w).forEach(function (li) { li.classList.remove('on'); li.classList.add('done'); });
        $('#w-title').textContent = visit ? 'Home visit requested (demo)' : 'Call requested (demo)';
        $('#wDone').hidden = false;
      });
      $('#w-title').focus({ preventScroll: true });
    });
    $('#wAgain').addEventListener('click', function () { slot = null; dayIdx = 0; showStep(1, true); });

    renderHome();
    showStep(1, false);
  })();

  /* ---------- Inline line art so it takes the theme colour and can draw in ---------- */
  $$('.art[data-art]').forEach(function (box) {
    fetch(box.dataset.art).then(function (r) { return r.ok ? r.text() : ''; }).then(function (svg) {
      if (!svg) return;
      box.innerHTML = svg;
      var el = $('svg', box); if (!el) return;
      el.setAttribute('aria-hidden', 'true'); el.removeAttribute('role');
      $$('path, circle, rect', el).forEach(function (p) { p.setAttribute('pathLength', '1'); });
      if (!still) { box.classList.add('draw'); observe(box); }
    }).catch(function () {});
  });

  /* ---------- Reveal on scroll ---------- */
  var io = null;
  function observe(el) {
    if (still || !('IntersectionObserver' in window)) { el.classList.add('in'); return; }
    io = io || new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(el);
  }
  $$('.rv').forEach(function (el) {
    var sib = $$('.rv', el.parentNode).indexOf(el);
    el.style.setProperty('--d', Math.min(sib, 4) * 0.08 + 's');
    observe(el);
  });
  var gy = $('.gy'); if (gy) observe(gy);
  var conv = $('#conv');
  if (conv) {
    $$('.conv-lines path', conv).forEach(function (p, i) { p.setAttribute('pathLength', '1'); p.style.setProperty('--i', i); });
    observe(conv);
  }

  /* Hero load stagger (Evergrid IX3: start 0.3s, 0.8s each, 0.35s spread) */
  var lds = $$('.ld');
  lds.forEach(function (el, i) { el.style.setProperty('--d', (0.3 + 0.35 * i / Math.max(1, lds.length - 1)).toFixed(3) + 's'); });
  function playLoad() { requestAnimationFrame(function () { requestAnimationFrame(function () { lds.forEach(function (el) { el.classList.add('in'); }); }); }); }
  if (document.readyState === 'complete') playLoad(); else window.addEventListener('load', playLoad);
  setTimeout(function () { lds.forEach(function (el) { el.classList.add('in'); }); }, 2500); /* fonts slow? show anyway */

  /* ---------- [03] Without / With slider chart (illustrative shape only) ---------- */
  var bars = $('#bars'), split = $('#split'), chart = $('#chart'), handle = $('#handle');
  if (bars && split) {
    var N = 24;
    var without = [30, 26, 34, 22, 28, 31, 24, 29, 20, 27, 33, 25, 28, 23, 30, 26, 32, 24, 27, 29, 22, 31, 26, 28];
    var withQ = [52, 58, 55, 63, 60, 66, 62, 70, 68, 74, 71, 77, 73, 79, 76, 81, 78, 84, 80, 86, 83, 88, 85, 90];
    for (var i = 0; i < N; i++) bars.appendChild(document.createElement('i'));
    var cells = $$('i', bars);
    var paint = function () {
      var k = +split.value;
      cells.forEach(function (c, j) { var on = j >= k; c.classList.toggle('on', on); c.style.height = (on ? withQ[j] : without[j]) + '%'; });
      var pct = (k / N) * 100;
      handle.style.setProperty('--x', 'calc(' + pct + '% + ' + (3 - pct * 0.06) + 'px)');
    };
    split.addEventListener('input', paint);
    split.addEventListener('pointerdown', function () { chart.classList.add('dragging'); });
    window.addEventListener('pointerup', function () { chart.classList.remove('dragging'); });
    paint();
    /* One teaching sweep the first time the chart is seen */
    if (!still && 'IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return; cio.disconnect();
        var seq = [9, 7, 12]; var n = 0;
        (function step() { if (n >= seq.length) return; split.value = seq[n++]; paint(); setTimeout(step, 550); })();
      }, { threshold: 0.5 });
      cio.observe(chart);
    }
  }

  /* ---------- Product tour tabs ---------- */
  var tabs = $$('.tour-tabs [role="tab"]');
  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () {
      tabs.forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); x.tabIndex = x === b ? 0 : -1; });
      $('#tourUrl').textContent = b.dataset.url;
      $$('#tourPane .tv').forEach(function (v, j) { v.classList.toggle('is-on', j === i); });
      $('#tourPane').setAttribute('aria-labelledby', b.id);
    });
    b.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!k) return; e.preventDefault(); var n = tabs[(i + k + tabs.length) % tabs.length]; n.focus(); n.click();
    });
    b.tabIndex = i === 0 ? 0 : -1;
  });

  /* ---------- Book a demo: step 1 details, step 2 day + time (posts only when data-api is set) ---------- */
  var form = $('#cform');
  if (form) {
    var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var fmtPhone = function (v) { var d = v.replace(/\D/g, '').slice(0, 10); if (d.length < 4) return d; if (d.length < 7) return '(' + d.slice(0, 3) + ') ' + d.slice(3); return '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6); };
    var sendBtn = $('#cformSend'), formErr = $('#cformErr'), step1 = $('#cStep1'), step2 = $('#cStep2');
    $('#c-phone').addEventListener('input', function (e) { e.target.value = fmtPhone(e.target.value); });
    form.addEventListener('input', function (e) { var f = e.target.closest('.field'); if (f) { f.classList.remove('bad'); var er = $('.err', f); if (er) er.textContent = ''; } });
    var bad = function (id, msg) { var f = $('#' + id).closest('.field'); f.classList.add('bad'); $('.err', f).textContent = msg; };
    var FIELD_IDS = { name: 'c-name', shop: 'c-shop', email: 'c-email', phone: 'c-phone' };

    /* ----- Booking slots: the host's hours in the host's time zone, shown in the visitor's time zone ----- */
    var cfg = form.dataset;
    var HOST_TZ = cfg.tz || 'America/New_York';
    var hours = (cfg.hours || '9-17').split('-').map(Number);
    var SLOT = +cfg.slot || 30, CALL = +cfg.call || 20, DAYS = +cfg.days || 10, NOTICE = (+cfg.notice || 12) * 3600e3;
    var BUSY = {}; /* start times (ms) already booked, from the back office */
    /* With a backend, its booking hours and taken times win over the data-* fallback */
    window.addEventListener('qml:site', function (e) {
      var b = e.detail && e.detail.booking;
      if (b) { HOST_TZ = b.tz; hours = [b.startHour, b.endHour]; SLOT = b.slotMin; CALL = b.callMin; DAYS = b.days; NOTICE = b.noticeHours * 3600e3; }
      BUSY = {}; (e.detail.busy || []).forEach(function (x) { BUSY[new Date(x.start).getTime()] = 1; });
      if (!step2.hidden) renderDays();
    });
    var localTz = (Intl.DateTimeFormat().resolvedOptions().timeZone) || 'your time zone';
    /* Offset of a time zone at a given instant, in ms */
    var tzOffset = function (tz, date) {
      var p = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
      return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(date.getTime() / 1000) * 1000;
    };
    /* Wall-clock time in a time zone -> real instant */
    var zoned = function (y, m, d, h, min, tz) {
      var guess = Date.UTC(y, m, d, h, min);
      var t = guess - tzOffset(tz, new Date(guess));
      return new Date(guess - tzOffset(tz, new Date(t)));
    };
    var hostDateParts = function (date) {
      var p = {};
      new Intl.DateTimeFormat('en-US', { timeZone: HOST_TZ, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' })
        .formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
      return { y: +p.year, m: +p.month - 1, d: +p.day, wd: p.weekday };
    };
    function buildSlots() {
      var out = [], now = Date.now(), start = hostDateParts(new Date(now)), added = 0;
      for (var i = 0; added < DAYS && i < DAYS * 3; i++) {
        var day = new Date(Date.UTC(start.y, start.m, start.d + i, 12));
        var wd = day.getUTCDay();
        if (wd === 0 || wd === 6) continue;
        var any = false;
        for (var mins = hours[0] * 60; mins + CALL <= hours[1] * 60; mins += SLOT) {
          var t = zoned(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), Math.floor(mins / 60), mins % 60, HOST_TZ);
          if (t.getTime() - now >= NOTICE && !BUSY[t.getTime()]) { out.push(t); any = true; }
        }
        if (any) added++;
      }
      return out;
    }
    var dayKey = function (d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
    var fmtDay = function (d) { return d.toLocaleDateString('en-US', { weekday: 'short' }); };
    var fmtDate = function (d) { return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
    var fmtTime = function (d) { return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
    var fmtLong = function (d) { return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + ' at ' + fmtTime(d); };

    var slots = [], byDay = {}, dayOrder = [], pickedDay = null, pickedSlot = null;
    function renderDays() {
      slots = buildSlots(); byDay = {}; dayOrder = [];
      slots.forEach(function (s) { var k = dayKey(s); if (!byDay[k]) { byDay[k] = []; dayOrder.push(k); } byDay[k].push(s); });
      if (!pickedDay || !byDay[pickedDay]) pickedDay = dayOrder[0];
      $('#cDays').innerHTML = dayOrder.map(function (k) {
        var d = byDay[k][0];
        return '<button type="button" role="radio" aria-checked="' + (k === pickedDay) + '" tabindex="' + (k === pickedDay ? 0 : -1) + '" data-k="' + k + '"><small>' + fmtDay(d) + '</small>' + fmtDate(d) + '</button>';
      }).join('');
      $('#cTz').textContent = '· shown in your time zone (' + localTz.replace(/_/g, ' ') + ')';
      renderTimes();
    }
    function renderTimes() {
      var list = byDay[pickedDay] || [];
      $('#cTimes').innerHTML = list.map(function (s, i) {
        var on = pickedSlot && pickedSlot.getTime() === s.getTime();
        return '<button type="button" role="radio" aria-checked="' + on + '" tabindex="' + (on || (!pickedSlot && i === 0) ? 0 : -1) + '" data-t="' + s.getTime() + '">' + fmtTime(s) + '</button>';
      }).join('') || '<p class="cnone">No times left this day. Pick another day.</p>';
      var lab = $('#cSendLabel');
      var txt = pickedSlot ? 'Confirm ' + fmtDay(pickedSlot) + ', ' + fmtDate(pickedSlot) + ' at ' + fmtTime(pickedSlot) : 'Confirm my call';
      lab.textContent = txt; lab.dataset.label = txt;
    }
    /* Radio-group keyboard support (arrow keys move and select) */
    function radioKeys(box, onPick) {
      box.addEventListener('keydown', function (e) {
        var btns = $$('button', box), i = btns.indexOf(document.activeElement);
        if (i < 0) return;
        var n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : null;
        if (n === null) return;
        e.preventDefault();
        n = (n + btns.length) % btns.length;
        onPick(btns[n]); var again = $$('button', box)[n]; if (again) again.focus();
      });
    }
    var pickDay = function (b) { pickedDay = b.dataset.k; pickedSlot = null; $$('#cDays button').forEach(function (x) { var on = x === b; x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; }); renderTimes(); };
    var pickTime = function (b) { pickedSlot = new Date(+b.dataset.t); $('#cSlotErr').textContent = ''; renderTimes(); };
    $('#cDays').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pickDay(b); });
    $('#cTimes').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { pickTime(b); var nb = $('#cTimes button[data-t="' + b.dataset.t + '"]'); if (nb) nb.focus(); } });
    radioKeys($('#cDays'), pickDay);
    radioKeys($('#cTimes'), pickTime);

    function goStep(n) {
      step1.hidden = n !== 1; step2.hidden = n !== 2;
      $('#cStepDot1').classList.toggle('on', n === 1); $('#cStepDot1').classList.toggle('done', n === 2);
      $('#cStepDot2').classList.toggle('on', n === 2);
      formErr.hidden = true;
      if (n === 2) { renderDays(); $('#cPickH').focus({ preventScroll: true }); }
      else { var f = $('#c-name'); if (f) f.focus({ preventScroll: true }); }
      var top = form.getBoundingClientRect().top;
      if (top < 80) window.scrollBy({ top: top - 100, behavior: reduce ? 'auto' : 'smooth' });
    }
    $('#cBack').addEventListener('click', function () { goStep(1); });

    var addToCalendar = function (start, name) {
      var end = new Date(start.getTime() + CALL * 60000);
      var stamp = function (d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//QuoteMyLead//Demo booking//EN', 'BEGIN:VEVENT',
        'UID:' + start.getTime() + '-' + Math.random().toString(36).slice(2) + '@quotemylead.com', 'DTSTAMP:' + stamp(new Date()),
        'DTSTART:' + stamp(start), 'DTEND:' + stamp(end), 'SUMMARY:QuoteMyLead demo call',
        'DESCRIPTION:20-minute call with QuoteMyLead about ' + String(name).replace(/[,;\\]/g, ' ') + '. We will email the call details.',
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      return URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      formErr.hidden = true;
      var v = Object.fromEntries(new FormData(form));

      /* Step 1: check details, then move on */
      if (!step1.hidden) {
        var ok = true;
        if (!v.name.trim()) { bad('c-name', 'Add your name.'); ok = false; }
        if (!v.shop.trim()) { bad('c-shop', 'Add your shop name.'); ok = false; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) { bad('c-email', 'Enter an email like you@yourshop.com.'); ok = false; }
        if (v.phone && v.phone.replace(/\D/g, '').length !== 10) { bad('c-phone', 'Enter a 10-digit US number, or leave it blank.'); ok = false; }
        if (!ok) { var f = $('.field.bad input', form); if (f) f.focus(); return; }
        goStep(2);
        return;
      }

      /* Step 2: need a time */
      if (sendBtn.disabled) return;
      if (!pickedSlot) { $('#cSlotErr').textContent = 'Pick a time for the call.'; var t = $('#cTimes button'); if (t) t.focus(); return; }
      var slotStart = pickedSlot, slotEnd = new Date(slotStart.getTime() + CALL * 60000);
      var first = esc(v.name.trim().split(' ')[0]);
      var api = (form.dataset.api || window.QML_API || '').trim().replace(/\/+$/, '');
      var done = function () {
        var ics = addToCalendar(slotStart, v.shop.trim());
        form.innerHTML = '<div class="sent" role="status"><h3>You’re booked, ' + first + '.</h3>' +
          '<p class="sent-when"><b>' + esc(fmtLong(slotStart)) + '</b><br><small>' + esc(localTz.replace(/_/g, ' ')) + ' · 20 minutes</small></p>' +
          '<p>We’ll email <b>' + esc(v.email.trim()) + '</b> with the call details.</p>' +
          '<p class="sent-links"><a class="text-link" style="color:#fff" href="' + ics + '" download="quotemylead-demo.ics">Add to calendar</a>' +
          '<a class="text-link" style="color:#fff" href="#demo">Play with the price while you wait →</a></p></div>';
      };
      if (!api) {
        // No server: nothing is booked, so don't say it is, and don't offer a calendar file for a call that doesn't exist.
        form.innerHTML = '<div class="sent" role="status"><h3>Not booked: preview mode</h3>' +
          '<p class="pv">This page isn’t connected to a server yet, so no call was booked and nothing was sent.</p>' +
          '<p class="sent-links"><a class="text-link" style="color:#fff" href="mailto:hello@quotemylead.com">Email us to book →</a></p></div>';
        return;
      }
      var label = $('#cSendLabel');
      sendBtn.disabled = true; label.textContent = 'Booking…';
      var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 15000);
      var attribution = {
        params: Object.fromEntries(Array.from(new URLSearchParams(location.search)).filter(function (p) { return /^(utm_|gclid$|fbclid$|msclkid$)/i.test(p[0]); }).map(function (p) { return [p[0], p[1].slice(0, 200)]; })),
        referrer: (document.referrer || '').slice(0, 500), host: location.host, page: location.pathname + location.hash
      };
      var body = Object.assign({}, v, { slotStart: slotStart.toISOString(), slotEnd: slotEnd.toISOString(), visitorTimeZone: localTz, attribution: attribution });
      fetch(api + '/api/public/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal })
        .then(function (res) { return res.json().catch(function () { return {}; }).then(function (data) { return { res: res, data: data }; }); })
        .catch(function () { return { res: null, data: {} }; })
        .then(function (r) {
          clearTimeout(timer); sendBtn.disabled = false; label.textContent = label.dataset.label;
          if (r.res && r.res.ok) { done(false); return; }
          if (r.res && r.res.status === 409) { BUSY[slotStart.getTime()] = 1; pickedSlot = null; renderDays(); formErr.textContent = 'That time was just taken. Please pick another.'; formErr.hidden = false; return; }
          if (r.res && r.res.status === 400 && r.data.fields) { goStep(1); Object.keys(r.data.fields).forEach(function (k) { if (FIELD_IDS[k]) bad(FIELD_IDS[k], r.data.fields[k]); }); }
          formErr.textContent = !r.res ? 'We couldn’t reach our server. Try again, or email hello@quotemylead.com.'
            : r.res.status === 429 ? 'Too many messages from this connection. Please email hello@quotemylead.com.'
            : r.res.status === 400 ? 'Please fix the highlighted fields.'
            : 'Something went wrong on our side. Try again, or email hello@quotemylead.com.';
          formErr.hidden = false;
        });
    });
  }
})();
