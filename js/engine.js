/* QuoteMyLead · [08] lead engine. Illustrative and front-end only: nothing is sent anywhere.
   Plays one homeowner's request through five steps. The homeowner's screen and the shop's lead card
   change together, the dial's 60-tick ring times the reply (0:42), and a lit pulse in the dot field
   carries the data between the screens (left to right), then the text back (right to left).
   Autoplays only while in view. Under reduced motion it stays on the finished picture (step 5) and
   the steps are plain buttons. */
(function () {
  'use strict';
  var stage = document.getElementById('engStage');
  if (!stage) return;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var sec = stage.closest('.eng');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still\b/.test(location.search);
  var steps = $$('#engSteps button'), views = $$('.eng-view', stage), rows = $$('[data-r]', stage);
  var playBtn = document.getElementById('engPlay'), live = document.getElementById('engLive');
  var clock = document.getElementById('engClock'), clockK = document.getElementById('engClockK');
  var nameEl = document.getElementById('engName'), status = document.getElementById('engStatus');
  var ticksSvg = document.getElementById('engTicks'), bar = document.getElementById('engBar'), now = document.getElementById('engNow');
  var BAR = { 1: 'Search', 2: 'northlinehvac.com', 3: 'northlinehvac.com', 4: 'northlinehvac.com', 5: 'Messages' };
  var DUR = [0, 2600, 3200, 3200, 3000, 5200];
  var STATUS = { 1: ['started', 'Started an estimate'], 2: ['started', 'Started an estimate'], 3: ['started', 'Picking a time'], 4: ['new', 'Qualified lead'], 5: ['booked', 'Visit booked'] };
  var SAY = {
    1: 'Step 1 of 5. A homeowner searches for AC replacement and finds your website. Your office already sees where the visit came from.',
    2: 'Step 2 of 5. The homeowner sees a price range on your site: $9,250 to $10,000 for the Better option. The lead card adds the job, the size and the price seen.',
    3: 'Step 3 of 5. The homeowner adds a name, phone and address and picks Thursday, 10am to 12pm.',
    4: 'Step 4 of 5. Your office gets a qualified lead: in your service area, system sized, price seen, time picked.',
    5: 'Step 5 of 5. 42 seconds after booking, a text goes out from your number and the visit is on the calendar.'
  };

  /* the dial's 60 minute ticks */
  var NS = 'http://www.w3.org/2000/svg', ticks = [];
  for (var i = 0; i < 60; i++) {
    var a = i * 6 * Math.PI / 180, major = i % 5 === 0, r1 = 47, r2 = major ? 41.5 : 43.5;
    var l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', (Math.sin(a) * r1).toFixed(2)); l.setAttribute('y1', (-Math.cos(a) * r1).toFixed(2));
    l.setAttribute('x2', (Math.sin(a) * r2).toFixed(2)); l.setAttribute('y2', (-Math.cos(a) * r2).toFixed(2));
    if (major) l.setAttribute('class', 'mj');
    ticksSvg.appendChild(l); ticks.push(l);
  }
  function setClock(sec, label) {
    sec = Math.max(0, Math.min(60, Math.round(sec)));
    clock.textContent = '0:' + (sec < 10 ? '0' : '') + sec;
    if (label != null) clockK.textContent = label;
    for (var i = 0; i < 60; i++) ticks[i].classList.toggle('on', i < sec);
  }

  var step = 5, timer = 0, playing = false, inView = false, userPaused = false, raf = 0;

  function show(n, announce) {
    step = n;
    stage.setAttribute('data-step', n);
    views.forEach(function (v) { v.classList.toggle('is-on', +v.dataset.v === n); });
    rows.forEach(function (r) { r.classList.toggle('is-on', +r.dataset.r <= n); });
    steps.forEach(function (b) {
      var k = +b.dataset.step;
      b.classList.toggle('is-done', k < n);
      if (k === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    nameEl.textContent = n >= 3 ? 'Dana R.' : 'New visitor';
    bar.textContent = BAR[n];
    var cur = steps[n - 1]; now.innerHTML = '<b>' + cur.querySelector('b').textContent + '</b>' + cur.querySelector('small').textContent;
    status.dataset.s = STATUS[n][0]; status.textContent = STATUS[n][1];
    cancelAnimationFrame(raf);
    if (n < 4) setClock(0, 'starts when they book');
    else if (n === 4) runClock(0, 30, DUR[4] * .9, 'since they booked');
    else if (reduce || !playing) setClock(42, 'to the first text'); else runClock(30, 42, 900, 'to the first text');
    pulse(n);
    if (announce) live.textContent = SAY[n];
  }
  function runClock(from, to, ms, label) {
    if (reduce) { setClock(to, label); return; }
    var t0 = performance.now(); setClock(from, label);
    (function f(t) { var p = Math.min(1, (t - t0) / ms); setClock(from + (to - from) * p); if (p < 1) raf = requestAnimationFrame(f); })(t0);
  }

  /* the data pulse travels through the dot field: home → dial → shop, or back for the text */
  var field = sec.querySelector('[data-field]'), pr = 0;
  function centre(el, fb) { var b = el.getBoundingClientRect(); return [b.left + b.width / 2 - fb.left, b.top + b.height / 2 - fb.top]; }
  function pulse(n) {
    cancelAnimationFrame(pr);
    var f = field && field._field; if (!f || !f.setSources || reduce || !playing) return;
    var fb = field.getBoundingClientRect();
    var A = centre(stage.querySelector('.eng-home'), fb), C = centre(stage.querySelector('.eng-dial'), fb), B = centre(stage.querySelector('.eng-shop'), fb);
    var path = n === 5 ? [B, C, A] : [A, C, B], ms = 1300, t0 = performance.now();
    (function go(t) {
      var p = Math.min(1, (t - t0) / ms), q = p < .5 ? p * 2 : (p - .5) * 2, P = p < .5 ? [path[0], path[1]] : [path[1], path[2]];
      var x = P[0][0] + (P[1][0] - P[0][0]) * q, y = P[0][1] + (P[1][1] - P[0][1]) * q;
      f.setSources(p < 1 ? [{ x: x, y: y, r: 90 }] : []);
      if (p < 1) pr = requestAnimationFrame(go);
    })(t0);
  }

  /* autoplay */
  function schedule() {
    clearTimeout(timer);
    if (!playing) return;
    sec.style.setProperty('--dur', DUR[step] + 'ms');
    steps.forEach(function (b) { b.classList.remove('is-run'); });
    var cur = steps[step - 1]; void cur.offsetWidth; cur.classList.add('is-run');
    timer = setTimeout(function () { show(step === 5 ? 1 : step + 1); schedule(); }, DUR[step]);
  }
  function play() { if (playing) return; playing = true; sec.classList.add('is-playing'); setBtn(); if (step === 5) show(1); else show(step); schedule(); }
  function pause() { playing = false; clearTimeout(timer); sec.classList.remove('is-playing'); steps.forEach(function (b) { b.classList.remove('is-run'); }); setBtn(); if (field && field._field && field._field.setSources) field._field.setSources([]); }
  function setBtn() { playBtn.classList.toggle('is-paused', !playing); playBtn.querySelector('span').textContent = playing ? 'Pause' : 'Play'; playBtn.setAttribute('aria-label', playing ? 'Pause the demo' : 'Play the demo'); }

  steps.forEach(function (b) {
    b.addEventListener('click', function () { userPaused = true; pause(); show(+b.dataset.step, true); });
  });
  sec.classList.add('js-eng');
  setClock(42, 'to the first text');
  show(5);

  if (reduce || !('IntersectionObserver' in window)) return;
  playBtn.hidden = false; setBtn();
  playBtn.addEventListener('click', function () { if (playing) { userPaused = true; pause(); } else { userPaused = false; play(); } });
  new IntersectionObserver(function (es) {
    inView = es[0].isIntersecting;
    if (inView && !userPaused) play(); else if (!inView && playing) pause();
  }, { threshold: .35 }).observe(stage);
  document.addEventListener('visibilitychange', function () { if (document.hidden && playing) pause(); else if (!document.hidden && inView && !userPaused) play(); });
})();
