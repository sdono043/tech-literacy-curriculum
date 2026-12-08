/* Interactive practice checks for module pages.
 *
 * The questions live in _data/practice/<module-file-name>.yml and reach this
 * script as JSON in <script id="vt-practice">. Each one is placed at the end
 * of the section named by its `after:` field (matched against the start of
 * an h2/h3), or just before the self-check when it has no `after:`.
 *
 * Types:
 *   choice  one right answer          options, answer (0-based index)
 *   multi   select all that apply     options, answer (list of indexes)
 *   text    type the answer           accept (regexes), answer (shown), near
 *   order   put steps in order        steps (listed in the correct order)
 *   sort    put each item in a group  buckets, items [{t, b}] (b = bucket index)
 *
 * Solved checks are remembered in this browser only (localStorage).
 */
(function () {
  var dataEl = document.getElementById('vt-practice');
  var article = document.querySelector('[data-module-file]');
  if (!dataEl || !article) return;
  var items;
  try { items = JSON.parse(dataEl.textContent); } catch (e) { return; }
  if (!items || !items.length) return;

  var file = article.getAttribute('data-module-file');
  var KEY = 'vt-practice:' + file;
  function load() { try { var v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  var solved = load();

  // A stable id per question, so editing the list later doesn't shuffle saved progress.
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'p' + (h >>> 0).toString(36); }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Tiny formatter: `code` and **bold** only.
  function fmt(s) {
    return escapeHtml(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }
  function html(tag, cls, s) { var e = el(tag, cls); e.innerHTML = fmt(s); return e; }

  // Seeded shuffle that never returns the original order (for 2+ items).
  function shuffled(n, seed) {
    var idx = [], i;
    for (i = 0; i < n; i++) idx.push(i);
    if (n < 2) return idx;
    var s = 0;
    for (i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    do {
      for (i = n - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    } while (idx.every(function (v, k) { return v === k; }));
    return idx;
  }

  function norm(s) { return String(s).trim().replace(/\s+/g, ' ').replace(/[;.]+$/, ''); }

  var uid = 0;
  var cards = [];

  function build(item, n) {
    var id = hash(item.q);
    var qid = 'practice-' + id;
    var card = el('section', 'practice');
    card.setAttribute('aria-labelledby', qid + '-label');
    card.dataset.practiceId = id;
    card.dataset.index = n - 1;

    var top = el('div', 'practice-top');
    var label = el('p', 'practice-label');
    label.id = qid + '-label';
    label.textContent = (item.type === 'find' ? 'Go find it · ' : 'Try it · ') + n + ' of ' + items.length;
    if (item.type === 'find') card.classList.add('practice-find');
    var badge = el('span', 'practice-badge', 'Solved');
    top.appendChild(label);
    top.appendChild(badge);
    card.appendChild(top);

    var q = html('p', 'practice-q', item.q);
    q.id = qid + '-q';
    card.appendChild(q);
    if (item.code) {
      var pre = el('pre', 'practice-code');
      pre.appendChild(el('code', null, item.code.replace(/\n$/, '')));
      pre.tabIndex = 0;
      pre.setAttribute('aria-label', 'Code for this question');
      card.appendChild(pre);
    }

    var body = el('div', 'practice-body');
    card.appendChild(body);
    var actions = el('div', 'practice-actions');
    var check = el('button', 'btn btn-primary btn-sm', 'Check');
    check.type = 'button';
    var reveal = el('button', 'btn btn-ghost btn-sm', item.type === 'find' ? 'Show me how' : 'Show answer');
    reveal.type = 'button';
    reveal.hidden = true;
    var again = el('button', 'btn btn-ghost btn-sm', 'Try again');
    again.type = 'button';
    again.hidden = true;
    actions.appendChild(check);
    actions.appendChild(reveal);
    actions.appendChild(again);
    card.appendChild(actions);
    var fb = el('div', 'practice-fb');
    fb.setAttribute('role', 'status');
    fb.setAttribute('aria-live', 'polite');
    card.appendChild(fb);

    var misses = 0;
    var api = TYPES[item.type](item, body, qid);

    function feedback(kind, msg, extra) {
      fb.className = 'practice-fb is-' + kind;
      fb.innerHTML = '';
      fb.appendChild(el('strong', null, kind === 'right' ? 'Correct. ' : kind === 'shown' ? 'Answer: ' : 'Not quite. '));
      if (msg) fb.appendChild(html('span', null, msg));
      if (extra) fb.appendChild(html('p', 'practice-explain', extra));
    }
    function markSolved(on) {
      card.classList.toggle('is-solved', on);
      solved = solved.filter(function (x) { return x !== id; });
      if (on) solved.push(id);
      save(solved);
      summary();
    }
    function finish(kind, msg) {
      api.lock(true);
      check.hidden = true;
      reveal.hidden = true;
      again.hidden = false;
      feedback(kind, msg, item.explain);
    }

    check.addEventListener('click', function () {
      if (check.disabled) return;
      check.disabled = true;
      Promise.resolve(api.grade()).then(function (r) { check.disabled = false; graded(r); },
        function (e) { check.disabled = false; feedback('wrong', e.message || 'Something went wrong. Try again.'); });
    });
    function graded(r) {
      if (r.empty) { feedback('wrong', r.msg || 'Choose or type an answer first.'); return; }
      if (r.ok) { finish('right', r.msg || ''); markSolved(true); return; }
      misses++;
      var tip = r.msg || '';
      if (item.hint && misses >= 1) tip = (tip ? tip + ' ' : '') + 'Hint: ' + item.hint;
      feedback('wrong', tip || 'Have another look and try again.');
      if (misses >= 2) reveal.hidden = false;
    }
    reveal.addEventListener('click', function () {
      api.show();
      finish('shown', (api.answerText ? api.answerText() : '') + (item.how ? ' — ' + item.how : ''));
      again.focus();
    });
    again.addEventListener('click', function () {
      misses = 0;
      api.reset();
      api.lock(false);
      check.hidden = false;
      again.hidden = true;
      reveal.hidden = true;
      fb.className = 'practice-fb';
      fb.innerHTML = '';
      markSolved(false);
      var first = body.querySelector('textarea, input, select, button');
      if (first) first.focus();
    });
    if (api.onEnter) api.onEnter(function () { check.click(); });

    if (solved.indexOf(id) !== -1) {
      if (item.type === 'sql') { body.querySelector('textarea').value = item.solution; } else api.show();
      finish('right', 'You solved this earlier.');
      card.classList.add('is-solved');
    }
    cards.push(card);
    return card;
  }

  var TYPES = {
    choice: function (item, body, qid) { return options(item, body, qid, false); },
    multi: function (item, body, qid) { return options(item, body, qid, true); },

    // SQL playground: write a real query, run it on sample data, and compare with the answer.
    sql: function (item, body, qid) {
      body.appendChild(window.VTSQL.schemaBox());
      var ta = el('textarea', 'sql-editor');
      ta.id = qid + '-sql';
      ta.rows = Math.max(3, (item.starter || '').split('\n').length + 1);
      ta.spellcheck = false;
      ta.setAttribute('autocapitalize', 'off');
      ta.setAttribute('aria-labelledby', qid + '-q');
      ta.value = item.starter || '';
      body.appendChild(ta);
      var bar = el('div', 'sql-bar');
      var runBtn = el('button', 'btn btn-ghost btn-sm', 'Run query');
      runBtn.type = 'button';
      bar.appendChild(runBtn);
      bar.appendChild(el('span', 'sql-tip', 'Run to see the result. Check to grade it. (Ctrl+Enter checks.)'));
      body.appendChild(bar);
      var out = el('div', 'sql-out');
      out.setAttribute('aria-live', 'polite');
      body.appendChild(out);
      var expected = null;
      function want() { return expected || (expected = window.VTSQL.run(item.solution)); }
      function show(res) { out.innerHTML = ''; out.appendChild(window.VTSQL.table(res, 'Your query result')); return res; }
      function exec() {
        out.innerHTML = '';
        out.appendChild(el('p', 'sql-loading', 'Running…'));
        return window.VTSQL.run(ta.value).then(show, function (e) {
          out.innerHTML = '';
          var msg = String(e && e.message || e);
          if (/load/i.test(msg)) throw e;
          out.appendChild(el('p', 'sql-error', 'SQL error: ' + msg));
          return null;
        });
      }
      runBtn.addEventListener('click', function () { exec().catch(function (e) { out.innerHTML = ''; out.appendChild(el('p', 'sql-error', e.message)); }); });
      var locked = false;
      return {
        grade: function () {
          if (!ta.value.trim()) return { empty: true, msg: 'Write a query first.' };
          return exec().then(function (got) {
            if (!got) return { ok: false, msg: 'Fix the SQL error shown above, then check again.' };
            return want().then(function (w) {
              var r = window.VTSQL.compare(got, w, !!item.ordered);
              ta.classList.toggle('is-right', r.ok);
              ta.classList.toggle('is-wrong', !r.ok);
              return r;
            });
          });
        },
        show: function () { ta.value = item.solution; ta.classList.remove('is-wrong'); ta.classList.add('is-right'); exec(); },
        answerText: function () { return 'the query is now in the editor, with its result below.'; },
        reset: function () { ta.value = item.starter || ''; ta.classList.remove('is-right', 'is-wrong'); out.innerHTML = ''; },
        lock: function (on) { locked = on; ta.readOnly = on; runBtn.disabled = on; },
        onEnter: function (fn) { ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); fn(); } }); }
      };
    },

    // "Go find it": a short mission in real DevTools or a real site, then type what you found.
    find: function (item, body, qid) {
      var mission = el('div', 'practice-mission');
      if (item.steps && item.steps.length) {
        var ol = el('ol', 'practice-steps');
        item.steps.forEach(function (s) { ol.appendChild(html('li', null, s)); });
        mission.appendChild(ol);
      }
      if (item.link) {
        var a = el('a', 'btn btn-ghost btn-sm practice-open', (item.link.text || 'Open it') + ' ↗');
        var href = item.link.href;
        if (href.charAt(0) === '/' && window.VT_BASEURL) href = window.VT_BASEURL + href;
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener';
        mission.appendChild(a);
      }
      body.appendChild(mission);
      var api = TYPES.text(item, body, qid);
      body.querySelector('input').placeholder = item.placeholder || 'Paste or type what you found';
      return api;
    },

    text: function (item, body, qid) {
      var wrap = el('div', 'practice-text');
      var input = el('input');
      input.type = 'text';
      input.id = qid + '-in';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.setAttribute('autocapitalize', 'off');
      input.setAttribute('aria-labelledby', qid + '-q');
      if (item.mono !== false) input.className = 'is-mono';
      input.placeholder = item.placeholder || 'Type your answer';
      wrap.appendChild(input);
      body.appendChild(wrap);
      var accept = (item.accept || []).map(function (r) { return new RegExp('^(?:' + r + ')$', 'i'); });
      var near = (item.near || []).map(function (x) { return { re: new RegExp(x.re, 'i'), msg: x.msg }; });
      return {
        grade: function () {
          var v = norm(input.value);
          if (!v) return { empty: true, msg: 'Type an answer first.' };
          input.classList.remove('is-right', 'is-wrong');
          var ok = accept.some(function (re) { return re.test(v); });
          input.classList.add(ok ? 'is-right' : 'is-wrong');
          if (ok) return { ok: true };
          for (var i = 0; i < near.length; i++) if (near[i].re.test(v)) return { ok: false, msg: near[i].msg };
          return { ok: false };
        },
        show: function () { input.value = item.answer; input.classList.remove('is-wrong'); input.classList.add('is-right'); },
        answerText: function () { return '`' + item.answer + '`'; },
        reset: function () { input.value = ''; input.classList.remove('is-right', 'is-wrong'); },
        lock: function (on) { input.readOnly = on; },
        onEnter: function (fn) { input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); fn(); } }); }
      };
    },

    order: function (item, body, qid) {
      var hint = el('p', 'practice-howto', 'Use the arrows to put these in order, first at the top.');
      body.appendChild(hint);
      var list = el('ol', 'practice-order');
      list.setAttribute('aria-labelledby', qid + '-q');
      body.appendChild(list);
      var start = shuffled(item.steps.length, item.q);
      var order = start.slice();
      var live = el('p', 'sr-only');
      live.setAttribute('aria-live', 'polite');
      body.appendChild(live);

      function draw(focusIdx, focusDir) {
        list.innerHTML = '';
        order.forEach(function (stepIdx, pos) {
          var li = el('li');
          li.dataset.step = stepIdx;
          li.appendChild(html('span', 'practice-order-text', item.steps[stepIdx]));
          var btns = el('span', 'practice-order-btns');
          [['up', -1, '↑'], ['down', 1, '↓']].forEach(function (b) {
            var btn = el('button', 'practice-move', b[2]);
            btn.type = 'button';
            btn.setAttribute('aria-label', 'Move ' + b[0] + ': ' + item.steps[stepIdx].replace(/[`*]/g, ''));
            btn.disabled = (b[1] < 0 && pos === 0) || (b[1] > 0 && pos === order.length - 1);
            btn.addEventListener('click', function () {
              var to = pos + b[1];
              var t = order[pos]; order[pos] = order[to]; order[to] = t;
              draw(to, b[0]);
              live.textContent = 'Moved to position ' + (to + 1) + ' of ' + order.length + '.';
            });
            btns.appendChild(btn);
          });
          li.appendChild(btns);
          list.appendChild(li);
        });
        if (focusIdx != null) {
          var row = list.children[focusIdx];
          var target = row.querySelector('.practice-move:not(:disabled)' + (focusDir === 'down' ? ':last-child' : ':first-child')) ||
                       row.querySelector('.practice-move:not(:disabled)');
          if (target) target.focus();
        }
      }
      draw();
      var locked = false;
      return {
        grade: function () {
          var right = 0;
          Array.prototype.forEach.call(list.children, function (li, pos) {
            var ok = order[pos] === pos;
            if (ok) right++;
            li.classList.toggle('is-right', ok);
            li.classList.toggle('is-wrong', !ok);
          });
          if (right === order.length) return { ok: true };
          return { ok: false, msg: right + ' of ' + order.length + ' are in the right place (marked green).' };
        },
        show: function () {
          order = item.steps.map(function (_, i) { return i; });
          draw();
          Array.prototype.forEach.call(list.children, function (li) { li.classList.add('is-right'); });
          if (locked) this.lock(true);
        },
        answerText: function () { return 'the order shown above.'; },
        reset: function () { order = start.slice(); draw(); },
        lock: function (on) {
          locked = on;
          list.querySelectorAll('.practice-move').forEach(function (b, i) {
            if (on) b.disabled = true;
          });
          if (!on) draw();
        }
      };
    },

    sort: function (item, body, qid) {
      body.appendChild(el('p', 'practice-howto', 'Choose a group for each one.'));
      var list = el('ul', 'practice-sort');
      list.setAttribute('aria-labelledby', qid + '-q');
      body.appendChild(list);
      var view = shuffled(item.items.length, item.q);
      var selects = [];
      view.forEach(function (i, k) {
        var it = item.items[i];
        var li = el('li');
        var sid = qid + '-s' + k;
        var lab = html('label', 'practice-sort-text', it.t);
        lab.htmlFor = sid;
        var sel = el('select');
        sel.id = sid;
        sel.appendChild(el('option', null, 'Choose…')).value = '';
        item.buckets.forEach(function (b, bi) { var o = el('option', null, b); o.value = String(bi); sel.appendChild(o); });
        li.appendChild(lab);
        li.appendChild(sel);
        list.appendChild(li);
        selects.push({ sel: sel, li: li, it: it });
      });
      return {
        grade: function () {
          if (selects.some(function (s) { return s.sel.value === ''; })) return { empty: true, msg: 'Pick a group for every item first.' };
          var right = 0;
          selects.forEach(function (s) {
            var ok = Number(s.sel.value) === s.it.b;
            if (ok) right++;
            s.li.classList.toggle('is-right', ok);
            s.li.classList.toggle('is-wrong', !ok);
          });
          if (right === selects.length) return { ok: true };
          var wrongWhy = selects.filter(function (s) { return Number(s.sel.value) !== s.it.b && s.it.why; })[0];
          return { ok: false, msg: right + ' of ' + selects.length + ' right (marked green).' + (wrongWhy ? ' Look again at “' + wrongWhy.it.t + '”.' : '') };
        },
        show: function () { selects.forEach(function (s) { s.sel.value = String(s.it.b); s.li.classList.remove('is-wrong'); s.li.classList.add('is-right'); }); },
        answerText: function () { return 'each item is now in its right group.'; },
        reset: function () { selects.forEach(function (s) { s.sel.value = ''; s.li.classList.remove('is-right', 'is-wrong'); }); },
        lock: function (on) { selects.forEach(function (s) { s.sel.disabled = on; }); }
      };
    }
  };

  function options(item, body, qid, multi) {
    var fs = el('fieldset', 'practice-options');
    var lg = el('legend', 'sr-only', multi ? 'Select all that apply' : 'Choose one answer');
    fs.appendChild(lg);
    fs.setAttribute('aria-describedby', qid + '-q');
    if (multi) body.appendChild(el('p', 'practice-howto', 'Select all that apply.'));
    var answer = multi ? item.answer : [item.answer];
    var inputs = [];
    item.options.forEach(function (opt, i) {
      var text = typeof opt === 'string' ? opt : opt.t;
      var lab = el('label', 'practice-opt');
      var inp = el('input');
      inp.type = multi ? 'checkbox' : 'radio';
      inp.name = qid + '-opt';
      inp.value = String(i);
      lab.appendChild(inp);
      lab.appendChild(html('span', null, text));
      fs.appendChild(lab);
      inputs.push({ inp: inp, lab: lab, why: typeof opt === 'string' ? null : opt.why });
    });
    body.appendChild(fs);
    function clearMarks() { inputs.forEach(function (o) { o.lab.classList.remove('is-right', 'is-wrong'); }); }
    inputs.forEach(function (o) { o.inp.addEventListener('change', clearMarks); });
    return {
      grade: function () {
        var picked = inputs.map(function (o, i) { return o.inp.checked ? i : -1; }).filter(function (i) { return i >= 0; });
        if (!picked.length) return { empty: true, msg: multi ? 'Select at least one answer first.' : 'Choose an answer first.' };
        clearMarks();
        var ok = picked.length === answer.length && picked.every(function (i) { return answer.indexOf(i) !== -1; });
        if (ok) { picked.forEach(function (i) { inputs[i].lab.classList.add('is-right'); }); return { ok: true, msg: !multi && inputs[picked[0]].why ? inputs[picked[0]].why : '' }; }
        var wrongPick = picked.filter(function (i) { return answer.indexOf(i) === -1; });
        wrongPick.forEach(function (i) { inputs[i].lab.classList.add('is-wrong'); });
        var why = wrongPick.length && inputs[wrongPick[0]].why;
        if (multi && !wrongPick.length) return { ok: false, msg: why || 'Everything you picked is right, but you missed at least one.' };
        return { ok: false, msg: why || '' };
      },
      show: function () { inputs.forEach(function (o, i) { o.inp.checked = answer.indexOf(i) !== -1; o.lab.classList.remove('is-wrong'); o.lab.classList.toggle('is-right', o.inp.checked); }); },
      answerText: function () { return answer.map(function (i) { var o = item.options[i]; return typeof o === 'string' ? o : o.t; }).join('; '); },
      reset: function () { inputs.forEach(function (o) { o.inp.checked = false; }); clearMarks(); },
      lock: function (on) { inputs.forEach(function (o) { o.inp.disabled = on; }); }
    };
  }

  // ---------- Placement ----------
  var heads = Array.prototype.slice.call(article.querySelectorAll('h2, h3'));
  function clean(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function findHead(text) {
    var want = clean(text);
    return heads.filter(function (h) { return clean(h.textContent).indexOf(want) === 0; })[0];
  }
  function sectionEnd(h) {
    var level = Number(h.tagName[1]);
    var n = h.nextElementSibling;
    while (n) {
      if (/^H[1-6]$/.test(n.tagName) && Number(n.tagName[1]) <= level) return n;
      if (n.classList.contains('finish-card')) return n;
      n = n.nextElementSibling;
    }
    return null;
  }
  var assessment = article.querySelector('h2[id^="assessment"]') || article.querySelector('.finish-card');
  var lastAt = {};
  items.forEach(function (item, i) {
    if (!TYPES[item.type]) return;
    var card = build(item, i + 1);
    var h = item.after && findHead(item.after);
    var key = h ? h.id || item.after : '_end';
    var before = lastAt[key] ? lastAt[key].nextSibling : (h ? sectionEnd(h) : assessment);
    article.insertBefore(card, before || null);
    lastAt[key] = card;
  });

  // Number the checks in the order they appear on the page.
  cards.sort(function (x, y) { return x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1; });
  cards.forEach(function (c, k) {
    var l = c.querySelector('.practice-label');
    l.textContent = l.textContent.replace(/· \d+ of/, '· ' + (k + 1) + ' of');
  });

  // ---------- Summary, just before the self-check ----------
  var sum = el('div', 'practice-summary');
  sum.setAttribute('aria-live', 'polite');
  var sumText = el('p');
  var bar = el('div', 'practice-bar');
  var fill = el('span');
  bar.appendChild(fill);
  var jump = el('a', 'practice-jump', 'Go to the next unsolved check');
  jump.href = '#';
  sum.appendChild(sumText);
  sum.appendChild(bar);
  sum.appendChild(jump);
  if (assessment) article.insertBefore(sum, assessment);
  jump.addEventListener('click', function (e) {
    e.preventDefault();
    var next = cards.filter(function (c) { return !c.classList.contains('is-solved'); })[0];
    if (!next) return;
    next.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var f = next.querySelector('input, select, button');
    if (f) f.focus({ preventScroll: true });
  });
  function summary() {
    var n = cards.filter(function (c) { return c.classList.contains('is-solved'); }).length;
    var all = n === cards.length;
    sumText.innerHTML = '<strong>Practice checks: ' + n + ' of ' + cards.length + ' solved.</strong> ' +
      (all ? 'Nice work — you have shown you can apply this module.' : 'They are spread through the module, right after the part they test.');
    fill.style.width = Math.round(100 * n / cards.length) + '%';
    jump.hidden = all;
    sum.classList.toggle('is-complete', all);
    document.querySelectorAll('[data-practice-count]').forEach(function (e) { e.textContent = n + ' of ' + cards.length + ' solved'; });
  }
  summary();
})();
