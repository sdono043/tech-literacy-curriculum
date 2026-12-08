/* Maple Hollow Commons: a fictional neighborhood app for the curriculum's labs.
 *
 * There is no real server. A small simulated backend lives in this file so learners can
 * break and fix it safely. All state is kept in this browser's localStorage.
 *
 *   Path A ("direct")  = the browser reads/writes the database itself; only the RULES guard it.
 *   Path B ("function") = the browser calls trusted server code, which does its own checks.
 *
 * ONE BUG IS DELIBERATE: listing cards are built as an HTML string (cardHTML), and the "old"
 * escaper does not encode quotes. That is the Module 17 attribute-injection lab. Everything
 * else that shows user text uses textContent. */
(function () {
  'use strict';

  var BASE = window.MH_BASE || '/assets/labs/commons/';
  var DB_KEY = 'mhc-db-v1', SESSION_KEY = 'mhc-session', USER_KEY = 'mhc-user';
  var CENTER = { lon: -98.5795, lat: 39.8283 };        // fictional subdivision center
  var HOUR = 3600 * 1000;

  // ---------- storage ----------
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function unstore(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  var memoryDb = null;

  function seed() {
    var t = Date.now();
    return {
      v: 1,
      users: [
        { id: 'u-riley', name: 'Riley Park', email: 'riley@maplehollow.example', address: '2 Birch Lane', role: 'resident', login: true },
        { id: 'u-morgan', name: 'Morgan Lee', email: 'morgan@maplehollow.example', address: '9 Birch Lane', role: 'resident', login: true },
        { id: 'u-alex', name: 'Alex Rivera', email: 'alex@maplehollow.example', address: '1 Heron Way', role: 'admin', login: true },
        { id: 'u-jay', name: 'Jay Calloway', email: 'jay.c@maplehollow.example', address: '4 Birch Lane', role: 'resident' },
        { id: 'u-sam', name: 'Sam Brandt', email: 'sam.b@maplehollow.example', address: '6 Birch Lane', role: 'resident' },
        { id: 'u-jayj', name: 'Jay Jones', email: 'jay.j@maplehollow.example', address: '8 Birch Lane', role: 'resident' },
        { id: 'u-priya', name: 'Priya Natarajan', email: 'priya@maplehollow.example', address: '3 Heron Way', role: 'resident' },
        { id: 'u-bob', name: 'Bob Lindqvist', email: 'bob.l@maplehollow.example', address: '5 Heron Way', role: 'resident' }
      ],
      tickets: [
        { name: 'Rachel & James Calloway', address: '4 Birch Lane', event: 'Fall Picnic 2026' },
        { name: 'Thomas & Grace Greer', address: '12 Birch Lane', event: 'Fall Picnic 2026' },
        { name: 'Dana Lee', address: '9 Birch Lane', event: 'Fall Picnic 2026' },
        { name: 'Carmen Ortega', address: '7 Heron Way', event: 'Fall Picnic 2026' }
      ],
      applications: [
        { id: 'a-1', name: 'Quinn Avery', email: 'quinn@maplehollow.example', address: '11 Heron Way', status: 'pending', ts: t - 2 * HOUR }
      ],
      listings: [
        { id: 'l-1', by: 'u-morgan', title: "Kids' bike, 20-inch", price: '40', desc: 'Outgrown. Good tires, new chain.', photo: 'bike.jpg', submitted: 'bike.jpg', status: 'approved', ts: t - 30 * HOUR },
        { id: 'l-2', by: 'u-jay', title: 'Snow shovels (set of 2)', price: '15', desc: 'Moving south. Free to anyone who needs them for $15.', photo: 'shovels.png', submitted: 'shovels.png', status: 'approved', ts: t - 50 * HOUR }
      ],
      vendors: [],
      subscribers: [],
      mail: [bounceMail(t - 72 * HOUR)],
      rate: {},
      views: { home: 0, marketplace: 0, map: 0, 'garden-club': 0 },
      viewErrors: 0,
      log: [],
      incidents: [],
      settings: { escape: 'old', fileRule: false, writeRules: 'locked', outage: 'live',
                  nameRules: { split: true, prefix: true, nick: true, last: true } },
      deploy: { pr: 'open', fe: 41, fn: 12, fePages: ['home', 'marketplace', 'map'], fnPages: ['home', 'marketplace', 'map'], busy: '' }
    };
  }

  function load() {
    if (memoryDb) return memoryDb;
    var raw = store(DB_KEY);
    try { memoryDb = raw ? JSON.parse(raw) : null; } catch (e) { memoryDb = null; }
    if (!memoryDb || memoryDb.v !== 1) memoryDb = seed();
    return memoryDb;
  }
  function save() { store(DB_KEY, JSON.stringify(db)); }
  function reset() {
    [DB_KEY, SESSION_KEY, USER_KEY].forEach(unstore);
    memoryDb = null; db = load(); save();
  }

  if (location.hash === '#reset') { reset(); history.replaceState(null, '', location.pathname); }
  var db = load();

  // ---------- small helpers ----------
  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') n.textContent = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function rev(s) { return s.split('').reverse().join(''); }
  function uid(p) { return p + '-' + Math.random().toString(36).slice(2, 8); }
  function fmtTime(ts) { return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  function userById(id) { return db.users.filter(function (u) { return u.id === id; })[0]; }
  function me() { var id = store(USER_KEY); return id ? userById(id) : null; }
  function b64url(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }

  function signIn(id) {
    var u = userById(id);
    if (!u) { unstore(USER_KEY); unstore(SESSION_KEY); return; }
    store(USER_KEY, id);
    // A pretend session token, shaped like a real JWT. Module 17's attack tries to steal this.
    var payload = { sub: u.id, name: u.name, role: u.role, iss: 'maplehollow.example', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 };
    store(SESSION_KEY, b64url({ alg: 'HS256', typ: 'JWT' }) + '.' + b64url(payload) + '.' + (u.role === 'admin' ? 'ADMIN-' : '') + 'practice-signature-not-real');
  }

  var toastTimer;
  function toast(msg, kind) {
    var t = document.querySelector('[data-mh-toast]');
    t.textContent = msg; t.className = 'mh-toast is-on' + (kind ? ' is-' + kind : '');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.className = 'mh-toast'; }, 4200);
  }

  // ---------- simulated backend ----------
  function log(path, op, detail, ok, code) {
    db.log.unshift({ t: Date.now(), path: path, op: op, detail: detail, ok: ok, code: code || '' });
    db.log = db.log.slice(0, 60); save();
    var line = '[Maple Hollow backend] ' + (path === 'A' ? 'Path A (direct) ' : 'Path B (function) ') + op + ': ' + (code ? code + ' — ' : '') + detail;
    if (ok) console.info(line); else console.warn(line);
  }
  function fail(code, msg) { var e = new Error(msg); e.code = code; return e; }
  function limited(key, max) {
    var now = Date.now(), list = (db.rate[key] || []).filter(function (x) { return now - x < HOUR; });
    if (list.length >= max) return true;
    list.push(now); db.rate[key] = list; return false;
  }
  var BAD_TEXT = /[<>"`\u0000-\u001f]/;           // apostrophes stay allowed: O'Brien is a real name
  function checkText(label, v, max, required) {
    v = String(v == null ? '' : v).trim();
    if (required && !v) throw fail('invalid-argument', label + ' is required.');
    if (v.length > max) throw fail('invalid-argument', label + ' must be ' + max + ' characters or fewer.');
    if (BAD_TEXT.test(v)) throw fail('invalid-argument', label + ' can\'t contain < > " ` or control characters.');
    return v;
  }

  var fn = {
    // Every write goes through here (Path B): trusted code that does its own checks.
    createListing: function (user, f) {
      if (!user) throw fail('unauthenticated', 'Sign in first.');
      if (f.website) { log('B', 'createListing', 'Honeypot field was filled in, so this was treated as a bot and quietly dropped.', true, 'ok'); return { dropped: true }; }
      if (limited('listing:' + user.id, 5)) throw fail('resource-exhausted', 'Limit is 5 listings per hour.');
      var title = checkText('Title', f.title, 80, true);
      var price = String(f.price || '').trim();
      if (price && !/^\d{1,6}$/.test(price)) throw fail('invalid-argument', 'Price must be a whole number of dollars.');
      var desc = checkText('Description', f.desc, 500, false);
      var submitted = String(f.photo || '').trim().slice(0, 200), photo = submitted;
      if (submitted && db.settings.fileRule) {
        var ext = (submitted.split('.').pop() || '').toLowerCase();
        if (submitted.indexOf('.') < 0 || ['jpg', 'jpeg', 'png', 'webp', 'gif'].indexOf(ext) < 0) throw fail('invalid-argument', 'Photos must be JPG, PNG, WebP or GIF.');
        photo = 'photo.' + ext;                     // the real fix, part 2: the server picks the name
      }
      var l = { id: uid('l'), by: user.id, title: title, price: price, desc: desc, photo: photo, submitted: submitted, status: 'pending', ts: Date.now() };
      db.listings.unshift(l);
      log('B', 'createListing', 'Checked: signed in ✓, honeypot empty ✓, rate limit ✓, title/description validated ✓, photo name ' + (db.settings.fileRule ? 'rewritten to "' + photo + '"' : 'stored exactly as sent') + '. Saved as pending review.', true, 'ok');
      save(); return l;
    },
    reviewListing: function (user, id, approve) {
      if (!user || user.role !== 'admin') throw fail('permission-denied', 'Only admins can review listings.');
      var l = db.listings.filter(function (x) { return x.id === id; })[0];
      if (!l) throw fail('not-found', 'No such listing.');
      l.status = approve ? 'approved' : 'rejected';
      log('B', 'reviewListing', (approve ? 'Approved' : 'Rejected') + ' listing ' + id + '.', true, 'ok');
      if (approve) sendAlerts(l);
      save();
    },
    submitApplication: function (f) {
      if (f.website) { log('B', 'submitApplication', 'Honeypot field was filled in; dropped silently.', true, 'ok'); return { dropped: true }; }
      if (limited('apply:this-device', 5)) throw fail('resource-exhausted', 'Limit is 5 sign-ups per hour.');
      var a = {
        id: uid('a'), status: 'pending', ts: Date.now(),
        name: checkText('Name', f.name, 60, true),
        email: checkText('Email', f.email, 120, true),
        address: checkText('Address', f.address, 80, true)
      };
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a.email)) throw fail('invalid-argument', 'That email address doesn\'t look right.');
      db.applications.unshift(a);
      log('B', 'submitApplication', 'Validated name, email and address; saved for admin approval.', true, 'ok');
      save(); return a;
    },
    reviewApplication: function (user, id, approve) {
      if (!user || user.role !== 'admin') throw fail('permission-denied', 'Only admins can approve residents.');
      var a = db.applications.filter(function (x) { return x.id === id; })[0];
      if (!a) throw fail('not-found', 'No such application.');
      a.status = approve ? 'approved' : 'declined';
      if (approve) {
        db.users.push({ id: uid('u'), name: a.name, email: a.email, address: a.address, role: 'resident' });
        sendMail({
          kind: 'transactional', to: a.email, subject: 'You\'re in: your Maple Hollow Commons account is approved',
          body: 'Hi ' + a.name.split(' ')[0] + ',\n\nAn admin approved your request to join Maple Hollow Commons.\nSign in here: https://maplehollow.example/signin\n\nYou\'re getting this because you asked to join. It is a one-time message about your account.\n\nMaple Hollow Commons'
        });
      }
      log('B', 'reviewApplication', (approve ? 'Approved ' : 'Declined ') + a.name + (approve ? '; sent the approval email (transactional).' : '.'), true, 'ok');
      save();
    },
    setAlerts: function (user, on) {
      if (!user) throw fail('unauthenticated', 'Sign in first.');
      db.subscribers = db.subscribers.filter(function (id) { return id !== user.id; });
      if (on) db.subscribers.push(user.id);
      log('B', 'setAlerts', user.name + (on ? ' opted in to' : ' opted out of') + ' marketplace emails. Subscribers now: ' + db.subscribers.length + '.', true, 'ok');
      save();
    },
    recordView: function (page) {
      if (db.deploy.fnPages.indexOf(page) < 0) {
        db.viewErrors++; save();
        throw fail('invalid-argument', 'Unknown page "' + page + '". Allowed pages (functions v' + db.deploy.fn + '): ' + db.deploy.fnPages.join(', '));
      }
      db.views[page] = (db.views[page] || 0) + 1;
      log('B', 'recordView', 'Counted a view of "' + page + '".', true, 'ok');
      save();
    },
    importVendors: function (user, text, skipExisting) {
      if (!user || user.role !== 'admin') throw fail('permission-denied', 'Only admins can import.');
      var cat = '', imported = 0, skipped = 0, lines = [];
      text.split(/\r?\n/).forEach(function (raw) {
        var line = raw.trim();
        if (!line) return;
        if (/^[A-Z][A-Z &/]+$/.test(line)) { cat = line.charAt(0) + line.slice(1).toLowerCase(); return; }
        var parts = line.split(/\s+[—-]\s+/);
        var name = parts[0], phone = parts[1] || '', rec = (parts.slice(2).join(' — ') || '').replace(/^"|"$/g, '');
        var dup = db.vendors.some(function (v) { return v.name.toLowerCase() === name.toLowerCase(); });
        if (skipExisting && dup) { skipped++; lines.push('skipped  ' + name + ' (' + cat + ') — already exists by name'); return; }
        db.vendors.push({ id: uid('v'), name: name, category: cat, phone: phone, rec: rec, source: 'migrated' });
        imported++; lines.push('imported ' + name + ' (' + cat + ')');
      });
      var summary = 'Imported ' + imported + ', skipped ' + skipped;
      log('B', 'importVendors', summary + (skipExisting ? ' (match key: name)' : ' (duplicate check OFF)') + '.', true, 'ok');
      save(); return { summary: summary, lines: lines };
    }
  };

  // Path A: the browser talks to the database directly. Only the rules stand in the way.
  var direct = {
    read: function (collection) {
      var data = db[collection];
      if (!Array.isArray(data)) throw fail('not-found', 'No collection "' + collection + '".');
      log('A', 'read ' + collection, 'Allowed by the rules: signed-in residents may read.', true, 'ok');
      return JSON.parse(JSON.stringify(data));
    },
    write: function (collection, doc) {
      if (db.settings.writeRules === 'locked') {
        log('A', 'write ' + collection, 'Blocked by the rules: nobody may write directly. Use the app (Path B).', false, 'permission-denied');
        throw fail('permission-denied', 'PERMISSION_DENIED: Missing or insufficient permissions.');
      }
      if (!Array.isArray(db[collection])) throw fail('not-found', 'No collection "' + collection + '".');
      doc = Object.assign({ id: uid('x'), ts: Date.now() }, doc || {});
      db[collection].unshift(doc);
      log('A', 'write ' + collection, 'Allowed because the write rules are OPEN. No validation, rate limit or review ran.', true, 'ok');
      save(); render(); return doc;
    }
  };
  // For the DevTools Console: try mapleHollow.direct.read('listings') or .write(...)
  window.mapleHollow = { direct: direct, help: 'Try mapleHollow.direct.read("listings") — then try mapleHollow.direct.write("listings", { title: "hi", status: "approved" }).' };

  // ---------- email ----------
  function bounceMail(ts) {
    return {
      id: 'm-bounce', kind: 'bounce', ts: ts, from: 'Mail Delivery System <mailer-daemon@mx.maplehollow.example>', to: 'hello@maplehollow.example',
      subject: 'Undelivered Mail Returned to Sender',
      headers: [['Auto-Submitted', 'auto-replied'], ['Content-Type', 'multipart/report; report-type=delivery-status']],
      body: 'This is the mail system at host mx.maplehollow.example.\n\nYour message could not be delivered to one or more recipients. It is attached below.\n\n<5555550123@txt.att.net>: host txt.att.net said:\n    550 5.1.1 <5555550123@txt.att.net>: Recipient address rejected: User unknown\n\n--- Delivery report ---\nFinal-Recipient: rfc822; 5555550123@txt.att.net\nAction: failed\nStatus: 5.1.1\nDiagnostic-Code: smtp; 550 5.1.1 Recipient address rejected: User unknown\n\n--- Original message ---\nSubject: Lost & Found: a gray cat was reported near Heron Way'
    };
  }
  function sendMail(m) {
    m.id = uid('m'); m.ts = Date.now();
    m.from = m.from || 'Maple Hollow Commons <hello@maplehollow.example>';
    var msgId = '<' + m.id + '.' + m.ts + '@maplehollow.example>';
    m.headers = [
      ['Message-ID', msgId],
      ['Authentication-Results', 'mx.example-inbox.com; spf=pass smtp.mailfrom=maplehollow.example; dkim=pass header.d=maplehollow.example; dmarc=pass header.from=maplehollow.example']
    ].concat(m.headers || []);
    db.mail.unshift(m);
  }
  function sendAlerts(l) {
    if (!db.subscribers.length) { log('B', 'sendMarketplaceAlert', 'New listing approved, but nobody has opted in, so no email was sent. (The list starts empty on purpose.)', true, 'ok'); return; }
    db.subscribers.forEach(function (id) {
      var u = userById(id); if (!u) return;
      var token = rev(id).replace(/-/g, '') + 'x' + l.id.slice(2);
      sendMail({
        kind: 'alert', to: u.email, subject: 'New in the marketplace: ' + l.title,
        headers: [['List-Unsubscribe', '<https://maplehollow.example/unsubscribe?t=' + token + '>, <mailto:unsubscribe@maplehollow.example?subject=' + token + '>'],
                  ['List-Unsubscribe-Post', 'List-Unsubscribe=One-Click'], ['Precedence', 'bulk']],
        body: 'A neighbor listed: ' + l.title + (l.price ? ' ($' + l.price + ')' : '') + '\n\nSee it: https://maplehollow.example/marketplace\n\nYou get these because you opted in to marketplace alerts.\nUnsubscribe in one click: https://maplehollow.example/unsubscribe?t=' + token
      });
    });
    log('B', 'sendMarketplaceAlert', 'Emailed ' + db.subscribers.length + ' opted-in subscriber(s), each with a List-Unsubscribe header.', true, 'ok');
  }

  // ---------- the deliberately vulnerable listing card (Module 17) ----------
  function oldEscape(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }   // & < > only. Quotes slip through.
  function hardEscape(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  var PHOTO_SVG = '<svg viewBox="0 0 64 48" aria-hidden="true"><rect width="64" height="48" rx="6" fill="currentColor" opacity=".12"/><circle cx="20" cy="17" r="6" fill="currentColor" opacity=".35"/><path d="M6 42l16-16 10 10 8-8 18 14z" fill="currentColor" opacity=".35"/></svg>';
  function cardHTML(l) {
    var e = db.settings.escape === 'hardened' ? hardEscape : oldEscape;
    var by = userById(l.by);
    return '<article class="mh-card" data-id="' + l.id + '">' +
      '<figure class="mh-photo" data-photo="' + e(l.photo || '') + '">' + PHOTO_SVG +
      '<figcaption>' + e(l.photo || 'No photo') + '</figcaption></figure>' +
      '<div class="mh-card-body"><h3>' + e(l.title || '') + '</h3>' +
      (l.price ? '<p class="mh-price">$' + e(l.price) + '</p>' : '') +
      '<p>' + e(l.desc || '') + '</p>' +
      '<p class="mh-meta">' + e(by ? by.name : 'Unknown') + ' · ' + e(fmtTime(l.ts)) + '</p></div></article>';
  }
  // After rendering, look for markup that the app didn't write. Learners use this as proof.
  function inspectCards(container, listings, where) {
    var found = false, probe = false;
    listings.forEach(function (l) {
      var card = container.querySelector('.mh-card[data-id="' + l.id + '"]');
      if (!card) return;
      var fig = card.querySelector('.mh-photo');
      var injected = !fig || fig.getAttribute('data-photo') !== (l.photo || '') ||
        [].some.call(card.querySelectorAll('*'), function (n) { return [].some.call(n.attributes, function (a) { return /^on/i.test(a.name) || a.name === 'style'; }); });
      if (injected) found = true;
      if (/["<>]/.test(l.submitted || '') || /["<>]/.test(l.photo || '')) probe = true;
    });
    if (where !== 'admin') {
      if (found) toast('Security monitor: markup from a listing\'s photo name became live HTML on this page.', 'bad');
      return;
    }
    var last = db.incidents[0];
    if (found) {
      if (!last || last.kind !== 'attack') {
        db.incidents.unshift({ ts: Date.now(), kind: 'attack', code: rev('NOREH'), text: 'A listing\'s photo name broke out of its HTML attribute on the admin review page. Script there runs with the admin\'s session.' });
        save();
      }
      toast('Security monitor: injected markup on the ADMIN review page. See Under the hood.', 'bad');
    } else if (probe) {
      if (!last || last.kind !== 'clear') {
        db.incidents.unshift({ ts: Date.now(), kind: 'clear', code: rev('NRETNAL'), text: 'A listing with suspicious characters in its photo name was shown to an admin, and it stayed plain text. The fix held.' });
        save();
      }
    }
  }

  // ---------- outage feed (Module 2, Lab 5) ----------
  var DATASETS = { live: 'd-20261207-1200', storm: 'd-20261207-1800', mystery1: 'd-20261130-0600' };
  function tile(lon, lat, z) {
    var r = lat * Math.PI / 180, n = Math.pow(2, z);
    return [z, Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)];
  }
  function inside(pt, ring) {
    var x = pt[0], y = pt[1], hit = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  }
  var outageCache = null;
  function checkOutage(done) {
    var mode = db.settings.outage;
    // Mystery 2 is a bug on purpose: a bad "last checked" comparison means the request never goes out.
    var lastChecked = mode === 'mystery2' ? Date.now() + 60000 : 0;
    if (lastChecked > Date.now()) { done({ quiet: true }); return; }
    var t = tile(CENTER.lon, CENTER.lat, 14);
    var url = BASE + 'outages/' + (DATASETS[mode] || DATASETS.live) + '/' + t.join('/') + '.json';
    fetch(url, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (feed) {
        outageCache = feed;
        var hit = (feed.outages || []).filter(function (o) { return inside([CENTER.lon, CENTER.lat], o.polygon[0]); })[0];
        done(hit ? { outage: hit } : { quiet: true });
      })
      .catch(function () { done({ quiet: true }); });   // the second bug: errors are swallowed, so a broken feed looks "all clear"
  }

  // ---------- public records + households (Module 18 + the map) ----------
  var parcels = null;
  function loadParcels(done) {
    if (parcels) { done(); return; }
    fetch(BASE + 'county-parcels.geojson').then(function (r) { return r.json(); })
      .then(function (fc) { parcels = fc; done(); })
      .catch(function () { parcels = { features: [], streets: [], error: true }; done(); });
  }
  var NICK = { jay: 'james', jim: 'james', jimmy: 'james', bob: 'robert', rob: 'robert', bobby: 'robert', bill: 'william', will: 'william', liz: 'elizabeth', beth: 'elizabeth', tom: 'thomas', dan: 'daniel', kate: 'katherine', peggy: 'margaret' };
  var ORG = /\b(LLC|Inc|Trust|Association|Holdings|Rentals|Company)\b/i;
  function people(str, src, split) {
    str = String(str).trim();
    if (!split || !/\s(&|and)\s/i.test(str)) {
      var w = str.split(/\s+/);
      return [{ first: w[0], last: w[w.length - 1], full: str, src: src, whole: /\s(&|and)\s/i.test(str) }];
    }
    var parts = str.split(/\s+(?:&|and)\s+/i);
    var tail = parts[parts.length - 1].split(/\s+/), shared = tail[tail.length - 1];
    return parts.map(function (p) {
      var w = p.split(/\s+/), last = w.length > 1 ? w[w.length - 1] : shared;
      return { first: w[0], last: last, full: w[0] + ' ' + last, src: src };
    });
  }
  function samePerson(a, b, R) {
    if (a.whole || b.whole) return a.full.toLowerCase() === b.full.toLowerCase() ? 'identical text' : null;
    if (R.last && a.last.toLowerCase() !== b.last.toLowerCase()) return null;
    var f1 = a.first.toLowerCase(), f2 = b.first.toLowerCase();
    if (f1 === f2) return R.last ? 'same first and last name' : 'same first name (last name not checked)';
    if (R.prefix && Math.min(f1.length, f2.length) >= 3 && (f1.indexOf(f2) === 0 || f2.indexOf(f1) === 0)) return 'prefix match (' + a.first + ' / ' + b.first + ')';
    if (R.nick && (NICK[f1] === f2 || NICK[f2] === f1)) return 'nickname table (' + (NICK[f1] ? a.first + ' → ' + b.first : b.first + ' → ' + a.first) + ')';
    return null;
  }
  var SRC = { signup: 'sign-up', ticket: 'picnic ticket', record: 'public record' };
  function household(address) {
    var R = db.settings.nameRules, all = [], notes = [];
    db.users.filter(function (u) { return u.address === address; }).forEach(function (u) { all = all.concat(people(u.name, 'signup', R.split)); });
    db.tickets.filter(function (t) { return t.address === address; }).forEach(function (t) { all = all.concat(people(t.name, 'ticket', R.split)); });
    var rec = parcelBy(address);
    var owner = rec && rec.properties.owner_name;
    if (owner && !ORG.test(owner)) all = all.concat(people(owner, 'record', R.split));
    else if (owner) notes.push(owner + ' (public record) is a company, not a person, so it isn\'t shown as a resident.');
    var out = [];
    all.forEach(function (p) {
      for (var i = 0; i < out.length; i++) {
        var why = samePerson(out[i], p, R);
        if (why) { notes.push(p.full + ' (' + SRC[p.src] + ') = ' + out[i].full + ' (' + SRC[out[i].src] + '): ' + why + '. Showing "' + out[i].first + '".'); return; }
      }
      out.push(p);
      if (out.length > 1) notes.push(p.full + ' (' + SRC[p.src] + ') didn\'t match anyone already listed, so it\'s shown separately.');
    });
    var groups = [], byKey = {};
    out.forEach(function (p) {
      var key = p.whole ? p.full : p.last.toLowerCase();
      if (!byKey[key]) { byKey[key] = { whole: p.whole ? p.full : null, last: p.last, firsts: [] }; groups.push(byKey[key]); }
      if (!p.whole) byKey[key].firsts.push(p.first);
    });
    var label = groups.map(function (g) {
      if (g.whole) return g.whole;
      var f = g.firsts;
      return (f.length > 1 ? f.slice(0, -1).join(', ') + ' & ' + f[f.length - 1] : f[0]) + ' ' + g.last;
    }).join(' · ');
    return { label: label, people: out, notes: notes, signedUp: all.some(function (p) { return p.src === 'signup'; }) };
  }
  function parcelBy(address) {
    if (!parcels) return null;
    return parcels.features.filter(function (f) { return f.properties.situs_address === address; })[0] || null;
  }

  // ---------- views ----------
  var views = [
    { id: 'home', label: 'Home' },
    { id: 'marketplace', label: 'Marketplace' },
    { id: 'map', label: 'Neighbor map' },
    { id: 'garden-club', label: 'Garden Club', needsPage: true },
    { id: 'admin', label: 'Admin' },
    { id: 'mail', label: 'Mail' },
    { id: 'hood', label: 'Under the hood' }
  ];
  var current = 'home', selectedParcel = '4 Birch Lane', openMail = null, showRaw = false, importResult = null, mailIdx = null;

  function go(id) {
    current = id;
    try { history.replaceState(null, '', '#' + id); } catch (e) { /* ignore */ }
    render();
    var main = document.querySelector('[data-mh-view]'); if (main) main.focus({ preventScroll: true });
    if (['home', 'marketplace', 'map', 'garden-club'].indexOf(id) >= 0) {
      try { fn.recordView(id); } catch (e) { log('B', 'recordView', e.message, false, e.code); }
    }
  }

  function renderNav() {
    var nav = document.querySelector('[data-mh-nav]'); nav.textContent = '';
    views.forEach(function (v) {
      if (v.needsPage && db.deploy.fePages.indexOf(v.id) < 0) return;
      nav.appendChild(h('button', { type: 'button', 'aria-current': v.id === current ? 'page' : null, onclick: function () { go(v.id); }, text: v.label }));
    });
    var sel = document.querySelector('[data-mh-account]'); sel.textContent = '';
    var u = me();
    sel.appendChild(h('option', { value: '', text: 'Nobody (signed out)' }));
    db.users.filter(function (x) { return x.login; }).forEach(function (x) {
      sel.appendChild(h('option', { value: x.id, selected: u && u.id === x.id, text: x.name + (x.role === 'admin' ? ' (admin)' : ' (resident)') }));
    });
    if (!u) sel.value = '';
  }

  function section(title, intro, kids, cls) {
    return h('section', { 'class': 'mh-section' + (cls ? ' ' + cls : '') }, [h('h2', { text: title }), intro ? h('p', { 'class': 'mh-intro', text: intro }) : null].concat(kids || []));
  }
  function field(label, input, hint) {
    var id = uid('f'); input.id = id;
    return h('div', { 'class': 'mh-field' }, [h('label', { 'for': id, text: label }), input, hint ? h('p', { 'class': 'mh-hint', text: hint }) : null]);
  }
  function honeypot() {
    // Real people never see or fill this. Bots that fill every field get dropped.
    return h('div', { 'class': 'mh-hp', 'aria-hidden': 'true' }, [h('label', { text: 'Website' }), h('input', { name: 'website', tabindex: '-1', autocomplete: 'off' })]);
  }
  function formData(form) { var o = {}; [].forEach.call(form.elements, function (el) { if (el.name) o[el.name] = el.type === 'checkbox' ? el.checked : el.value; }); return o; }
  function errorBox(e) { return h('p', { 'class': 'mh-error', role: 'alert', text: (e.code ? e.code + ': ' : '') + e.message }); }

  function viewHome(root) {
    var u = me();
    var banner = h('div', { 'class': 'mh-status', 'aria-live': 'polite', text: 'Checking power status…' });
    root.appendChild(banner);
    checkOutage(function (r) {
      if (r.outage) {
        banner.className = 'mh-status is-out';
        banner.textContent = '⚡ Power outage reported in Maple Hollow: about ' + r.outage.customers_out + ' customers out (' + r.outage.cause + '). The utility\'s estimate for restoring power: ' + fmtTime(r.outage.eta) + '.';
      } else {
        banner.className = 'mh-status is-ok';
        banner.textContent = '✓ No power outages reported in Maple Hollow.';
      }
    });
    root.appendChild(section('Welcome to the Commons', 'Maple Hollow is a (made-up) neighborhood of 24 homes on Birch Lane and Heron Way. Residents use this site to buy and sell, find local services, and keep up with neighborhood news.', [
      h('ul', { 'class': 'mh-tiles' }, [
        tileLink('Marketplace', 'Buy, sell and give away things to neighbors.', 'marketplace'),
        tileLink('Neighbor map', 'Who lives where, built from county records and sign-ups.', 'map'),
        db.deploy.fePages.indexOf('garden-club') >= 0 ? tileLink('Garden Club', 'Seed swaps and the spring plant sale.', 'garden-club') : null,
        tileLink('Under the hood', 'See the backend log, security settings and deploys.', 'hood')
      ])
    ]));
    if (!u) {
      var out = h('div');
      var form = h('form', { 'class': 'mh-form', novalidate: true }, [
        field('Full name', h('input', { name: 'name', autocomplete: 'name' })),
        field('Email', h('input', { name: 'email', type: 'email', autocomplete: 'email' })),
        field('Street address in Maple Hollow', h('input', { name: 'address', placeholder: 'e.g. 10 Heron Way' })),
        honeypot(),
        h('button', { 'class': 'mh-btn', type: 'submit', text: 'Ask to join' }), out
      ]);
      form.addEventListener('submit', function (ev) {
        ev.preventDefault(); out.textContent = '';
        try { var r = fn.submitApplication(formData(form)); form.reset(); out.appendChild(h('p', { 'class': 'mh-ok', text: r.dropped ? 'Thanks!' : 'Thanks! An admin will review your request. Watch the Mail tab for the approval email.' })); }
        catch (e) { log('B', 'submitApplication', e.message, false, e.code); out.appendChild(errorBox(e)); }
      });
      root.appendChild(section('Join the Commons', 'You\'re signed out. Residents ask to join, and an admin approves them. (Or pick an account from "Signed in as" at the top: Riley and Morgan are residents, Alex is the admin. All three are yours to test with.)', [form]));
    } else {
      var on = db.subscribers.indexOf(u.id) >= 0;
      var box = h('input', { type: 'checkbox', checked: on, onchange: function () { try { fn.setAlerts(u, box.checked); toast(box.checked ? 'You\'ll get an email when a new listing is approved.' : 'Marketplace emails turned off.'); } catch (e) { toast(e.message, 'bad'); } } });
      root.appendChild(section('Your account', null, [
        h('p', { text: u.name + ' · ' + u.address + ' · ' + u.email + (u.role === 'admin' ? ' · Admin' : '') }),
        h('label', { 'class': 'mh-check' }, [box, ' Email me when a new marketplace listing is approved (optional, off unless you turn it on)'])
      ]));
    }
  }
  function tileLink(title, text, id) {
    return h('li', null, [h('button', { type: 'button', 'class': 'mh-tile', onclick: function () { go(id); } }, [h('strong', { text: title }), h('span', { text: text })])]);
  }

  function listingGrid(list, where) {
    var grid = h('div', { 'class': 'mh-grid' });
    grid.innerHTML = list.map(cardHTML).join('');            // ← the vulnerable line (see cardHTML)
    setTimeout(function () { inspectCards(grid, list, where); }, 0);
    return grid;
  }

  function viewMarketplace(root) {
    var u = me();
    var approved = db.listings.filter(function (l) { return l.status === 'approved'; });
    log('A', 'read listings', 'Allowed by the rules: anyone signed in may read approved listings.', true, 'ok');
    root.appendChild(section('Marketplace', 'Things neighbors are selling or giving away. New listings appear after an admin approves them.', [
      approved.length ? listingGrid(approved, 'market') : h('p', { text: 'No listings yet.' })
    ]));
    if (u) {
      var mine = db.listings.filter(function (l) { return l.by === u.id && l.status !== 'approved'; });
      var out = h('div');
      var form = h('form', { 'class': 'mh-form', novalidate: true }, [
        field('Title', h('input', { name: 'title', maxlength: '120' })),
        field('Price in dollars (leave empty if free)', h('input', { name: 'price', inputmode: 'numeric' })),
        field('Description', h('textarea', { name: 'desc', rows: '3' })),
        field('Photo', h('input', { name: 'photo', placeholder: 'e.g. lamp.jpg' }), 'Type the photo\'s file name. In the real app this came from the file you uploaded; typing it saves you from renaming files on your computer.'),
        honeypot(),
        h('button', { 'class': 'mh-btn', type: 'submit', text: 'Post listing' }), out
      ]);
      form.addEventListener('submit', function (ev) {
        ev.preventDefault(); out.textContent = '';
        try {
          var r = fn.createListing(u, formData(form));
          form.reset();
          if (!r.dropped) { toast('Listing sent for review. An admin has to approve it.'); render(); }
        } catch (e) { log('B', 'createListing', e.message, false, e.code); out.appendChild(errorBox(e)); }
      });
      root.appendChild(section('Post a listing', null, [form]));
      if (mine.length) root.appendChild(section('Your listings waiting for review', null, [listingGrid(mine, 'mine')]));
    } else {
      root.appendChild(h('p', { 'class': 'mh-intro', text: 'Sign in (top right) to post a listing.' }));
    }
    if (db.vendors.length) {
      var tbl = h('table', { 'class': 'mh-table' }, [h('thead', null, [h('tr', null, ['Service', 'Category', 'Phone', 'Neighbor says', 'Source'].map(function (t) { return h('th', { scope: 'col', text: t }); }))])]);
      var tb = h('tbody'); tbl.appendChild(tb);
      db.vendors.forEach(function (v) { tb.appendChild(h('tr', null, [v.name, v.category, v.phone, v.rec, v.source].map(function (t) { return h('td', { text: t }); }))); });
      root.appendChild(section('Local services', 'Recommended by neighbors. Imported from the old mailing list.', [h('div', { 'class': 'mh-scroll' }, [tbl])]));
    }
  }

  function viewGarden(root) {
    root.appendChild(section('Garden Club', 'Seed swaps on the first Saturday of the month, and the spring plant sale on Maple Hollow Green. Bring extra tomato starts.', [
      h('p', { 'class': 'mh-hint', text: 'This page was added by a pull request. Is the analytics function counting its views? Check the backend log on the Under the hood tab, or the Console.' })
    ]));
  }

  // --- map ---
  function viewMap(root) {
    var wrap = h('div', { 'class': 'mh-mapwrap' }, [h('p', { text: 'Loading county records…' })]);
    root.appendChild(section('Neighbor map', 'Each lot comes from the county\'s public parcel records (a GeoJSON file). The names come from three places: resident sign-ups, picnic tickets, and the owner on the county record. The app merges them so each person is listed once. Click a lot to see how its name was built, and switch the matching rules on and off.', [wrap]));
    loadParcels(function () {
      wrap.textContent = '';
      if (parcels.error) { wrap.appendChild(errorBox({ message: 'Couldn\'t load the county parcel file.' })); return; }
      var R = db.settings.nameRules;
      var rules = h('fieldset', { 'class': 'mh-rules' }, [h('legend', { text: 'Name-matching rules' })].concat([
        ['split', 'Split "A & B Last" into two people'], ['prefix', 'Prefix match (Sam = Samuel)'],
        ['nick', 'Nickname table (Jay = James, Bob = Robert)'], ['last', 'Require the same last name']
      ].map(function (r) {
        var cb = h('input', { type: 'checkbox', checked: R[r[0]], onchange: function () { R[r[0]] = cb.checked; save(); render(); } });
        return h('label', { 'class': 'mh-check' }, [cb, ' ' + r[1]]);
      })));
      wrap.appendChild(rules);
      wrap.appendChild(h('div', { 'class': 'mh-mapgrid' }, [drawMap(), parcelPanel()]));
      wrap.appendChild(householdTable());
    });
  }
  function drawMap() {
    var NS = 'http://www.w3.org/2000/svg';
    function s(tag, a, kids) { var n = document.createElementNS(NS, tag); Object.keys(a || {}).forEach(function (k) { if (a[k] != null) n.setAttribute(k, a[k]); }); (kids || []).forEach(function (c) { n.appendChild(c); }); return n; }
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    parcels.features.forEach(function (f) { f.geometry.coordinates[0].forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }); });
    var k = 600 / ((maxX - minX) * Math.cos(CENTER.lat * Math.PI / 180)), pad = 14;
    function X(lon) { return pad + (lon - minX) * Math.cos(CENTER.lat * Math.PI / 180) * k; }
    function Y(lat) { return pad + (maxY - lat) * k; }
    var W = X(maxX) + pad, H = Y(minY) + pad;
    var svg = s('svg', { viewBox: '0 0 ' + W.toFixed(0) + ' ' + H.toFixed(0), 'class': 'mh-map', role: 'group', 'aria-label': 'Map of Maple Hollow lots. Each lot is a button.' });
    (parcels.streets || []).forEach(function (st) {
      svg.appendChild(s('rect', { x: X(minX) - pad, y: Y(st.lat) - 9, width: W, height: 18, 'class': 'mh-street' }));
      var t = s('text', { x: X(maxX) - 6, y: Y(st.lat) + 4, 'class': 'mh-street-label', 'text-anchor': 'end' }); t.textContent = st.name; svg.appendChild(t);
    });
    parcels.features.forEach(function (f) {
      var p = f.properties, ring = f.geometry.coordinates[0];
      var d = ring.map(function (pt, i) { return (i ? 'L' : 'M') + X(pt[0]).toFixed(1) + ' ' + Y(pt[1]).toFixed(1); }).join(' ') + 'Z';
      var hh = household(p.situs_address);
      var cls = 'mh-lot' + (p.land_use === 'Common area' ? ' is-common' : hh.signedUp ? ' is-signed' : '') + (selectedParcel === p.situs_address ? ' is-sel' : '');
      var cx = ring.reduce(function (a, q) { return a + X(q[0]); }, 0) / ring.length, cy = ring.reduce(function (a, q) { return a + Y(q[1]); }, 0) / ring.length;
      var label = s('text', { x: cx.toFixed(1), y: (cy + 4).toFixed(1), 'class': 'mh-lot-num', 'text-anchor': 'middle' });
      label.textContent = p.land_use === 'Common area' ? 'Green' : p.situs_address.split(' ')[0];
      var g = s('g', { 'class': cls, tabindex: '0', role: 'button', 'aria-label': p.situs_address + ': ' + (hh.label || p.owner_name), 'aria-pressed': selectedParcel === p.situs_address ? 'true' : 'false' }, [s('path', { d: d }), label]);
      function pick() { selectedParcel = p.situs_address; render(); var again = document.querySelector('.mh-lot.is-sel'); if (again) again.focus(); }
      g.addEventListener('click', pick);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      svg.appendChild(g);
    });
    if (db.settings.outage === 'storm' && outageCache) {
      (outageCache.outages || []).forEach(function (o) {
        var d = o.polygon[0].map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ') + 'Z';
        svg.appendChild(s('path', { d: d, 'class': 'mh-outage' }));
      });
    }
    return h('div', { 'class': 'mh-mapbox' }, [svg, h('p', { 'class': 'mh-legend' }, [h('span', { 'class': 'mh-key is-signed' }), ' Has a resident sign-up ', h('span', { 'class': 'mh-key' }), ' County record only',
      db.settings.outage === 'storm' && outageCache ? h('span', { 'class': 'mh-key is-out' }) : null, db.settings.outage === 'storm' && outageCache ? ' Outage area (from the utility feed)' : null])]);
  }
  function parcelPanel() {
    var f = parcelBy(selectedParcel);
    if (!f) return h('div', { 'class': 'mh-panel' }, [h('p', { text: 'Pick a lot on the map.' })]);
    var p = f.properties, hh = household(p.situs_address);
    var dl = h('dl', { 'class': 'mh-dl' });
    [['Parcel ID', p.parcel_id], ['Owner on record', p.owner_name], ['Land use', p.land_use], ['Year built', p.year_built || '—'], ['Acres', p.acres], ['Assessed value', p.assessed_value ? '$' + p.assessed_value.toLocaleString() : '—'], ['Last sale', p.last_sale_year]].forEach(function (r) {
      dl.appendChild(h('dt', { text: r[0] })); dl.appendChild(h('dd', { text: String(r[1]) }));
    });
    var notes = h('ul', { 'class': 'mh-notes' });
    hh.notes.forEach(function (n) { notes.appendChild(h('li', { text: n })); });
    return h('div', { 'class': 'mh-panel' }, [
      h('h3', { text: p.situs_address }),
      h('p', { 'class': 'mh-household' }, [h('span', { text: 'Shown on the map as ' }), h('strong', { 'data-household': p.situs_address, text: hh.label || '(nobody listed)' })]),
      h('h4', { text: 'County record (public)' }), dl,
      h('h4', { text: 'How the name was built' }), hh.notes.length ? notes : h('p', { 'class': 'mh-hint', text: 'Only one source for this lot, so there was nothing to match.' })
    ]);
  }
  function householdTable() {
    var tbl = h('table', { 'class': 'mh-table' }, [h('caption', { text: 'Every lot, as a list' }), h('thead', null, [h('tr', null, ['Address', 'Shown as', 'Owner on county record'].map(function (t) { return h('th', { scope: 'col', text: t }); }))])]);
    var tb = h('tbody'); tbl.appendChild(tb);
    parcels.features.forEach(function (f) {
      var p = f.properties; if (p.land_use === 'Common area') return;
      tb.appendChild(h('tr', null, [h('th', { scope: 'row', text: p.situs_address }), h('td', { text: household(p.situs_address).label || '—' }), h('td', { text: p.owner_name })]));
    });
    return h('div', { 'class': 'mh-scroll' }, [tbl]);
  }

  // --- admin ---
  function viewAdmin(root) {
    var u = me();
    if (!u || u.role !== 'admin') {
      root.appendChild(section('Admin', 'Only admins can see this page. Switch to Alex Rivera (admin) at the top.', [
        h('p', { 'class': 'mh-hint', text: 'Hiding this page is only a convenience. The real protection is that every admin function checks the caller\'s role on the server. Try it: the functions reject non-admins even if you un-hide the buttons.' })
      ]));
      return;
    }
    var apps = db.applications.filter(function (a) { return a.status === 'pending'; });
    var appList = h('ul', { 'class': 'mh-rows' });
    apps.forEach(function (a) {
      appList.appendChild(h('li', null, [
        h('span', { text: a.name + ' · ' + a.address + ' · ' + a.email }),
        h('span', { 'class': 'mh-rowbtns' }, [
          h('button', { 'class': 'mh-btn mh-btn-sm', type: 'button', text: 'Approve', onclick: function () { act(function () { fn.reviewApplication(u, a.id, true); }, 'Approved. The approval email is in the Mail tab.'); } }),
          h('button', { 'class': 'mh-btn mh-btn-sm mh-btn-ghost', type: 'button', text: 'Decline', onclick: function () { act(function () { fn.reviewApplication(u, a.id, false); }); } })
        ])
      ]));
    });
    root.appendChild(section('Residents waiting for approval', null, [apps.length ? appList : h('p', { text: 'Nobody is waiting.' })]));

    var pending = db.listings.filter(function (l) { return l.status === 'pending'; });
    var review = h('div');
    if (pending.length) {
      review.appendChild(listingGrid(pending, 'admin'));
      var btns = h('ul', { 'class': 'mh-rows' });
      pending.forEach(function (l) {
        btns.appendChild(h('li', null, [h('span', { text: l.title }), h('span', { 'class': 'mh-rowbtns' }, [
          h('button', { 'class': 'mh-btn mh-btn-sm', type: 'button', text: 'Approve', onclick: function () { act(function () { fn.reviewListing(u, l.id, true); }, 'Approved and published.'); } }),
          h('button', { 'class': 'mh-btn mh-btn-sm mh-btn-ghost', type: 'button', text: 'Reject', onclick: function () { act(function () { fn.reviewListing(u, l.id, false); }); } })
        ])]));
      });
      review.appendChild(btns);
    } else review.appendChild(h('p', { text: 'No listings waiting for review.' }));
    root.appendChild(section('Listings waiting for review', 'You are viewing these as an admin. Anything a listing manages to run on this page runs with your admin session.', [review], 'is-danger'));

    var ta = h('textarea', { 'class': 'mh-mono', rows: '14', spellcheck: 'false' });
    ta.value = IMPORT_SAMPLE;
    var skip = h('input', { type: 'checkbox', checked: true });
    var out = h('div', { 'class': 'mh-import-out', 'aria-live': 'polite' });
    function showImport(r) {
      out.textContent = '';
      out.appendChild(h('p', { 'class': 'mh-summary', 'data-import-summary': '', text: '✓ ' + r.summary }));
      out.appendChild(h('pre', { 'class': 'mh-mono', tabindex: '0', 'aria-label': 'Import details', text: r.lines.join('\n') }));
    }
    if (importResult) showImport(importResult);
    root.appendChild(section('Import services from the old mailing list', 'Before this site, neighbors shared recommendations on an email list. Paste the list and import it into the Local services directory. (Module 18)', [
      field('Mailing-list text', ta),
      h('label', { 'class': 'mh-check' }, [skip, ' Skip vendors that already exist (match key: name)']),
      h('p', { 'class': 'mh-rowbtns' }, [
        h('button', { 'class': 'mh-btn', type: 'button', text: 'Run import', onclick: function () {
          try { importResult = fn.importVendors(u, ta.value, skip.checked); showImport(importResult); } catch (e) { out.textContent = ''; out.appendChild(errorBox(e)); }
        } }),
        h('button', { 'class': 'mh-btn mh-btn-ghost', type: 'button', text: 'Delete all imported services', onclick: function () { db.vendors = []; importResult = null; save(); out.textContent = ''; toast('Imported services deleted.'); } })
      ]),
      out
    ]));

    var stats = h('table', { 'class': 'mh-table' }, [h('thead', null, [h('tr', null, [h('th', { scope: 'col', text: 'Page' }), h('th', { scope: 'col', text: 'Views counted' })])])]);
    var tb = h('tbody'); stats.appendChild(tb);
    db.deploy.fePages.forEach(function (p) { tb.appendChild(h('tr', null, [h('th', { scope: 'row', text: PAGE_LABEL[p] || p }), h('td', { text: String(db.views[p] || 0) })])); });
    root.appendChild(section('Site analytics', 'Each page view is counted by the recordView function, which only accepts pages on its allow-list.', [stats,
      db.viewErrors ? h('p', { 'class': 'mh-hint', text: db.viewErrors + ' view(s) were rejected by the server. See the backend log.' }) : null]));
  }
  var PAGE_LABEL = { home: 'Home', marketplace: 'Marketplace', map: 'Neighbor map', 'garden-club': 'Garden Club' };
  function act(f, msg) { try { f(); if (msg) toast(msg); render(); } catch (e) { log('B', 'admin', e.message, false, e.code); toast(e.message, 'bad'); } }

  var IMPORT_SAMPLE = [
    'CARPENTRY',
    'Hollis Carpentry — 555-0142 — "Rebuilt our porch steps in a day."',
    'Birch & Bevel Woodworks — 555-0177 — "Custom shelves, fair price."',
    '',
    'FENCING',
    'Hollis Carpentry — 555-0142 — "Also did our fence. Same crew."',
    'Straightline Fence Co. — 555-0118 — "Quick quote, clean work."',
    '',
    'LANDSCAPING',
    'Greta\'s Garden Care — 555-0163 — "Weekly mowing, always on time."',
    'Prairie Roots Landscaping — 555-0109 — "Planted our new maple."',
    '',
    'SNOW REMOVAL',
    'Greta\'s Garden Care — 555-0163 — "They plow in winter too."',
    'Northwind Plowing — 555-0131 — "Out by 6 a.m. after every storm."',
    '',
    'PLUMBING',
    'Heron Plumbing & Drain — 555-0186 — "Fixed a burst pipe on a Sunday."',
    'Tap & Trap Plumbing — 555-0124 — "Honest. Told us we didn\'t need a new heater."',
    '',
    'PET CARE',
    'Biscuit\'s Dog Walking — 555-0158 — "A neighborhood teen. Our dog adores her."',
    'Whisker Watch Pet Sitting — 555-0193 — "Sends photos every visit."'
  ].join('\n');

  // --- mail ---
  function viewMail(root) {
    var list = h('ul', { 'class': 'mh-inbox' });
    db.mail.forEach(function (m, i) {
      list.appendChild(h('li', null, [h('button', { type: 'button', 'class': 'mh-mailrow' + (mailIdx === m.id ? ' is-open' : ''), 'aria-pressed': mailIdx === m.id ? 'true' : 'false', onclick: function () { mailIdx = m.id; showRaw = false; render(); } }, [
        h('span', { 'class': 'mh-tag is-' + m.kind, text: m.kind === 'alert' ? 'Opt-in alert' : m.kind === 'bounce' ? 'Bounce' : 'Transactional' }),
        h('strong', { text: m.subject }), h('span', { 'class': 'mh-meta', text: 'To ' + m.to + ' · ' + fmtTime(m.ts) })
      ])]));
    });
    var reader = h('div', { 'class': 'mh-reader' });
    var m = db.mail.filter(function (x) { return x.id === mailIdx; })[0];
    if (m) {
      var head = [['From', m.from], ['To', m.to], ['Subject', m.subject], ['Date', new Date(m.ts).toUTCString()]].concat(m.headers || []);
      reader.appendChild(h('h3', { text: m.subject }));
      reader.appendChild(h('p', { 'class': 'mh-meta', text: 'From ' + m.from + ' · to ' + m.to }));
      reader.appendChild(h('button', { type: 'button', 'class': 'mh-btn mh-btn-sm mh-btn-ghost', 'aria-expanded': showRaw ? 'true' : 'false', text: showRaw ? 'Hide original' : 'Show original (all headers)', onclick: function () { showRaw = !showRaw; render(); } }));
      reader.appendChild(h('pre', { 'class': 'mh-mono mh-raw', 'data-raw-mail': '', tabindex: '0', 'aria-label': 'Message ' + (showRaw ? 'source with headers' : 'text'), text: showRaw ? head.map(function (x) { return x[0] + ': ' + x[1]; }).join('\n') + '\n\n' + m.body : m.body }));
    } else reader.appendChild(h('p', { 'class': 'mh-hint', text: 'Pick a message to read it.' }));
    root.appendChild(section('Outgoing mail', 'Every email the app sends lands here instead of going out for real, so you can read it, headers and all. (Module 19)', [h('div', { 'class': 'mh-mailgrid' }, [list, reader])]));
  }

  // --- under the hood ---
  function viewHood(root) {
    var S = db.settings;
    function radios(name, key, opts, after) {
      return h('fieldset', { 'class': 'mh-rules' }, [h('legend', { text: name })].concat(opts.map(function (o) {
        var r = h('input', { type: 'radio', name: key, value: o[0], checked: S[key] === o[0], onchange: function () { S[key] = o[0]; save(); if (after) after(); render(); } });
        return h('label', { 'class': 'mh-check' }, [r, ' ' + o[1]]);
      })));
    }
    var fileBox = h('input', { type: 'checkbox', checked: S.fileRule, onchange: function () { S.fileRule = fileBox.checked; save(); log('B', 'deploy', 'Photo-name rule is now ' + (S.fileRule ? 'ON (server renames photos to photo.<ext>)' : 'OFF') + '.', true, 'ok'); render(); } });
    root.appendChild(section('Security settings (Module 17)', 'Two independent fixes for the same bug. Either one alone stops it. Real apps use both.', [
      radios('Fix 1, on output: how listing cards escape text', 'escape', [['old', 'Old escaper: encodes & < > only (the original bug)'], ['hardened', 'Hardened escaper: also encodes " and \'']]),
      h('label', { 'class': 'mh-check' }, [fileBox, ' Fix 2, on input: the server renames every uploaded photo to photo.<ext>']),
      h('p', { 'class': 'mh-hint', text: 'Changing a fix only affects how listings are shown or saved from now on. Listings already saved keep the photo name they were saved with.' })
    ]));

    var mon = h('ul', { 'class': 'mh-rows' });
    db.incidents.slice(0, 6).forEach(function (x) {
      mon.appendChild(h('li', { 'class': x.kind === 'attack' ? 'is-bad' : 'is-good' }, [h('span', { text: fmtTime(x.ts) + ' · ' + x.text }), h('code', { 'data-incident-code': '', text: 'Code: ' + x.code })]));
    });
    root.appendChild(section('Security monitor', 'Watches the admin review page for markup the app didn\'t write.', [db.incidents.length ? mon : h('p', { text: 'Nothing to report yet.' })]));

    root.appendChild(section('Database rules (Module 16)', 'The rules guard Path A: what a browser may do to the database directly, without going through a function.', [
      radios('Write rules for every collection', 'writeRules', [['locked', 'Locked: nobody writes directly (only functions can)'], ['open', 'Open: any signed-in browser can write directly']]),
      h('p', { 'class': 'mh-hint' }, ['Try it in the DevTools Console: ', h('code', { text: 'mapleHollow.direct.read("listings")' }), ' then ', h('code', { text: 'mapleHollow.direct.write("listings", { title: "hi", status: "approved" })' }), '.'])
    ]));

    root.appendChild(section('Power outage feed (Module 2)', 'The Home page asks the utility\'s outage map for the map tile that covers Maple Hollow, then checks whether any outage shape covers the neighborhood. Three of these modes show the same quiet "No outages" message on Home. Use the Network tab to tell them apart.', [
      radios('Feed mode', 'outage', [['live', 'Normal'], ['storm', 'Storm drill'], ['mystery1', 'Mystery 1'], ['mystery2', 'Mystery 2']], function () { outageCache = null; })
    ]));

    var d = db.deploy;
    var deployBox = h('div', { 'class': 'mh-deploy' }, [
      h('p', null, [h('strong', { text: 'Frontend (GitHub Pages): ' }), 'v' + d.fe + ' live · ', h('strong', { text: 'Functions (Cloud Functions): ' }), h('span', { 'data-fn-version': '', text: 'v' + d.fn }), ' live']),
      h('div', { 'class': 'mh-pr' }, [
        h('p', null, [h('strong', { text: 'Pull request #7: Add a Garden Club page' }), ' · ', h('span', { 'class': 'mh-tag is-' + (d.pr === 'merged' ? 'alert' : 'transactional'), text: d.pr === 'merged' ? 'Merged' : 'Open' })]),
        h('ul', null, [
          h('li', null, [h('code', { text: 'js/pages.js' }), ' adds the Garden Club page to the menu (frontend)']),
          h('li', null, [h('code', { text: 'functions/index.js' }), ' adds "garden-club" to ALLOWED_PAGES in recordView (backend)']),
          h('li', null, [h('code', { text: 'admin/analytics.js' }), ' adds the "Garden Club" label to the analytics table (frontend)'])
        ])
      ]),
      h('p', { 'class': 'mh-rowbtns' }, [
        h('button', { 'class': 'mh-btn', type: 'button', disabled: !!(d.pr === 'merged' || d.busy), text: 'Merge pull request', onclick: function () {
          d.busy = 'pages'; save(); render();
          setTimeout(function () { d.pr = 'merged'; d.fe = 42; if (d.fePages.indexOf('garden-club') < 0) d.fePages.push('garden-club'); d.busy = ''; save(); log('B', 'deploy', 'GitHub Pages published frontend v42 (merge of PR #7). Functions were not touched.', true, 'ok'); toast('Merged. GitHub Pages published the frontend. Garden Club is in the menu.'); render(); }, 1500);
        } }),
        h('button', { 'class': 'mh-btn mh-btn-ghost', type: 'button', disabled: !!(d.pr !== 'merged' || d.fn >= 13 || d.busy), text: '$ firebase deploy --only functions', onclick: function () {
          d.busy = 'functions'; save(); render();
          setTimeout(function () { d.fn = 13; if (d.fnPages.indexOf('garden-club') < 0) d.fnPages.push('garden-club'); d.busy = ''; save(); log('B', 'deploy', 'Deployed functions v13 from main. recordView now allows "garden-club".', true, 'ok'); toast('Functions v13 deployed.'); render(); }, 2500);
        } }),
        h('button', { 'class': 'mh-btn mh-btn-ghost', type: 'button', disabled: !!d.busy, text: 'Start this scenario over', onclick: function () { db.deploy = seed().deploy; db.views['garden-club'] = 0; db.viewErrors = 0; save(); if (current === 'garden-club') current = 'hood'; render(); } })
      ]),
      d.busy ? h('p', { 'class': 'mh-hint', 'aria-live': 'polite', text: d.busy === 'pages' ? 'GitHub Pages is building and publishing…' : 'Deploying functions…' }) : null
    ]);
    root.appendChild(section('Deploys (Module 16)', 'Frontend and backend live in the same repo but ship through two separate pipelines. Merge the PR, visit Garden Club, and watch what the backend log says.', [deployBox]));

    var logList = h('ol', { 'class': 'mh-log' });
    db.log.slice(0, 25).forEach(function (x) {
      logList.appendChild(h('li', { 'class': x.ok ? '' : 'is-bad' }, [
        h('span', { 'class': 'mh-path is-' + x.path, text: x.path === 'A' ? 'Path A · direct' : 'Path B · function' }),
        h('strong', { text: x.op }), h('span', { 'class': 'mh-meta', text: new Date(x.t).toLocaleTimeString() }),
        h('p', { text: (x.code && x.code !== 'ok' ? x.code + ': ' : '') + x.detail })
      ]));
    });
    root.appendChild(section('Backend log', 'What the "server" did, newest first. The same lines also go to the DevTools Console.', [
      db.log.length ? logList : h('p', { text: 'Nothing yet.' }),
      h('button', { 'class': 'mh-btn mh-btn-sm mh-btn-ghost', type: 'button', text: 'Clear log', onclick: function () { db.log = []; save(); render(); } })
    ]));

    root.appendChild(section('How this app is built', null, [
      h('ul', { 'class': 'mh-arch' }, [
        h('li', null, [h('strong', { text: 'Frontend host: ' }), 'this page, served as static files. Anyone can read all of its code with View Source.']),
        h('li', null, [h('strong', { text: 'Functions (Path B): ' }), 'createListing, reviewListing, submitApplication, reviewApplication, setAlerts, recordView, importVendors. Here they are simulated in the page; in a real app they run on a server.']),
        h('li', null, [h('strong', { text: 'Database: ' }), 'users, listings, applications, vendors, mail. Here it lives in localStorage (DevTools → Application) under ' + DB_KEY + '.']),
        h('li', null, [h('strong', { text: 'Identity: ' }), 'a pretend session token in localStorage under ' + SESSION_KEY + '. Admin tokens are what an attacker wants.']),
        h('li', null, [h('strong', { text: 'Public data feeds: ' }), 'the county parcel file and the utility outage tiles, fetched over the network. Find them in the Network tab.'])
      ])
    ]));
  }

  // ---------- render ----------
  function render() {
    db = load();
    renderNav();
    var root = document.querySelector('[data-mh-view]');
    root.textContent = '';
    var v = current;
    if (v === 'garden-club' && db.deploy.fePages.indexOf('garden-club') < 0) v = current = 'home';
    ({ home: viewHome, marketplace: viewMarketplace, map: viewMap, 'garden-club': viewGarden, admin: viewAdmin, mail: viewMail, hood: viewHood }[v] || viewHome)(root);
  }

  function start() {
    var sel = document.querySelector('[data-mh-account]');
    sel.addEventListener('change', function () {
      if (sel.value) signIn(sel.value); else { unstore(USER_KEY); unstore(SESSION_KEY); }
      var u = me(); toast(u ? 'Signed in as ' + u.name + '.' : 'Signed out.');
      render();
    });
    document.querySelector('[data-mh-reset]').addEventListener('click', function () {
      if (!confirm('Reset Maple Hollow to how it started? This deletes your listings, imports and mail in this practice app.')) return;
      reset(); current = 'home'; importResult = null; mailIdx = null; outageCache = null; render(); toast('The app is back to how it started.');
    });
    if (!store(USER_KEY)) signIn('u-riley');
    var hash = location.hash.slice(1);
    go(views.some(function (v) { return v.id === hash; }) ? hash : 'home');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
