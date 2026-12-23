/* Free tools engine: draws the form, builds the scope and makes the PDF in the browser. */
(function () {
  'use strict';
  var host = document.getElementById('freeTool');
  if (!host || !window.SSFree) return;
  var F = window.SSFree, KIND = host.getAttribute('data-tool');
  var LIMIT = 2, USES = 'ss_free_uses', SAVE = 'ss_free_' + KIND;
  var TRIAL = 'https://app.scopesnap.com.au/?signup=1', DEMO = 'https://calendly.com/hello-scopesnap/30min';
  var memory = {};
  /* What the app adds. Keep these in line with what the app really does. */
  var IN_APP = [
    ['Site photos', 'take them on site and they go into each room of the report.'],
    ['Voice notes and measurements', 'talk and measure as you walk, and it drafts the scope for you.'],
    ['Your name, logo and client', 'one branded report covering every room, plus an internal report.'],
    ['PC items and provisional sums', 'the allowances you record on the job are listed in your reports.'],
    ['Costs builders miss', 'the price guide checks for things like site setup, waste, insurance, approvals and asbestos.'],
    ['AI price guide', 'low, likely and high for each line, using your own margin and on-costs.']
  ];

  function get(k, d) {
    try { var v = localStorage.getItem(k); return v == null ? (k in memory ? memory[k] : d) : JSON.parse(v); }
    catch (e) { return k in memory ? memory[k] : d; }
  }
  function put(k, v) { memory[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  function track(what) { if (window.va) window.va('event', { name: 'free-' + KIND + '-' + what }); }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null && attrs[k] !== false) n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function field(id, label, value, on, area) {
    var i = el(area ? 'textarea' : 'input', { id: id, class: 'ft-input', maxlength: area ? 1000 : 80, rows: area ? 3 : null, type: area ? null : 'text', autocomplete: 'off' });
    i.value = value || '';
    i.addEventListener('input', function () { on(i.value); });
    return el('div', { class: 'ft-field' }, [el('label', { for: id, text: label }), i]);
  }
  function ctas(where) {
    var t = el('a', { class: 'btn-primary', href: TRIAL, text: 'Start 14-day free trial →' });
    var d = el('a', { class: 'pg-link', href: DEMO, target: '_blank', rel: 'noopener', text: 'Book a 15-min demo →' });
    t.addEventListener('click', function () { track('trial-' + where); });
    d.addEventListener('click', function () { track('demo-' + where); });
    return el('div', { class: 'ft-ctas' }, [t, d]);
  }
  function show(node) {
    var top = node.getBoundingClientRect().top + window.scrollY - 84;
    window.scrollTo({ top: top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    node.setAttribute('tabindex', '-1'); node.focus({ preventScroll: true });
  }

  /* ── PDF ── */
  var libs = {};
  function load(src) {
    if (!libs[src]) libs[src] = new Promise(function (ok, bad) {
      var n = el('script', { src: src });
      n.onload = ok; n.onerror = function () { delete libs[src]; n.remove(); bad(new Error('PDF tool did not load')); };
      document.head.appendChild(n);
    });
    return libs[src];
  }
  function loadPdf() { return load('/vendor/jspdf-4.2.1.umd.min.js'); }
  function image(src) {
    return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; });
  }
  /* The built-in PDF font only covers Western characters. */
  function clean(t) { return String(t).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/[^\n\x20-\x7e\xa0-\xff]/g, ''); }

  function makePdf(title, job, body, file) {
    return loadPdf().then(function () {
      var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), W = 210, L = 18, R = W - 18, y = 0;
      var ink = [20, 20, 19], gold = [176, 122, 47], grey = [105, 101, 94];
      function room(h) { if (y + h > 274) { doc.addPage(); y = 20; } }
      function put(t, x, size, style, col, width, lead) {
        doc.setFont('helvetica', style || 'normal'); doc.setFontSize(size); doc.setTextColor.apply(doc, col || ink);
        doc.splitTextToSize(clean(t), width).forEach(function (line) { room(lead); doc.setFont('helvetica', style || 'normal'); doc.setFontSize(size); doc.setTextColor.apply(doc, col || ink); doc.text(line, x, y); y += lead; });
      }
      /* Deliberately plain, so nobody takes it for a report from the ScopeSnap app. */
      doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor.apply(doc, ink); doc.text(clean(title), L, 22);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor.apply(doc, grey); doc.text('Basic copy from a free web form at scopesnap.com.au. Not a ScopeSnap app report.', L, 28.5);
      doc.setDrawColor(150, 146, 138); doc.setLineWidth(0.3); doc.line(L, 33, R, 33);
      y = 41;
      put((job ? job + '  |  ' : '') + new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }), L, 10.5, 'normal', grey, R - L, 6);
      y += 2;
      var api = {
        heading: function (t) { room(20); y += 3; put(t, L, 13, 'bold', ink, R - L, 5); doc.setDrawColor(196, 154, 60); doc.setLineWidth(0.5); doc.line(L, y - 2, R, y - 2); y += 4; },
        sub: function (t) { room(14); y += 1; put(t, L, 11, 'bold', gold, R - L, 5.5); },
        line: function (t) { room(6); doc.setFillColor(196, 154, 60); doc.rect(L + 0.5, y - 2.1, 1.3, 1.3, 'F'); put(t, L + 5, 10.5, 'normal', ink, R - L - 5, 5.2); y += 0.8; },
        box: function (t, on) {
          room(7); doc.setDrawColor(90, 86, 80); doc.setLineWidth(0.3); doc.rect(L, y - 3.2, 3.8, 3.8);
          if (on) { doc.setDrawColor(176, 122, 47); doc.setLineWidth(0.7); doc.line(L + 0.8, y - 1.3, L + 1.6, y - 0.4); doc.line(L + 1.6, y - 0.4, L + 3.1, y - 2.5); }
          put(t, L + 7, 10.5, 'normal', ink, R - L - 7, 5.2); y += 1;
        },
        text: function (t) { put(t, L, 10.5, 'normal', ink, R - L, 5.2); y += 1; }
      };
      body(api);
      room(24); y += 4;
      put('Walk the site. Leave with the scope.', L, 12, 'bold', ink, R - L, 6);
      put('This came from a free web form. The ScopeSnap app turns your photos, voice notes and measurements into client and internal reports with your logo. Free for 14 days, no credit card: scopesnap.com.au', L, 10, 'normal', grey, R - L, 5);
      var n = doc.getNumberOfPages();
      for (var p = 1; p <= n; p++) {
        doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor.apply(doc, grey);
        doc.text('Guide only. Check everything before you quote.', L, 288); doc.text(p + ' / ' + n, R, 288, { align: 'right' });
      }
      doc.save(file);
      track('pdf');
    });
  }
  /* ── REPORT ──
   * Same page geometry, colours, type and card styles as the app's client report
   * (src/components/reports/v2 in the app). Photo, logo and measurement slots are
   * marked as app features so nobody mistakes this for the full version. */
  function makeReport(d, file) {
    return Promise.all([loadPdf(), load('/vendor/dm-sans-report.js'), image('/free-tools/price-guide-blur.jpg')]).then(function (res) {
      var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
      doc.addFileToVFS('DMSans.ttf', window.SSFonts.normal); doc.addFont('DMSans.ttf', 'DMSans', 'normal');
      doc.addFileToVFS('DMSans-Bold.ttf', window.SSFonts.bold); doc.addFont('DMSans-Bold.ttf', 'DMSans', 'bold');
      var L = 16, R = 194, W = 178, TOP = 25, BOTTOM = 277, y = 0;
      var INK = [29, 28, 26], MUTED = [104, 99, 94], FAINT = [132, 125, 117], COPPER = [168, 109, 49], WASH = [247, 245, 242], HAIR = [224, 221, 217];
      function step(size, lead) { return size * 0.352778 * (lead || 1.32); }
      function font(size, bold, col) { doc.setFont('DMSans', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor.apply(doc, col || INK); }
      function write(t, x, yy, size, bold, col, align) { font(size, bold, col); doc.text(clean(t), x, yy, align ? { align: align } : undefined); }
      function wrap(t, w, size, bold) { font(size, bold); return doc.splitTextToSize(clean(t), w); }
      function hair(yy) { doc.setDrawColor.apply(doc, HAIR); doc.setLineWidth(0.2); doc.line(L, yy, R, yy); }
      function camera(cx, cy, k) {
        doc.setDrawColor.apply(doc, FAINT); doc.setLineWidth(0.45 * k);
        doc.roundedRect(cx - 5 * k, cy - 3 * k, 10 * k, 7 * k, 1 * k, 1 * k, 'S'); doc.circle(cx, cy + 0.5 * k, 2 * k, 'S');
        doc.line(cx - 2 * k, cy - 3 * k, cx - 1.2 * k, cy - 4.4 * k); doc.line(cx - 1.2 * k, cy - 4.4 * k, cx + 1.2 * k, cy - 4.4 * k); doc.line(cx + 1.2 * k, cy - 4.4 * k, cx + 2 * k, cy - 3 * k);
      }
      function page() {
        doc.addPage(); write('Scope of works', L, 14, 9.2, true); write('FREE VERSION', R, 14, 7.2, false, MUTED, 'right'); hair(18); y = TOP + 3;
      }
      function room(h) { if (y + h > BOTTOM) page(); }
      function eyebrow(t, keep) { room(12 + keep); write(t.toUpperCase(), L, y, 8.2, true, COPPER); y += 7; }

      /* Card that splits between pages, like the app's. Entries: string, or {head: string}. */
      function card(title, entries, bullets) {
        var size = 9.2, unit = step(size), i = 0, more = false;
        var items = entries.map(function (e) { return { head: !!e.head, lines: wrap(e.head || e, W - (bullets ? 22 : 19), e.head ? 8.1 : size, !!e.head) }; });
        var full = 17 + items.reduce(function (n, it) { return n + it.lines.length * unit + 1.2; }, 0);
        if (full <= 85) room(full); else room(48);
        while (i < items.length) {
          var h = 0, from = i;
          while (i < items.length) {
            var need = items[i].lines.length * unit + 1.2, next = items[i].head && items[i + 1] ? items[i + 1].lines.length * unit + 1.2 : 0;
            if (y + 16 + h + need + next > BOTTOM) break;
            h += need; i++;
          }
          if (i === from) { page(); continue; }
          h += 16; doc.setFillColor.apply(doc, WASH); doc.roundedRect(L, y - 4, W, h, 2.2, 2.2, 'F'); doc.setFillColor.apply(doc, COPPER); doc.rect(L, y - 4, 2.1, h, 'F');
          write((title + (more ? ' (continued)' : '')).toUpperCase(), L + 7, y + 2, 8.1, true, COPPER);
          var ty = y + 10;
          items.slice(from, i).forEach(function (it) {
            if (bullets && !it.head) { doc.setFillColor.apply(doc, COPPER); doc.circle(L + 9, ty - 0.9, 0.45, 'F'); }
            it.lines.forEach(function (line) { write(line, L + (it.head || !bullets ? 7 : 13), ty, it.head ? 8.1 : size, it.head, it.head ? COPPER : INK); ty += unit; });
            ty += 1.2;
          });
          y += h + 4;
          if (i < items.length) { page(); more = true; }
        }
      }
      function selections(rows) {
        var size = 8, unit = step(size, 1.22), half = (W - 5) / 2, at = Math.ceil(rows.length / 2);
        var cols = [rows.slice(0, at), rows.slice(at)].map(function (c) { return c.map(function (x) { return wrap(x[0] + ': ' + x[1], half - 13, size); }); });
        var h = 14 + Math.max.apply(null, cols.map(function (c) { return c.reduce(function (n, l) { return n + l.length * unit + 2; }, 0); }));
        room(h); doc.setFillColor.apply(doc, WASH); doc.roundedRect(L, y - 4, W, h, 2.2, 2.2, 'F'); write('RECORDED SELECTIONS', L + 7, y + 2, 8.1, true, COPPER);
        cols.forEach(function (c, n) { var ty = y + 9; c.forEach(function (l) { l.forEach(function (line) { write(line, L + 7 + n * (half + 5), ty, size); ty += unit; }); ty += 2; }); });
        y += h + 4;
      }
      function pair(cards) {
        cards = cards.filter(function (c) { return c[1].length; });
        if (cards.length < 2) { cards.forEach(function (c) { card(c[0], c[1], true); }); return; }
        var w = (W - 5) / 2, size = 8.3, unit = step(size);
        var sets = cards.map(function (c) { return c[1].map(function (t) { return wrap(t, w - 14, size); }); });
        var h = 17 + Math.max.apply(null, sets.map(function (s) { return s.reduce(function (n, l) { return n + l.length * unit + 0.8; }, 0); }));
        room(h);
        sets.forEach(function (s, n) {
          var x = L + n * (w + 5), ty = y + 12;
          doc.setFillColor.apply(doc, WASH); doc.roundedRect(x, y, w, h, 2, 2, 'F'); doc.setFillColor.apply(doc, COPPER); doc.rect(x, y, 2, h, 'F');
          write(cards[n][0].toUpperCase(), x + 6, y + 7, 8.2, true, COPPER);
          s.forEach(function (l) { doc.setFillColor.apply(doc, COPPER); doc.circle(x + 6.5, ty - 0.9, 0.43, 'F'); l.forEach(function (line) { write(line, x + 10, ty, size); ty += unit; }); ty += 0.8; });
        });
        y += h + 8;
      }

      /* Cover */
      doc.setFillColor(236, 233, 228); doc.rect(0, 0, 210, 106, 'F'); camera(105, 45, 1.9);
      write('Your site photo goes here', 105, 65, 12, true, MUTED, 'center'); write('Photos are part of the ScopeSnap app', 105, 71, 9.2, false, MUTED, 'center');
      write('Your business name', L, 119, 15, true, FAINT); write('In the ScopeSnap app', L, 123.6, 7.2, false, MUTED);
      doc.setDrawColor.apply(doc, FAINT); doc.setLineWidth(0.25); doc.setLineDashPattern([1.2, 1.2], 0); doc.roundedRect(146, 112, 48, 13, 1.5, 1.5, 'S'); doc.setLineDashPattern([], 0);
      write('YOUR LOGO', 170, 117.6, 7.6, true, MUTED, 'center'); write('In the ScopeSnap app', 170, 121.6, 7.2, false, MUTED, 'center');
      y = 133; doc.setFillColor.apply(doc, COPPER); doc.rect(L, y - 7, 13, 1.4, 'F');
      write('SCOPE OF WORKS · FREE VERSION', L, y, 8.2, true, COPPER); y += 11;
      write(d.title, L, y, 25, true); y += 11.7;
      if (d.job) wrap(d.job, W, 10).slice(0, 2).forEach(function (l) { write(l, L, y, 10); y += 5; });
      hair(y + 3); y += 14;
      var facts = [['Prepared for', 'Client name', true], ['Prepared by', 'Your business name', true], ['Issued', new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })], ['Area', d.area]].filter(function (f) { return f[1]; });
      facts.forEach(function (f, i) { var x = L + (i % 2) * 89, fy = y + Math.floor(i / 2) * 16; write(f[0].toUpperCase(), x, fy, 7.6, true, MUTED); write(wrap(f[1], 82, 9.2, true)[0], x, fy + 5, 9.2, true, f[2] ? FAINT : INK); if (f[2]) write('In the ScopeSnap app', x, fy + 8.6, 7.2, false, MUTED); });
      y += Math.ceil(facts.length / 2) * 16 + 2;
      doc.setFillColor.apply(doc, WASH); doc.roundedRect(L, y, W, 16, 2, 2, 'F'); doc.setFillColor.apply(doc, COPPER); doc.rect(L, y, 2.1, 16, 'F');
      write('Scope for review before quoting. This is not a quotation or contract.', L + 7, y + 9, 8.5);
      hair(265); write('Made with the free tool at scopesnap.com.au', L, 272, 8.8, true); write('No photos, voice notes, measurements or pricing in the free version.', L, 277, 7.2, false, MUTED);
      write('SCOPE ONLY · NOT A QUOTATION', R, 272, 7.1, true, COPPER, 'right');

      /* Room */
      page();
      eyebrow('Area 01 · Proposed works', 22); write(d.area, L, y, 18, true); y += 10.4; hair(y); y += 5;
      write('Length, width and ceiling height: measured in the ScopeSnap app', L, y, 9, false, FAINT); y += 10;
      card('Work to be included', d.scope.reduce(function (n, s) { return n.concat({ head: s.trade }, s.lines); }, []), true);
      eyebrow('Site photographs', 48);
      [0, 1, 2].forEach(function (i) {
        var w = 56, x = L + i * 61; doc.setFillColor(236, 233, 228); doc.rect(x, y - 2, w, 38, 'F'); camera(x + w / 2, y + 14, 1);
        write('Site photo', x + w / 2, y + 25, 8.3, true, MUTED, 'center'); write('0' + (i + 1) + ' / Added in the ScopeSnap app', x, y + 40, 7.2, false, MUTED);
      });
      y += 50;
      if (d.picks.length) selections(d.picks);
      if (d.notes) card('Site notes', d.notes.split('\n').filter(function (t) { return t.trim(); }), false);
      pair([['Check before you quote', d.flags], ['To confirm', d.todo]]);
      if (d.ex.length) card('Exclusions', d.ex, true);

      /* What the app adds */
      if (y > 88) page(); else y += 10;
      eyebrow('In the ScopeSnap app', 22); write('What the full report includes', L, y, 18, true); y += 10.4; hair(y); y += 9;
      IN_APP.forEach(function (x) { write(x[0], L, y, 9.2, true); wrap(x[1].charAt(0).toUpperCase() + x[1].slice(1), 112, 9.2).forEach(function (l, n) { write(l, 82, y + n * 4.3, 9.2); y += n ? 4.3 : 0; }); y += 4; hair(y); y += 6.5; });
      if (res[2]) {
        var h = W * res[2].naturalHeight / res[2].naturalWidth; y += 4; doc.addImage(res[2], 'JPEG', L, y, W, h);
        doc.setFillColor(29, 28, 26); doc.rect(55, y + h / 2 - 9, 100, 18, 'F'); write('AI price guide: included with ScopeSnap', 105, y + h / 2 - 1, 10.5, true, [227, 184, 102], 'center'); write('Example image only. This job has not been priced.', 105, y + h / 2 + 4.5, 8, false, [242, 236, 228], 'center'); y += h + 12;
      }
      write('Try it free for 14 days. No credit card.', L, y, 14, true); y += 7; write('scopesnap.com.au', L, y, 10, true, COPPER); doc.link(L, y - 5, 45, 8, { url: 'https://scopesnap.com.au/' });

      var n = doc.getNumberOfPages();
      /* Light enough to read through, clear enough that it isn't sent on as a finished report. */
      for (var m = 1; m <= n; m++) {
        doc.setPage(m); doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: 0.13 }));
        font(64, true, COPPER); doc.text('FREE VERSION', 118, 178, { align: 'center', angle: 50 });
        doc.restoreGraphicsState();
      }
      for (var p = 2; p <= n; p++) { doc.setPage(p); hair(284); write('Made with the free tool at scopesnap.com.au', L, 289, 7.2, false, MUTED); write('SCOPE ONLY · NOT A QUOTATION   ' + p + ' / ' + n, R, 289, 7.2, false, MUTED, 'right'); }
      doc.save(file); track('pdf');
    });
  }

  function pdfButton(run) {
    var msg = el('p', { class: 'ft-msg', role: 'status' });
    var b = el('button', { type: 'button', class: 'btn-primary', text: 'Download PDF' });
    b.addEventListener('click', function () {
      b.disabled = true; b.textContent = 'Making your PDF…'; msg.textContent = '';
      run().then(function () { msg.textContent = 'PDF ready. Check your downloads.'; }, function () { msg.textContent = 'The PDF didn’t load. Check your connection and try again.'; })
        .then(function () { b.disabled = false; b.textContent = 'Download PDF'; });
    });
    return [b, msg];
  }
  function slug(t) { return clean(t).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  /* ── CHECKLIST ── */
  function checklist() {
    var data = F.checklist, st = get(SAVE, null) || { job: '', done: {}, notes: {} }, begun = false;
    var total = data.sections.reduce(function (n, s) { return n + s[1].length; }, 0);
    var save = function () { put(SAVE, st); if (!begun) { begun = true; track('start'); } };
    var bar = el('i'), count = el('span', { class: 'so-mono', 'aria-live': 'polite' }), heads = [];
    function sync() {
      var n = 0;
      data.sections.forEach(function (s, i) {
        var d = s[1].filter(function (_, j) { return st.done[i + '.' + j]; }).length; n += d;
        heads[i].textContent = d + '/' + s[1].length; heads[i].classList.toggle('done', d === s[1].length);
      });
      bar.style.width = (n / total * 100) + '%'; count.textContent = n + ' OF ' + total + ' CHECKED';
    }
    var secs = data.sections.map(function (s, i) {
      heads[i] = el('b', { class: 'so-mono' });
      return el('details', { class: 'ft-sec', open: i === 0 }, [
        el('summary', {}, [el('span', { text: s[0] }), heads[i]]),
        el('div', { class: 'ft-ticks' }, s[1].map(function (t, j) {
          var id = i + '.' + j, box = el('input', { type: 'checkbox' }); box.checked = !!st.done[id];
          box.addEventListener('change', function () { if (box.checked) st.done[id] = 1; else delete st.done[id]; save(); sync(); });
          return el('label', { class: 'ft-tick' }, [box, el('span', { text: t })]);
        })),
        field('ftNote' + i, 'Notes', st.notes[i], function (v) { st.notes[i] = v; save(); }, true)
      ]);
    });
    var pdf = pdfButton(function () {
      return makePdf(data.name, st.job, function (p) {
        data.sections.forEach(function (s, i) {
          p.heading(s[0]);
          s[1].forEach(function (t, j) { p.box(t, st.done[i + '.' + j]); });
          if (st.notes[i]) p.text('Notes: ' + st.notes[i]);
        });
      }, (slug(st.job) ? slug(st.job) + '-' : '') + 'site-visit-checklist.pdf');
    });
    var sure = false, clear = el('button', { type: 'button', class: 'ft-quiet', text: 'Clear and start again' });
    clear.addEventListener('click', function () {
      if (!sure) { sure = true; clear.textContent = 'Tap again to clear everything'; setTimeout(function () { sure = false; clear.textContent = 'Clear and start again'; }, 4000); return; }
      put(SAVE, null); draw(); show(host);
    });
    host.replaceChildren(
      el('div', { class: 'ft-progress' }, [count, el('div', { class: 'ft-bar' }, [bar])]),
      field('ftJob', 'Job name or address (optional)', st.job, function (v) { st.job = v; save(); }),
      el('div', { class: 'ft-secs' }, secs),
      el('div', { class: 'ft-actions' }, [pdf[0], clear]), pdf[1],
      el('p', { class: 'ft-small', text: 'Leave it blank and download to get a printable copy. Your ticks and notes are saved in this browser only.' })
    );
    sync();
  }

  /* ── GENERATORS ── */
  function generator() {
    var tool = F.tools[KIND], st = get(SAVE, null) || { job: '', notes: '', a: {} };
    var form = el('form', { class: 'ft-form', novalidate: true }), out = el('div', { class: 'ft-out' }), begun = false, blocks = [];
    var save = function () { put(SAVE, st); if (!begun) { begun = true; track('start'); } };
    var uses = function () { return get(USES, 0); };

    function visible(q) { return !q.when || !!q.when(st.a); }
    function answers() {
      var a = {}; tool.groups.forEach(function (g) { g.q.forEach(function (q) { if (visible(q) && st.a[q.id] != null) a[q.id] = st.a[q.id]; }); }); return a;
    }
    function refresh() {
      blocks.forEach(function (b) { b.node.hidden = !visible(b.q); });
      form.querySelectorAll('.ft-empty').forEach(function (n) { n.hidden = tool.groups[n.getAttribute('data-g')].q.some(visible); });
    }
    function pick(q, o, on) {
      if (!q.multi) { st.a[q.id] = o; return; }
      var cur = st.a[q.id] || [], solo = [F.KEEP, F.TBC];
      if (!on) cur = cur.filter(function (x) { return x !== o; });
      else if (solo.indexOf(o) >= 0) cur = [o];
      else cur = cur.filter(function (x) { return solo.indexOf(x) < 0; }).concat(o);
      st.a[q.id] = cur;
    }
    function question(q) {
      var type = q.multi ? 'checkbox' : 'radio', inputs = [];
      function mark() { inputs.forEach(function (i) { var v = st.a[q.id]; i.checked = q.multi ? (v || []).indexOf(i.value) >= 0 : v === i.value; }); }
      var chips = q.o.map(function (o) {
        var i = el('input', { type: type, name: 'ft-' + q.id, value: o });
        i.addEventListener('change', function () { pick(q, o, i.checked); mark(); refresh(); save(); });
        inputs.push(i);
        return el('label', { class: 'ft-chip' }, [i, el('span', { text: o })]);
      });
      mark();
      var node = el('fieldset', { class: 'ft-q' }, [el('legend', {}, [q.l, q.multi ? el('em', { text: ' Pick any' }) : null]), el('div', { class: 'ft-chips' }, chips)]);
      blocks.push({ q: q, node: node });
      return node;
    }

    function gate() {
      track('limit');
      var kids = [
        el('span', { class: 'so-mono pg-eyebrow', text: 'FREE USES DONE' }),
        el('h2', { class: 'so-display', text: 'That’s your two free scopes.' }),
        el('p', { text: 'This was the basic web form. The ScopeSnap app works from your photos, voice notes and measurements on site, and gives you client and internal reports and a price guide. Try it free for 14 days. No credit card.' }),
        ctas('limit')
      ];
      if (/\.vercel\.app$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)) kids.push(el('button', { type: 'button', class: 'ft-quiet', text: 'Preview only: reset free uses', onclick: function () { put(USES, 0); out.replaceChildren(); show(form); } }));
      var box = el('section', { class: 'ft-gate' }, kids);
      out.replaceChildren(box); show(box);
    }

    function result() {
      var a = answers(), r = tool.build(a), flags = tool.flags(a), todo = [];
      tool.groups.forEach(function (g) { g.q.forEach(function (q) { if (!q.plain && visible(q) && F.open(a[q.id] && a[q.id][0] === F.TBC ? null : a[q.id])) todo.push(q.l.replace(/\?$/, '')); }); });
      function ul(list, cls) { return el('ul', { class: cls || '' }, list.map(function (t) { return el('li', { text: t }); })); }
      var picks = [];
      tool.groups.forEach(function (g) { g.q.forEach(function (q) { var v = a[q.id], t = Array.isArray(v) ? v.join(', ') : v; if (t && t !== F.TBC) picks.push([{ layout: 'Layout', supply: 'Fixtures and tiles by', plumbing: 'Plumbing work', gas: 'Gas at property' }[q.id] || q.l.replace(/\?$/, '').replace(/ required$/, ''), t]); }); });
      var area = KIND.charAt(0).toUpperCase() + KIND.slice(1), title = area + ' renovation';
      var pdf = pdfButton(function () {
        return makeReport({ job: st.job.trim(), notes: st.notes.trim(), title: title, area: area, scope: r.scope, ex: r.ex, flags: flags, todo: todo, picks: picks },
          (slug(st.job) ? slug(st.job) + '-' : '') + KIND + '-scope-of-works.pdf');
      });
      function slot(t, sub, cls) {
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
        svg.innerHTML = '<path d="M4 7h3.2l1.6-2.5h6.4L16.8 7H20a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="12.8" r="3.6"/>';
        return el('div', { class: 'ft-slot ' + (cls || '') }, [cls === 'ft-name' ? null : svg, el('strong', { text: t }), el('span', { text: sub })]);
      }
      var again = el('button', { type: 'button', class: 'ft-quiet', text: 'Start a new scope', onclick: function () { put(SAVE, null); track('new'); generatorReset(); } });
      var box = el('section', { class: 'ft-result', 'aria-label': 'Your scope of works' }, [
        slot('Your site photo goes here', 'Photos are part of the ScopeSnap app', 'ft-cover'),
        el('div', { class: 'ft-rep-head' }, [el('p', { class: 'ft-eye', text: 'Scope of works · Free version' }), el('h2', { text: title }), st.job ? el('p', { text: st.job }) : null]),
        el('div', { class: 'ft-names' }, ['Your business name', 'Your logo', 'Client name'].map(function (t) { return slot(t, 'In the app', 'ft-name'); })),
        el('div', { class: 'ft-panelcard' }, [el('h3', { text: 'Work to be included' })].concat(r.scope.map(function (s) { return el('div', {}, [el('h4', { text: s.trade }), ul(s.lines)]); }))),
        el('h3', { class: 'ft-eye', text: 'Site photographs' }),
        el('div', { class: 'ft-slots' }, [1, 2, 3].map(function () { return slot('Site photo', 'In the app'); })),
        st.notes ? el('div', { class: 'ft-panelcard' }, [el('h3', { text: 'Site notes' }), el('p', { class: 'ft-notes', text: st.notes })]) : null,
        flags.length ? el('div', { class: 'ft-panelcard' }, [el('h3', { text: 'Check before you quote' }), ul(flags)]) : null,
        todo.length ? el('div', { class: 'ft-panelcard' }, [el('h3', { text: 'To confirm' }), el('p', { text: todo.join(', ') + '.' })]) : null,
        el('div', { class: 'ft-panelcard' }, [el('h3', { text: 'Exclusions' }), ul(r.ex)]),
        el('div', { class: 'ft-inapp' }, [
          el('h3', { text: 'In the ScopeSnap app' }), el('p', { text: 'Not part of this free form:' }),
          el('ul', {}, IN_APP.map(function (x) { return el('li', {}, [el('strong', { text: x[0] }), el('span', { text: x[1].charAt(0).toUpperCase() + x[1].slice(1) })]); }))]),
        el('div', { class: 'ft-teaser' }, [
          el('img', { src: '/free-tools/price-guide-blur.jpg', width: 1200, height: 520, alt: 'Blurred example of a ScopeSnap price guide', loading: 'lazy' }),
          el('div', {}, [el('strong', { text: 'Price guide' }), el('span', { text: 'Included with your ScopeSnap subscription' }), el('small', { text: 'Example image only. This job has not been priced.' })])]),
        el('div', { class: 'ft-actions' }, [pdf[0], again]), pdf[1],
        el('p', { class: 'ft-small', text: 'You can change your answers above and update this scope without using another free go. Guide only: check everything before you quote.' }),
        el('div', { class: 'ft-upsell' }, [el('h3', { text: 'The app does far more than this.' }), el('p', { text: 'This is a basic list from a form. The ScopeSnap app drafts the scope from your photos, voice notes and measurements, then makes client and internal reports with your photos and logo.' }), el('p', {}, [el('a', { class: 'pg-link', href: '#real-app', text: 'See the real app ↓' })]), ctas('result')])
      ]);
      out.replaceChildren(box); show(box);
    }

    function generatorReset() { draw(); show(host); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = answers(), any = Object.keys(a).some(function (k) { return !F.open(a[k]); });
      warn.textContent = !any ? 'Answer a few questions first.' : '';
      if (warn.textContent) return;
      if (!st.counted) {
        if (uses() >= LIMIT) { gate(); return; }
        put(USES, uses() + 1); st.counted = true; put(SAVE, st); track('scope');
      }
      go.textContent = 'Update my scope'; result();
    });
    var warn = el('p', { class: 'ft-msg', role: 'alert' });
    var go = el('button', { type: 'submit', class: 'btn-primary ft-go', text: st.counted ? 'Update my scope' : 'Create my scope' });
    form.append.apply(form, [field('ftJob', 'Job address (optional)', st.job, function (v) { st.job = v; save(); })]
      .concat(tool.groups.map(function (g, i) {
        return el('section', { class: 'ft-group' }, [el('h3', {}, [el('span', { class: 'so-mono', text: '0' + (i + 1) }), g.title]), g.empty ? el('p', { class: 'ft-empty', 'data-g': i, text: g.empty }) : null].concat(g.q.map(question)));
      }))
      .concat([field('ftNotes', 'Anything else to include? (optional)', st.notes, function (v) { st.notes = v; save(); }, true), go, warn,
        el('p', { class: 'ft-small', text: 'Skip anything you don’t know yet. It goes on your “still to confirm” list. Two free scopes per browser, no signup. Your answers stay in this browser.' })]));
    host.replaceChildren(form, out);
    refresh();
  }

  function draw() { if (KIND === 'checklist') checklist(); else generator(); }
  draw();
})();
