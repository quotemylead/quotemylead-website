/* QuoteMyLead cookie consent. No dependencies.
   The site uses no analytics or marketing cookies today. This stores the visitor's choice so that any
   such script added later can check it first:
     window.qmlConsent.get()  -> { analytics: false, marketing: false, set: true|false }
     window.addEventListener('qml:consent', function (e) { if (e.detail.analytics) { ...load analytics... } });
   Any element with [data-cookie-prefs] opens the preferences dialog. */
(function () {
  'use strict';
  var KEY = 'qml-consent', VERSION = 1;
  var read = function () {
    try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && v.v === VERSION ? v : null; } catch (e) { return null; }
  };
  var write = function (c) {
    var val = { v: VERSION, analytics: !!c.analytics, marketing: !!c.marketing, at: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(val)); } catch (e) { /* private mode: the choice lasts for this page only */ }
    state = val;
    window.dispatchEvent(new CustomEvent('qml:consent', { detail: { analytics: val.analytics, marketing: val.marketing } }));
  };
  var state = read();
  window.qmlConsent = {
    get: function () { return { analytics: !!(state && state.analytics), marketing: !!(state && state.marketing), set: !!state }; },
    open: function () { openDialog(); }
  };

  /* ---------- Banner ---------- */
  var banner = document.createElement('section');
  banner.className = 'ck-banner';
  banner.setAttribute('aria-label', 'Cookie notice');
  banner.innerHTML =
    '<p><b>Cookies, kept simple.</b> We only store what this site needs, like your color theme. ' +
    'If we ever add analytics or marketing cookies, they stay off until you say yes. <a href="privacy.html">Privacy Policy</a></p>' +
    '<div class="ck-actions">' +
    '<button type="button" class="ck-btn ck-primary" data-ck="all">Accept all</button>' +
    '<button type="button" class="ck-btn" data-ck="none">Only necessary</button>' +
    '<button type="button" class="ck-link" data-ck="prefs">Preferences</button></div>';

  /* ---------- Preferences dialog ---------- */
  var dlg = document.createElement('dialog');
  dlg.className = 'ck-dialog';
  dlg.setAttribute('aria-labelledby', 'ckTitle');
  var row = function (id, title, text, locked) {
    return '<div class="ck-row"><div><p class="ck-row-h" id="' + id + 'L">' + title + '</p><p class="ck-row-t">' + text + '</p></div>' +
      '<label class="ck-switch"><input type="checkbox" id="' + id + '" aria-labelledby="' + id + 'L"' + (locked ? ' checked disabled' : '') + '><span aria-hidden="true"></span>' +
      (locked ? '<small>Always on</small>' : '') + '</label></div>';
  };
  dlg.innerHTML =
    '<form method="dialog" class="ck-form">' +
    '<div class="ck-head"><h2 id="ckTitle">Cookie Preferences</h2><button type="button" class="ck-x" data-ck="close" aria-label="Close">×</button></div>' +
    '<p class="ck-intro">Choose what this site may store in your browser. You can change this any time from the footer.</p>' +
    row('ckNec', 'Necessary', 'Remembers your color theme and this choice. The site needs these to work.', true) +
    row('ckAna', 'Analytics', 'Counts visits to each page on our own server, so we can see which pages are useful. No cookies and no ID that could recognize you.', false) +
    row('ckMkt', 'Marketing', 'Would measure our ads on other sites. Not in use today.', false) +
    '<div class="ck-foot"><button type="button" class="ck-btn" data-ck="none">Only necessary</button>' +
    '<button type="button" class="ck-btn ck-primary" data-ck="save">Save choices</button></div></form>';

  function openDialog() {
    var c = window.qmlConsent.get();
    dlg.querySelector('#ckAna').checked = c.analytics;
    dlg.querySelector('#ckMkt').checked = c.marketing;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function closeAll() { if (dlg.open) dlg.close(); banner.hidden = true; }

  function onClick(e) {
    var b = e.target.closest('[data-ck]');
    if (!b) return;
    var k = b.getAttribute('data-ck');
    if (k === 'all') { write({ analytics: true, marketing: true }); closeAll(); }
    else if (k === 'none') { write({ analytics: false, marketing: false }); closeAll(); }
    else if (k === 'save') { write({ analytics: dlg.querySelector('#ckAna').checked, marketing: dlg.querySelector('#ckMkt').checked }); closeAll(); }
    else if (k === 'prefs') openDialog();
    else if (k === 'close') dlg.close();
  }
  banner.addEventListener('click', onClick);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); else onClick(e); });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-cookie-prefs]')) { e.preventDefault(); openDialog(); } });

  function mount() {
    document.body.appendChild(dlg);
    if (!state) { document.body.appendChild(banner); }
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
