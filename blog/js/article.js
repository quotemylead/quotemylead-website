/* QuoteMyLead blog prototype · article page (cover, takeaways, rail, body modules, flow diagram, end sequence). */
(function () {
  'use strict';
  var Q = window.QML, D = Q.data, U = Q.u, $ = U.$, $$ = U.$$, h = U.h, esc = U.esc;
  var p = D.post(U.params.get('p')) || D.POSTS[0];
  Q.postSlug = p.slug;
  document.title = p.title + ' · QuoteMyLead Blog';
  U.boot();
  var reduce = U.reduce.matches, N = p.stations.length;
  var LIVE = D.LIVE;
  function slug(s) { return s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  var ids = p.stations.map(function (s, i) { return 's' + (i + 1) + '-' + slug(s).slice(0, 48); });
  function minLeft(i) { return Math.max(1, Math.ceil(p.min * (1 - (i - 1) / N))); }
  function chipText(i) { return i + ' / ' + N + ' · ' + minLeft(i) + ' min left'; }

  /* ================= A1 Cover open ================= */
  var cw = D.PRIMARY_CW[p.cover], dark = !!D.DARK[cw], c = D.COVERS[p.cover], num = p.cover.slice(1);
  var cover = $('#cover');
  cover.classList.toggle('light', !dark); if (dark) cover.classList.add('on-dark');
  var titleHTML = esc(p.title).replace(esc(p.italic), '<em>' + esc(p.italic) + '</em>');
  cover.innerHTML = U.coverHTML({ file: D.file(p.cover, '16x9'), cw: cw, slot: 'Article cover · ' + p.cover, idea: c.idea, ratio: '16x9', cls: 'art art-wide', fit: 'xMaxYMid slice', wide: true }) +
    U.coverHTML({ file: D.file(p.cover, '1x1'), cw: cw, slot: 'Article cover · ' + p.cover + ' · 1:1', idea: c.idea, ratio: '1x1', cls: 'art art-sq' }) +
    '<div class="scrim"></div><div class="in"><div class="wrap">' +
    '<h1>' + titleHTML + '</h1>' +
    '<div class="a-meta"><span class="who"><span class="av"><img src="assets/quotemylead-icon.svg" alt=""></span>QuoteMyLead team</span><span class="sep">·</span><span>' + D.DATE + '</span><span class="sep">·</span><span>' + p.min + ' min read</span>' +
    '<span class="tags">' + p.tags.slice(0, 2).map(function (t, i) { return '<span class="tag ' + (i ? 'alt' : 'topic') + '">' + esc(t) + '</span>'; }).join('') + '</span>' +
    '<span class="linkrow"><button type="button" class="ghost" id="coverCopy">Copy link</button></span></div>' +
    '<p class="cue">↓ ' + N + ' stations</p></div></div>' +
    '';
  $('#coverCopy').addEventListener('click', function () { U.track('share_click', { method: 'copy' }); U.copyText(location.href, this); });
  var tone = U.navOver(cover); tone(dark ? 'dark' : 'light');

  /* ================= A2 + A3 body ================= */
  var body = $('#body');
  /* Copy: verbatim from the live article (js/copy.js). */
  var CP = (Q.copy && Q.copy[p.slug]) || { secs: {} };
  function nk(t) { return t.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9]/g, ''); }
  var secs = p.stations.map(function (s) {
    var c = CP.secs[nk(s)] || { p: [], li: [] };
    return { p: c.p.filter(function (t) { return !/:$/.test(t); }), li: c.li, short: /short (answer|version)/i.test(s) };
  });
  function first(t) { var m = (t || '').match(/^.+?[.?!](?=\s|$)/); return m ? m[0] : (t || ''); }
  function lead(k) { var c = secs[k]; return (c.short && c.li[0]) || c.p[0] || c.li[0] || ''; }
  var STATS = {
    'hvac-call-booking-rate': { fig: '28–38%', pct: 33, line: 'Share of lead calls the median shop books. ServiceTitan, October 2026, all trades.' },
    'hvac-sticker-shock': { fig: '45%', pct: 45, line: 'Homeowners who expect a full replacement under $7,500. ACHR NEWS, November 2026.' },
    'hvac-online-pricing': { fig: '74%', pct: 74, line: 'Homeowners more likely to contact a contractor who lists prices online. ACHR NEWS, 2026.' }
  };
  var PLATE = { P1: 'C07', P2: 'C06', P3: 'C05', P4: 'C02', P5: 'C09' };
  var take = '<section class="take" aria-labelledby="takeH"><h2 id="takeH">Key takeaways</h2><ul>' +
    p.stations.slice(0, 4).map(function (s, k) { return '<li><b>' + esc(s.replace(/[?.!]$/, '')) + '.</b> ' + esc(first(lead(k))) + '</li>'; }).join('') +
    '</ul><p class="upd">Updated ' + D.DATE + '</p></section>';
  var html = take;
  var midAt = Math.max(3, Math.round(N / 2)); // station index (1-based) whose end holds the mid module
  var quoted = false;
  p.stations.forEach(function (s, k) {
    var i = k + 1, c = secs[k];
    html += '<h2 class="st" id="' + ids[k] + '" tabindex="-1"><span class="ix">' + String(i).padStart(2, '0') + ' / ' + String(N).padStart(2, '0') + '</span>' + esc(s) + '</h2>';
    var list = c.li.length ? '<ul class="b-list">' + c.li.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '';
    if (c.short) html += list;
    c.p.forEach(function (t, j) {
      if (i === 2 && j === 0) { var f = first(t); html += '<p class="b"><mark class="marker">' + esc(f) + '</mark>' + esc(t.slice(f.length)) + '</p>'; }
      else html += '<p class="b">' + esc(t) + '</p>';
      if (j === 0 && !quoted && i >= Math.min(4, N - 1) && c.p[1]) {
        var q = (c.p[1].match(/[^.?!]+[.?!]/g) || []).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 40 && x.length < 120 && !/\(|:/.test(x); })[0];
        if (q) { quoted = true; html += '<blockquote class="pull"><p>' + esc(q) + '</p><cite>QuoteMyLead team</cite></blockquote>'; }
      }
    });
    if (!c.short && c.li.length && c.p.length < 2) html += list;
    /* sections without copy show their heading only */
    if (i === 1) { var pc = PLATE[p.id], pcv = D.COVERS[pc]; html += '<figure class="a-fig hang">' + U.coverHTML({ file: D.file(pc, '7x4'), cw: D.PRIMARY_CW[pc], slot: 'Plate · ' + pc, idea: pcv.idea, ratio: '7x4' }) + '</figure>'; }
    if (i === 2 && STATS[p.slug]) { var st = STATS[p.slug], on = Math.round(st.pct * 30 / 100); html += '<div class="statc"><div class="cg" aria-hidden="true">' + Array.apply(null, Array(30)).map(function (_, j) { return '<i class="' + (j < on ? 'f' : '') + '"></i>'; }).join('') + '</div><div><b class="tnum">' + st.fig + '</b><p>' + esc(st.line) + '</p></div></div>'; }
    if (i === 2) html += '<div id="readerSlot"></div>';
    if (i === Math.min(3, N)) html += flowHTML();
    if (i === midAt) html += '<div id="midSlot"></div>';
    if (i === N - 1) html += '<div id="lateSlot"></div>';
  });
  body.innerHTML = html;
  body.appendChild(U.nudge('article'));

  /* ---- Flow diagram (03 §4.13) ---- */
  function flowHTML() {
    var nodes = [['Lead asks', 'A homeowner asks for a price on your site, by form or by phone.'], ['Text back in under 60 seconds', 'The estimate and a booking link go back by text while the homeowner is still looking.'], ['Visit booked', 'They pick a home-visit window that fits your calendar.'], ['Quote accepted', 'Good, Better or Best, signed online after the visit.']];
    return '<section class="flow" aria-labelledby="flowH"><h3 id="flowH">From the first ask to a signed quote</h3><div class="fl">' +
      '<svg class="line" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hotcool" x1="0" x2="1"><stop offset="0" stop-color="#e7785b"/><stop offset="1" stop-color="#9ed9c3"/></linearGradient></defs><path d="M0 2H100" stroke="url(#hotcool)" stroke-width="2" vector-effect="non-scaling-stroke" fill="none" pathLength="1000"/></svg>' +
      '<ol>' + nodes.map(function (n, j) { return '<li style="transition-delay:' + (j * D.TIMING.stagger) + 'ms"><button type="button" aria-expanded="false" aria-controls="fn' + j + '">' + n[0] + '</button><div class="nd" id="fn' + j + '"><p>' + n[1] + '</p></div></li>'; }).join('') +
      '</ol></div></section>';
  }
  var flow = $('.flow', body);
  if (flow) {
    if (reduce) flow.classList.add('drawn');
    else new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { flow.classList.add('drawn'); o.disconnect(); } }, { threshold: 0.4 }).observe(flow);
    flow.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var open = b.getAttribute('aria-expanded') === 'true';
      $$('button', flow).forEach(function (x) { x.setAttribute('aria-expanded', 'false'); $('#' + x.getAttribute('aria-controls')).classList.remove('open'); });
      if (!open) { b.setAttribute('aria-expanded', 'true'); $('#' + b.getAttribute('aria-controls')).classList.add('open'); }
    });
  }

  /* ---- A4 Reader card after station 2 ---- */
  var readerSlot = $('#readerSlot');
  if (readerSlot && !Q.role && U.SS.get('qml-reader-skip') !== '1') {
    readerSlot.className = 'reader-inline';
    readerSlot.appendChild(U.readerCard('article'));
  }

  /* ---- A5 mid module + A6 late Quote peek, by role (03 §3) ---- */
  function inline(kind, kick, title, sub, inst) {
    var el = h('<section class="inline-mod" aria-labelledby="' + kind + 'H"><p class="kick">' + kick + '</p><h3 id="' + kind + 'H" tabindex="-1">' + title + '</h3>' + (sub ? '<p class="hint" style="font-size:15px;margin-top:6px">' + sub + '</p>' : '') + '</section>');
    el.appendChild(inst.el); return el;
  }
  /* Margin note: a one-row aside instead of a full form mid-article. No heading, so the H2 station outline stays clean;
     fixed height, so nothing jumps while the reader reads. */
  function marginNote() {
    var el = h('<aside class="mnote" aria-label="A note from QuoteMyLead">' +
      '<p class="mn-line"><span class="mn-dot" aria-hidden="true"></span><span><b>Running another trade?</b> The same instant estimates and booking work for you.</span>' +
      '<a class="mn-go" href="index.html#updates">Tell us your trade <span aria-hidden="true">→</span></a></p>' +
      '<form class="mn-form" novalidate><label class="sr" for="mnMail">Email for the next article</label><span class="mn-or">Or get the next article:</span>' +
      '<input class="mn-inp" id="mnMail" type="email" autocomplete="email" placeholder="you@yourshop.com" aria-describedby="mnErr"><button type="submit" class="mn-btn">Subscribe</button>' +
      '<span class="mn-err" id="mnErr" role="alert"></span></form></aside>');
    var f = $('form', el), i = $('#mnMail', el), er = $('.mn-err', el);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.value.trim())) { er.textContent = 'Enter an email like you@yourshop.com.'; i.setAttribute('aria-invalid', 'true'); i.focus(); return; }
      U.track('capture_success', { channel: 'email', status: 'pending', placement: 'article_margin' });
      f.outerHTML = '<p class="mn-done" role="status"><span aria-hidden="true">✓</span> Check your inbox. One confirm click and you’re in.</p>';
    });
    return el;
  }
  var midSlot = $('#midSlot'), lateSlot = $('#lateSlot'), midRole = undefined;
  function renderInline() {
    var r = Q.role || 'none';
    if (midRole === r) return; midRole = r;
    if (midSlot.contains(document.activeElement) || lateSlot.contains(document.activeElement)) return;
    midSlot.replaceChildren(); lateSlot.replaceChildren();
    var calcIdx = p.stations.findIndex(function (s) { return /calculator/i.test(s); });
    if (r === 'owner') midSlot.appendChild(inline('mid', 'Try it', 'Three questions, sample prices.', 'What a homeowner sees on your site, with a demo shop’s prices.', U.modules.peek('article_mid')));
    else if (r === 'not_hvac') midSlot.appendChild(marginNote());
    else if (r === 'office' && p.magnet === 'calculator' && calcIdx >= 0) {
      var el = h('<section class="inline-mod"><p class="kick">Free calculator</p><h3>Run your own numbers.</h3><p class="hint" style="font-size:15px;margin-top:6px">The calculator is in station ' + (calcIdx + 1) + ' of this article.</p><p style="margin-top:16px"><a class="text-link" href="#' + ids[calcIdx] + '" data-st="' + calcIdx + '">Go to the calculator</a></p></section>');
      midSlot.appendChild(el);
    } else {
      var check = r === 'office' && p.magnet === 'checklist';
      midSlot.appendChild(inline('mid', check ? 'Free checklist' : 'Free guide', check ? 'The lead leak checklist.' : 'Five leaks, one short guide.', check ? 'Every step from click to booked job on one page, to run this week.' : 'Where HVAC leads slip away between the first visit and the first call, and how to keep them with the website, phone and team you already have.', U.modules.guide('article_mid', check ? 'checklist' : 'guide')));
    }
    if (r === 'none' || r === 'office') lateSlot.appendChild(inline('late', 'Try it', 'Three questions, sample prices.', 'What a homeowner sees on your site, with a demo shop’s prices.', U.modules.peek('article_end')));
    U.mountCovers(body);
  }
  renderInline();
  U.on('role', function () { midRole = undefined; setTimeout(renderInline, 0); });

  /* ================= Route rail ================= */
  var rail = $('#rail'), mbar = $('#mbar'), heads = ids.map(function (id) { return document.getElementById(id); });
  var curI = 0, expanded = {};
  rail.innerHTML = '<nav aria-label="In this article"><span class="chip-st" id="railChip"></span><ol id="railList"><i class="fill" aria-hidden="true"></i></ol></nav>' +
    '<a class="rail-ng" href="' + LIVE + '/#demo"><span class="ng-dot" aria-hidden="true"></span><span>Made by QuoteMyLead<b>See the HVAC demo →</b></span></a>';
  mbar.innerHTML = '<div class="prog-h" aria-hidden="true"><i></i></div><div class="wrap" style="position:relative"><button type="button" class="dd" aria-expanded="false" aria-controls="ddl"><b></b><span></span><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 5l4 4 4-4"/></svg></button><nav class="ddl" id="ddl" aria-label="In this article" hidden></nav></div>';
  var list = $('#railList'), fill = $('.fill', list), dd = $('button.dd', mbar), ddl = $('#ddl');
  function visibleSet() {
    var v = {}; if (N <= 9) { for (var k = 0; k < N; k++) v[k] = 1; return v; }
    v[0] = v[N - 1] = 1; for (var j = curI - 2; j <= curI + 2; j++) if (j >= 0 && j < N) v[j] = 1;
    Object.keys(expanded).forEach(function (k) { v[k] = 1; });
    return v;
  }
  function renderRail() {
    var v = visibleSet(), html = '', k = 0;
    while (k < N) {
      if (v[k]) {
        var st = k < curI ? 'done' : k === curI ? 'cur' : 'fut';
        html += '<li class="' + st + '" data-k="' + k + '"><span class="mk" aria-hidden="true">' + (st === 'cur' ? U.STAR : '<i></i>') + '</span><a href="#' + ids[k] + '" data-st="' + k + '"' + (st === 'cur' ? ' aria-current="location"' : '') + '>' + (st === 'done' ? '<span class="sr">Done: </span>' : '') + esc(p.stations[k]) + '</a>' +
          (st === 'cur' ? '<div class="now"><p>Now showing: ' + (k + 1) + ' of ' + N + '. ' + esc(first(lead(k))) + '</p></div>' : '') + '</li>';
        k++;
      } else {
        var s = k; while (k < N && !v[k]) k++;
        html += '<li class="fut"><span class="mk" aria-hidden="true"><i></i></span><button type="button" class="more" aria-expanded="false" data-from="' + s + '" data-to="' + k + '">+' + (k - s) + ' more stations</button></li>';
      }
    }
    var hadFocus = list.contains(document.activeElement) ? document.activeElement.dataset.st : null;
    list.innerHTML = html; list.insertBefore(fill, list.firstChild);
    if (hadFocus != null) { var f = $('[data-st="' + hadFocus + '"]', list); if (f) f.focus({ preventScroll: true }); }
    $('#railChip').textContent = chipText(curI + 1);
    $('b', dd).textContent = (curI + 1) + ' / ' + N; $('span', dd).textContent = p.stations[curI];
    dd.setAttribute('aria-label', 'In this article: ' + chipText(curI + 1) + ', ' + p.stations[curI]);
    ddl.innerHTML = p.stations.map(function (s, j) { return '<a href="#' + ids[j] + '" data-st="' + j + '"' + (j === curI ? ' aria-current="location"' : '') + '><span class="t" aria-hidden="true">' + (j < curI ? '✓' : j === curI ? '●' : '') + '</span><span>' + (j < curI ? '<span class="sr">Done: </span>' : '') + esc(s) + '</span></a>'; }).join('');
    paintFill();
  }
  list.addEventListener('click', function (e) {
    var m = e.target.closest('.more'); if (!m) return;
    for (var j = +m.dataset.from; j < +m.dataset.to; j++) expanded[j] = 1;
    var from = +m.dataset.from; renderRail(); var a = $('[data-st="' + from + '"]', list); if (a) a.focus();
  });
  function computeCur() {
    var line = innerHeight * 0.3, i = 0;
    heads.forEach(function (hd, k) { if (hd.getBoundingClientRect().top <= line) i = k; });
    return i;
  }
  function paintFill() {
    var items = $$('li[data-k]', list); if (!items.length) return;
    var curLi = $('li.cur', list) || items[0];
    var top0 = list.getBoundingClientRect().top + 10;
    var a = curLi.getBoundingClientRect().top + 10 - top0;
    var nextLi = curLi.nextElementSibling;
    var b = nextLi ? nextLi.getBoundingClientRect().top + 10 - top0 : a;
    var hd = heads[curI], nx = heads[curI + 1], line = innerHeight * 0.3, frac = 0;
    if (nx && hd.getBoundingClientRect().top <= line) frac = Math.min(1, Math.max(0, (line - hd.getBoundingClientRect().top) / (nx.getBoundingClientRect().top - hd.getBoundingClientRect().top)));
    var started = heads[0].getBoundingClientRect().top <= line;
    fill.style.setProperty('--fill', started ? (a + (b - a) * frac) + 'px' : '0px');
    var art = $('#article').getBoundingClientRect(), pct = Math.min(100, Math.max(0, (line - art.top) / art.height * 100));
    $('.prog-h i', mbar).style.width = pct + '%';
    if (pct >= 75 && !paintFill.s75) { paintFill.s75 = 1; U.track('scroll_75'); }
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; var n = computeCur(); if (n !== curI) { curI = n; renderRail(); } else paintFill(); });
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
  function jump(k) {
    var hd = heads[k]; U.track('route_station_click', { station_index: k + 1 });
    hd.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    hd.focus({ preventScroll: true }); history.replaceState(null, '', '#' + ids[k]);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-st]'); if (!a) return;
    e.preventDefault(); var k = +a.dataset.st; if (ddl.contains(a)) closeDD(false); jump(k);
  });
  function closeDD(focusBtn) { dd.setAttribute('aria-expanded', 'false'); ddl.hidden = true; if (focusBtn) dd.focus(); }
  dd.addEventListener('click', function () { var o = dd.getAttribute('aria-expanded') === 'true'; if (o) closeDD(false); else { dd.setAttribute('aria-expanded', 'true'); ddl.hidden = false; var c = $('[aria-current]', ddl); if (c) c.scrollIntoView({ block: 'nearest' }); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ddl.hidden) closeDD(true); });
  document.addEventListener('click', function (e) { if (!ddl.hidden && !mbar.contains(e.target)) closeDD(false); });

  /* 390: nav hides on scroll down, returns on scroll up; the bar stays */
  var lastY = scrollY, nav = $('#nav');
  addEventListener('scroll', function () {
    var y = scrollY, small = innerWidth <= 767, down = y > lastY && y > 200;
    if (Math.abs(y - lastY) < 6) return;
    nav.classList.toggle('hide', small && down && !nav.contains(document.activeElement));
    mbar.classList.toggle('top0', small && down);
    lastY = y;
  }, { passive: true });

  /* ================= A7 End sequence ================= */
  var end = $('#end');
  end.innerHTML = '<section class="e1" aria-label="Share and author"><div class="author"><span class="av"><img src="assets/quotemylead-icon.svg" alt=""></span><div><b>QuoteMyLead team</b><span>We build instant estimates and booking for HVAC shops.</span></div></div><div id="shareHost"></div></section>' +
    '<section class="e2" aria-labelledby="e2H"><div><h2 class="h2 sm" id="e2H">What next?</h2><p class="lede">One step that fits who you are. The rest stays one tap away.</p></div><div><div id="e2Panel"></div>' +
    '<div class="connect-line"><p>Rather talk to a person?</p><div class="linkrow"><a class="textbtn" href="sms:+15550100170">Text us <span class="tnum">(555) 010-0170</span></a><span class="ph-tag">Placeholder number</span><a class="textbtn" href="mailto:hello@quotemylead.com">hello@quotemylead.com</a><a class="textbtn" href="' + LIVE + '/">Visit the product</a></div></div></div></section>' +
    '<section class="e3" aria-labelledby="relH"><div class="sec-head"><h2 class="h2 sm" id="relH">Keep reading</h2></div><ul class="related" id="related"></ul><p class="back"><a class="ghost lg" href="index.html" id="backJ">← Back to the journal</a></p></section>';
  $('#shareHost').appendChild(U.shareRow(location.href.split('#')[0], p.title, { label: 'Pass it to whoever answers your phones' }));
  var E2 = { owner: { open: 'demo', rows: ['subscribe'] }, office: { open: 'subscribe', rows: ['demo'] }, not_hvac: { open: 'subscribe', rows: ['refer', 'demo'] }, none: { open: 'subscribe', rows: ['demo'] } };
  U.panel($('#e2Panel'), function (r) { return E2[r] || E2.none; }, 'article_end');
  function related() {
    var ord = D.ORDER[Q.role] || ['P1', 'P2', 'P3', 'P4', 'P5'];
    var picks = ord.filter(function (id) { return id !== p.id; }).slice(0, 3), rel = $('#related');
    rel.replaceChildren();
    picks.forEach(function (id) {
      var r = D.post(id), rc = D.COVERS[r.cover];
      rel.appendChild(h('<li class="card">' + U.coverHTML({ file: D.file(r.cover, '7x6'), cw: D.PRIMARY_CW[r.cover], slot: 'Related · ' + r.id + ' · ' + r.cover, idea: rc.idea, ratio: '7x6' }) +
        '<div class="tags"><span class="tag topic">' + esc(r.topic) + '</span></div><h3><a href="article.html?p=' + r.slug + '">' + esc(r.short) + '</a></h3><p class="meta">' + r.min + ' min read</p></li>'));
    });
    U.mountCovers(rel);
  }
  related(); U.on('role', related);
  $('#backJ').addEventListener('click', function () { var j = U.SS.get('qml-journal'); if (j) U.SS.set('qml-journal-restore', j); });

  /* ================= Boot ================= */
  renderRail();
  U.mountCovers(document);
  if (location.hash) {
    var k = ids.indexOf(location.hash.slice(1));
    if (k >= 0) requestAnimationFrame(function () { heads[k].scrollIntoView(); onScroll(); });
  }
})();

