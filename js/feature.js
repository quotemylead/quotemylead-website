/* QuoteMyLead · product feature pages (online-booking.html, invoicing.html): theme, header, mobile menu,
   reveal, the sample booking picker and the invoice parts list. Demo only: nothing is booked, sent or saved. */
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
  var rv = $$('.ft-rv');
  if ('IntersectionObserver' in window && doc.classList.contains('js')) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .15 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* ---------- Booking sample: pick a day and window, the text and the lead follow ---------- */
  var grid = $('#bkGrid');
  if (grid) {
    var kind = 'visit', slots = $$('.bk-slot', grid);
    var say = function () {
      var on = $('.bk-slot[aria-checked="true"]', grid); if (!on) return;
      var when = on.getAttribute('data-day') + ', ' + on.getAttribute('data-win');
      $('#bkSms').textContent = kind === 'visit'
        ? 'Hi Dana, your free home visit is ' + when + '. Reply C to confirm.'
        : 'Hi Dana, Sam will call you ' + when + ' to go over your estimate. Reply C to confirm.';
      var w = $('#leadWants'); if (w) w.textContent = (kind === 'visit' ? 'Home visit · ' : 'Phone call · ') + when;
      var chip = $('#leadChip'); if (chip) chip.textContent = kind === 'visit' ? 'Visit booked' : 'Call booked';
    };
    var pick = function (b, focus) {
      slots.forEach(function (s) { var me = s === b; s.setAttribute('aria-checked', String(me)); s.tabIndex = me ? 0 : -1; });
      if (focus) b.focus();
      say();
    };
    slots.forEach(function (b) { b.addEventListener('click', function () { pick(b); }); });
    /* Radio-group keys: arrows move between open windows */
    grid.addEventListener('keydown', function (e) {
      var open = slots.filter(function (s) { return !s.disabled; }), i = open.indexOf(document.activeElement);
      if (i < 0) return;
      var k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!k) return;
      e.preventDefault(); pick(open[(i + k + open.length) % open.length], true);
    });
    $$('.bk-seg button').forEach(function (b) {
      b.addEventListener('click', function () {
        kind = b.getAttribute('data-kind');
        $$('.bk-seg button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        say();
      });
    });
  }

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
})();
