/* QuoteMyLead · estimates, contracts & invoices page: header, theme, reveal, the invoice parts list, the customize
   studio and the signing demo.
   The studio keeps one state object; every control writes to it and the preview re-renders from it with
   js/docs.js, the same renderer that prints. Nothing is uploaded, sent or saved: images become object URLs
   in this tab and are released when replaced. */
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

  /* ---------- Theme (same setting as the rest of the site) ---------- */
  var THEMES = ['system', 'light', 'dark'], params = new URLSearchParams(location.search);
  var theme = params.get('theme') || store.get('qml-theme') || 'system';
  function applyTheme(t) {
    if (t === 'light' || t === 'dark') doc.setAttribute('data-theme', t); else doc.removeAttribute('data-theme');
    var n = $('#themeName'); if (n) n.textContent = t;
  }
  applyTheme(theme);
  var tb = $('#themeBtn');
  if (tb) tb.addEventListener('click', function () { theme = THEMES[(THEMES.indexOf(theme) + 1) % 3]; applyTheme(theme); store.set('qml-theme', theme === 'system' ? null : theme); });
  if (!reduce && !params.has('still')) doc.classList.add('js');

  /* ---------- Header + mobile menu ---------- */
  var hdr = $('#hdr'), burger = $('#burger');
  function onScroll() { hdr.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  burger.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  $$('#mnav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  /* ---------- Reveal on scroll ---------- */
  var rv = $$('.est-rv, .ft-rv');
  if ('IntersectionObserver' in window && doc.classList.contains('js')) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .15 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* ---------- Invoice parts: each item scrolls the sample to its part and marks it ---------- */
  var parts = $$('.iv-parts button'), scroller = $('#ivScroll');
  if (parts.length && scroller) {
    var spot = null;
    parts.forEach(function (b) {
      b.addEventListener('click', function () {
        var el = $(b.getAttribute('data-part'), scroller); if (!el) return;
        parts.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (spot) spot.classList.remove('is-spot');
        spot = el; el.classList.add('is-spot');
        var top = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 24;
        /* Stacked layout (tablets and phones): the sample sits above the list and may be off screen. Jump the
           sample to the part, then bring the sample into view (two smooth scrolls at once cancel each other). */
        var win = scroller.parentNode, r = win.getBoundingClientRect();
        var away = r.bottom < 80 || r.top > window.innerHeight - 120;
        scroller.scrollTo({ top: Math.max(0, top), behavior: reduce || away ? 'auto' : 'smooth' });
        if (away) win.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
    });
  }

  /* ---------- Studio ---------- */
  var D = window.QMLDoc, form = $('#stForm'), box = $('#stDoc');
  if (!D || !form || !box) return;
  var st = D.defaults(); st.banner = 'geometric';
  var type = 'contract';
  var LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'], PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
  var TYPE_NAME = { estimate: 'Estimate', contract: 'Contract', invoice: 'Invoice' };
  /* What the homeowner signs on each document: the contract itself, or the finished work on the invoice */
  var SIGN = {
    contract: { btn: 'Sign the contract as the homeowner', h: 'Sign the contract', ok: 'I agree to sign this contract electronically.', go: 'Sign contract' },
    invoice: { btn: 'Sign off the work as the homeowner', h: 'Sign off the finished work', ok: 'I confirm the work is done and agree to sign electronically.', go: 'Sign off' }
  };
  function sigNow() { return st.sigs[type] || null; }
  function dropSig(k) { var g = st.sigs[k]; if (g && g.img) URL.revokeObjectURL(g.img); st.sigs[k] = null; }

  function fillBiz() { $$('.st-biz input', form).forEach(function (i) { i.value = st.biz[i.name] || ''; }); }
  fillBiz();

  var frame = 0;
  function paint(changed) {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(function () {
      D.mount(box, st, type, { level: 3 });
      $('#stNow').textContent = TYPE_NAME[type] + ' · ' + D.templates[st.tpl] + (sigNow() ? ' · signed' : '');
      $('#signBtn').hidden = !SIGN[type];
      if (SIGN[type]) $('#signBtn').textContent = sigNow() ? 'Remove the signature' : SIGN[type].btn;
      if (changed && !reduce) { box.classList.remove('is-flash'); void box.offsetWidth; box.classList.add('is-flash'); }
      var logo = $('#logoPrev'); logo.innerHTML = '';
      if (st.logo) { var im = new Image(); im.src = st.logo; im.alt = ''; logo.appendChild(im); }
      logo.classList.toggle('is-empty', !st.logo);
    });
  }

  function hexOk(v) { return /^#[0-9a-f]{6}$/i.test(v); }
  form.addEventListener('change', function (e) {
    var t = e.target, n = t.name;
    if (t.closest('.st-biz')) return;
    if (n === 'type') type = t.value;
    else if (n === 'tpl' || n === 'font' || n === 'logoPos') st[n] = t.value;
    else if (n === 'color' || n === 'accent') { if (hexOk(t.value)) { st[n] = t.value; $('#' + n + 'In').value = t.value; } }
    else if (n === 'banner') { st.banner = t.value; $('#photoRow').hidden = t.value !== 'photo'; }
    else if (n === 'attribution') st.attribution = t.checked;
    else if (t.id === 'colorIn' || t.id === 'accentIn') return;
    else if (t.type === 'file') return;
    paint(true);
  });
  /* Custom colors: the picker unchecks the swatches and drives the color live */
  [['colorIn', 'color'], ['accentIn', 'accent']].forEach(function (p) {
    var inp = $('#' + p[0]);
    inp.addEventListener('input', function () {
      if (!hexOk(inp.value)) return;
      st[p[1]] = inp.value;
      $$('input[name="' + p[1] + '"]', form).forEach(function (r) { r.checked = r.value.toLowerCase() === inp.value.toLowerCase(); });
      inp.closest('label').classList.add('is-on');
      paint(false);
    });
  });
  $$('input[name="color"], input[name="accent"]', form).forEach(function (r) {
    r.addEventListener('change', function () { var c = $('#' + r.name + 'In'); if (c) c.closest('label').classList.remove('is-on'); });
  });
  /* Business details update as you type */
  $$('.st-biz input', form).forEach(function (i) {
    i.addEventListener('input', function () { st.biz[i.name] = i.value.replace(/\s+/g, ' ').trimStart(); paint(false); });
  });

  /* Images: checked by type and size, shown from an object URL, released when replaced */
  function takeImage(input, types, maxMB, err, done) {
    var f = input.files && input.files[0]; err.textContent = '';
    if (!f) return;
    if (types.indexOf(f.type) < 0) { err.textContent = 'That file type isn’t supported. Use ' + (types.length > 3 ? 'PNG, JPG, WebP or SVG.' : 'JPG, PNG or WebP.'); input.value = ''; return; }
    if (f.size > maxMB * 1024 * 1024) { err.textContent = 'That file is ' + (f.size / 1048576).toFixed(1) + ' MB. The limit is ' + maxMB + ' MB.'; input.value = ''; return; }
    var url = URL.createObjectURL(f), test = new Image();
    test.onload = function () { done(url); };
    test.onerror = function () { URL.revokeObjectURL(url); err.textContent = 'We couldn’t read that image. Try another file.'; input.value = ''; };
    test.src = url;
  }
  var logoIn = $('#logoIn'), logoErr = $('#logoErr');
  logoIn.addEventListener('change', function () {
    takeImage(logoIn, LOGO_TYPES, 2, logoErr, function (url) {
      if (st.logo) URL.revokeObjectURL(st.logo);
      st.logo = url; $('#logoRm').hidden = false; $('#logoBtn').textContent = 'Replace logo'; paint(true);
    });
  });
  $('#logoRm').addEventListener('click', function () {
    if (st.logo) URL.revokeObjectURL(st.logo);
    st.logo = null; logoIn.value = ''; this.hidden = true; $('#logoBtn').textContent = 'Upload your logo'; paint(true); logoIn.focus();
  });
  var photoIn = $('#photoIn');
  photoIn.addEventListener('change', function () {
    takeImage(photoIn, PHOTO_TYPES, 4, $('#photoErr'), function (url) { if (st.bannerImg) URL.revokeObjectURL(st.bannerImg); st.bannerImg = url; paint(true); });
  });

  /* Print or save as PDF, from the same data at full size */
  $('#printBtn').addEventListener('click', function () { D.print(st, type, $('#paperIn').value); });

  $('#resetBtn').addEventListener('click', function () {
    if (st.logo) URL.revokeObjectURL(st.logo);
    if (st.bannerImg) URL.revokeObjectURL(st.bannerImg);
    dropSig('contract'); dropSig('invoice');
    st = D.defaults(); st.banner = 'geometric'; type = 'contract';
    form.reset(); fillBiz(); $('#photoRow').hidden = true; $('#logoRm').hidden = true; $('#logoBtn').textContent = 'Upload your logo';
    $$('.st-custom').forEach(function (l) { l.classList.remove('is-on'); }); logoErr.textContent = ''; $('#photoErr').textContent = '';
    paint(true);
  });

  /* ---------- Signing demo ---------- */
  var dlg = $('#signDlg'), pad = $('#signPad'), ctx = pad.getContext('2d'), drawn = false;
  var nameIn = $('#signName'), typed = $('#signTyped'), sErr = $('#signErr');
  function how() { return ($('input[name="how"]:checked', dlg) || {}).value; }
  function clearPad() { ctx.clearRect(0, 0, pad.width, pad.height); drawn = false; }
  function openSign() {
    var t = SIGN[type]; $('#signH').textContent = t.h; $('#signOkT').textContent = t.ok; $('#signDo').textContent = t.go;
    sErr.textContent = ''; $('#signOk').checked = false; clearPad(); typed.textContent = nameIn.value || ' ';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    nameIn.focus();
  }
  function closeSign() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); $('#signBtn').focus(); }
  $('#signBtn').addEventListener('click', function () {
    if (sigNow()) { dropSig(type); paint(true); return; }
    openSign();
  });
  $('#signCancel').addEventListener('click', closeSign);
  nameIn.addEventListener('input', function () { typed.textContent = nameIn.value || ' '; });
  $$('input[name="how"]', dlg).forEach(function (r) {
    r.addEventListener('change', function () { var d = how() === 'draw'; $('#signPadWrap').hidden = !d; typed.hidden = d; });
  });
  /* Pointer drawing: mouse, pen or finger */
  var last = null;
  function pt(e) { var r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; }
  ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#15171a';
  pad.addEventListener('pointerdown', function (e) { pad.setPointerCapture(e.pointerId); last = pt(e); e.preventDefault(); });
  pad.addEventListener('pointermove', function (e) {
    if (!last) return; var p = pt(e);
    ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); last = p; drawn = true;
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { pad.addEventListener(ev, function () { last = null; }); });
  $('#padClear').addEventListener('click', clearPad);

  $('#signForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = nameIn.value.replace(/\s+/g, ' ').trim();
    if (!name) { sErr.textContent = 'Type your full name.'; nameIn.focus(); return; }
    if (how() === 'draw' && !drawn) { sErr.textContent = 'Draw your signature in the box, or switch to Type.'; return; }
    if (!$('#signOk').checked) { sErr.textContent = 'Tick the box to agree to sign electronically.'; $('#signOk').focus(); return; }
    var now = new Date(), when = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' · ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    var k = type, finish = function (img) { dropSig(k); st.sigs[k] = { name: name, img: img || null, when: when }; closeSign(); paint(true); };
    if (how() === 'draw' && pad.toBlob) pad.toBlob(function (b) { finish(b ? URL.createObjectURL(b) : null); }, 'image/png');
    else finish(null);
  });

  /* Phones and tablets: the preview sits above the controls, so offer a way back to it while editing */
  var jump = $('#stJump'), prevBox = $('.st-scroll'), mq = window.matchMedia('(max-width: 991px)');
  if (jump && prevBox && 'IntersectionObserver' in window) {
    var seen = { form: false, prev: true };
    var sync = function () { jump.hidden = !(mq.matches && seen.form && !seen.prev); };
    var jo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen[e.target === prevBox ? 'prev' : 'form'] = e.isIntersecting; }); sync();
    });
    jo.observe(form); jo.observe(prevBox);
    if (mq.addEventListener) mq.addEventListener('change', sync);
    jump.addEventListener('click', function () { jump.hidden = true; });
  }

  paint(false);
})();
