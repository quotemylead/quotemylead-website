/* QuoteMyLead · the header's Product menu. A disclosure button: click or Enter opens it, Escape and a click or
   focus outside close it. On a mouse it also opens on hover. Without JS the button does nothing and the
   footer and the mobile menu still list every product page. */
(function () {
  'use strict';
  var btn = document.querySelector('.pnav-btn'), panel = btn && document.getElementById(btn.getAttribute('aria-controls'));
  if (!btn || !panel) return;
  var wrap = btn.parentNode, t = 0;
  function set(open, focusBtn) {
    clearTimeout(t);
    btn.setAttribute('aria-expanded', String(open)); panel.hidden = !open;
    if (!open && focusBtn) btn.focus();
  }
  var hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  /* A mouse already opened it on hover, so a mouse click keeps it open; Enter or Space (detail 0) toggles */
  btn.addEventListener('click', function (e) { set(hover && e.detail > 0 ? true : btn.getAttribute('aria-expanded') !== 'true'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) set(false, wrap.contains(document.activeElement)); });
  document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) set(false); });
  wrap.addEventListener('focusout', function (e) { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) set(false); });
  panel.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  if (hover) {
    wrap.addEventListener('mouseenter', function () { clearTimeout(t); set(true); });
    wrap.addEventListener('mouseleave', function () { t = setTimeout(function () { set(false); }, 180); });
  }
})();
