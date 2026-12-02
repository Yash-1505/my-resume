/* theme-toggle.js — single source of truth for the dark/light toggle, shared by every
   page (index, resume, legal, 404, admin) to avoid duplicating this logic per page.
   The inline head script already resolved the initial data-theme + meta[color-scheme]
   before first paint (stored override, else OS preference); this only wires up the
   toggle button when one is present and keeps things in sync across tabs. */
(function () {
  'use strict';
  var html = document.documentElement;
  var meta = document.querySelector('meta[name="color-scheme"]');
  var themeBtn = document.getElementById('themeBtn');

  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
  function safeRemove(k) { try { localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } }
  function systemTheme() { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  function syncLabel() {
    if (themeBtn) themeBtn.setAttribute('aria-label', html.getAttribute('data-theme') === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  syncLabel();

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      /* Only persist when it diverges from the OS setting, so the toggle can still be undone back to "system" */
      if (next === systemTheme()) {
        safeRemove('theme');
        if (meta) meta.setAttribute('content', 'dark light');
      } else {
        safeSet('theme', next);
        if (meta) meta.setAttribute('content', next);
      }
      syncLabel();
    });
  }

  /* keep in sync when the override is changed from another tab */
  window.addEventListener('storage', function (e) {
    if (e.key !== 'theme') return;
    var override = e.newValue === 'light' || e.newValue === 'dark';
    var t = override ? e.newValue : systemTheme();
    html.setAttribute('data-theme', t);
    if (meta) meta.setAttribute('content', override ? e.newValue : 'dark light');
    syncLabel();
  });
})();
