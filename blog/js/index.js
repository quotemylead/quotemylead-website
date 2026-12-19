/* QuoteMyLead blog prototype · index page (hero, Popular, Field Projects, journal, band, sticky bar). */
(function () {
  'use strict';
  var Q = window.QML, D = Q.data, U = Q.u, $ = U.$, $$ = U.$$, h = U.h, esc = U.esc;
  U.boot();
  var reduce = U.reduce.matches;
  function excerpt(p) { var c = Q.copy && Q.copy[p.slug]; return c ? esc(c.ex) : ''; }
  var PER = 3, NP = 1, topic = 'all';
  var TOPICS = ['all'].concat(D.POSTS.map(function (p) { return p.topic; }).filter(function (t, i, a) { return a.indexOf(t) === i; })).slice(0, 5);

  function art(p) { return p.italic && p.head.indexOf(p.italic) >= 0 ? esc(p.head).replace(esc(p.italic), '<em>' + esc(p.italic) + '</em>') : esc(p.head); }
  function tags(p, n) { return '<div class="tags">' + p.tags.slice(0, n).map(function (t, i) { return '<span class="tag ' + (i ? 'alt' : 'topic') + '">' + esc(t) + '</span>'; }).join('') + '</div>'; }
  function href(p) { return 'article.html?p=' + p.slug; }

  /* ================= Hero ================= */
  var hero = $('#hero'), slidesEl = $('#slides'), segsEl = $('#segs'), pauseBtn = $('#pause'), heroLive = $('#heroLive');
  var tone = U.navOver(hero);
  D.HERO.forEach(function (s, i) {
    var p = D.post(s.post), dark = !!D.DARK[s.cw], c = D.COVERS[s.cover];
    var el = h('<div class="slide ' + (dark ? 'dark' : 'light') + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of 4">' +
      U.coverHTML({ file: D.file(s.cover, '16x9'), cw: s.cw, slot: s.slot + ' · ' + s.cover, idea: c.idea, ratio: '16x9', cls: 'art art-wide', fit: 'xMaxYMid slice', wide: true }) +
      U.coverHTML({ file: D.file(s.cover, '1x1'), cw: s.cw, slot: s.slot + ' · ' + s.cover + ' · 1:1', idea: c.idea, ratio: '1x1', cls: 'art art-sq' }) +
      '<div class="scrim"></div><a class="hit" href="' + href(p) + '" tabindex="-1" aria-hidden="true"></a>' +
      '<div class="txt"><div class="wrap">' +
      '<div class="blk"><p class="meta">' + esc(p.topic) + ' · ' + p.min + ' min read</p>' +
      '<h2 class="hl' + (p.head.length > 36 ? ' long' : '') + '">' + art(p) + '</h2>' +
      (p.support ? '<p class="sup">' + esc(p.support) + '</p>' : '') + '</div>' +
      U.fancyA('Read article', href(p), (dark ? 'lime' : '') + ' read').replace('<a ', '<a aria-label="Read article: ' + esc(p.head) + '" ') +
      '</div></div></div>');
    el.dataset.tone = dark ? 'dark' : 'light';
    $('a.read', el).addEventListener('click', function () { U.track('cover_click', { slot: 'hero', position: i + 1, post_slug: p.slug }); });
    slidesEl.appendChild(el);
    var b = h('<button type="button" class="seg" aria-label="Slide ' + (i + 1) + ' of 4: ' + esc(p.head) + '"' + (i ? ' tabindex="-1"' : '') + '><i><b></b></i></button>');
    b.addEventListener('click', function () { go(i, true); });
    segsEl.appendChild(b);
  });
  var slides = $$('.slide', slidesEl), segs = $$('.seg', segsEl), cur = 0, DUR = D.TIMING.heroHold;
  var userPaused = reduce, hoverPaused = false, hiddenPaused = false, elapsed = 0, last = 0, raf = 0, toneTimer = 0;
  var PLAY = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9.5-5.5z"/></svg>', PAUSE = '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="2.5" y="1.5" width="3" height="11"/><rect x="8.5" y="1.5" width="3" height="11"/></svg>';
  function setPauseBtn() { pauseBtn.innerHTML = userPaused ? PLAY : PAUSE; pauseBtn.setAttribute('aria-label', userPaused ? 'Play slides' : 'Pause slides'); }
  function applyTone(now) {
    var t = slides[cur].dataset.tone;
    var f = function () { hero.classList.toggle('tone-light', t === 'light'); hero.classList.toggle('on-dark', t === 'dark'); tone(t); };
    clearTimeout(toneTimer); if (now || reduce) f(); else toneTimer = setTimeout(f, D.TIMING.toneSwitch);
  }
  function go(i, user) {
    if (i === cur && !user) return;
    slides.forEach(function (s, k) { var on = k === i; s.classList.toggle('on', on); s.inert = !on; });
    segs.forEach(function (s, k) { s.setAttribute('aria-current', String(k === i)); s.classList.toggle('done', false); s.tabIndex = k === i ? 0 : -1; s.style.setProperty('--p', '0%'); });
    cur = i; elapsed = 0; applyTone(false);
    if (user) { heroLive.setAttribute('aria-live', 'polite'); heroLive.textContent = 'Slide ' + (i + 1) + ' of 4: ' + D.post(D.HERO[i].post).head; }
  }
  function playing() { return !userPaused && !hoverPaused && !hiddenPaused; }
  function tick(t) {
    raf = requestAnimationFrame(tick);
    var dt = last ? t - last : 0; last = t;
    if (!playing()) return;
    elapsed += dt;
    segs[cur].style.setProperty('--p', Math.min(100, elapsed / DUR * 100) + '%');
    if (elapsed >= DUR) go((cur + 1) % 4, false);
  }
  slides.forEach(function (s, k) { s.classList.toggle('on', k === 0); s.inert = k !== 0; });
  segs[0].setAttribute('aria-current', 'true');
  applyTone(true); setPauseBtn();
  raf = requestAnimationFrame(tick);
  pauseBtn.addEventListener('click', function () { userPaused = !userPaused; setPauseBtn(); heroLive.setAttribute('aria-live', 'polite'); });
  hero.addEventListener('mouseenter', function () { hoverPaused = true; });
  hero.addEventListener('mouseleave', function () { hoverPaused = hero.contains(document.activeElement); });
  hero.addEventListener('focusin', function () { hoverPaused = true; });
  hero.addEventListener('focusout', function (e) { if (!hero.contains(e.relatedTarget)) hoverPaused = hero.matches(':hover'); });
  segsEl.addEventListener('keydown', function (e) {
    var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!k) return;
    e.preventDefault(); var n = (cur + k + 4) % 4; go(n, true); segs[n].focus();
  });
  document.addEventListener('visibilitychange', function () { hiddenPaused = document.hidden || heroOut; });
  var heroOut = false;
  new IntersectionObserver(function (es) { heroOut = !es[0].isIntersecting; hiddenPaused = document.hidden || heroOut; }).observe(hero);
  var sx = null;
  hero.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) >= D.TIMING.swipe) go((cur + (dx < 0 ? 1 : -1) + 4) % 4, true); });

  /* ================= Popular ================= */
  var track = $('#popTrack'), prev = $('#popPrev'), next = $('#popNext');
  D.POPULAR.forEach(function (s, i) {
    var p = D.post(s.post), c = D.COVERS[s.cover];
    var li = h('<li class="card pop">' + U.coverHTML({ file: D.file(s.cover, '7x4'), cw: s.cw, slot: s.slot + ' · ' + s.cover, idea: c.idea, ratio: '7x4' }) +
      tags(p, 2) + '<h3><a href="' + href(p) + '">' + esc(p.short) + '</a></h3><p class="ex">' + excerpt(p) + '</p><p class="meta">' + D.DATE + ' · ' + p.min + ' min read</p></li>');
    $('a', li).addEventListener('click', function () { U.track('cover_click', { slot: 'popular', position: i + 1, post_slug: p.slug }); });
    track.appendChild(li);
  });
  function step() { var c = track.firstElementChild; return c.getBoundingClientRect().width + 16; }
  function arrows() {
    var max = track.scrollWidth - track.clientWidth - 2;
    prev.setAttribute('aria-disabled', String(track.scrollLeft <= 2)); next.setAttribute('aria-disabled', String(track.scrollLeft >= max));
  }
  prev.addEventListener('click', function () { if (prev.getAttribute('aria-disabled') !== 'true') track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }); });
  next.addEventListener('click', function () { if (next.getAttribute('aria-disabled') !== 'true') track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }); });
  track.addEventListener('scroll', arrows, { passive: true }); addEventListener('resize', arrows);
  track.addEventListener('focusin', function (e) { var li = e.target.closest('li'); if (li) { var l = li.offsetLeft - track.offsetLeft; if (l < track.scrollLeft || l + li.offsetWidth > track.scrollLeft + track.clientWidth) track.scrollTo({ left: l, behavior: 'auto' }); } });
  arrows();

  $('#nudgeHost').appendChild(U.nudge('index'));

  /* ================= Field Projects ================= */
  var CHIPS = [['all', 'All'], ['ooh', 'Out of home'], ['print', 'Print']];
  var chipsEl = $('#fieldChips'), tiles = $('#tiles'), fieldLive = $('#fieldLive');
  CHIPS.forEach(function (c, i) {
    var n = c[0] === 'all' ? D.FIELD.length : D.FIELD.filter(function (f) { return f.groups.indexOf(c[0]) >= 0; }).length;
    chipsEl.appendChild(h('<label class="chip"><input type="radio" name="fp" value="' + c[0] + '"' + (i ? '' : ' checked') + '><span>' + c[1] + ' (' + n + ')</span></label>'));
  });
  D.FIELD.forEach(function (f) {
    tiles.appendChild(h('<figure class="tile" data-g="' + f.groups.join(' ') + '">' + U.coverHTML({ file: f.file, cw: 'field', slot: 'Field · ' + f.name, idea: f.idea, ratio: '6x7' }) +
      '<figcaption><b>QuoteMyLead × Northwind Heating &amp; Air</b><span>' + esc(f.name) + '</span></figcaption></figure>'));
  });
  chipsEl.addEventListener('change', function (e) {
    var g = e.target.value, all = $$('.tile', tiles), first = {};
    all.forEach(function (t) { first[t.dataset.g + t.textContent] = t.getBoundingClientRect(); });
    var n = 0; all.forEach(function (t) { var on = g === 'all' || t.dataset.g.split(' ').indexOf(g) >= 0; t.hidden = !on; if (on) n++; });
    tiles.scrollLeft = 0;
    if (!reduce) all.forEach(function (t) {
      if (t.hidden) return; var a = first[t.dataset.g + t.textContent], b = t.getBoundingClientRect();
      if (!a || (!a.width)) { t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: D.TIMING.flip, easing: 'cubic-bezier(.22,1,.36,1)' }); return; }
      t.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)' }, { transform: 'none' }], { duration: D.TIMING.flip, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
    fieldLive.textContent = n + ' projects';
    U.track('filter_apply', { filter: g });
  });

  /* ================= Journal: search → role order → page ================= */
  var grid = $('#grid'), pagesEl = $('#pages'), q = $('#q'), qClear = $('#qClear'), count = $('#count'), empty = $('#empty'), last5 = $('#lastline');
  var orderLine = $('#orderLine'), orderBtn = $('#orderBtn');
  var page = Math.min(9, Math.max(1, parseInt(U.params.get('page'), 10) || 1));
  var query = '', usual = false, debounce = 0;
  var ROLE_LINE = { owner: ['Owners’ picks first.', 'Owners’ picks first'], office: ['Picks for the office first.', 'Picks for the office first'] };
  function roleOrder() { return (!usual && D.ORDER[Q.role]) || null; }
  function sortSlots(list) {
    var ord = roleOrder(); if (!ord) return list;
    return list.slice().sort(function (a, b) { return ord.indexOf(a.post) - ord.indexOf(b.post); });
  }
  function card(s, match) {
    var p = D.post(s.post), c = D.COVERS[s.cover];
    var li = h('<li class="card">' + U.coverHTML({ file: D.file(s.cover, '7x6'), cw: s.cw, slot: (s.slot || 'Search · ' + p.id) + ' · ' + s.cover, idea: c.idea, ratio: '7x6' }) +
      tags(p, 2) + '<h3><a href="' + href(p) + '">' + esc(p.short) + '</a></h3>' + (match ? '<p class="match">In: ' + esc(match) + '</p>' : '<p class="ex">' + excerpt(p) + '</p>') +
      '<p class="meta">' + D.DATE + ' · ' + p.min + ' min read</p></li>');
    $('a', li).addEventListener('click', function () {
      U.track('cover_click', { slot: 'grid', position: Array.prototype.indexOf.call(grid.children, li) + 1, post_slug: p.slug });
      U.SS.set('qml-journal', JSON.stringify({ page: page, y: scrollY, q: query }));
    });
    return li;
  }
  function ctaCard() {
    var li = h('<li class="card cta-card"><div class="cta-box"><p class="kick">Try it</p><p class="cta-h">See the price a homeowner <em>sees.</em></p>' +
      '<p class="cta-s">Three questions, sample prices.</p><button type="button" class="fancy sm lime" data-open="peek"><span class="fancy-dot"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></span><span class="fancy-label">Try the quote peek</span></button></div></li>');
    return li;
  }
  function primary(p) { return { post: p.id, cover: p.cover, cw: D.PRIMARY_CW[p.cover], slot: 'Search · ' + p.id }; }
  function search(term) {
    var t = term.trim().toLowerCase(); if (!t) return null;
    var out = [];
    D.POSTS.forEach(function (p) {
      var hay = [p.title, p.short, p.topic].concat(p.tags).join(' ').toLowerCase();
      var st = null;
      if (hay.indexOf(t) < 0) { for (var i = 0; i < p.stations.length; i++) if (p.stations[i].toLowerCase().indexOf(t) >= 0) { st = p.stations[i]; break; } if (!st) return; }
      out.push({ slot: primary(p), match: st });
    });
    return out;
  }
  function renderOrder() {
    var r = ROLE_LINE[Q.role];
    orderLine.hidden = orderBtn.hidden = !r;
    if (!r) return;
    orderLine.textContent = usual ? 'Usual order.' : r[0];
    orderBtn.textContent = usual ? r[1] : 'Usual order';
    orderBtn.setAttribute('aria-pressed', String(usual));
  }
  function render(opts) {
    opts = opts || {};
    var res = search(query);
    grid.replaceChildren(); empty.hidden = true; last5.hidden = true;
    renderOrder();
    if (res) {
      pagesEl.hidden = true;
      var ord = roleOrder(); if (ord) res.sort(function (a, b) { return ord.indexOf(a.slot.post) - ord.indexOf(b.slot.post); });
      count.textContent = res.length === 1 ? '1 article' : res.length + ' articles';
      if (!res.length) {
        count.textContent = '0 articles';
        var p = D.POSTS[0];
        empty.hidden = false;
        empty.innerHTML = '<div><h3>Nothing here yet. Coffee’s still hot.</h3><button type="button" class="fancy sm" id="clearBig"><span class="fancy-dot"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></span><span class="fancy-label">Clear search</span></button></div><div><p class="lbl">The latest</p><ul class="latest"></ul></div>';
        $('.latest', empty).appendChild(card(primary(p)));
        $('#clearBig').addEventListener('click', clearSearch);
      }
      res.forEach(function (r) { grid.appendChild(card(r.slot, r.match)); });
    } else {
      count.textContent = '';
      var list = sortSlots(D.PAGES[0]).filter(function (sl) { return topic === 'all' || D.post(sl.post).topic === topic; });
      var items = list.slice(); if (topic === 'all') items.push('cta');
      NP = Math.max(1, Math.ceil(items.length / PER)); page = Math.min(page, NP);
      count.textContent = topic === 'all' ? '' : (list.length === 1 ? '1 article' : list.length + ' articles') + ' in ' + topic;
      pagesEl.hidden = NP < 2;
      items.slice((page - 1) * PER, page * PER).forEach(function (sl) { grid.appendChild(sl === 'cta' ? ctaCard() : card(sl)); });
      renderPages();
      if (page === NP && NP > 1) {
        last5.hidden = false;
        var extra = Q.role === 'owner' ? '<button type="button" class="textbtn" data-open="demo">Book a demo</button>' : Q.role === 'office' ? '<button type="button" class="textbtn" data-open="guide">Get the guide</button>' : '';
        last5.innerHTML = '<p>That’s every article. Get the next one first.</p><div class="row"><button type="button" class="fancy sm" data-open="subscribe"><span class="fancy-dot"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></span><span class="fancy-label">Subscribe</span></button>' + extra + '</div>';
      }
    }
    U.mountCovers(document);
  }
  var jChips = $('#jChips');
  TOPICS.forEach(function (t, i) {
    var n = t === 'all' ? D.POSTS.length : D.POSTS.filter(function (p) { return p.topic === t; }).length;
    jChips.appendChild(h('<label class="chip"><input type="radio" name="jt" value="' + esc(t) + '"' + (i ? '' : ' checked') + '><span>' + (t === 'all' ? 'All' : esc(t)) + ' (' + n + ')</span></label>'));
  });
  jChips.addEventListener('change', function (e) { topic = e.target.value; page = 1; history.replaceState(null, '', '?page=1#journal'); render(); U.track('filter_apply', { filter: topic, placement: 'journal' }); });
  function renderPages() {
    var html = '';
    if (page > 1) html += '<a class="pn" href="?page=' + (page - 1) + '" data-p="' + (page - 1) + '">← Previous</a>';
    for (var i = 1; i <= NP; i++) html += '<a href="?page=' + i + '" data-p="' + i + '"' + (i === page ? ' aria-current="page"' : '') + ' aria-label="Page ' + i + '">' + i + '</a>';
    if (page < NP) html += '<a class="pn" href="?page=' + (page + 1) + '" data-p="' + (page + 1) + '">Next →</a>';
    pagesEl.innerHTML = html;
  }
  pagesEl.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-p]'); if (!a) return; e.preventDefault();
    page = +a.dataset.p; history.pushState({ page: page }, '', '?page=' + page + '#journal');
    render(); toJournal(); $('#pageLive').textContent = 'Page ' + page + ' of ' + NP;
  });
  function toJournal() { var hd = $('#jH'); hd.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); hd.focus({ preventScroll: true }); }
  addEventListener('popstate', function () { page = Math.min(9, Math.max(1, parseInt(new URLSearchParams(location.search).get('page'), 10) || 1)); render(); });
  function applySearch() {
    query = q.value; qClear.hidden = !query;
    render(); if (query.trim()) U.track('search', { query_length: query.trim().length, result_count: grid.children.length });
  }
  q.addEventListener('input', function () { qClear.hidden = !q.value; clearTimeout(debounce); debounce = setTimeout(applySearch, D.TIMING.debounce); });
  $('#searchForm').addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(debounce); applySearch(); });
  q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); clearSearch(); } if (e.key === 'Enter') { e.preventDefault(); clearTimeout(debounce); applySearch(); } });
  function clearSearch() { q.value = ''; clearTimeout(debounce); applySearch(); q.focus(); }
  qClear.addEventListener('click', clearSearch);
  orderBtn.addEventListener('click', function () { usual = !usual; render(); });
  U.on('role', function () { usual = false; render(); });

  /* ================= Band: one ticket, one flow (who → where → done) ================= */
  var stub = $('#fbStub'), main = $('#fbMain'), route = $('#fbRoute'), ticket = $('#fbTicket'), more = $('#panelHost');
  var WHO = [['owner', 'I own an HVAC business', 'Owner tips first'], ['office', 'I work at an HVAC company', 'Office and phone tips first'], ['not_hvac', 'I run another trade', 'Plumbing, electrical, roofing… tell us yours']];
  var TRADES = ['Plumbing', 'Electrical', 'Roofing', 'Solar', 'Landscaping', 'Something else'];
  var stage = 0;
  function setStage(n) {
    stage = n; ticket.dataset.stage = n; route.style.setProperty('--f', String(n / 2));
    $$('li', route).forEach(function (li) {
      var k = +li.dataset.s; li.className = k < n ? 'done' : k === n ? 'cur' : '';
      $('.mk', li).innerHTML = k === n ? U.STAR : '';
      if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }
  stub.innerHTML = '<fieldset><legend><span class="fb-n">01</span>Who’s reading?</legend><p class="hint">One tap. It changes what we show you first.</p><div class="fb-opts">' +
    WHO.map(function (o) { return '<label class="fb-opt"><input type="radio" name="fbWho" value="' + o[0] + '"' + (Q.role === o[0] ? ' checked' : '') + '><span><b>' + o[1] + '</b><small>' + o[2] + '</small></span></label>'; }).join('') + '</div></fieldset>';
  function hvacMain(r) {
    main.innerHTML = '<p class="fb-k"><span class="fb-n">02</span>Where we send it</p><h3 class="fb-h" tabindex="-1">' + (r === 'owner' ? 'One note a month, for the owner.' : 'One note a month, for the office.') + '</h3>';
    main.appendChild(U.modules.capture('band').el);
  }
  function tradeMain() {
    main.innerHTML = '<p class="fb-k"><span class="fb-n">02</span>Same system, your trade</p><h3 class="fb-h" tabindex="-1">Run a different trade? Tell us which one.</h3>' +
      '<p class="fb-sub">Instant estimates and booking work the same way for any shop that quotes at the door. Tell us your trade and we’ll reply by email.</p>' +
      '<form class="fb-trade" novalidate><fieldset><legend class="lbl-t">Your trade</legend><div class="fb-chips">' +
      TRADES.map(function (t, i) { return '<label class="fb-chip"><input type="radio" name="fbTrade" value="' + t + '"' + (i ? '' : ' checked') + '><span>' + t + '</span></label>'; }).join('') + '</div></fieldset>' +
      '<div class="field-row fb-other" hidden><label class="lbl-t" for="fbOther">Which trade?</label><input class="inp" id="fbOther" placeholder="Pest control, pool service…"></div>' +
      '<div class="field-row"><label class="lbl-t" for="fbMail">Email</label><input class="inp" id="fbMail" type="email" autocomplete="email" placeholder="you@yourshop.com" aria-describedby="fbMailE"><span class="err" id="fbMailE" hidden></span></div>' +
      '<div class="actions">' + U.fancy('Ask for my trade', 'sm', 'type="submit"') + '</div><p class="fine">Prototype: nothing is sent. <a href="' + D.LIVE + '/privacy.html">Privacy policy</a></p></form>';
    var f = $('form', main), other = $('.fb-other', main), mail = $('#fbMail'), err = $('#fbMailE');
    f.addEventListener('change', function (e) { if (e.target.name === 'fbTrade') other.hidden = e.target.value !== 'Something else'; });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim())) { err.textContent = 'Enter an email like you@yourshop.com.'; err.hidden = false; mail.setAttribute('aria-invalid', 'true'); mail.focus(); return; }
      var t = $('input[name="fbTrade"]:checked', f).value; if (t === 'Something else') t = $('#fbOther').value.trim() || 'Your trade';
      U.track('trade_request', { trade: t });
      main.innerHTML = '<div class="fb-done" role="status"><p class="fb-k"><span class="fb-n">03</span>Done</p><p class="fb-stamp">Received</p><h3 class="fb-h" tabindex="-1">Thanks. ' + esc(t) + ' is on our list.</h3><p class="fb-sub">We read every request and reply from hello@quotemylead.com.</p>' +
        '<p class="linkrow"><button type="button" class="textbtn" data-alt="peek">See how a quote looks</button><button type="button" class="textbtn" data-again>Change my answer</button></p></div>';
      setStage(2); $('.fb-h', main).focus();
    });
  }
  function idleMain() { main.innerHTML = '<div class="fb-idle"><p class="fb-k"><span class="fb-n">02</span>Where we send it</p><p class="fb-wait">Pick who’s reading, and this side fills in.</p><span class="fb-arrow" aria-hidden="true">←</span></div>'; }
  function showFor(r, focus) {
    if (!r) { idleMain(); setStage(0); return; }
    if (r === 'not_hvac') tradeMain(); else hvacMain(r);
    setStage(1); if (focus) $('.fb-h', main).focus({ preventScroll: true });
  }
  stub.addEventListener('change', function (e) { if (e.target.name !== 'fbWho') return; U.setRole(e.target.value, true); U.track('reader_card_answer', { answer: e.target.value, placement: 'band' }); showFor(e.target.value, false); });
  main.addEventListener('click', function (e) { if (e.target.closest('[data-again]')) { showFor(Q.role); var c = $('input[name="fbWho"]:checked', stub); if (c) c.focus(); } });
  U.on('captured', function () { if (stage === 1) setStage(2); });
  showFor(Q.role);
  /* Demo and quote peek: the existing next-step modules, shown under the ticket only when asked for. */
  U.panel(more, function () { return { open: 'demo', rows: ['peek'] }; }, 'band');
  $('#updates').addEventListener('click', function (e) { var b = e.target.closest('[data-alt]'); if (b) U.openModule(b.dataset.alt, b); });
  Q.flowOpen = function () {
    $('#updates').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    var i = $('input[name="fbWho"]:checked', stub) || $('input[name="fbWho"]', stub); i.focus({ preventScroll: true });
  };

  /* ================= Sticky bar ================= */
  var STICKY = { owner: ['Three questions, sample prices.', 'Try the quote peek', 'peek'], office: ['Five leaks, one short guide.', 'Get the guide', 'guide'], not_hvac: ['Get the journal.', 'Subscribe', 'subscribe'], none: ['Tips for HVAC shops, about once a month', 'Subscribe', 'subscribe'] };
  var sticky = $('#sticky'), sBtn = $('#stickyBtn'), sClose = $('#stickyClose');
  var inView = { hero: true, band: false };
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { inView[e.target.id === 'hero' ? 'hero' : 'band'] = e.isIntersecting; }); upd(); });
  io.observe(hero); io.observe($('#updates'));
  function cfg() { return STICKY[Q.role] || STICKY.none; }
  function upd() {
    var c = cfg(); $('#stickyText').textContent = c[0]; $('.fancy-label', sBtn).textContent = c[1];
    if (sticky.contains(document.activeElement)) return;
    var depth = (scrollY + innerHeight) / document.documentElement.scrollHeight;
    var show = depth >= 0.4 && !inView.hero && !inView.band && !(Q.cookieOpen && Q.cookieOpen()) && !U.captured() && U.SS.get('qml-sticky-dismissed') !== '1';
    if (show && sticky.hidden) { sticky.hidden = false; requestAnimationFrame(function () { sticky.classList.add('show'); }); document.documentElement.style.setProperty('--sticky-h', '80px'); }
    if (!show && !sticky.hidden) { sticky.classList.remove('show'); sticky.hidden = true; document.documentElement.style.setProperty('--sticky-h', '0px'); }
  }
  addEventListener('scroll', upd, { passive: true });
  U.on('role', upd); U.on('captured', upd); U.on('consent', upd);
  sBtn.addEventListener('click', function () { U.openModule(cfg()[2], sBtn); });
  function dismiss() {
    U.SS.set('qml-sticky-dismissed', '1'); U.track('sticky_bar_dismiss');
    var secs = $$('main section'), tgt = $('#jH');
    secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top < innerHeight / 2 && r.bottom > innerHeight / 2) tgt = $('h2', s) || tgt; });
    sticky.classList.remove('show'); sticky.hidden = true;
    tgt.setAttribute('tabindex', '-1'); tgt.focus({ preventScroll: true });
  }
  sClose.addEventListener('click', dismiss);
  sticky.addEventListener('keydown', function (e) { if (e.key === 'Escape') dismiss(); });

  /* ================= Boot ================= */
  render();
  U.mountCovers(document);
  var back = null; try { back = JSON.parse(U.SS.get('qml-journal-restore') || 'null'); } catch (e) {}
  if (back) { U.SS.set('qml-journal-restore', ''); page = back.page || 1; render(); history.replaceState(null, '', '?page=' + page); requestAnimationFrame(function () { scrollTo(0, back.y || 0); }); }
  if (location.hash === '#updates') requestAnimationFrame(function () { $('#updates').scrollIntoView(); });
  var openKey = U.params.get('open'); if (openKey && /^(subscribe|demo|peek|guide|refer)$/.test(openKey)) setTimeout(function () { U.openModule(openKey); }, 50);
})();
