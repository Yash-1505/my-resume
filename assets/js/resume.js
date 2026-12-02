/**
 * resume.js — Resume Page Runtime
 * Portfolio v3.3.0 · yashwanthmarella.me
 *
 * PDF generation is fully client-side: jsPDF builds a text-layer ATS PDF
 * from the live page (auto-download, no dialog, text-searchable).
 * The styled "Modern" PDF (html2pdf.js) was removed in v3.3.0 and can be
 * restored from the v3.2.3 commit if a new design is added later.
 *
 * Modules: M1 LibCheck (status dot) · M3 jsPDFFallback (ATS PDF) ·
 *          M5 ErrorModal (offers the print dialog) · M7 Init.
 */

(() => {
  'use strict';

  // ═══════════════════════════════════════════════════════════
  // M1 — LIB CHECK
  // ═══════════════════════════════════════════════════════════
  /**
   * M1: LibCheck
   * Checks whether jsPDF loaded successfully.
   * Updates the traffic-light dot accordingly.
   *   green = jsPDF ready, the download will work
   *   red   = jsPDF failed to load
   */
  const LibCheck = (() => {
    function run() {
      const dot        = document.getElementById('dlStatusDot');
      const hint       = document.getElementById('dlStatusHint');
      const downloadBtn = document.getElementById('downloadBtn');

      const jsPDFReady    = typeof window.jspdf !== 'undefined';
      const contentReady  = true; // content is static HTML now
      const allReady      = jsPDFReady && contentReady;

      if (!dot) return;

      if (allReady) {
        dot.dataset.state = 'ready';
        dot.ariaLabel     = 'PDF generator ready';
        if (hint) hint.textContent = 'Ready to download';
        if (downloadBtn) downloadBtn.disabled = false;
      } else {
        dot.dataset.state = jsPDFReady ? 'loading' : 'failed';
        if (jsPDFReady && !contentReady) {
          dot.ariaLabel = 'Loading resume content';
          if (hint) hint.textContent = 'Loading your latest data…';
          if (downloadBtn) downloadBtn.disabled = true;
        } else {
          dot.ariaLabel = 'PDF library failed to load — try refreshing';
          if (hint) hint.textContent = 'PDF library failed — refresh the page';
          if (downloadBtn) downloadBtn.disabled = true;
          console.warn('[LibCheck] jsPDF failed to load');
        }
      }
      return allReady;
    }

    // Poll briefly for content-ready, since the CMS fetch is async and may
    // not have resolved yet on the very first run() call at DOMContentLoaded.
    function runAndWatch() {
      if (run()) return;
      const interval = setInterval(() => { if (run()) clearInterval(interval); }, 300);
      setTimeout(() => clearInterval(interval), 15000); // give up after 15s, LibCheck.run()'s failed state stays visible
    }

    return { run, runAndWatch };
  })();

  // ═══════════════════════════════════════════════════════════
  // M3 — jsPDF (ATS PRIMARY)
  // ═══════════════════════════════════════════════════════════
  /**
   * M3: jsPDFFallback (now ATS primary path)
   * Builds a programmatic text-layer PDF directly from the live DOM.
   * Text-searchable, ATS-parseable, auto-downloads — no dialog.
   *
   * Requires: /assets/js/lib/jspdf.umd.min.js
   * Selectors verified against resume.html class names.
   */
  const jsPDFFallback = (() => {
    const A4_W = 595.28;
    const MH   = 47;   // horizontal margin (pt)
    const MV   = 43;   // vertical margin (pt)
    const CW   = A4_W - MH * 2;

    /** Safe text extractor — returns '' if element absent. */
    const q  = (s) => document.querySelector(s)?.textContent?.trim() ?? '';
    /** Safe multi-element text extractor. */
    const qa = (s) => [...document.querySelectorAll(s)]
      .map((e) => e.textContent?.trim()).filter(Boolean);

    async function generate() {
      if (!window.jspdf) throw new Error('jsPDF not loaded');

      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
      let y = MV;

      // ── Helpers ────────────────────────────────────────────
      function txt(text, x, size, style, maxW = CW, lh = 1.35) {
        if (!text) return;
        doc.setFontSize(size);
        doc.setFont('helvetica', style);
        const lines = doc.splitTextToSize(String(text).replace(/\s+/g, ' ').trim(), maxW);
        doc.text(lines, x, y);
        y += lines.length * size * lh;
      }

      function rule() {
        doc.setDrawColor(180, 180, 180);
        doc.setLineWidth(0.5);
        doc.line(MH, y, A4_W - MH, y);
        y += 16; // clear space so the next section title sits below the rule
      }

      function gap(n) { y += n; }

      // One compact line per certificate or event: bold name, then the issuer.
      // Wraps the issuer onto a second line only when the pair is too wide.
      function itemLine(name, issuer) {
        checkBreak(24);
        const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
        name = clean(name); issuer = clean(issuer);
        doc.setFontSize(10); doc.setFont('helvetica', 'bold');
        const nameW = doc.getTextWidth(name + '  ');
        doc.setFontSize(9); doc.setFont('helvetica', 'normal');
        const rest = issuer ? '·  ' + issuer : '';
        const fits = nameW + doc.getTextWidth(rest) <= CW - 4;
        doc.setFontSize(10); doc.setFont('helvetica', 'bold'); doc.setTextColor(25, 25, 25);
        doc.text(name, MH + 4, y);
        if (rest && fits) {
          doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.setTextColor(90, 90, 90);
          doc.text(rest, MH + 4 + nameW, y);
          y += 10 * 1.35;
        } else {
          y += 10 * 1.35;
          if (rest) { doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.setTextColor(90, 90, 90); txt(issuer, MH + 4, 9, 'normal'); }
        }
        gap(3);
      }

      function checkBreak(needed = 20) {
        if (y + needed > 841.89 - MV) { doc.addPage(); y = MV; }
      }

      // ── HEADER ─────────────────────────────────────────────
      const name = q('.resume-name').replace(/\.$/, '').trim();
      doc.setTextColor(20, 20, 20);
      txt(name, MH, 22, 'bold');
      gap(3);

      doc.setTextColor(80, 80, 80);
      txt(q('.resume-role'), MH, 11, 'normal');
      gap(5);

      // Contact items — grab anchor text to avoid icon characters.
      // Fallback strips non-ASCII (emoji, icons) from plain-text nodes.
      const contactParts = [...document.querySelectorAll('.contact-item')]
        .map((el) =>
          el.querySelector('a')?.textContent?.trim()
          || el.textContent?.replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim()
        )
        .filter(Boolean);
      // Render in two rows so no URL gets split mid-word by jsPDF's line-wrapper.
      // Row 1: email · portfolio · linkedin  |  Row 2: github · location
      const SEP  = '  ·  ';
      const row1 = contactParts.slice(0, 3).join(SEP);
      const row2 = contactParts.slice(3).join(SEP);
      doc.setTextColor(100, 100, 100);
      txt(row1, MH, 9, 'normal');
      if (row2) { gap(2); txt(row2, MH, 9, 'normal'); }
      gap(9);
      rule();

      // ── SUMMARY ────────────────────────────────────────────
      const summary = q('.summary-text');
      if (summary) {
        checkBreak(40);
        doc.setTextColor(40, 40, 40);
        txt('SUMMARY', MH, 9, 'bold');
        gap(4);
        doc.setTextColor(55, 55, 55);
        txt(summary, MH, 10, 'normal');
        gap(10);
        rule();
      }

      // ── EDUCATION ──────────────────────────────────────────
      // Classes: .edu-item > .edu-degree, .edu-school, .edu-date, .edu-detail
      const eduItems = [...document.querySelectorAll('.edu-item')].map((el) => ({
        degree: el.querySelector('.edu-degree')?.textContent?.trim() ?? '',
        school: el.querySelector('.edu-school')?.textContent?.trim() ?? '',
        date:   el.querySelector('.edu-date')?.textContent?.trim()   ?? '',
        detail: el.querySelector('.edu-detail')?.textContent?.trim() ?? '',
      }));

      if (eduItems.length) {
        checkBreak(30);
        doc.setTextColor(40, 40, 40);
        txt('EDUCATION', MH, 9, 'bold');
        gap(4);

        eduItems.forEach((e) => {
          checkBreak(44);
          doc.setTextColor(20, 20, 20);
          txt(e.degree, MH, 11, 'bold');
          doc.setTextColor(70, 70, 70);
          txt(`${e.school}  ·  ${e.date}`, MH, 9, 'normal');
          if (e.detail) {
            doc.setTextColor(100, 100, 100);
            txt(e.detail, MH, 8, 'italic');
          }
          gap(7);
        });
        rule();
      }

      // ── TECHNICAL SKILLS ───────────────────────────────────
      // Classes: .skill-row > .skill-cat + .skill-vals
      const skillRows = [...document.querySelectorAll('.skill-row')].map((el) => ({
        label:  el.querySelector('.skill-cat')?.textContent?.trim()  ?? '',
        values: el.querySelector('.skill-vals')?.textContent?.trim() ?? '',
      })).filter((r) => r.label && r.values);

      if (skillRows.length) {
        checkBreak(30);
        doc.setTextColor(40, 40, 40);
        txt('TECHNICAL SKILLS', MH, 9, 'bold');
        gap(4);

        skillRows.forEach((row) => {
          checkBreak(18);
          const label = `${row.label}:  `;
          doc.setFontSize(9);
          doc.setFont('helvetica', 'bold');
          const labelW = doc.getTextWidth(label);
          doc.setTextColor(30, 30, 30);
          doc.text(label, MH, y);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(60, 60, 60);
          const valLines = doc.splitTextToSize(row.values.replace(/\s+/g, ' ').trim(), CW - labelW);
          doc.text(valLines, MH + labelW, y);
          y += Math.max(1, valLines.length) * 9 * 1.35;
          gap(2);
        });
        rule();
      }

      // ── PROJECTS ───────────────────────────────────────────
      // Classes: .project-item > .project-name, .project-desc,
      //          .project-stack > .stack-tag spans, .project-link anchors
      const projects = [...document.querySelectorAll('.project-item')].map((el) => ({
        title: el.querySelector('.project-name')?.textContent?.trim() ?? '',
        desc:  el.querySelector('.project-desc')?.textContent?.trim() ?? '',
        stack: [...el.querySelectorAll('.stack-tag')]
                 .map((s) => s.textContent?.trim()).filter(Boolean).join(', '),
        links: [...el.querySelectorAll('.project-link, a[href]')]
                 .filter((a) => a.href && !a.href.startsWith('javascript'))
                 .map((a) => a.textContent?.trim())
                 .filter(Boolean)
                 .join('  ·  '),
      })).filter((p) => p.title);

      if (projects.length) {
        checkBreak(30);
        doc.setTextColor(40, 40, 40);
        txt('PROJECTS', MH, 9, 'bold');
        gap(4);

        projects.forEach((p) => {
          checkBreak(55);
          doc.setTextColor(20, 20, 20);
          txt(p.title, MH, 11, 'bold');
          if (p.stack) {
            doc.setTextColor(80, 80, 80);
            txt(p.stack, MH, 9, 'italic');
          }
          if (p.desc) {
            doc.setTextColor(50, 50, 50);
            txt(p.desc, MH, 10, 'normal');
          }
          if (p.links) {
            doc.setTextColor(100, 100, 100);
            txt(p.links, MH, 8, 'normal');
          }
          gap(9);
        });
        rule();
      }

      // ── CERTIFICATIONS ─────────────────────────────────────
      // Scoped to section[aria-label="Certifications"] — prevents the global
      // .cert-item selector from also picking up Events & Workshops entries.
      const certSection = document.querySelector('section[aria-label="Certifications"]');
      const certItems = (certSection
        ? [...certSection.querySelectorAll('.cert-item')]
        : []
      ).map((el) => ({
        name:   el.querySelector('.cert-name')?.textContent?.trim()   ?? '',
        issuer: el.querySelector('.cert-issuer')?.textContent?.trim() ?? '',
      })).filter((c) => c.name);

      if (certItems.length) {
        checkBreak(30);
        doc.setTextColor(40, 40, 40);
        txt('CERTIFICATIONS', MH, 9, 'bold');
        gap(4);

        certItems.forEach((c) => itemLine(c.name, c.issuer));
        rule();
      }

      // ── EVENTS & WORKSHOPS ─────────────────────────────────
      // Events section reuses .cert-item structure —
      // scoped via section[aria-label] to avoid double-counting certs.
      const evSection  = document.querySelector(
        'section[aria-label="Events and Workshops"], #events, .events-section'
      );
      const eventItems = evSection
        ? [...evSection.querySelectorAll('.cert-item')].map((el) => ({
            name:   el.querySelector('.cert-name')?.textContent?.trim()   ?? '',
            issuer: el.querySelector('.cert-issuer')?.textContent?.trim() ?? '',
          })).filter((ev) => ev.name)
        : [];

      if (eventItems.length) {
        checkBreak(30);
        doc.setTextColor(40, 40, 40);
        txt('EVENTS & WORKSHOPS', MH, 9, 'bold');
        gap(4);

        eventItems.forEach((ev) => itemLine(ev.name, ev.issuer));
      }

      doc.save('Yashwanth_Marella_ATS.pdf');
    }

    return { generate };
  })();

  // ═══════════════════════════════════════════════════════════
  // M5 — ERROR MODAL
  // ═══════════════════════════════════════════════════════════
  /**
   * M5: ErrorModal
   * Last-resort failure dialog.
   * Offers "Open Print Dialog" as the final escape hatch.
   * @param {'ats'|'modern'} variant
   */
  const ErrorModal = (() => {
    function show(variant) {
      document.getElementById('dlErrorModal')?.remove();

      const el = document.createElement('div');
      el.id        = 'dlErrorModal';
      el.className = 'dl-error-modal';
      el.setAttribute('role', 'alertdialog');
      el.setAttribute('aria-modal', 'true');

      el.innerHTML = `
        <div class="dl-error-backdrop"></div>
        <div class="dl-error-panel">
          <h3 class="dl-error-title">Download Failed</h3>
          <p class="dl-error-body">
            ${variant === 'ats'
              ? 'PDF generation encountered an error. Try refreshing — if the problem persists, use the print dialog to save as PDF.'
              : 'Styled PDF generation failed. Try refreshing the page.'}
          </p>
          <div class="dl-error-actions">
            <button id="dlErrorPrintBtn" class="dl-error-btn dl-error-btn--primary">
              Open Print Dialog
            </button>
            <button id="dlErrorCloseBtn" class="dl-error-btn dl-error-btn--ghost">
              Dismiss
            </button>
          </div>
        </div>`;

      document.body.appendChild(el);

      el.querySelector('#dlErrorPrintBtn').addEventListener('click', () => {
        el.remove(); window.print();
      });
      el.querySelector('#dlErrorCloseBtn').addEventListener('click', () => el.remove());
      el.querySelector('.dl-error-backdrop').addEventListener('click', () => el.remove());
      el.querySelector('#dlErrorPrintBtn').focus();
    }

    return { show };
  })();

  // ═══════════════════════════════════════════════════════════
  // ORCHESTRATOR HELPERS
  // ═══════════════════════════════════════════════════════════

  /**
   * Runs the ATS download chain.
   * Primary: jsPDF → fail → ErrorModal (offers print dialog).
   */
  async function handleATS() {
    try {
      await jsPDFFallback.generate();
    } catch (err) {
      console.error('[ATS] jsPDF failed:', err.message);
      ErrorModal.show('ats');
    }
  }

  // ═══════════════════════════════════════════════════════════
  // M7 — INIT
  // ═══════════════════════════════════════════════════════════
  function init() {
    // Check libs + content loaded → drive status dot, gate the download button
    LibCheck.runAndWatch();

    // Download button → ATS PDF directly (the Modern PDF was removed in v3.3.0)
    const downloadBtn = document.getElementById('downloadBtn');
    if (!downloadBtn) {
      console.warn('[Init] #downloadBtn not found in DOM');
      return;
    }
    downloadBtn.addEventListener('click', async () => {
      downloadBtn.disabled = true;
      try {
        await handleATS();
      } finally {
        downloadBtn.disabled = false;
      }
    });
  }

  // ── Entry point ────────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
