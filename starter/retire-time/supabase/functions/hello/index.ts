// retire-time starter kit · Module 8, Labs 1 and 2: the smallest useful Edge Function.
//
// Deploy:  supabase functions deploy hello --no-verify-jwt
// Call:    curl https://YOUR-PROJECT-REF.supabase.co/functions/v1/hello
//
// (--no-verify-jwt lets you call it without signing in. Without it, Supabase rejects any
// request that has no sign-in token, with a 401, before your code even runs.)

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-admin-secret',
};

Deno.serve((req: Request): Response => {
  // Browsers send an OPTIONS "preflight" before a cross-site request. Answer it, or the
  // real request never happens. curl doesn't do this, which is why curl works without CORS.
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  // Lab 2: read a secret set in Edge Functions → Secrets. Return facts ABOUT it, never the
  // value itself, so you can prove it was read without leaking it.
  const secret = Deno.env.get('MY_SECRET') ?? '';

  return new Response(JSON.stringify({
    message: 'Hello from Edge Functions!',
    time: new Date().toISOString(),
    secret_is_set: secret.length > 0,
    secret_length: secret.length,
  }), { headers: { ...cors, 'Content-Type': 'application/json' } });
});
