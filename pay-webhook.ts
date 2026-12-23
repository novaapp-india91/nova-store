// Kwiknook: Razorpay webhook. Payment pakki hone par plan badhata hai. Edge Function naam: pay-webhook  |  Verify JWT: OFF (Razorpay login nahi karta; hum signature check karte hain)
// Secrets: RAZORPAY_WEBHOOK_SECRET
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
function same(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

async function handle(req, env, f) {
  if (req.method !== 'POST') return J({ error: 'POST chahiye' }, 405);
  const secret = env('RAZORPAY_WEBHOOK_SECRET'), SB = env('SUPABASE_URL'), SRK = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!secret || !SB || !SRK) return J({ error: 'setup adhura' }, 500);
  const raw = await req.text();
  const sig = req.headers.get('x-razorpay-signature') || '';
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw)));
  if (!sig || !same(mac, sig)) return J({ error: 'signature galat' }, 400);   // asli Razorpay nahi

  let ev; try { ev = JSON.parse(raw); } catch { return J({ error: 'bad json' }, 400); }
  const type = ev.event;
  const rpc = (fn, args) => f(SB + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  // ---- autopay (subscription) events ----
  if (type && type.startsWith('subscription.')) {
    const sub = ev.payload && ev.payload.subscription && ev.payload.subscription.entity;
    const sid = sub && sub.id;
    if (!sid) return J({ ok: true, ignored: 'no subscription' });
    if (type === 'subscription.charged') {
      const p = ev.payload.payment && ev.payload.payment.entity;
      if (!p || p.status !== 'captured' || !p.id || !p.amount || !p.currency) return J({ ok: true, ignored: 'incomplete' });
      const r = await rpc('plan_credit_sub', { p_sub: sid, p_payment: p.id, p_amount: p.amount, p_currency: p.currency });
      if (!r.ok) return J({ error: 'credit nahi hua' }, 500);
      return J({ ok: true, result: await r.json() });
    }
    const map = { 'subscription.activated': 'active', 'subscription.cancelled': 'cancelled', 'subscription.completed': 'cancelled', 'subscription.halted': 'halted' };
    if (map[type]) { const r = await rpc('plan_sub_status', { p_sub: sid, p_status: map[type] }); if (!r.ok) return J({ error: 'status nahi badla' }, 500); }
    return J({ ok: true, event: type });
  }
  if (type !== 'payment.captured' && type !== 'order.paid') return J({ ok: true, ignored: type });
  const pay = ev.payload && ev.payload.payment && ev.payload.payment.entity;
  const ord = ev.payload && ev.payload.order && ev.payload.order.entity;
  const orderId = (pay && pay.order_id) || (ord && ord.id);
  const payId = pay && pay.id;
  const paise = (pay && pay.amount) || (ord && ord.amount_paid);
  const cur = (pay && pay.currency) || (ord && ord.currency);
  const ok = pay ? pay.status === 'captured' : (ord && ord.status === 'paid');
  if (!orderId || !payId || !paise || !cur || !ok) return J({ ok: true, ignored: 'incomplete' });
  const r = await f(SB + '/rest/v1/rpc/plan_credit', {
    method: 'POST',
    headers: { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_order: orderId, p_payment: payId, p_amount: paise, p_currency: cur }),
  });
  if (!r.ok) return J({ error: 'credit nahi hua' }, 500);   // 500 par Razorpay dobara bhejta hai
  return J({ ok: true, result: await r.json() });
}
Deno.serve((r) => handle(r, (k) => Deno.env.get(k), fetch));
