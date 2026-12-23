// Kwiknook: Razorpay order banata hai (dukaandar login hona chahiye). Edge Function naam: pay-handler  |  Verify JWT: OFF (hum khud token check karte hain)
// Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET   (price/currency Supabase ki nova_plan_prices table se aata hai)
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function handle(req, env, f) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return J({ error: 'POST chahiye' }, 405);
  const SB = env('SUPABASE_URL'), SRK = env('SUPABASE_SERVICE_ROLE_KEY'), KID = env('RAZORPAY_KEY_ID'), KSEC = env('RAZORPAY_KEY_SECRET');
  if (!SB || !SRK) return J({ error: 'server setup adhura' }, 500);
  if (!KID || !KSEC) return J({ error: 'not_configured' }, 503);
  const auth = req.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/i.test(auth)) return J({ error: 'login zaroori hai' }, 401);
  const ur = await f(SB + '/auth/v1/user', { headers: { Authorization: auth, apikey: SRK } });
  if (!ur.ok) return J({ error: 'login zaroori hai' }, 401);
  const user = await ur.json();
  if (!user || !user.id) return J({ error: 'login zaroori hai' }, 401);

  const sh = { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json' };
  // spam roko: ek ghante me 5 se zyada adhure order nahi
  const since = new Date(Date.now() - 3600e3).toISOString();
  const cr = await f(SB + '/rest/v1/nova_plan_orders?select=rz_order_id&owner_id=eq.' + user.id + '&status=eq.created&created_at=gte.' + encodeURIComponent(since), { headers: sh });
  if (cr.ok) { const rows = await cr.json(); if (Array.isArray(rows) && rows.length >= 5) return J({ error: 'Bahut koshish ho gayi. Thodi der baad try karo.' }, 429); }

  // currency: grahak ki chuni hui (agar chalu hai), warna INR. Price hamesha server ki table se.
  let want = 'INR';
  try { const b = await req.json(); if (b && typeof b.currency === 'string' && /^[A-Za-z]{3}$/.test(b.currency)) want = b.currency.toUpperCase(); } catch (_) {}
  const pr = await f(SB + '/rest/v1/nova_plan_prices?select=currency,amount_minor&active=eq.true&currency=eq.' + want, { headers: sh });
  const prs = pr.ok ? await pr.json() : [];
  if (!Array.isArray(prs) || !prs.length) return J({ error: 'Ye currency abhi chalu nahi hai' }, 400);
  const paise = prs[0].amount_minor, cur = prs[0].currency;
  const receipt = 'kw_' + crypto.randomUUID().replace(/-/g, '').slice(0, 30);
  const rr = await f('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(KID + ':' + KSEC) },
    body: JSON.stringify({ amount: paise, currency: cur, receipt, notes: { owner_id: user.id, purpose: 'kwiknook_plan_30d' } }),
  });
  const ro = await rr.json().catch(() => ({}));
  if (!rr.ok || !ro.id) return J({ error: 'Razorpay se order nahi bana', detail: (ro.error && ro.error.description) || rr.status }, 502);
  const ins = await f(SB + '/rest/v1/nova_plan_orders', { method: 'POST', headers: { ...sh, Prefer: 'return=minimal' }, body: JSON.stringify({ rz_order_id: ro.id, owner_id: user.id, amount_paise: paise, currency: cur }) });
  if (!ins.ok) return J({ error: 'order save nahi hua' }, 500);
  return J({ key_id: KID, order_id: ro.id, amount: paise, currency: cur, email: user.email || '' });
}
Deno.serve((r) => handle(r, (k) => Deno.env.get(k), fetch));
