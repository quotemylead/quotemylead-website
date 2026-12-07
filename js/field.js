/* QuoteMyLead · Dot Field and Split Dial (brand system 1.2). No dependencies.

   Dot Field: a canvas grid of dots. The pointer lights the dots near it, from the base colour
   through green to lime, in flat colour (no blur, no glow). Optional: clear the dots around a
   mark, and keep one lit cluster at rest where the dial's needle points.
     <div class="dotfield" data-field data-cell="40" data-dot="5" data-reach="150"
          data-knock=".sig-mark" data-idle="60,0.3" data-target=".sig"><canvas></canvas></div>
   Colours come from CSS: --f-dot (resting dot), --f-mid (optional middle step), --f-lit (lit dot).
   el._field.setSources([{x, y, r, s}]) adds moving light sources (used by the lead engine's data pulse).

   Split Dial: the logo's dial cut into four pieces along the needle's axis, drawn in outline,
   with the needle and hub solid and optional construction rays leaving through the gaps.
     <div data-split data-rays></div>
   Colours: --split-line, --split-fill, --split-ink, --split-ray.
*/
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var rm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduce = function () { return !!(rm && rm.matches); };
  var probe = document.createElement('canvas').getContext('2d');
  function rgba(str, fb) {
    str = (str || '').trim(); if (!str) return fb;
    probe.fillStyle = '#010203'; probe.fillStyle = str; var s = probe.fillStyle;
    if (s === '#010203' && str !== '#010203') return fb;
    if (s[0] === '#') return [parseInt(s.substr(1, 2), 16), parseInt(s.substr(3, 2), 16), parseInt(s.substr(5, 2), 16), 1];
    var m = s.match(/[\d.]+/g); return [+m[0], +m[1], +m[2], m[3] != null ? +m[3] : 1];
  }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]; }
  function css(c) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + Math.round(c[3] * 1000) / 1000 + ')'; }

  /* ---------------- Dot Field ---------------- */
  var fields = [];
  function Field(el) {
    var cvs = el.querySelector('canvas') || el.appendChild(document.createElement('canvas'));
    var ctx = cvs.getContext('2d');
    var area = (el.dataset.target && el.closest(el.dataset.target)) || el.parentElement;
    var o = { cell: +el.dataset.cell || 32, dot: +el.dataset.dot || 3, reach: +el.dataset.reach || 0, grow: +el.dataset.grow || 0 };
    var idle = el.dataset.idle ? el.dataset.idle.split(',').map(Number) : null;
    var W = 0, H = 0, dpr = 1, cell = 0, rad = 0, reach = 0, dots = [], px = null, py = null, raf = 0, col = {};

    function colours() {
      var cs = getComputedStyle(el);
      col.base = rgba(cs.getPropertyValue('--f-dot'), [20, 23, 20, .14]);
      col.lit = rgba(cs.getPropertyValue('--f-lit'), [36, 72, 58, 1]);
      col.mid = rgba(cs.getPropertyValue('--f-mid'), null);
    }
    function colourAt(t) {
      if (!col.mid) return mix(col.base, col.lit, t);
      return t < .5 ? mix(col.base, col.mid, t * 2) : mix(col.mid, col.lit, (t - .5) * 2);
    }
    function knockBox() {
      if (!el.dataset.knock) return null;
      var k = area.querySelector(el.dataset.knock); if (!k) return null;
      var a = k.getBoundingClientRect(), b = cvs.getBoundingClientRect();
      return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, r: Math.max(a.width, a.height) / 2 };
    }
    function layout() {
      var b = el.getBoundingClientRect(); W = b.width; H = b.height; if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
      var small = W < 700;
      cell = small ? Math.max(18, o.cell * .7) : o.cell; rad = small ? o.dot * .78 : o.dot;
      reach = (o.reach || cell * 3.6) * (small ? .8 : 1);
      var cols = Math.floor(W / cell) + 1, rows = Math.floor(H / cell) + 1;
      var ox = (W - (cols - 1) * cell) / 2, oy = (H - (rows - 1) * cell) / 2;
      var kn = knockBox(), kr = kn ? kn.r + cell * .45 : 0;
      var old = dots; dots = [];
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var x = ox + c * cell, y = oy + r * cell;
        if (kn) { var dx = x - kn.x, dy = y - kn.y; if (dx * dx + dy * dy < kr * kr) continue; }
        dots.push({ x: x, y: y, cur: 0, tgt: 0 });
      }
      if (idle && kn) {
        var a = idle[0] * Math.PI / 180, d = idle[1] * W;
        var ix = kn.x + Math.sin(a) * d, iy = kn.y - Math.cos(a) * d;
        el._idle = [Math.min(W - cell, Math.max(cell, ix)), Math.min(H - cell, Math.max(cell, iy))];
      } else if (idle) el._idle = [idle[0] * W, idle[1] * H];
      targets(); dots.forEach(function (d) { d.cur = d.tgt; });
      draw();
      void old;
    }
    var srcs = [];
    function targets() {
      var pts = [];
      if (px != null) pts.push([px, py, reach, 1]);
      else if (el._idle) pts.push([el._idle[0], el._idle[1], reach * .9, 1]);
      for (var j = 0; j < srcs.length; j++) pts.push([srcs[j].x, srcs[j].y, srcs[j].r || reach, srcs[j].s == null ? 1 : srcs[j].s]);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i], best = 0;
        for (var k = 0; k < pts.length; k++) {
          var P = pts[k], dx = d.x - P[0], dy = d.y - P[1], R = P[2];
          if (dx > R || dx < -R || dy > R || dy < -R) continue;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < R) { var t = 1 - dist / R; t = t * t * (3 - 2 * t) * P[3]; if (t > best) best = t; }
        }
        d.tgt = best;
      }
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.beginPath(); ctx.fillStyle = css(col.base);
      for (var i = 0; i < dots.length; i++) { var d = dots[i]; if (d.cur < .01) { ctx.moveTo(d.x + rad, d.y); ctx.arc(d.x, d.y, rad, 0, 6.2832); } }
      ctx.fill();
      for (i = 0; i < dots.length; i++) {
        d = dots[i]; if (d.cur < .01) continue;
        ctx.beginPath(); ctx.fillStyle = css(colourAt(d.cur));
        ctx.arc(d.x, d.y, rad * (1 + o.grow * d.cur), 0, 6.2832); ctx.fill();
      }
    }
    function tick() {
      raf = 0; var busy = false, k = reduce() ? 1 : .2;
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i], diff = d.tgt - d.cur;
        if (Math.abs(diff) > .004) { d.cur += diff * k; busy = true; } else d.cur = d.tgt;
      }
      draw(); if (busy) raf = requestAnimationFrame(tick);
    }
    function kick() { targets(); if (!raf) raf = requestAnimationFrame(tick); }
    area.addEventListener('pointermove', function (e) {
      if (reduce() || e.pointerType === 'touch') return;
      var b = cvs.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; kick();
    });
    area.addEventListener('pointerleave', function () { px = py = null; kick(); });
    colours();
    if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); }).observe(el); else window.addEventListener('resize', layout);
    layout();
    this.refresh = function () { colours(); draw(); };
    /* extra light sources, e.g. a pulse that carries data across the field: [{x, y, r, s}] in px */
    this.setSources = function (list) { srcs = list || []; kick(); };
    this.layout = layout;
  }

  /* ---------------- Split Dial ---------------- */
  function P(deg, r) { var a = deg * Math.PI / 180; return [Math.sin(a) * r, -Math.cos(a) * r]; }
  var f = function (n) { return Math.round(n * 100) / 100; };
  function split(el) {
    var R = 27, g = 4.4, NEEDLE = 60, s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '-34 -34 68 68'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'split-svg');
    function add(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); s.appendChild(e); return e; }
    var gaps = [NEEDLE, NEEDLE + 90, NEEDLE + 180, NEEDLE + 270];
    if (el.hasAttribute('data-rays')) gaps.forEach(function (a) {
      var p1 = P(a, R + 4), p2 = P(a, 900);
      add('line', { x1: f(p1[0]), y1: f(p1[1]), x2: f(p2[0]), y2: f(p2[1]), class: 'split-ray', 'vector-effect': 'non-scaling-stroke' });
    });
    for (var i = 0; i < 4; i++) {
      var a1 = gaps[i], a2 = a1 + 90, half = 45 * Math.PI / 180, d = (g / 2) / Math.sin(half);
      var del = Math.asin((g / 2) / R) * 180 / Math.PI, tip = P(a1 + 45, d), p = P(a1 + del, R), q = P(a2 - del, R);
      add('path', { d: 'M' + f(tip[0]) + ' ' + f(tip[1]) + 'L' + f(p[0]) + ' ' + f(p[1]) + 'A' + R + ' ' + R + ' 0 0 1 ' + f(q[0]) + ' ' + f(q[1]) + 'Z', class: 'split-piece', 'vector-effect': 'non-scaling-stroke' });
    }
    /* the tail: the part of the logo's speech tail that sits outside the ring, with the same gap */
    var A = [-29, 31], rr = R + g;
    function hit(B) {
      var dx = B[0] - A[0], dy = B[1] - A[1], a = dx * dx + dy * dy, b = 2 * (A[0] * dx + A[1] * dy), c = A[0] * A[0] + A[1] * A[1] - rr * rr;
      var t = (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a); return [A[0] + dx * t, A[1] + dy * t];
    }
    var i1 = hit([-19.5, 14.5]), i2 = hit([-8.5, 23.5]);
    var d1 = Math.atan2(i1[1], i1[0]), d2 = Math.atan2(i2[1], i2[0]), dd = d2 - d1;
    while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI;
    add('path', { d: 'M' + A[0] + ' ' + A[1] + 'L' + f(i1[0]) + ' ' + f(i1[1]) + 'A' + rr + ' ' + rr + ' 0 0 ' + (dd > 0 ? 1 : 0) + ' ' + f(i2[0]) + ' ' + f(i2[1]) + 'Z', class: 'split-piece', 'vector-effect': 'non-scaling-stroke' });
    add('rect', { x: -2, y: -22, width: 4, height: 6.5, rx: 2, class: 'split-ink' });
    var n = P(NEEDLE, 17.5);
    add('line', { x1: 0, y1: 0, x2: f(n[0]), y2: f(n[1]), class: 'split-needle' });
    add('circle', { cx: 0, cy: 0, r: 4.6, class: 'split-ink' });
    el.appendChild(s);
  }

  function run(root) {
    (root || document).querySelectorAll('[data-split]').forEach(function (el) { if (!el.querySelector('svg')) split(el); });
    (root || document).querySelectorAll('[data-field]').forEach(function (el) { if (!el._field) { el._field = new Field(el); fields.push(el._field); } });
  }
  function refresh() { fields.forEach(function (fl) { fl.refresh(); }); }
  var dm = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  if (dm && dm.addEventListener) dm.addEventListener('change', refresh);
  new MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('load', function () { fields.forEach(function (fl) { fl.layout(); }); });
  window.qmlField = { run: run, refresh: refresh };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { run(); }); else run();
})();
