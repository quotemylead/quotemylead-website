/* QuoteMyLead billing page. No dependencies.
   Card details are never collected on this page: card flows hand off to Stripe Checkout
   through the backend (see design/07-billing.md). With data-api empty the page runs in
   preview mode: nothing is sent, no account is created and nothing is charged. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var params = new URLSearchParams(location.search);

  /* Theme: same stored choice as the home page */
  var theme = params.get('theme');
  if (!theme) { try { theme = localStorage.getItem('qml-theme'); } catch (e) { theme = null; } }
  if (theme === 'light' || theme === 'dark') doc.setAttribute('data-theme', theme);

  var form = $('#bform');
  if (!form) return;

  var TRIAL_DAYS = 15, PARTNER_MIN = 20000;
  var PLANS = {
    starter: { name: 'Starter', price: '$0 for 15 days', monthly: 0,
      list: ['15-day free trial of the core quote experience', 'Free setup, integration help and technical onboarding', 'Guided support during the trial', 'The HVAC Growth Playbook (eBook)'] },
    growth: { name: 'Growth', price: '$199 per month', monthly: 199,
      list: ['Your quote widget, live on your site for good', 'Branded embed code, installed with you', 'Prices configured from your own invoices', 'New-lead alerts and a 60-second text-back', 'Lead and source tracking, ongoing support'] },
    partner: { name: 'Growth Partner', price: '$999 per month', monthly: 999,
      list: ['Everything in Growth', 'Meta Ads and Google Ads management', 'SMS, email and missed-call automation', 'Website, Google Business Profile and Search Console', 'Creative support and growth strategy'] }
  };
  function planFor(v) { return v <= 0 ? 'starter' : v < PARTNER_MIN ? 'growth' : 'partner'; }

  var fmtNum = function (n) { return n.toLocaleString('en-US'); };
  var fmtDate = function (d) { return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); };
  var fmtShort = function (d) { return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
  var today = new Date();
  var trialEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + TRIAL_DAYS);  /* last day of the trial is the day before */
  var lastTrialDay = new Date(trialEnd.getFullYear(), trialEnd.getMonth(), trialEnd.getDate() - 1);

  /* ---------- Initial state from the URL (?plan=starter|growth|partner&visitors=12000) ---------- */
  var visitors = parseInt((params.get('visitors') || '').replace(/\D/g, ''), 10);
  var startPlan = PLANS[params.get('plan')] ? params.get('plan') : (visitors >= 0 ? planFor(visitors) : 'starter');
  if (!PLANS[startPlan]) startPlan = 'starter';
  form.elements.plan.value = startPlan;
  form.elements.after.value = 'card';
  form.elements.path.value = params.get('path') === 'call' ? 'call' : 'subscribe';
  if (visitors >= 0) form.elements.visitors.value = fmtNum(visitors);

  function state() {
    var plan = form.elements.plan.value, after = form.elements.after.value, path = form.elements.path.value;
    /* flow: what this choice does
       trial-card: Starter + card, $0 today, Growth billing starts after day 15
       trial-skip: Starter, no card, trial ends after day 15
       growth:     $199 today, then monthly
       partner:    $999 today, then monthly
       call:       Growth Partner strategy call, no payment */
    var flow = plan === 'starter' ? (after === 'skip' ? 'trial-skip' : 'trial-card')
      : plan === 'growth' ? 'growth' : (path === 'call' ? 'call' : 'partner');
    return { plan: plan, flow: flow, card: flow === 'trial-card' || flow === 'growth' || flow === 'partner' };
  }

  function row(k, v, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }

  function render() {
    var s = state(), P = PLANS[s.plan];
    $$('.bchoice').forEach(function (c) { c.hidden = c.dataset.when !== s.plan; });

    /* Recommendation from the visitor count, if we have one */
    var v = parseInt((form.elements.visitors.value || '').replace(/\D/g, ''), 10);
    var rec = $('#bRec');
    if (v >= 0 && !isNaN(v)) {
      var r = planFor(v);
      rec.hidden = false;
      rec.textContent = 'For ' + fmtNum(v) + (v === 1 ? ' visitor' : ' visitors') + ' a month we recommend ' + PLANS[r].name + (r === s.plan ? '. Good pick.' : '. You can still choose any plan.');
    } else rec.hidden = true;

    /* Summary */
    var sum = $('.bsum');
    sum.dataset.plan = s.plan;
    $('#sumPlan').textContent = P.name;
    $('#sumPrice').textContent = s.flow === 'call' ? 'Strategy call first' : P.price;
    var rows = '';
    if (s.flow === 'trial-card') {
      rows = row('Due today', '$0', 'due') + row('Trial', fmtShort(today) + ' – ' + fmtDate(lastTrialDay)) +
        row('From ' + fmtDate(trialEnd), 'Growth, $199/month');
    } else if (s.flow === 'trial-skip') {
      rows = row('Due today', '$0', 'due') + row('Trial', fmtShort(today) + ' – ' + fmtDate(lastTrialDay)) +
        row('After the trial', 'Ends. No charge');
    } else if (s.flow === 'growth') {
      rows = row('Due today', '$199', 'due') + row('Then', '$199 every month') + row('Next charge', fmtDate(new Date(today.getFullYear(), today.getMonth() + 1, today.getDate())));
    } else if (s.flow === 'partner') {
      rows = row('Due today', '$999', 'due') + row('Then', '$999 every month') + row('Next charge', fmtDate(new Date(today.getFullYear(), today.getMonth() + 1, today.getDate())));
    } else {
      rows = row('Due today', '$0', 'due') + row('Next step', 'Strategy call') + row('If you go ahead', '$999/month');
    }
    $('#sumRows').innerHTML = rows;
    $('#sumList').innerHTML = P.list.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    $('#sumNote').textContent = s.plan === 'partner'
      ? 'Ad spend, third-party software subscriptions and work outside the agreed scope are billed separately. Not unlimited marketing or creative work.'
      : "";

    /* Payment step */
    var payText = {
      'trial-card': 'You’ll add your card on Stripe’s secure page. Nothing is charged today. We never see or store your card number.',
      'trial-skip': 'No card needed. Your trial starts as soon as you confirm, and it simply ends after ' + fmtDate(lastTrialDay) + '.',
      growth: 'You’ll pay on Stripe’s secure checkout page. We never see or store your card number.',
      partner: 'You’ll pay on Stripe’s secure checkout page. We never see or store your card number.',
      call: 'No payment now. We’ll email you within one business day to set up the strategy call.'
    }[s.flow];
    $('#payText').textContent = payText;
    $('#payTitle').textContent = s.card ? 'Payment' : 'Confirm';
    var consent = {
      'trial-card': 'I authorize QuoteMyLead to charge my card $199 every month, starting ' + fmtDate(trialEnd) + ', until I cancel.',
      growth: 'I authorize QuoteMyLead to charge my card $199 today and every month after, until I cancel.',
      partner: 'I authorize QuoteMyLead to charge my card $999 today and every month after, until I cancel.'
    }[s.flow];
    $('#consentRow').hidden = !consent;
    if (consent) $('#consentText').textContent = consent; else { $('#b-consent').checked = false; $('#consentErr').textContent = ''; }

    $('#siteOpt').textContent = s.plan === 'partner' ? 'optional, we can build one' : 'where the quote widget will live';

    var label = { 'trial-card': 'Start trial and add card', 'trial-skip': 'Start my free trial', growth: 'Continue to payment · $199',
      partner: 'Continue to payment · $999', call: 'Book my strategy call' }[s.flow];
    var lab = $('#bSendLabel'); lab.textContent = label; lab.dataset.label = label;
    $('#bFine').textContent = s.card ? 'Payments are processed by Stripe.' : '';
  }

  form.addEventListener('change', function (e) {
    if (e.target.name === 'plan' || e.target.name === 'after' || e.target.name === 'path') render();
  });
  form.elements.visitors.addEventListener('input', function () {
    var d = form.elements.visitors.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 8);
    form.elements.visitors.value = d ? fmtNum(Math.min(10000000, parseInt(d, 10))) : "";
    render();
  });
  var fmtPhone = function (v) { var d = v.replace(/\D/g, '').slice(0, 10); if (d.length < 4) return d; if (d.length < 7) return '(' + d.slice(0, 3) + ') ' + d.slice(3); return '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6); };
  form.elements.phone.addEventListener('input', function () { form.elements.phone.value = fmtPhone(form.elements.phone.value); });
  form.addEventListener('input', function (e) {
    var f = e.target.closest('.bfield'); if (f) { f.classList.remove('bad'); $('.err', f).textContent = ''; }
    if (e.target.id === 'b-consent') $('#consentErr').textContent = '';
  });
  render();

  /* Returning from Stripe Checkout */
  var co = params.get('checkout');
  if (co === 'cancelled') { var bn = $('#billBanner'); bn.textContent = 'Payment cancelled. Nothing was charged. You can try again below.'; bn.hidden = false; }

  /* ---------- Submit ---------- */
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var send = $('#bSend'), formErr = $('#bformErr');
  var bad = function (id, msg) { var f = $('#' + id).closest('.bfield'); f.classList.add('bad'); $('.err', f).textContent = msg; };

  function showDone(title, lines) {
    $('#billGrid').hidden = true;
    var d = $('#bDone');
    d.innerHTML = '<h2>' + esc(title) + '</h2>' + lines.join('') + '<p><a class="text-link" href="index.html">Back to the home page</a></p>';
    d.hidden = false; d.focus();
    window.scrollTo({ top: 0 });
  }
  if (co === 'success') {
    showDone('You’re all set.', ['<p>Your payment details are saved with Stripe. We’ll email you within one business day to start setup.</p>']);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (send.disabled) return;
    formErr.hidden = true;
    var s = state(), v = Object.fromEntries(new FormData(form)), ok = true;
    if (!v.name.trim()) { bad('b-name', 'Add your name.'); ok = false; }
    if (!v.shop.trim()) { bad('b-shop', 'Add your business name.'); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) { bad('b-email', 'Enter an email like you@yourshop.com.'); ok = false; }
    if (v.phone && v.phone.replace(/\D/g, '').length !== 10) { bad('b-phone', 'Enter a 10-digit US number, or leave it blank.'); ok = false; }
    if (v.website && !/^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/i.test(v.website.trim())) { bad('b-site', 'Enter a web address like yourshop.com.'); ok = false; }
    if (!$('#consentRow').hidden && !$('#b-consent').checked) { $('#consentErr').textContent = 'Tick the box to confirm the billing above.'; ok = false; }
    if (!ok) { var f = $('.bfield.bad input', form) || (!$('#consentRow').hidden && $('#b-consent')); if (f) f.focus(); return; }

    var first = esc(v.name.trim().split(' ')[0]);
    var payload = {
      flow: s.flow, plan: s.plan,
      name: v.name.trim(), shop: v.shop.trim(), email: v.email.trim(), phone: v.phone || '',
      website: (v.website || '').trim(), visitors: parseInt((v.visitors || '').replace(/\D/g, ''), 10) || 0,
      consent: s.card ? true : undefined,
      returnUrl: location.origin + location.pathname
    };

    var api = (form.dataset.api || window.QML_API || '').trim().replace(/\/+$/, '');
    if (!api) {
      var pv = '<p class="pv">Preview mode: this page isn’t connected to a server yet, so no account was created and nothing was charged.</p>';
      var what = {
        'trial-card': '<p>Connected, this step opens Stripe to save your card. Your trial runs until ' + fmtDate(lastTrialDay) + ', and Growth starts at $199/month on ' + fmtDate(trialEnd) + '.</p>',
        'trial-skip': '<p>Your 15-day trial would start now and simply end after ' + fmtDate(lastTrialDay) + '. No card, no charge.</p>',
        growth: '<p>Connected, this step opens Stripe Checkout to pay $199 for your first month of Growth.</p>',
        partner: '<p>Connected, this step opens Stripe Checkout to pay $999 for your first month of Growth Partner.</p>',
        call: '<p>We’d email <b>' + esc(payload.email) + '</b> within one business day to set up your strategy call.</p>'
      }[s.flow];
      showDone('Thanks, ' + first + '.', [pv, what]);
      return;
    }

    var label = $('#bSendLabel');
    send.disabled = true; label.textContent = 'One moment…';
    var restore = function () { send.disabled = false; label.textContent = label.dataset.label; };
    var fail = function (msg) { restore(); formErr.textContent = msg; formErr.hidden = false; };

    /* Card flows -> backend creates a Stripe Checkout Session and returns its URL.
       Skip-card trial -> backend starts the trial. Strategy call -> the existing inquiry endpoint. */
    var url = s.card ? '/api/billing/checkout' : s.flow === 'trial-skip' ? '/api/billing/trial' : '/api/public/inquiries';
    var body = s.flow === 'call' ? Object.assign({ topic: 'Strategy call: Growth Partner' }, payload) : payload;
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 15000);
    fetch(api + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (data) { return { res: res, data: data }; }); })
      .catch(function () { return { res: null, data: {} }; })
      .then(function (r) {
        clearTimeout(timer);
        if (!r.res) return fail('We couldn’t reach our server. Try again, or email hello@quotemylead.com.');
        if (!r.res.ok) {
          if (r.res.status === 400 && r.data.fields) Object.keys(r.data.fields).forEach(function (k) { var id = 'b-' + ({ shop: 'shop', website: 'site' }[k] || k); if ($('#' + id)) bad(id, r.data.fields[k]); });
          return fail(r.res.status === 400 ? 'Please fix the highlighted fields.' : 'Something went wrong on our side. Nothing was charged. Try again, or email hello@quotemylead.com.');
        }
        if (s.card) {
          /* Only ever leave for Stripe's own checkout domain */
          if (typeof r.data.url === 'string' && /^https:\/\/checkout\.stripe\.com\//.test(r.data.url)) { location.assign(r.data.url); return; }
          return fail('We couldn’t open the secure payment page. Nothing was charged. Please try again.');
        }
        restore();
        showDone('Thanks, ' + first + '.', [s.flow === 'call'
          ? '<p>We’ll email <b>' + esc(payload.email) + '</b> within one business day to set up your strategy call.</p>'
          : '<p>Your free trial has started. It runs until ' + fmtDate(lastTrialDay) + ' and then simply ends. We’ll email <b>' + esc(payload.email) + '</b> to start setup.</p>']);
      });
  });
})();
