// Kwiknook: PayPal webhook (autopay ka paisa aane par plan badhata hai). Edge Function naam: paypal-webhook  |  Verify JWT: OFF (PayPal login nahi karta; hum PayPal se signature verify karwate hain)
// Secrets: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_WEBHOOK_ID, PAYPAL_MODE (sandbox ya live)
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });

async function handle(req, env, f) {
  if (req.method !== 'POST') return J({ error: 'POST chahiye' }, 405);
  const SB = env('SUPABASE_URL'), SRK = env('SUPABASE_SERVICE_ROLE_KEY'), CID = env('PAYPAL_CLIENT_ID'), CS = env('PAYPAL_CLIENT_SECRET'), WH = env('PAYPAL_WEBHOOK_ID');
  if (!SB || !SRK || !CID || !CS || !WH) return J({ error: 'setup adhura' }, 500);
  const base = (env('PAYPAL_MODE') || 'sandbox') === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
  const raw = await req.text();
  let ev; try { ev = JSON.parse(raw); } catch { return J({ error: 'bad json' }, 400); }
  const h = (k) => req.headers.get(k) || '';
  const tr = await f(base + '/v1/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + btoa(CID + ':' + CS) }, body: 'grant_type=client_credentials' });
  const tj = await tr.json().catch(() => ({})); if (!tr.ok || !tj.access_token) return J({ error: 'paypal login nahi hua' }, 500);
  const vr = await f(base + '/v1/notifications/verify-webhook-signature', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tj.access_token },
    body: JSON.stringify({ auth_algo: h('paypal-auth-algo'), cert_url: h('paypal-cert-url'), transmission_id: h('paypal-transmission-id'), transmission_sig: h('paypal-transmission-sig'), transmission_time: h('paypal-transmission-time'), webhook_id: WH, webhook_event: ev }) });
  const vj = await vr.json().catch(() => ({}));
  if (!vr.ok || vj.verification_status !== 'SUCCESS') return J({ error: 'signature galat' }, 400);   // asli PayPal nahi

  const rpc = (fn, args) => f(SB + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  const type = ev.event_type, res = ev.resource || {};
  if (type === 'PAYMENT.SALE.COMPLETED') {
    const sub = res.billing_agreement_id, total = res.amount && res.amount.total, cur = res.amount && res.amount.currency;
    if (!sub || !res.id || !total || !cur || res.state !== 'completed') return J({ ok: true, ignored: 'incomplete' });
    const minor = Math.round(parseFloat(total) * 100);
    const r = await rpc('plan_credit_sub', { p_sub: sub, p_payment: 'pp_' + res.id, p_amount: minor, p_currency: cur });
    if (!r.ok) return J({ error: 'credit nahi hua' }, 500);
    return J({ ok: true, result: await r.json() });
  }
  const map = { 'BILLING.SUBSCRIPTION.ACTIVATED': 'active', 'BILLING.SUBSCRIPTION.CANCELLED': 'cancelled', 'BILLING.SUBSCRIPTION.EXPIRED': 'cancelled', 'BILLING.SUBSCRIPTION.SUSPENDED': 'halted', 'BILLING.SUBSCRIPTION.PAYMENT.FAILED': null };
  if (map[type]) { const r = await rpc('plan_sub_status', { p_sub: res.id, p_status: map[type] }); if (!r.ok) return J({ error: 'status nahi badla' }, 500); }
  return J({ ok: true, event: type });
}
Deno.serve((r) => handle(r, (k) => Deno.env.get(k), fetch));
