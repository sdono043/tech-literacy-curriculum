/* SQL playground engine: runs real SQL in the browser (SQLite via sql.js) against a small
 * made-up copy of the retire-time database. Used by the "sql" practice checks and by
 * /labs/sql.html. The engine (~1 MB) only downloads the first time someone runs a query. */
(function () {
  var CDN = 'https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/';
  var base = (window.VT_BASEURL || '') + '/assets/labs/retire-time.sql';
  var ready = null;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Could not load the SQL engine. Check your connection and try again.')); };
      document.head.appendChild(s);
    });
  }

  function engine() {
    if (!ready) {
      ready = (window.initSqlJs ? Promise.resolve() : loadScript(CDN + 'sql-wasm.js'))
        .then(function () { return window.initSqlJs({ locateFile: function (f) { return CDN + f; } }); })
        .then(function (SQL) {
          return fetch(base).then(function (r) {
            if (!r.ok) throw new Error('Could not load the sample data.');
            return r.text();
          }).then(function (seed) { return { SQL: SQL, seed: seed }; });
        });
      ready.catch(function () { ready = null; });
    }
    return ready;
  }

  // Runs on a fresh copy every time, so experiments (even DELETE) never stick.
  // Resolves with the result of the last statement that returned rows.
  function run(sql) {
    return engine().then(function (e) {
      var db = new e.SQL.Database();
      try {
        db.run(e.seed);
        var res = db.exec(sql);
        return res.length ? res[res.length - 1] : { columns: [], values: [] };
      } finally { db.close(); }
    });
  }

  function fmt(v) {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'number' && !Number.isInteger(v)) return String(Math.round(v * 100) / 100);
    return String(v);
  }

  function table(res, caption) {
    var wrap = document.createElement('div');
    wrap.className = 'sql-result';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', caption || 'Query result');
    if (!res.columns.length) {
      wrap.textContent = 'The query ran, but returned no rows to show.';
      return wrap;
    }
    var t = document.createElement('table');
    var thead = t.createTHead().insertRow();
    res.columns.forEach(function (c) { var th = document.createElement('th'); th.scope = 'col'; th.textContent = c; thead.appendChild(th); });
    var tb = t.createTBody();
    res.values.slice(0, 50).forEach(function (row) {
      var tr = tb.insertRow();
      row.forEach(function (v) { var td = tr.insertCell(); td.textContent = fmt(v); if (v === null) td.className = 'is-null'; });
    });
    wrap.appendChild(t);
    var note = document.createElement('p');
    note.className = 'sql-count';
    note.textContent = res.values.length + (res.values.length === 1 ? ' row' : ' rows') + (res.values.length > 50 ? ' (showing the first 50)' : '');
    wrap.appendChild(note);
    return wrap;
  }

  // Compare a learner's result with the expected one. Column names don't matter;
  // values and (when ordered) row order do. Numbers are compared to 2 decimal places.
  function compare(got, want, ordered) {
    if (got.columns.length !== want.columns.length) {
      return { ok: false, msg: 'Your result has ' + got.columns.length + ' column' + (got.columns.length === 1 ? '' : 's') + '; the answer has ' + want.columns.length + '.' };
    }
    if (got.values.length !== want.values.length) {
      return { ok: false, msg: 'Your result has ' + got.values.length + ' row' + (got.values.length === 1 ? '' : 's') + '; the answer has ' + want.values.length + '.' };
    }
    var key = function (row) { return JSON.stringify(row.map(fmt)); };
    var g = got.values.map(key), w = want.values.map(key);
    if (g.join('\n') === w.join('\n')) return { ok: true };
    var gs = g.slice().sort(), ws = w.slice().sort();
    if (gs.join('\n') === ws.join('\n')) {
      return ordered ? { ok: false, msg: 'Right rows, wrong order. Check your `ORDER BY`.' } : { ok: true };
    }
    return { ok: false, msg: 'Right shape (' + want.values.length + ' rows × ' + want.columns.length + ' columns), but some values differ.' };
  }

  var SCHEMA = [
    ['profiles', 'id, email, role, created_at, last_sign_in'],
    ['positions', 'id, user_id → profiles.id, ticker, shares, avg_cost, created_at'],
    ['retirement_plans', 'id, user_id → profiles.id, target_age, monthly_contribution']
  ];

  function schemaBox() {
    var d = document.createElement('details');
    d.className = 'sql-schema';
    var s = document.createElement('summary');
    s.textContent = 'Tables you can query';
    d.appendChild(s);
    var ul = document.createElement('ul');
    SCHEMA.forEach(function (t) {
      var li = document.createElement('li');
      var c = document.createElement('code');
      c.textContent = t[0];
      li.appendChild(c);
      li.appendChild(document.createTextNode(': ' + t[1]));
      ul.appendChild(li);
    });
    d.appendChild(ul);
    var p = document.createElement('p');
    p.textContent = 'Dates are text like \'2026-09-01\'. "Today" is 2026-12-01. This playground runs SQLite, which is close to Postgres for everything here.';
    d.appendChild(p);
    return d;
  }

  window.VTSQL = { run: run, table: table, compare: compare, schemaBox: schemaBox };
})();
