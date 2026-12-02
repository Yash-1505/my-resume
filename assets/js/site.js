/* site.js v3.3.0 — theme, menu, reveals, tagline words, events toggle, contact form */
(function () {
  'use strict';
  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  /* theme toggle now lives in theme-toggle.js, loaded alongside this file on every
     page, so the logic isn't duplicated per page (see assets/js/theme-toggle.js) */

  /* mobile menu */
  var menuBtn = document.getElementById('menuBtn');
  var menu = document.getElementById('mobileMenu');
  function setMenu(open) {
    if (!menu || !menuBtn) return;
    menu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('lock', open);
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* active section in nav */
  var sections = ['about', 'learn', 'skills', 'credentials', 'faq', 'connect']
    .map(function (id) { return document.getElementById(id); }).filter(Boolean);
  var supportsScrollTargetGroup = window.CSS && CSS.supports && CSS.supports('scroll-target-group: auto');
  if (supportsScrollTargetGroup && sections.length && document.getElementById('taglineText')) {
    /* Native CSS scrollspy: scroll-target-group + :target-current already drive the visual state.
       Mirror it to aria-current so assistive tech gets the same signal once scrolling settles. */
    var syncAriaCurrent = function () {
      document.querySelectorAll('.nav-links a, .mobile-menu a.mlink').forEach(function (a) {
        if (a.matches(':target-current')) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    syncAriaCurrent();
    document.addEventListener('scrollend', syncAriaCurrent);
  } else if ('IntersectionObserver' in window && sections.length && document.getElementById('taglineText')) {
    /* Fallback for browsers without scroll-target-group (Firefox, Safari) */
    var navObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        document.querySelectorAll('.nav-links a, .mobile-menu a.mlink').forEach(function (a) {
          if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { navObs.observe(s); });
  }

  /* scroll reveals, once */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); revObs.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { revObs.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* tagline: words light up one by one as they cross the trigger line */
  var tag = document.getElementById('taglineText');
  if (tag && !reduce && 'IntersectionObserver' in window) {
    var words = tag.textContent.trim().split(/\s+/);
    tag.textContent = '';
    words.forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'w'; s.textContent = w + (i < words.length - 1 ? ' ' : '');
      tag.appendChild(s);
    });
    tag.parentElement.parentElement.classList.add('words-ready');
    var batch = 0, timer = null;
    var wObs = new IntersectionObserver(function (entries) {
      entries.filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) { return Array.prototype.indexOf.call(tag.children, a.target) - Array.prototype.indexOf.call(tag.children, b.target); })
        .forEach(function (en) {
          en.target.style.transitionDelay = (Math.min(batch, 12) * 45) + 'ms';
          en.target.classList.add('on'); wObs.unobserve(en.target); batch++;
        });
      clearTimeout(timer); timer = setTimeout(function () { batch = 0; }, 120);
    }, { rootMargin: '0px 0px -30% 0px' });
    Array.prototype.forEach.call(tag.children, function (w) { wObs.observe(w); });
  }

  /* events toggle */
  var evBtn = document.getElementById('eventsBtn');
  var evBox = document.getElementById('events');
  if (evBtn && evBox) {
    var evLabel = evBtn.firstChild;
    evBtn.addEventListener('click', function () {
      var open = evBox.hasAttribute('hidden');
      if (open) evBox.removeAttribute('hidden'); else evBox.setAttribute('hidden', '');
      evBtn.setAttribute('aria-expanded', String(open));
      evLabel.textContent = (open ? 'Hide ' : 'Show ') + evBox.children.length + ' events and masterclasses';
    });
  }

  /* contact dialog + form */
  var dlg = document.getElementById('contactModal');
  var form = document.getElementById('contactForm');
  if (dlg && form) {
    var ENDPOINT = 'https://api.web3forms.com/submit';
    var KEY = 'fea16830-0993-4288-8c85-a2aec723394a';
    var MAIL = 'Yashwanth.Marella@yahoo.com';
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    var f = { name: form.querySelector('#cf-name'), email: form.querySelector('#cf-email'), subject: form.querySelector('#cf-subject'), message: form.querySelector('#cf-message'), hp: form.querySelector('#cf-hp') };
    var status = document.getElementById('formStatus');
    var btn = document.getElementById('submitBtn');
    var opener = null;
    function openDlg(e) { opener = e && e.currentTarget; if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); f.name.focus(); }
    function closeDlg() { if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open'); if (opener) opener.focus(); }
    document.querySelectorAll('[data-open-contact]').forEach(function (b) { b.addEventListener('click', openDlg); });
    document.getElementById('modalClose').addEventListener('click', closeDlg);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDlg(); });
    function setErr(id, el, msg) { document.getElementById(id).textContent = msg; if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); }
    function validate() {
      var ok = true;
      setErr('err-name', f.name, f.name.value.trim() ? '' : 'Enter your name.'); if (!f.name.value.trim()) ok = false;
      var okMail = EMAIL_RE.test(f.email.value.trim());
      setErr('err-email', f.email, okMail ? '' : 'Enter an email address like name@example.com.'); if (!okMail) ok = false;
      var okMsg = f.message.value.trim().length >= 10;
      setErr('err-message', f.message, okMsg ? '' : 'Write at least 10 characters so I know how to help.'); if (!okMsg) ok = false;
      return ok;
    }
    function show(type, msg) { status.hidden = false; status.className = 'status body-6 ' + type; status.textContent = msg; }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); status.hidden = true;
      if (f.hp.value) return;
      if (!validate()) return;
      btn.disabled = true; btn.textContent = 'Sending';
      var ctrl = new AbortController(); var t = setTimeout(function () { ctrl.abort(); }, 10000);
      fetch(ENDPOINT, { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: KEY, name: f.name.value.trim(), email: f.email.value.trim(), subject: f.subject.value, message: f.message.value.trim() }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d.success) throw new Error('rejected');
          show('ok', 'Message sent. I will reply within 24 hours.'); form.reset();
        })
        .catch(function (err) {
          show('fail', err.name === 'AbortError'
            ? 'The request timed out. Try again, or email ' + MAIL + '.'
            : 'The message could not be sent. Email ' + MAIL + ' instead.');
        })
        .then(function () { clearTimeout(t); btn.disabled = false; btn.textContent = 'Send message'; });
    });
  }
})();
