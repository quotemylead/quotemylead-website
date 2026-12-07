/* QuoteMyLead pattern generator v1.0. No dependencies. Builds inline SVG from data attributes,
   so every graphic uses currentColor (theme-aware) and --pat-accent for the one active colour.
   Every pattern is built from the logo's own parts: the dial ring, its 12 ticks, the 60-second
   minute marks, the needle and the hub. Each one shows a value, never pure decoration.

   <div class="q-pattern" data-pattern="needles" data-cols="8" data-rows="6" data-path="rise"></div>
   <div class="q-pattern" data-pattern="dots" data-shape="house" data-cols="64" data-rows="40" data-live></div>
   <div class="q-pattern" data-pattern="ticks" data-value="42" data-origin="left"></div>
   <div class="q-pattern" data-pattern="arc" data-angle="60"></div>
   <div class="q-pattern" data-pattern="count" data-total="60" data-on="42" data-cols="10"></div>
   <div class="q-pattern" data-pattern="lattice" data-map="ox../xox./.xox"></div>
*/
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function svg(w, h, label) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    s.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    if (label) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); } else s.setAttribute('aria-hidden', 'true');
    return s;
  }
  function add(parent, tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  }
  var r2 = function (n) { return Math.round(n * 100) / 100; };

  /* ---------- 1. Needle grid: every cell holds the logo's needle. Ghost needles rest; active ones tell the message. ---------- */
  var PATHS = {
    rise: function (c, r, C, R) { var t = Math.round((R - 1) - c * (R - 1) / (C - 1)); return r === t || (c % 2 === 0 && r === t + 1); },
    steps: function (c, r, C, R) { return r === R - 1 - Math.floor(c * R / C); },
    one: function (c, r, C, R) { return c === Math.floor(C * 0.68) && r === Math.floor(R * 0.32); },
    converge: function (c, r, C, R) { var dx = c - (C - 1) / 2, dy = r - (R - 1) / 2; var d = Math.sqrt(dx * dx + dy * dy); return d < Math.min(C, R) / 2.6; },
    row: function (c, r, C, R) { return r === Math.floor(R / 2) && c <= Math.floor(C * 0.7); }
  };
  function needles(el) {
    var C = +el.dataset.cols || 8, R = +el.dataset.rows || 6, path = el.dataset.path || 'rise', cell = 24;
    var s = svg(C * cell, R * cell, el.dataset.label);
    var test = PATHS[path] || PATHS.rise;
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
      var cx = c * cell + cell / 2, cy = r * cell + cell / 2, on = test(c, r, C, R);
      var a = 60;
      if (path === 'converge') a = Math.atan2((C - 1) / 2 - c, -((R - 1) / 2 - r)) * 180 / Math.PI;
      var rad = (a - 90) * Math.PI / 180, L = cell * 0.36;
      add(s, 'line', { x1: r2(cx), y1: r2(cy), x2: r2(cx + Math.cos(rad) * L), y2: r2(cy + Math.sin(rad) * L),
        'stroke-width': on ? 2.4 : 1.6, 'stroke-linecap': 'round',
        style: on ? 'stroke:var(--pat-accent,currentColor)' : 'stroke:currentColor;opacity:.16' });
      if (on) add(s, 'circle', { cx: cx, cy: cy, r: 2.2, style: 'fill:var(--pat-accent,currentColor)' });
    }
    el.appendChild(s);
  }

  /* ---------- 2. Dot field: HVAC subjects drawn in a dot matrix. Each dot sits on the 8 px base grid. ---------- */
  function inRect(x, y, a, b, c, d) { return x >= a && x <= c && y >= b && y <= d; }
  function inTri(x, y, ax, ay, bx, by, cx, cy) {
    var s1 = (x - bx) * (ay - by) - (ax - bx) * (y - by), s2 = (x - cx) * (by - cy) - (bx - cx) * (y - cy), s3 = (x - ax) * (cy - ay) - (cx - ax) * (y - ay);
    return !((s1 < 0 || s2 < 0 || s3 < 0) && (s1 > 0 || s2 > 0 || s3 > 0));
  }
  var SHAPES = {
    /* returns 0 = background, 1 = light plane, 2 = main plane, 3 = accent point */
    house: function (x, y) {
      if (inRect(x, y, .70, .72, .90, .95)) { var dx = x - .80, dy = (y - .835) * 1.2, d = Math.sqrt(dx * dx + dy * dy); return d > .045 && d < .065 ? 1 : 2; }
      if (inRect(x, y, .36, .72, .44, .95) || inRect(x, y, .23, .57, .31, .67) || inRect(x, y, .49, .57, .57, .67)) return 0;
      if (inTri(x, y, .40, .10, .10, .47, .70, .47)) return x < .40 ? 2 : 1;
      if (inRect(x, y, .16, .47, .64, .95)) return 2;
      if (inRect(x, y, .04, .965, .96, .99)) return 1;
      return 0;
    },
    condenser: function (x, y) {
      if (!inRect(x, y, .2, .14, .8, .9)) return inRect(x, y, .14, .92, .86, .96) ? 1 : 0;
      if (inRect(x, y, .2, .14, .8, .2)) return 1;
      var dx = x - .5, dy = (y - .54) * 1.0, d = Math.sqrt(dx * dx + dy * dy);
      if (d < .05) return 3;
      if (d < .26) { var t = Math.atan2(dy, dx); return Math.abs(Math.sin(2 * t)) < .14 ? 2 : 0; }
      if (d < .29) return 2;
      return 1;
    },
    dial: function (x, y) {
      var dx = x - .5, dy = y - .47, d = Math.sqrt(dx * dx + dy * dy), t = Math.atan2(dy, dx) * 180 / Math.PI + 90;
      if (t < 0) t += 360;
      if (d < .05) return 3;
      var na = 60, diff = Math.abs(((t - na + 540) % 360) - 180);
      if (d < .32 && diff < 7 * (.12 / Math.max(d, .06))) return 3;
      if (d > .40 && d < .46) return 2;
      if (d > .33 && d < .39 && (t % 30 < 4 || t % 30 > 26)) return 1;
      if (inTri(x, y, .19, .74, .07, .97, .33, .86)) return 2;
      return 0;
    },
    thermometer: function (x, y) {
      var dx = x - .5, dy = y - .8, d = Math.sqrt(dx * dx + dy * dy);
      if (d < .1) return 3;
      if (inRect(x, y, .44, .12, .56, .74)) return y > .45 ? 3 : 1;
      if (inRect(x, y, .6, .2, .7, .22) || inRect(x, y, .6, .35, .7, .37) || inRect(x, y, .6, .5, .7, .52)) return 2;
      return 0;
    }
  };
  function dots(el) {
    var C = +el.dataset.cols || 64, R = +el.dataset.rows || 40, cell = 8, shape = SHAPES[el.dataset.shape] || SHAPES.house;
    var fade = el.dataset.fade === 'true';
    var s = svg(C * cell, R * cell, el.dataset.label);
    var list = [];
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
      var x = (c + .5) / C, y = (r + .5) / R, v = shape(x, y);
      var rad = [0.9, 2.2, 3.0, 3.1][v], op = [0.16, 0.5, 1, 1][v];
      if (fade && v) op *= 0.45 + 0.55 * x;
      var e = add(s, 'circle', { cx: c * cell + cell / 2, cy: r * cell + cell / 2, r: rad,
        style: v === 3 ? 'fill:var(--pat-accent,currentColor)' : 'fill:currentColor;opacity:' + r2(op) });
      list.push([e, c * cell + cell / 2, r * cell + cell / 2, v]);
    }
    el.appendChild(s);
    if (el.hasAttribute('data-live') && !reduce) live(el, s, list, C * cell);
  }
  /* Pointer lights the dots nearest to it in the accent colour: a flashlight over the plate. */
  function live(el, s, list, W) {
    var raf = 0, px = -999, py = -999;
    function paint() {
      raf = 0;
      for (var i = 0; i < list.length; i++) {
        var d = list[i], dx = d[1] - px, dy = d[2] - py, near = dx * dx + dy * dy < 900;
        if (near !== !!d[4]) { d[4] = near; d[0].classList.toggle('is-lit', near); }
      }
    }
    el.addEventListener('pointermove', function (e) {
      var b = s.getBoundingClientRect(), k = W / b.width;
      px = (e.clientX - b.left) * k; py = (e.clientY - b.top) * k;
      if (!raf) raf = requestAnimationFrame(paint);
    });
    el.addEventListener('pointerleave', function () { px = py = -999; if (!raf) raf = requestAnimationFrame(paint); });
  }

  /* ---------- 3. Tick burst: the dial's 60 minute marks, enlarged from an edge. Lit ticks = seconds elapsed. ---------- */
  function ticks(el) {
    var value = +el.dataset.value || 42, origin = el.dataset.origin || 'left', W = 600, H = 600;
    var s = svg(W, H, el.dataset.label || ('Dial at ' + value + ' seconds'));
    var cx = origin === 'left' ? 0 : origin === 'bottom' ? W / 2 : W / 2, cy = origin === 'bottom' ? H : H / 2;
    var start = origin === 'left' ? 0 : origin === 'bottom' ? -90 : 0, span = origin === 'center' ? 360 : 180;
    for (var i = 0; i < 60; i++) {
      var a = (start + span * i / (span === 360 ? 60 : 59)) * Math.PI / 180;
      var major = i % 5 === 0, r1 = major ? 150 : 210, r2v = major ? 540 : 460 - (i % 3) * 40;
      var lit = i < value * (span === 360 ? 1 : 59 / 60);
      add(s, 'line', { x1: r2(cx + Math.sin(a) * r1), y1: r2(cy - Math.cos(a) * r1), x2: r2(cx + Math.sin(a) * r2v), y2: r2(cy - Math.cos(a) * r2v),
        'stroke-width': major ? 9 : 5, 'stroke-linecap': 'butt',
        style: lit ? 'stroke:var(--pat-accent,currentColor)' : 'stroke:currentColor;opacity:.14' });
    }
    el.appendChild(s);
  }

  /* ---------- 4. Dial arc: one oversized dial ring crossing the edge, with ticks and the needle at a value. ---------- */
  function arc(el) {
    var ang = el.dataset.angle != null ? +el.dataset.angle : 60, W = 600, H = 800;
    var s = svg(W, H, el.dataset.label);
    var cx = W * .78, cy = H * .78, R = W * .72;
    add(s, 'circle', { cx: cx, cy: cy, r: R, fill: 'none', 'stroke-width': 1.5, style: 'stroke:currentColor;opacity:.5' });
    add(s, 'circle', { cx: cx, cy: cy, r: R * .62, fill: 'none', 'stroke-width': 1.5, style: 'stroke:currentColor;opacity:.3' });
    for (var i = 0; i < 60; i++) {
      var a = i * 6 * Math.PI / 180, major = i % 5 === 0, L = major ? 34 : 14;
      add(s, 'line', { x1: r2(cx + Math.sin(a) * R), y1: r2(cy - Math.cos(a) * R), x2: r2(cx + Math.sin(a) * (R - L)), y2: r2(cy - Math.cos(a) * (R - L)),
        'stroke-width': major ? 3 : 1.5, style: 'stroke:currentColor;opacity:' + (major ? .8 : .45) });
    }
    var na = ang * Math.PI / 180;
    add(s, 'line', { x1: cx, y1: cy, x2: r2(cx + Math.sin(na) * R * .82), y2: r2(cy - Math.cos(na) * R * .82), 'stroke-width': 8, 'stroke-linecap': 'round', style: 'stroke:var(--pat-accent,currentColor)' });
    add(s, 'circle', { cx: cx, cy: cy, r: 18, style: 'fill:var(--pat-accent,currentColor)' });
    el.appendChild(s);
  }

  /* ---------- 5. Count grid: N dots, the first M filled. A real proportion, e.g. 42 of 60 seconds. ---------- */
  function count(el) {
    var T = +el.dataset.total || 60, M = +el.dataset.on || 0, C = +el.dataset.cols || 10, R = Math.ceil(T / C), cell = 20;
    var s = svg(C * cell, R * cell, el.dataset.label || (M + ' of ' + T));
    for (var i = 0; i < T; i++) {
      var c = i % C, r = Math.floor(i / C), on = i < M;
      add(s, 'circle', { cx: c * cell + cell / 2, cy: r * cell + cell / 2, r: on ? 6.5 : 6, 'stroke-width': 1.5,
        style: on ? 'fill:var(--pat-accent,currentColor)' : 'fill:none;stroke:currentColor;opacity:.3' });
    }
    el.appendChild(s);
  }

  /* ---------- 6. Star lattice: Grid Stars repeated along a stepped path. Each crossing is two hairlines
     and a four-point star; neighbours' lines meet at the cell edge. data-map rows split by "/":
     x = ink, o = accent (--pat-accent), . = empty. ---------- */
  function lattice(el) {
    var rows = (el.dataset.map || 'ox../xox./.xox').split('/'), R = rows.length, C = 0, cell = 100, h = cell / 2, rs = 17, k = 3.4;
    rows.forEach(function (row) { C = Math.max(C, row.length); });
    var s = svg(C * cell, R * cell, el.dataset.label);
    rows.forEach(function (row, r) {
      for (var c = 0; c < row.length; c++) {
        var t = row.charAt(c); if (t !== 'x' && t !== 'o') continue;
        var x = c * cell + h, y = r * cell + h;
        var g = add(s, 'g', { style: t === 'o' ? 'color:var(--pat-accent,currentColor)' : '' });
        add(g, 'path', { d: 'M' + (x - h) + ' ' + y + 'H' + (x + h) + 'M' + x + ' ' + (y - h) + 'V' + (y + h), fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2 });
        add(g, 'path', { fill: 'currentColor', d: 'M' + x + ' ' + (y - rs) + 'Q' + (x + k) + ' ' + (y - k) + ' ' + (x + rs) + ' ' + y + 'Q' + (x + k) + ' ' + (y + k) + ' ' + x + ' ' + (y + rs) +
          'Q' + (x - k) + ' ' + (y + k) + ' ' + (x - rs) + ' ' + y + 'Q' + (x - k) + ' ' + (y - k) + ' ' + x + ' ' + (y - rs) + 'Z' });
      }
    });
    el.appendChild(s);
  }

  var MAKERS = { needles: needles, dots: dots, ticks: ticks, arc: arc, count: count, lattice: lattice };
  function run(root) {
    (root || document).querySelectorAll('[data-pattern]').forEach(function (el) {
      if (el.firstChild && el.firstChild.nodeName === 'svg') return;
      var m = MAKERS[el.dataset.pattern]; if (m) m(el);
    });
  }
  window.qmlPatterns = { run: run };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { run(); }); else run();
})();
