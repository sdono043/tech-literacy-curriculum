// retire-time starter kit · the price-alerts Edge Function (Modules 8, 10 and 11).
//
// One function, two kinds of callers:
//   • People, from the browser, signed in → actions: subscribe, unsubscribe,
//     get_alerts, set_alert, delete_alert. They prove who they are with their sign-in token.
//   • The pg_cron scheduler → action: check_prices. It has no user, so it proves itself with
//     a shared secret in the x-cron-secret header.
//
// Deploy:  supabase functions deploy price-alerts --no-verify-jwt
// (We check sign-in tokens ourselves below, because the scheduler doesn't have one.)
//
// Secrets to set (Edge Functions → Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY,
// VAPID_SUBJECT (e.g. mailto:you@example.com) and CRON_SECRET.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.
//
// PRICES ARE SIMULATED so the kit works with no market-data account. See getPrice() below.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.45.4';
import webpush from 'npm:web-push@3.6.7';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-cron-secret',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const TICKER = /^[A-Z.]{1,6}$/;

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST with a JSON body like {"action": "get_alerts"}' }, 405);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: 'The body must be JSON.' }, 400); }
  const action = String(body.action ?? '');

  // The service-role client SKIPS Row Level Security (Module 16: rules don't apply to
  // trusted server code). So every query below must filter by the caller's own user id.
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  // ---- Caller type 2: the scheduler ----
  if (action === 'check_prices') {
    const expected = Deno.env.get('CRON_SECRET');
    if (!expected || req.headers.get('x-cron-secret') !== expected) return json({ error: 'Unauthorized' }, 401);
    return json(await checkPrices(db));
  }

  // ---- Caller type 1: a signed-in person ----
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data } = token ? await db.auth.getUser(token) : { data: { user: null } };
  const user = data.user;
  if (!user) return json({ error: 'Unauthorized: sign in first.' }, 401);

  switch (action) {
    case 'subscribe': {
      const sub = body.subscription as { endpoint?: unknown; keys?: unknown } | undefined;
      if (!sub || typeof sub.endpoint !== 'string' || !sub.endpoint.startsWith('https://') || !sub.keys) {
        return json({ error: 'Send the subscription object from PushManager.subscribe().' }, 400);
      }
      // One row per device: replace any existing row for this endpoint (Module 10, Lab 3).
      await db.from('push_subscriptions').delete().eq('subscription->>endpoint', sub.endpoint);
      const { error } = await db.from('push_subscriptions').insert({ user_id: user.id, subscription: sub });
      return error ? json({ error: error.message }, 500) : json({ ok: true });
    }
    case 'unsubscribe': {
      const endpoint = String(body.endpoint ?? '');
      const { error } = await db.from('push_subscriptions').delete()
        .eq('user_id', user.id).eq('subscription->>endpoint', endpoint);
      return error ? json({ error: error.message }, 500) : json({ ok: true });
    }
    case 'get_alerts': {
      const { data: alerts, error } = await db.from('price_alerts').select('*')
        .eq('user_id', user.id).order('created_at', { ascending: false });
      return error ? json({ error: error.message }, 500) : json({ alerts });
    }
    case 'set_alert': {
      const ticker = String(body.ticker ?? '').trim().toUpperCase();
      const direction = String(body.direction ?? '');
      const target = Number(body.target_price);
      if (!TICKER.test(ticker)) return json({ error: 'Ticker must be 1–6 letters, like AAPL.' }, 400);
      if (direction !== 'above' && direction !== 'below') return json({ error: 'Direction must be "above" or "below".' }, 400);
      if (!(target > 0) || target > 1_000_000) return json({ error: 'Target price must be a positive number.' }, 400);
      const { data: alert, error } = await db.from('price_alerts')
        .insert({ user_id: user.id, ticker, direction, target_price: target }).select().single();
      return error ? json({ error: error.message }, 500) : json({ alert });
    }
    case 'delete_alert': {
      const { error } = await db.from('price_alerts').delete()
        .eq('id', String(body.id ?? '')).eq('user_id', user.id);   // the user_id check stops deleting other people's alerts
      return error ? json({ error: error.message }, 500) : json({ ok: true });
    }
    default:
      return json({ error: `Unknown action "${action}".` }, 400);
  }
});

// SIMULATED prices: a base price per ticker that drifts a few percent through the day, and
// stays the same within each 15-minute window. Swap this for a real market-data API
// (you'll need its API key as a secret) when you want real numbers.
const BASE: Record<string, number> = { AAPL: 195, VTI: 265, BND: 72, SPY: 560, QQQ: 470, GLD: 230, MSFT: 420, TSLA: 240 };
function getPrice(ticker: string): number {
  const base = BASE[ticker] ?? 100;
  const slot = Math.floor(Date.now() / (15 * 60 * 1000));
  let seed = slot;
  for (const ch of ticker) seed = (seed * 31 + ch.charCodeAt(0)) % 100003;
  const drift = Math.sin(seed) * 0.06;                     // within ±6%
  return Math.round(base * (1 + drift) * 100) / 100;
}

type Alert = { id: string; user_id: string; ticker: string; direction: 'above' | 'below'; target_price: number; last_triggered_at: string | null };

async function checkPrices(db: SupabaseClient) {
  const pub = Deno.env.get('VAPID_PUBLIC_KEY'), priv = Deno.env.get('VAPID_PRIVATE_KEY');
  const canPush = Boolean(pub && priv);
  if (canPush) webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? 'mailto:you@example.com', pub!, priv!);

  const { data: alerts, error } = await db.from('price_alerts').select('*').eq('active', true);
  if (error) return { error: error.message };

  const prices: Record<string, number> = {};
  const dayAgo = Date.now() - 24 * 3600 * 1000;
  let triggered = 0, sent = 0, removed = 0;

  for (const a of (alerts ?? []) as Alert[]) {
    const price = prices[a.ticker] ??= getPrice(a.ticker);
    const hit = a.direction === 'above' ? price >= a.target_price : price <= a.target_price;
    if (!hit || (a.last_triggered_at && Date.parse(a.last_triggered_at) > dayAgo)) continue;   // at most once a day
    triggered++;
    await db.from('price_alerts').update({ last_triggered_at: new Date().toISOString() }).eq('id', a.id);
    if (!canPush) continue;

    const { data: subs } = await db.from('push_subscriptions').select('id, subscription').eq('user_id', a.user_id);
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification(s.subscription, JSON.stringify({
          title: 'Price alert',
          body: `${a.ticker} is ${a.direction} $${a.target_price} (now $${price.toFixed(2)})`,
          ticker: a.ticker,
          url: './',
        }));
        sent++;
      } catch (e) {
        // 404/410 = this browser unsubscribed or the subscription expired. Delete it (Module 10).
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) { await db.from('push_subscriptions').delete().eq('id', s.id); removed++; }
      }
    }
  }
  return { checked: alerts?.length ?? 0, prices, triggered, sent, removed, push_configured: canPush, prices_are_simulated: true };
}
