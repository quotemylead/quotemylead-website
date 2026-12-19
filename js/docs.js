/* QuoteMyLead · branded documents: estimate, contract and invoice.
   One renderer for every place a document appears (the branded estimates page, its studio, the product
   tour and the brand portal), so the marketing view and the document a contractor prints are the same thing.
   Built from structured data; money is kept in cents. Front-end only: nothing is sent, uploaded or saved.

   Use:  QMLDoc.html(state, type)   -> document markup
         QMLDoc.mount(box, state, type)  renders into a .qd-fit box and scales it to the box width
         <div class="qd-fit" data-qdoc data-type="contract" data-tpl="signature" ...></div> mounts itself */
(function () {
  'use strict';
  var W = 816; /* US Letter at 96 dpi */

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (c) { var neg = c < 0; c = Math.abs(Math.round(c)); return (neg ? '−' : '') + '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };

  /* Curated pairings, all from fonts the site already loads or the system has */
  var FONTS = {
    modern: { label: 'Modern', head: "'42dot Sans', Arial, sans-serif", body: "'42dot Sans', Arial, sans-serif", w: 600, style: 'normal' },
    classic: { label: 'Classic', head: "'Instrument Serif', Georgia, serif", body: "'42dot Sans', Arial, sans-serif", w: 400, style: 'italic' },
    traditional: { label: 'Traditional', head: "Georgia, 'Times New Roman', serif", body: "Georgia, 'Times New Roman', serif", w: 700, style: 'normal' }
  };
  var TEMPLATES = { minimal: 'Minimal', signature: 'Signature', editorial: 'Editorial' };

  /* Example shop and job. Prices are illustrative. */
  var SAMPLE = {
    biz: { name: 'Northline Heating & Air', phone: '(555) 010-0100', email: 'office@northlinehvac.com', web: 'northlinehvac.com', addr: '4120 Ridge Road, Dallas, TX 75201', license: 'TACLA00000C (example)' },
    client: { name: 'Dana Reyes', addr: '416 Maple Ave, Dallas, TX 75214', phone: '(555) 010-0142', email: 'dana.reyes@example.com' },
    job: '3.5-ton central AC replacement, Better option',
    rep: { name: 'Sam Ortiz', role: 'Comfort advisor' },
    tech: { name: 'Luis Moreno', role: 'Lead installer' },
    items: [
      { d: 'Central AC condenser, 3.5 ton', s: '16 SEER2 · 10-year parts warranty when registered', q: 1, p: 498000, tax: true },
      { d: 'Matching evaporator coil', s: 'Cased coil, attic install', q: 1, p: 164000, tax: true },
      { d: 'Line set, pad and electrical disconnect', s: 'Flushed and pressure tested', q: 1, p: 78000, tax: false },
      { d: 'Installation labor, attic', s: 'Two-person crew, one day', q: 1, p: 145000, tax: false },
      { d: 'Smart thermostat', s: 'Installed and set up with you', q: 1, p: 29000, tax: true },
      { d: 'Removal and disposal of the old system', s: 'Refrigerant recovered to EPA rules', q: 1, p: 24000, tax: false }
    ],
    discount: { label: 'Spring install discount', c: 30000 },
    taxRate: 8.25,
    fees: [{ label: 'Permit and inspection', c: 18500 }],
    deposit: 100000
  };
  var TYPES = {
    estimate: { title: 'Estimate', num: 'EST-1042', party: 'Prepared for', dates: [['Issued', 'Dec 6, 2026'], ['Valid until', 'Jan 5, 2027']] },
    contract: { title: 'Contract', num: 'CTR-1042', party: 'Homeowner', dates: [['Issued', 'Dec 6, 2026'], ['Install date', 'Dec 11, 2026']], signedAt: 'Dec 6, 2026 · 10:14 AM' },
    invoice: { title: 'Invoice', num: 'INV-1042', party: 'Bill to', dates: [['Issued', 'Dec 12, 2026'], ['Due', 'Dec 26, 2026']], signedAt: 'Dec 12, 2026 · 9:05 AM' }
  };

  /* Totals in whole cents. Negative or non-numeric inputs count as zero, the discount never exceeds the subtotal. */
  function totals(d) {
    var sub = 0, taxable = 0;
    d.items.forEach(function (it) {
      var q = Math.max(0, Math.round(+it.q || 0)), p = Math.max(0, Math.round(+it.p || 0)), a = q * p;
      sub += a; if (it.tax) taxable += a;
    });
    var disc = Math.min(sub, Math.max(0, Math.round(d.discount ? +d.discount.c || 0 : 0)));
    var rate = Math.max(0, +d.taxRate || 0), tax = Math.round(taxable * rate / 100);
    var fees = (d.fees || []).reduce(function (s, f) { return s + Math.max(0, Math.round(+f.c || 0)); }, 0);
    var total = sub - disc + tax + fees, dep = Math.min(total, Math.max(0, Math.round(+d.deposit || 0)));
    return { sub: sub, disc: disc, tax: tax, fees: fees, total: total, deposit: dep, balance: total - dep };
  }

  /* Text colour that reads on the brand colour (WCAG contrast, white or near-black) */
  function hex(c, fb) { return /^#[0-9a-f]{6}$/i.test(c || '') ? c : fb; }
  function lum(c) {
    var v = [1, 3, 5].map(function (i) { var x = parseInt(c.substr(i, 2), 16) / 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); });
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2];
  }
  function inkOn(c) { var L = lum(c); return (1.05 / (L + .05)) >= ((L + .05) / .0615) ? '#ffffff' : '#15171a'; }

  function defaults() {
    return { tpl: 'signature', color: '#1f4e79', accent: '#d9a441', font: 'modern', banner: 'none', bannerImg: null, logo: null, logoPos: 'left',
      attribution: true, sigs: { contract: null, invoice: null }, biz: JSON.parse(JSON.stringify(SAMPLE.biz)) };
  }

  var MARK = '<svg class="qd-mark" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" class="qd-mk-bg"/><path d="M24 9.5 35 37.5 24 31.2 13 37.5Z" class="qd-mk-fg"/></svg>';
  /* The QuoteMyLead icon (deliverables/logos): ring in ink, olive dot */
  var QML = '<svg class="qd-qml" viewBox="-90 -90 189.88 189.88" aria-hidden="true" focusable="false"><path fill="currentColor" d="M26.181 81.918A86.000 86.000 0 1 1 81.918 26.181A44.000 44.000 0 0 0 51.256 27.144A58.000 58.000 0 1 0 27.144 51.256A44.000 44.000 0 0 0 26.181 81.918Z"/><path class="qml-dot" fill="#95AD45" d="M39.882 67.882a28.000 28.000 0 1 0 56.000 0a28.000 28.000 0 1 0 -56.000 0Z"/></svg>';
  /* Geometric header: a thermostat dial's rings, drawn in the brand and accent colours */
  var GEO = '<svg viewBox="0 0 800 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="800" height="150" class="g-bg"/>' +
    '<g fill="none" class="g-a"><circle cx="668" cy="75" r="34" stroke-width="2"/><circle cx="668" cy="75" r="60" stroke-width="1.5" opacity=".7"/><circle cx="668" cy="75" r="88" stroke-width="1.2" opacity=".45"/><circle cx="668" cy="75" r="118" stroke-width="1" opacity=".25"/></g>' +
    '<path d="M0 75H634" class="g-l" stroke-width="1"/><path d="M668 75 694 60" class="g-a" stroke-width="3" stroke-linecap="round"/><circle cx="668" cy="75" r="5" class="g-dot"/></svg>';
  /* Sample contractor signature */
  var REP_SIG = '<svg viewBox="0 0 220 60" aria-hidden="true"><path d="M8 44c10-2 18-26 30-30 9-3 4 22 10 22s12-24 20-24-2 26 8 26 18-30 26-28-6 30 4 30c9 0 14-18 22-18s0 16 9 16c12 0 30-10 48-14 10-2 22-3 30-3"/></svg>';
  var TECH_SIG = '<svg viewBox="0 0 220 60" aria-hidden="true"><path d="M10 40c6-14 14-28 18-26 5 2-8 30-2 32 7 2 14-22 22-22 6 0-4 18 3 18 9 0 14-16 22-16s-2 14 6 14c10 0 16-12 26-12 8 0 2 10 10 10 14 0 34-8 56-12 12-2 24-2 32-2"/></svg>';
  function sigFor(st, type) { return (st.sigs && st.sigs[type]) || null; }
  function day(when) { return String(when || '').split(' · ')[0].replace(/, \d{4}$/, ''); }

  /* The job's paper trail: estimate, contract, invoice. Ties the three documents together on every page. */
  function trailHTML(st, type) {
    var order = ['estimate', 'contract', 'invoice'], cur = order.indexOf(type), cs = sigFor(st, 'contract');
    var note = {
      estimate: type === 'estimate' ? TYPES.estimate.num + ' · Issued ' + day(TYPES.estimate.dates[0][1]) : TYPES.estimate.num + ' · Approved Dec 6',
      contract: type === 'estimate' ? 'Next: sign online' : type === 'contract' ? (cs ? TYPES.contract.num + ' · Signed ' + day(cs.when) : TYPES.contract.num + ' · Awaiting signature') : TYPES.contract.num + ' · Signed ' + day(cs ? cs.when : TYPES.contract.signedAt),
      invoice: type === 'invoice' ? TYPES.invoice.num + ' · Due ' + day(TYPES.invoice.dates[1][1]) : 'After the install'
    };
    return '<ol class="qd-trail" aria-label="Documents for this job">' + order.map(function (k, i) {
      return '<li class="' + (i < cur ? 'is-done' : i === cur ? 'is-on' : 'is-next') + '"' + (i === cur ? ' aria-current="step"' : '') + '><i></i><b>' + TYPES[k].title + '</b><span>' + esc(note[k]) + '</span></li>';
    }).join('') + '</ol>';
  }

  /* Invoice: a dial reads how much is paid; the balance due is the biggest number on the page */
  function gaugeHTML(t, T) {
    var pct = t.total ? Math.max(0, Math.min(100, t.deposit / t.total * 100)) : 0, a = Math.PI * (1 - pct / 100);
    var cx = 70, cy = 68, ticks = '';
    for (var i = 0; i <= 10; i++) {
      var g = Math.PI * (1 - i / 10), r1 = i % 5 ? 61 : 58, r2 = 66;
      ticks += '<path class="g-tick" d="M' + (cx + Math.cos(g) * r1).toFixed(1) + ' ' + (cy - Math.sin(g) * r1).toFixed(1) + 'L' + (cx + Math.cos(g) * r2).toFixed(1) + ' ' + (cy - Math.sin(g) * r2).toFixed(1) + '"/>';
    }
    var svg = '<svg viewBox="0 0 140 76" aria-hidden="true">' + ticks +
      '<path class="g-track" d="M20 68A50 50 0 0 1 120 68"/><path class="g-paid" pathLength="100" stroke-dasharray="' + pct.toFixed(1) + ' 100" d="M20 68A50 50 0 0 1 120 68"/>' +
      '<path class="g-needle" d="M' + cx + ' ' + cy + 'L' + (cx + Math.cos(a) * 40).toFixed(1) + ' ' + (cy - Math.sin(a) * 40).toFixed(1) + '"/><circle class="g-hub" cx="' + cx + '" cy="' + cy + '" r="5"/></svg>';
    return '<div class="qd-gauge">' + svg + '<div class="qd-gauge-t"><p class="qd-k">Balance due by ' + esc(T.dates[1][1]) + '</p><b>' + money(t.balance) + '</b>' +
      '<span>' + money(t.deposit) + ' deposit paid · ' + Math.round(pct) + '% of ' + money(t.total) + '</span></div></div>';
  }

  function logoHTML(st) {
    if (st.logo) return '<img class="qd-logo-img" src="' + esc(st.logo) + '" alt="' + esc(st.biz.name) + ' logo">';
    return MARK;
  }
  function bannerHTML(st, photo) {
    if (st.banner === 'photo') return '<div class="qd-banner qd-banner--photo"><img src="' + esc(st.bannerImg || photo) + '" alt=""></div>';
    if (st.banner === 'color') return '<div class="qd-banner qd-banner--color"></div>';
    if (st.banner === 'geometric') return '<div class="qd-banner qd-banner--geo">' + GEO + '</div>';
    return '';
  }
  function sigHTML(sig) {
    if (!sig) return '<div class="qd-sig is-empty"><span>Awaiting the homeowner’s signature</span></div>';
    if (sig.img) return '<div class="qd-sig"><img src="' + esc(sig.img) + '" alt="Signature of ' + esc(sig.name) + '"></div>';
    return '<div class="qd-sig"><span class="qd-typed">' + esc(sig.name) + '</span></div>';
  }

  function html(st, type, opt) {
    opt = opt || {};
    var d = SAMPLE, T = TYPES[type] || TYPES.estimate, t = totals(d), f = FONTS[st.font] || FONTS.modern, b = st.biz || SAMPLE.biz;
    var brand = hex(st.color, '#1f4e79'), accent = hex(st.accent, '#d9a441'), ink = inkOn(brand);
    var style = '--b:' + brand + ';--b-ink:' + ink + ';--b-text:' + (ink === '#ffffff' ? brand : '#15171a') + ';--a:' + accent +
      ';--fh:' + f.head + ';--fb:' + f.body + ';--fh-w:' + f.w + ';--fh-style:' + f.style;
    var tpl = TEMPLATES[st.tpl] ? st.tpl : 'minimal', h = opt.level || 2;
    var line = function (k, v, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><dt>' + esc(k) + '</dt><dd>' + v + '</dd></div>'; };
    var contact = [b.phone, b.email, b.web].filter(Boolean);

    var o = '<article class="qdoc qdoc--' + tpl + '" data-type="' + type + '" style="' + esc(style) + '" aria-label="' + esc(T.title + ' ' + T.num + ' from ' + b.name + ', sample') + '">';
    o += bannerHTML(st, opt.photo || 'assets/photo/banner-tech.jpg');
    o += '<header class="qd-head qd-logo-' + (st.logoPos === 'right' ? 'right' : 'left') + '">' +
      '<div class="qd-brand">' + logoHTML(st) + '<div class="qd-biz"><b>' + esc(b.name) + '</b>' + (b.license ? '<span>License ' + esc(b.license) + '</span>' : '') + '</div></div>' +
      '<div class="qd-ref"><span class="qd-kind">' + T.title + '</span><b>' + T.num + '</b><span class="qd-sample">Sample</span></div></header>';
    o += '<h' + h + ' class="qd-title">' + T.title + '</h' + h + '>';
    o += trailHTML(st, type);
    o += '<div class="qd-parties">' +
      '<div><p class="qd-k">From</p><b>' + esc(b.name) + '</b><span>' + esc(b.addr || '') + '</span>' + contact.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>' +
      '<div><p class="qd-k">' + T.party + '</p><b>' + esc(d.client.name) + '</b><span>' + esc(d.client.addr) + '</span><span>' + esc(d.client.phone) + '</span><span>' + esc(d.client.email) + '</span></div>' +
      '<dl class="qd-dates">' + T.dates.map(function (x) { return line(x[0], esc(x[1])); }).join('') + '</dl></div>';
    o += '<p class="qd-job"><span class="qd-k">Project</span>' + esc(d.job) + '</p>';
    if (type === 'contract') o += '<p class="qd-scope">Replace the existing central AC with the equipment below, installed to code, with the permit and city inspection handled by ' + esc(b.name) + '.</p>';
    o += '<table class="qd-items"><thead><tr><th scope="col">Description</th><th scope="col" class="n">Qty</th><th scope="col" class="n">Unit price</th><th scope="col" class="n">Amount</th></tr></thead><tbody>' +
      d.items.map(function (it) { return '<tr><td><b>' + esc(it.d) + '</b><small>' + esc(it.s) + '</small></td><td class="n">' + it.q + '</td><td class="n">' + money(it.p) + '</td><td class="n">' + money(it.q * it.p) + '</td></tr>'; }).join('') +
      '</tbody></table>';

    var tot = line('Subtotal', money(t.sub)) + (t.disc ? line(d.discount.label, money(-t.disc)) : '') +
      line('Sales tax (' + d.taxRate + '% on equipment)', money(t.tax)) + d.fees.map(function (x) { return line(x.label, money(x.c)); }).join('') +
      line('Total', money(t.total), 'qd-total');
    if (type === 'contract') tot += line('Deposit due at signing', money(t.deposit)) + line('Balance due on completion', money(t.balance), 'qd-due');
    if (type === 'invoice') tot += line('Deposit received', money(-t.deposit)) + line('Balance due', money(t.balance), 'qd-due');

    var side;
    if (type === 'invoice') side = gaugeHTML(t, T);
    else if (type === 'contract') side = '<div class="qd-note"><p class="qd-k">Payment schedule</p><p>' + money(t.deposit) + ' deposit when you sign, the balance when the install is finished and the system is running.</p></div>';
    else side = '<div class="qd-note"><p class="qd-k">Next step</p><p>Approve this estimate and sign the contract online, then pick your install date. Prices hold until ' + T.dates[1][1] + '.</p></div>';
    o += '<div class="qd-sum">' + side + '<dl class="qd-totals">' + tot + '</dl></div>';

    var csig = sigFor(st, 'contract'), isig = sigFor(st, 'invoice');
    if (type === 'contract') {
      o += '<div class="qd-terms"><p class="qd-k">Terms</p><ol>' +
        '<li>Work starts on the install date, weather permitting. ' + esc(b.name) + ' pulls the permit and books the inspection.</li>' +
        '<li>Any change to the scope or price is agreed in writing before the work continues.</li>' +
        '<li>Parts are covered by the manufacturer’s warranty when registered, labor by ' + esc(b.name) + ' for 2 years.</li></ol></div>';
      var signed = csig ? '<span class="qd-signed">Signed online · ' + esc(csig.when) + '</span>' : '<span>Not signed yet</span>';
      o += '<div class="qd-signs">' +
        '<div>' + sigHTML(csig) + '<p class="qd-signer"><b>' + esc(csig ? csig.name : d.client.name) + '</b><span>Homeowner</span>' + signed + '</p></div>' +
        '<div><div class="qd-sig">' + REP_SIG + '</div><p class="qd-signer"><b>' + esc(d.rep.name) + '</b><span>' + esc(d.rep.role) + ', for ' + esc(b.name) + '</span><span class="qd-signed">Signed online · Dec 6, 2026</span></p></div></div>';
    }
    if (type === 'invoice') {
      var isigned = isig ? '<span class="qd-signed">Signed online · ' + esc(isig.when) + '</span>' : '<span>Not signed yet</span>';
      o += '<section class="qd-signoff"><div class="qd-signoff-h"><p class="qd-k">Work completed</p><p>I confirm the equipment above is installed, the system is running and the work was explained to me.</p></div>' +
        '<div class="qd-signs">' +
        '<div>' + sigHTML(isig) + '<p class="qd-signer"><b>' + esc(isig ? isig.name : d.client.name) + '</b><span>Homeowner</span>' + isigned + '</p></div>' +
        '<div><div class="qd-sig">' + TECH_SIG + '</div><p class="qd-signer"><b>' + esc(d.tech.name) + '</b><span>' + esc(d.tech.role) + ', for ' + esc(b.name) + '</span><span class="qd-signed">Signed online · ' + esc(day(TYPES.invoice.signedAt)) + ', 2026</span></p></div></div></section>';
    }
    o += '<p class="qd-thanks">Thank you for choosing ' + esc(b.name) + '. Questions about your system? Call ' + esc(b.phone || 'us') + '.</p>';
    if (type === 'invoice') {
      o += '<div class="qd-stub"><p class="qd-cut"><span>Detach and return with your check</span></p><div class="qd-stub-in">' +
        '<div class="qd-stub-to"><p class="qd-k">Make checks payable to</p><b>' + esc(b.name) + '</b><span>' + esc(b.addr || '') + '</span>' +
        '<span class="qd-stub-alt">Or pay by card or bank transfer (ACH): call ' + esc(b.phone || 'the office') + ' and quote ' + T.num + '.</span></div>' +
        '<dl class="qd-stub-dl">' + line('Invoice', T.num) + line('Customer', esc(d.client.name)) + line('Due', esc(T.dates[1][1])) +
        line('Balance due', money(t.balance), 'qd-stub-due') + line('Amount enclosed', '<i class="qd-blank"></i>') + '</dl></div></div>';
    }
    var signedHere = (type === 'contract' && csig) || (type === 'invoice' && isig);
    o += '<footer class="qd-foot"><span>' + esc([b.name].concat(contact).join(' · ')) + '</span>' +
      (st.attribution ? '<span class="qd-made">' + QML + '<span>' + (signedHere ? 'Signed online with' : 'Made with') + ' <b>QuoteMyLead</b></span></span>' : '') + '</footer>';
    return o + '</article>';
  }

  /* Scale a 816px document to its box. A box with data-crop keeps its own CSS height. */
  function fit(box) {
    var doc = box.querySelector('.qdoc'); if (!doc) return;
    var k = Math.min(1, box.clientWidth / W) || 1;
    doc.style.transform = 'scale(' + k + ')';
    if (!box.hasAttribute('data-crop')) box.style.height = Math.ceil(doc.offsetHeight * k) + 'px';
  }
  var ro = 'ResizeObserver' in window ? new ResizeObserver(function (es) { es.forEach(function (e) { fit(e.target); }); }) : null;
  function mount(box, st, type, opt) {
    box.innerHTML = html(st, type, opt);
    Array.prototype.forEach.call(box.querySelectorAll('img'), function (i) { if (!i.complete) i.addEventListener('load', function () { fit(box); }, { once: true }); });
    fit(box);
    if (ro && !box._qdo) { ro.observe(box); box._qdo = true; }
  }

  /* Print or save as PDF: a fresh, unscaled copy of the document is the only thing on the printed page */
  function print(st, type, size) {
    var root = document.getElementById('qdPrint');
    if (!root) { root = document.createElement('div'); root.id = 'qdPrint'; document.body.appendChild(root); }
    root.innerHTML = html(st, type, { level: 1 });
    /* Only while this print runs: afterwards Cmd+P prints the page itself again */
    window.addEventListener('afterprint', function () { if (root.parentNode) root.parentNode.removeChild(root); }, { once: true });
    var ps = document.getElementById('qdPage');
    if (!ps) { ps = document.createElement('style'); ps.id = 'qdPage'; document.head.appendChild(ps); }
    ps.textContent = '@page { size: ' + (size === 'a4' ? 'A4' : 'letter') + '; margin: 12mm 14mm 12mm; }';
    var imgs = Array.prototype.slice.call(root.querySelectorAll('img')).filter(function (i) { return !i.complete; });
    if (!imgs.length) { window.print(); return; }
    var left = imgs.length, go = function () { if (--left === 0) window.print(); };
    imgs.forEach(function (i) { i.addEventListener('load', go, { once: true }); i.addEventListener('error', go, { once: true }); });
  }

  /* Self-mounting boxes: data-type, data-tpl, data-color, data-accent, data-font, data-banner, data-signed (contract or invoice) */
  function auto() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-qdoc]'), function (box) {
      var st = defaults(), ds = box.dataset;
      ['tpl', 'color', 'accent', 'font', 'banner'].forEach(function (k) { if (ds[k]) st[k] = ds[k]; });
      if (ds.attribution === 'off') st.attribution = false;
      var ty = ds.type || 'estimate';
      if (ds.signed && TYPES[ty] && TYPES[ty].signedAt) st.sigs[ty] = { name: SAMPLE.client.name, when: TYPES[ty].signedAt };
      if (ty === 'invoice') st.sigs.contract = { name: SAMPLE.client.name, when: TYPES.contract.signedAt };
      mount(box, st, ty, { photo: ds.photo, level: +ds.level || 3 });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { Array.prototype.forEach.call(document.querySelectorAll('.qd-fit'), fit); });

  window.QMLDoc = { html: html, mount: mount, fit: fit, print: print, totals: totals, money: money, inkOn: inkOn, defaults: defaults,
    sample: SAMPLE, types: TYPES, fonts: FONTS, templates: TEMPLATES };
})();
