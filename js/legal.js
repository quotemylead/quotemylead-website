/* Legal pages: apply the visitor's saved color theme (same setting as the home page). */
(function () {
  'use strict';
  var t = new URLSearchParams(location.search).get('theme');
  if (!t) { try { t = localStorage.getItem('qml-theme'); } catch (e) { t = null; } }
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
})();