/* Side contact card (December 19, 2026): stays beside the article on desktop, follows it on smaller screens. Prototype: nothing is sent. */
(function () {
  var host = document.getElementById('side'); if (!host) return;
  var Q = window.QML, U = Q.u, LIVE = (Q.data && Q.data.LIVE) || "..";
  var free = /@(gmail|yahoo|hotmail|outlook|aol|icloud|live|msn|proton(mail)?)\./i;
  host.innerHTML = '<div class="sc"><p class="sc-k"><span class="sc-dot" aria-hidden="true"></span>For home service businesses</p>' +
    '<h2 class="sc-h">Let your website <em>quote and book.</em></h2>' +
    '<p class="sc-s">HVAC, plumbing, electrical or another home service? Tell us what homeowners ask you to price. We’ll show you how it works on your site.</p>' +
    '<form class="sc-f" novalidate>' +
    '<label class="sr" for="scName">Your name</label><input id="scName" class="sc-i" autocomplete="name" placeholder="Your name" required>' +
    '<label class="sr" for="scMail">Work email</label><input id="scMail" class="sc-i" type="email" autocomplete="email" placeholder="you@yourshop.com" required aria-describedby="scErr">' +
    '<label class="sr" for="scTrade">Your trade</label><select id="scTrade" class="sc-i"><option value="">Your trade</option><option>HVAC</option><option>Plumbing</option><option>Electrical</option><option>Roofing</option><option>Solar</option><option>Another home service</option></select>' +
    '<label class="sr" for="scMsg">What do you want to price?</label><textarea id="scMsg" class="sc-i" rows="3" placeholder="e.g. AC replacement, water heater installs…"></textarea>' +
    '<p class="sc-err" id="scErr" role="alert"></p>' +
    '<button class="sc-b" type="submit">Get in touch</button>' +
    '<p class="sc-n">We reply from hello@quotemylead.com. Prototype: nothing is sent.</p></form>' +
    '<a class="sc-demo" href="' + LIVE + '/#demo">Or see the HVAC demo →</a></div>';
  var f = host.querySelector('form'), er = host.querySelector('.sc-err');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = f.scName, m = f.scMail; [n, m].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    var v = m.value.trim(), msg = '';
    if (!n.value.trim()) { msg = 'Add your name.'; n.setAttribute('aria-invalid', 'true'); n.focus(); }
    else if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) { msg = 'Enter a working email, like you@yourshop.com.'; m.setAttribute('aria-invalid', 'true'); m.focus(); }
    er.textContent = msg; if (msg) return;
    U.track('contact_submit', { placement: 'article_side', trade: f.scTrade.value || 'none', work_domain: !free.test(v) });
    f.outerHTML = '<div class="sc-done" role="status"><p class="sc-stamp">Received</p><p>Thanks, ' + U.esc(n.value.trim().split(' ')[0]) + '. We’ll reply to <b>' + U.esc(v) + '</b>.</p><p class="sc-n">Prototype: nothing is sent.</p></div>';
  });
})();
