/* Free tools engine: draws the form, builds the scope and makes the PDF in the browser. */
(function () {
  'use strict';
  var host = document.getElementById('freeTool');
  if (!host || !window.SSFree) return;
  var F = window.SSFree, KIND = host.getAttribute('data-tool');
  var LIMIT = 2, USES = 'ss_free_uses', SAVE = 'ss_free_' + KIND;
  var TRIAL = 'https://app.scopesnap.com.au/?signup=1', DEMO = 'https://calendly.com/hello-scopesnap/30min';
  var memory = {};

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
  var pdfLib;
  function loadPdf() {
    if (window.jspdf) return Promise.resolve();
    if (!pdfLib) pdfLib = new Promise(function (ok, bad) {
      var s = el('script', { src: '/vendor/jspdf-4.2.1.umd.min.js' });
      s.onload = ok; s.onerror = function () { pdfLib = null; s.remove(); bad(new Error('PDF tool did not load')); };
      document.head.appendChild(s);
    });
    return pdfLib;
  }
  function image(src) {
    return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; });
  }
  /* The built-in PDF font only covers Western characters. */
  function clean(t) { return String(t).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/[^\n\x20-\x7e\xa0-\xff]/g, ''); }

  function makePdf(title, job, body, file) {
    return Promise.all([loadPdf(), image('/free-tools/price-guide-blur.jpg')]).then(function (r) {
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
        amount: function (t) { room(8); var at = y; put(t, L, 10.5, 'normal', ink, 122, 5.2); doc.setFontSize(10.5); doc.setTextColor.apply(doc, grey); doc.text('$', 150, at); doc.setDrawColor(150, 146, 138); doc.setLineWidth(0.2); doc.line(154, at + 0.8, R, at + 0.8); y += 1.6; },
        text: function (t) { put(t, L, 10.5, 'normal', ink, R - L, 5.2); y += 1; },
        teaser: function () {
          if (!r[1]) return;
          var w = R - L, h = w * r[1].naturalHeight / r[1].naturalWidth; room(h + 22);
          api.heading('Price guide'); doc.addImage(r[1], 'JPEG', L, y - 1, w, h);
          doc.setFillColor(20, 20, 19); doc.rect(L + w / 2 - 50, y + h / 2 - 9, 100, 16, 'F');
          doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(227, 184, 102); doc.text('Included with your ScopeSnap subscription', W / 2, y + h / 2 - 2.5, { align: 'center' });
          doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(242, 236, 228); doc.text('Example image only. This job has not been priced.', W / 2, y + h / 2 + 2.8, { align: 'center' });
          y += h + 6;
        }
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
      var amounts = r.pc.length || r.ps.length;
      var pdf = pdfButton(function () {
        return makePdf(tool.name, st.job, function (p) {
          p.heading('Scope of works');
          r.scope.forEach(function (s) { p.sub(s.trade); s.lines.forEach(p.line); });
          if (st.notes) { p.sub('Notes'); p.text(st.notes); }
          if (r.pc.length) { p.heading('Prime cost items'); r.pc.forEach(p.amount); }
          if (r.ps.length) { p.heading('Provisional sums'); r.ps.forEach(p.amount); }
          p.heading('Not included'); r.ex.forEach(p.line);
          if (flags.length || todo.length) p.heading('Check before you quote');
          flags.forEach(function (t) { p.box(t); });
          if (todo.length) { p.sub('Still to confirm'); todo.forEach(function (t) { p.box(t); }); }
          p.heading('Commonly missed'); tool.missed.forEach(function (t) { p.box(t); });
          p.teaser();
        }, (slug(st.job) ? slug(st.job) + '-' : '') + KIND + '-scope-of-works.pdf');
      });
      var again = el('button', { type: 'button', class: 'ft-quiet', text: 'Start a new scope', onclick: function () { put(SAVE, null); track('new'); generatorReset(); } });
      var box = el('section', { class: 'ft-result', 'aria-label': 'Your scope of works' }, [
        el('div', { class: 'ft-result-head' }, [el('span', { class: 'so-mono', text: 'FREE WEB FORM RESULT' }), el('h2', { class: 'so-display', text: tool.name }), st.job ? el('p', { text: st.job }) : null]),
        el('div', { class: 'ft-trades' }, r.scope.map(function (s) { return el('div', { class: 'ft-trade' }, [el('h3', { text: s.trade }), ul(s.lines)]); })),
        st.notes ? el('div', { class: 'ft-trade' }, [el('h3', { text: 'Notes' }), el('p', { class: 'ft-notes', text: st.notes })]) : null,
        flags.length || todo.length ? el('div', { class: 'ft-check' }, [
          el('h3', { text: 'Check before you quote' }), flags.length ? ul(flags) : null,
          todo.length ? el('p', { text: 'Still to confirm: ' + todo.join(', ') + '.' }) : null]) : null,
        amounts ? el('div', { class: 'ft-two' }, [
          r.pc.length ? el('div', {}, [el('h3', { text: 'Prime cost items' }), ul(r.pc)]) : null,
          r.ps.length ? el('div', {}, [el('h3', { text: 'Provisional sums' }), ul(r.ps)]) : null]) : null,
        el('div', { class: 'ft-ex' }, [el('h3', { text: 'Not included' }), ul(r.ex)]),
        el('details', { class: 'ft-missed' }, [el('summary', { text: 'Commonly missed items' }), ul(tool.missed)]),
        el('div', { class: 'ft-teaser' }, [
          el('img', { src: '/free-tools/price-guide-blur.jpg', width: 1200, height: 520, alt: 'Blurred example of a ScopeSnap price guide', loading: 'lazy' }),
          el('div', {}, [el('strong', { text: 'Price guide' }), el('span', { text: 'Included with your ScopeSnap subscription' }), el('small', { text: 'Example image only. This job has not been priced.' })])]),
        el('div', { class: 'ft-actions' }, [pdf[0], again]), pdf[1],
        el('p', { class: 'ft-small', text: 'You can change your answers above and update this scope without using another free go. Guide only: check everything before you quote.' }),
        el('div', { class: 'ft-upsell' }, [el('h3', { text: 'The app does far more than this.' }), el('p', { text: 'This is a basic list from a form. The ScopeSnap app drafts the scope from your photos, voice notes and measurements, then makes client and internal reports with your logo.' }), el('p', {}, [el('a', { class: 'pg-link', href: '#real-app', text: 'See the real app ↓' })]), ctas('result')])
      ]);
      out.replaceChildren(box); show(box);
    }

    function generatorReset() { draw(); show(host); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = answers(), any = Object.keys(a).some(function (k) { return !F.open(a[k]); });
      var need = KIND === 'general' && !(a.trades || []).length;
      warn.textContent = !any ? 'Answer a few questions first.' : need ? 'Pick at least one type of work first.' : '';
      if (warn.textContent) return;
      if (!st.counted) {
        if (uses() >= LIMIT) { gate(); return; }
        put(USES, uses() + 1); st.counted = true; put(SAVE, st); track('scope');
      }
      go.textContent = 'Update my scope'; result();
    });
    var warn = el('p', { class: 'ft-msg', role: 'alert' });
    var go = el('button', { type: 'submit', class: 'btn-primary ft-go', text: st.counted ? 'Update my scope' : 'Create my scope' });
    form.append.apply(form, [field('ftJob', 'Job name or address (optional)', st.job, function (v) { st.job = v; save(); })]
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
