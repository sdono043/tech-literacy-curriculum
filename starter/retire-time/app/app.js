// retire-time starter kit · shared code for every page.
// Exposes window.sb (the Supabase client) so you can try things in the DevTools Console (Module 7).
(function () {
  'use strict';
  var C = window.RT_CONFIG || {};
  var hasKeys = Boolean(C.supabaseUrl && C.supabaseAnonKey);
  // The Supabase library comes from a CDN; an ad blocker or a lost connection can stop it loading.
  var RT = window.RT = { config: C, libMissing: hasKeys && !window.supabase, configured: hasKeys && Boolean(window.supabase) };

  if (RT.configured) {
    window.sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);
  }

  // Module 4, Lab 3: show with a real display value. style.display = '' would fall back to
  // the stylesheet, and if the stylesheet says display:none the element stays hidden.
  RT.show = function (el, how) { el.style.display = how || 'block'; };
  RT.hide = function (el) { el.style.display = 'none'; };

  // Module 17: user data goes in with textContent, never innerHTML.
  RT.text = function (el, s) { el.textContent = s == null ? '' : String(s); return el; };
  RT.el = function (tag, text, cls) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = String(text); return n; };
  RT.money = function (n) { return Number(n).toLocaleString(undefined, { style: 'currency', currency: 'USD' }); };

  // Call the price-alerts Edge Function as the signed-in user (Modules 8 and 10).
  RT.fn = async function (action, payload) {
    var s = (await window.sb.auth.getSession()).data.session;
    if (!s) throw new Error('Sign in first.');
    var r = await fetch(C.supabaseUrl + '/functions/v1/price-alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token, apikey: C.supabaseAnonKey },
      body: JSON.stringify(Object.assign({ action: action }, payload || {}))
    });
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(j.error || ('The function answered ' + r.status));
    return j;
  };

  // Sign in with an emailed link (works with no extra setup), or with Google (Module 7;
  // needs Google turned on under Authentication → Providers).
  RT.wireSignIn = function (form, googleBtn, out) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var email = form.querySelector('input[type=email]').value.trim();
      RT.text(out, 'Sending…');
      var res = await window.sb.auth.signInWithOtp({ email: email, options: { emailRedirectTo: location.href.split('#')[0] } });
      RT.text(out, res.error ? res.error.message : 'Check your email for a sign-in link.');
      out.className = res.error ? 'error' : 'ok';
    });
    googleBtn.addEventListener('click', async function () {
      var res = await window.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href.split('#')[0] } });
      if (res.error) { RT.text(out, res.error.message); out.className = 'error'; }
    });
  };

  // Not set up yet? Say so plainly instead of failing with a blank page.
  RT.setupNotice = function (where) {
    var n = RT.el('div', null, 'card notice');
    if (RT.libMissing) {
      n.appendChild(RT.el('h2', 'The Supabase library didn\u2019t load'));
      n.appendChild(RT.el('p', 'This page loads it from cdn.jsdelivr.net. Check your internet connection, or turn off an ad or script blocker for this site, then reload.'));
    } else {
      n.appendChild(RT.el('h2', 'Almost there: connect your Supabase project'));
      n.appendChild(RT.el('p', 'Open config.js and fill in your project URL and anon key. Find them in Supabase under Project Settings → API. Then reload this page.'));
    }
    where.prepend(n);
  };

  // Module 9: register the service worker so the app can be installed and get push.
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* fine on file:// */ }); });
  }
})();
