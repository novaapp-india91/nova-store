// Kwiknook: payment banata hai (dukaandar login hona chahiye). Edge Function naam: pay-handler  |  Verify JWT: OFF (hum khud token check karte hain)
// Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET  | PayPal ke liye: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_MODE (sandbox ya live; na likho to sandbox)
// Optional: SITE_URL (default GitHub Pages wala link). Price/currency Supabase ki nova_plan_prices table se aata hai.
// body.action: 'order' (ek baar ka payment, default) | 'subscribe' (autopay; provider: 'razorpay' ya 'paypal') | 'cancel' (autopay band)
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function handle(req, env, f) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return J({ error: 'POST chahiye' }, 405);
  const SB = env('SUPABASE_URL'), SRK = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!SB || !SRK) return J({ error: 'server setup adhura' }, 500);
  const auth = req.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/i.test(auth)) return J({ error: 'login zaroori hai' }, 401);
  const ur = await f(SB + '/auth/v1/user', { headers: { Authorization: auth, apikey: SRK } });
  if (!ur.ok) return J({ error: 'login zaroori hai' }, 401);
  const user = await ur.json();
  if (!user || !user.id) return J({ error: 'login zaroori hai' }, 401);

  let body = {}; try { body = await req.json(); } catch (_) {}
  const action = ['order', 'subscribe', 'cancel'].includes(body.action) ? body.action : 'order';
  const sh = { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json' };
  const rest = (p, o = {}) => f(SB + '/rest/v1/' + p, { ...o, headers: { ...sh, ...(o.headers || {}) } });
  const site = (env('SITE_URL') || 'https://novaapp-india91.github.io/nova-store/').replace(/\/?$/, '/');

  // ---- provider helpers ----
  const KID = env('RAZORPAY_KEY_ID'), KSEC = env('RAZORPAY_KEY_SECRET');
  const rzH = () => ({ 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(KID + ':' + KSEC) });
  const ppBase = (env('PAYPAL_MODE') || 'sandbox') === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
  async function ppToken() {
    const r = await f(ppBase + '/v1/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + btoa(env('PAYPAL_CLIENT_ID') + ':' + env('PAYPAL_CLIENT_SECRET')) }, body: 'grant_type=client_credentials' });
    const j = await r.json().catch(() => ({})); return r.ok ? j.access_token : null;
  }
  async function cfgGet(k) { const r = await rest('nova_config?select=v&k=eq.' + encodeURIComponent(k)); const a = r.ok ? await r.json() : []; return a[0] ? a[0].v : null; }
  async function cfgSet(k, v) { await rest('nova_config', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ k, v }) }); }
  async function priceFor(want) {
    const pr = await rest('nova_plan_prices?select=currency,amount_minor&active=eq.true&currency=eq.' + want);
    const a = pr.ok ? await pr.json() : []; return Array.isArray(a) && a.length ? a[0] : null;
  }
  async function planEnds() { // abhi ka plan kab tak (unix seconds), future me ho to autopay tab se shuru
    const r = await rest('nova_plans?select=paid_till&owner_id=eq.' + user.id); const a = r.ok ? await r.json() : [];
    if (!a[0]) return 0; const t = Date.parse(a[0].paid_till + 'T00:00:00+05:30'); return isFinite(t) ? Math.floor(t / 1000) : 0;
  }

  // ================= CANCEL =================
  if (action === 'cancel') {
    const r = await rest('nova_plan_subs?select=sub_id,provider&owner_id=eq.' + user.id + '&status=in.(created,active)&order=created_at.desc&limit=1');
    const a = r.ok ? await r.json() : [];
    if (!a[0]) return J({ ok: true, note: 'koi autopay nahi hai' });
    const { sub_id, provider } = a[0];
    if (provider === 'razorpay') {
      if (!KID || !KSEC) return J({ error: 'not_configured' }, 503);
      const c = await f('https://api.razorpay.com/v1/subscriptions/' + sub_id + '/cancel', { method: 'POST', headers: rzH(), body: JSON.stringify({ cancel_at_cycle_end: 0 }) });
      if (!c.ok) { const e = await c.json().catch(() => ({})); if (!/already|cancel/i.test((e.error && e.error.description) || '')) return J({ error: 'Razorpay se band nahi hua' }, 502); }
    } else {
      const tok = await ppToken(); if (!tok) return J({ error: 'not_configured' }, 503);
      const c = await f(ppBase + '/v1/billing/subscriptions/' + sub_id + '/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ reason: 'Customer ne band kiya' }) });
      if (!c.ok && c.status !== 422) return J({ error: 'PayPal se band nahi hua' }, 502);
    }
    await f(SB + '/rest/v1/rpc/plan_sub_status', { method: 'POST', headers: sh, body: JSON.stringify({ p_sub: sub_id, p_status: 'cancelled' }) });
    return J({ ok: true });
  }

  // currency server ki table se
  let want = 'INR';
  if (typeof body.currency === 'string' && /^[A-Za-z]{3}$/.test(body.currency)) want = body.currency.toUpperCase();
  const price = await priceFor(want);
  if (!price) return J({ error: 'Ye currency abhi chalu nahi hai' }, 400);
  const paise = price.amount_minor, cur = price.currency;

  // spam roko
  const since = new Date(Date.now() - 3600e3).toISOString();
  const cr = await rest('nova_plan_orders?select=rz_order_id&owner_id=eq.' + user.id + '&status=eq.created&created_at=gte.' + encodeURIComponent(since));
  if (cr.ok) { const rows = await cr.json(); if (Array.isArray(rows) && rows.length >= 5) return J({ error: 'Bahut koshish ho gayi. Thodi der baad try karo.' }, 429); }

  // ================= SUBSCRIBE =================
  if (action === 'subscribe') {
    const provider = body.provider === 'paypal' ? 'paypal' : 'razorpay';
    const ex = await rest('nova_plan_subs?select=sub_id,status&owner_id=eq.' + user.id + '&status=in.(created,active)&order=created_at.desc&limit=1');
    const exr = ex.ok ? await ex.json() : [];
    if (exr[0] && exr[0].status === 'active') return J({ error: 'Autopay pehle se chalu hai' }, 409);
    const startAt = await planEnds(), now = Math.floor(Date.now() / 1000);
    const future = startAt > now + 2 * 86400 && startAt < now + 365 * 86400;
    if (provider === 'razorpay') {
      if (!KID || !KSEC) return J({ error: 'not_configured' }, 503);
      const key = 'rzp_plan_' + cur + '_' + paise;
      let planId = await cfgGet(key);
      if (!planId) {
        const pr = await f('https://api.razorpay.com/v1/plans', { method: 'POST', headers: rzH(), body: JSON.stringify({ period: 'monthly', interval: 1, item: { name: 'Kwiknook Plan (mahina)', amount: paise, currency: cur } }) });
        const pj = await pr.json().catch(() => ({}));
        if (!pr.ok || !pj.id) return J({ error: 'Razorpay plan nahi bana', detail: (pj.error && pj.error.description) || pr.status }, 502);
        planId = pj.id; await cfgSet(key, planId);
      }
      const sb = { plan_id: planId, total_count: 120, customer_notify: 1, notes: { owner_id: user.id } };
      if (future) sb.start_at = startAt;
      const sr = await f('https://api.razorpay.com/v1/subscriptions', { method: 'POST', headers: rzH(), body: JSON.stringify(sb) });
      const so = await sr.json().catch(() => ({}));
      if (!sr.ok || !so.id) return J({ error: 'Razorpay se autopay nahi bana', detail: (so.error && so.error.description) || sr.status }, 502);
      const ins = await rest('nova_plan_subs', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ sub_id: so.id, owner_id: user.id, provider, currency: cur, amount_minor: paise }) });
      if (!ins.ok) return J({ error: 'save nahi hua' }, 500);
      return J({ provider, key_id: KID, subscription_id: so.id, email: user.email || '', starts_later: future });
    }
    // PayPal
    if (!env('PAYPAL_CLIENT_ID') || !env('PAYPAL_CLIENT_SECRET')) return J({ error: 'not_configured' }, 503);
    if (cur === 'INR') return J({ error: 'PayPal se INR nahi hota. India ke liye Razorpay use karo.' }, 400);
    const tok = await ppToken(); if (!tok) return J({ error: 'PayPal login nahi hua (keys check karo)' }, 502);
    const ph = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok };
    let prod = await cfgGet('pp_product');
    if (!prod) {
      const r = await f(ppBase + '/v1/catalogs/products', { method: 'POST', headers: ph, body: JSON.stringify({ name: 'Kwiknook Plan', type: 'SERVICE', category: 'SOFTWARE' }) });
      const j = await r.json().catch(() => ({})); if (!r.ok || !j.id) return J({ error: 'PayPal product nahi bana' }, 502);
      prod = j.id; await cfgSet('pp_product', prod);
    }
    const pkey = 'pp_plan_' + cur + '_' + paise + '_' + (env('PAYPAL_MODE') || 'sandbox');
    let plan = await cfgGet(pkey);
    if (!plan) {
      const val = (paise / 100).toFixed(2);
      const r = await f(ppBase + '/v1/billing/plans', { method: 'POST', headers: ph, body: JSON.stringify({ product_id: prod, name: 'Kwiknook Plan (mahina)', status: 'ACTIVE',
        billing_cycles: [{ frequency: { interval_unit: 'MONTH', interval_count: 1 }, tenure_type: 'REGULAR', sequence: 1, total_cycles: 0, pricing_scheme: { fixed_price: { value: val, currency_code: cur } } }],
        payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 2 } }) });
      const j = await r.json().catch(() => ({})); if (!r.ok || !j.id) return J({ error: 'PayPal plan nahi bana', detail: j.message || r.status }, 502);
      plan = j.id; await cfgSet(pkey, plan);
    }
    const sbody = { plan_id: plan, custom_id: user.id, application_context: { brand_name: 'Kwiknook', user_action: 'SUBSCRIBE_NOW', return_url: site + 'nova.html?pp=ok', cancel_url: site + 'nova.html?pp=cancel' } };
    if (future) sbody.start_time = new Date(startAt * 1000).toISOString();
    const r = await f(ppBase + '/v1/billing/subscriptions', { method: 'POST', headers: ph, body: JSON.stringify(sbody) });
    const j = await r.json().catch(() => ({}));
    const link = Array.isArray(j.links) ? (j.links.find((l) => l.rel === 'approve') || {}).href : null;
    if (!r.ok || !j.id || !link) return J({ error: 'PayPal autopay nahi bana', detail: j.message || r.status }, 502);
    const ins = await rest('nova_plan_subs', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ sub_id: j.id, owner_id: user.id, provider: 'paypal', currency: cur, amount_minor: paise }) });
    if (!ins.ok) return J({ error: 'save nahi hua' }, 500);
    return J({ provider: 'paypal', approve_url: link, subscription_id: j.id });
  }

  // ================= ORDER (ek baar ka, Razorpay) =================
  if (!KID || !KSEC) return J({ error: 'not_configured' }, 503);
  const receipt = 'kw_' + crypto.randomUUID().replace(/-/g, '').slice(0, 30);
  const rr = await f('https://api.razorpay.com/v1/orders', { method: 'POST', headers: rzH(), body: JSON.stringify({ amount: paise, currency: cur, receipt, notes: { owner_id: user.id, purpose: 'kwiknook_plan_30d' } }) });
  const ro = await rr.json().catch(() => ({}));
  if (!rr.ok || !ro.id) return J({ error: 'Razorpay se order nahi bana', detail: (ro.error && ro.error.description) || rr.status }, 502);
  const ins = await rest('nova_plan_orders', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ rz_order_id: ro.id, owner_id: user.id, amount_paise: paise, currency: cur }) });
  if (!ins.ok) return J({ error: 'order save nahi hua' }, 500);
  return J({ key_id: KID, order_id: ro.id, amount: paise, currency: cur, email: user.email || '' });
}
Deno.serve((r) => handle(r, (k) => Deno.env.get(k), fetch));
