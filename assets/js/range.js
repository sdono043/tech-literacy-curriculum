/* DevTools Practice Range: targets for the "Go find it" checks in the modules.
 * Every value here is planted on purpose and is not secret. */
(function () {
  var base = window.VT_RANGE_BASE || '/assets/labs/';

  // Station 1: the briefing arrives as JSON; the page never shows it.
  var briefBtn = document.querySelector('[data-range-briefing]');
  var briefOut = document.querySelector('[data-range-briefing-out]');
  if (briefBtn) briefBtn.addEventListener('click', function () {
    briefOut.textContent = 'Requesting…';
    fetch(base + 'briefing.json?unit=recon&dates=20261111', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function () { briefOut.textContent = 'Briefing received. The details are in the response, not on this page — go look in the Network tab.'; })
      .catch(function () { briefOut.textContent = 'The request failed. Check your connection and try again.'; });
  });

  // Station 3: a key sent from the browser — the mistake Module 2's audit looks for.
  var planBtn = document.querySelector('[data-range-plan]');
  var planOut = document.querySelector('[data-range-plan-out]');
  if (planBtn) planBtn.addEventListener('click', function () {
    planOut.textContent = 'Generating…';
    fetch(base + 'plan.json', { cache: 'no-store', headers: { 'x-api-key': 'range-demo-key-NOT-A-REAL-KEY' } })
      .then(function (r) { return r.json(); })
      .then(function (d) { planOut.textContent = 'Plan ready: ' + d.plan.join('; ') + '. Now check what this request sent.'; })
      .catch(function () { planOut.textContent = 'The request failed. Check your connection and try again.'; });
  });

  // Station 6: the buggy "show" button, and a codeword that only appears once the panel is really visible.
  var panel = document.getElementById('range-panel');
  var word = document.querySelector('[data-range-codeword]');
  var showBtn = document.querySelector('[data-range-show]');
  if (showBtn) showBtn.addEventListener('click', function () { panel.style.display = ''; });
  if (panel && word) {
    var check = function () {
      if (getComputedStyle(panel).display !== 'none' && !word.textContent) word.textContent = 'EDISNORI'.split('').reverse().join('');
    };
    setInterval(check, 400);
  }

  // Station 7: a pretend Supabase-style session in Local Storage.
  try {
    localStorage.setItem('sb-range-auth-token', JSON.stringify({
      access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3ZjNjOWUyMS01YjRhLTRkOGUtOWMxZi0yYTZiOGQwZTRmMTMiLCJlbWFpbCI6InJlY3J1aXRAdmV0LXRlY2gub3JnIiwicm9sZSI6ImF1dGhlbnRpY2F0ZWQiLCJpYXQiOjE3NjUxNTIwMDAsImV4cCI6MTg5MzQ1NjAwMH0.cHJhY3RpY2UtcmFuZ2Utc2lnbmF0dXJlLW5vdC1yZWFs',
      token_type: 'bearer',
      expires_at: 1893456000,
      note: 'Practice token from vet-tech.org. Not real.'
    }));
  } catch (e) { /* storage blocked: the station explains where to look anyway */ }

  // Station 8: attribute-injection sandbox. DOMParser builds an inert document,
  // so nothing typed here can run or load anything.
  var input = document.getElementById('range-xss-in');
  var esc = document.querySelector('[data-range-escape]');
  var out = document.querySelector('[data-range-xss-out]');
  var verdict = document.querySelector('[data-range-xss-verdict]');
  function escapeAll(s) { return s.replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function render() {
    var v = input.value;
    var placed = esc.checked ? escapeAll(v) : v;
    var doc = new DOMParser().parseFromString('<div class="card" data-callsign="' + placed + '">Callsign card</div>', 'text/html');
    out.textContent = doc.body.innerHTML;
    var els = doc.body.querySelectorAll('*');
    var card = doc.body.firstElementChild;
    var extraAttrs = card ? Array.prototype.filter.call(card.attributes, function (a) { return a.name !== 'class' && a.name !== 'data-callsign'; }) : [];
    var broke = els.length > 1 || extraAttrs.length > 0 || !card || card.getAttribute('data-callsign') !== v && !esc.checked;
    verdict.className = 'range-out';
    if (!v) { verdict.textContent = ''; return; }
    if (broke && !esc.checked) {
      verdict.classList.add('is-bad');
      verdict.textContent = 'You broke out of the attribute — your text became markup. On a real site that markup could run script in someone else\'s browser. Codeword: ' + 'RETEMIREP'.split('').reverse().join('') + '. Now tick "Escape quotes" and watch it become harmless.';
    } else if (esc.checked) {
      verdict.classList.add('is-good');
      verdict.textContent = 'Escaped: every quote and angle bracket became an entity like &quot;, so your text stays inside the attribute as plain data.';
    } else {
      verdict.textContent = 'Still safely inside the attribute. Hint: what character ends an attribute value?';
    }
  }
  if (input) { input.addEventListener('input', render); esc.addEventListener('change', render); render(); }
})();
