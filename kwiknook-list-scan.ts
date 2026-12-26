// Kwiknook parchi scan. Function ka naam: kwiknook-list-scan  (Verify JWT: OFF - login khud check hota hai)
// Bhejo: { image: "<base64 jpeg>", mime?: "image/jpeg" }  ->  wapas: { items: [{name, alt, qty}] }
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const KEY = Deno.env.get('GEMINI_API_KEY') || Deno.env.get('GOOGLE_API_KEY') || Deno.env.get('GEMINI_KEY') || '';
const MODELS = [Deno.env.get('GEMINI_MODEL'), 'gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-lite-latest'].filter(Boolean) as string[];
const SB = Deno.env.get('SUPABASE_URL') || '';
const ANON = Deno.env.get('SUPABASE_ANON_KEY') || '';
const SRV = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const MAX_PER_DAY = 30;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const PROMPT =
  'This photo contains a handwritten or printed shopping list (Hindi, English or Hinglish). ' +
  'Make each product a separate item. Extract only the list of products and nothing else. ' +
  'For each item give: "name" = the product name in English letters as people say it in a shop (for example "atta", "sugar", "maggi"), ' +
  '"alt" = its other common name or English name (for example "wheat flour", "chini"), "qty" = quantity as a number (1 if not written). ' +
  'Keep brand names in the name. At most 40 items. If the photo has no shopping list, return an empty array. ' +
  'Return only a JSON array: [{"name":"..","alt":"..","qty":1}]';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Send a POST request' }, 405);
  if (!KEY) return json({ error: 'Gemini key not found' }, 500);

  // 1) login check
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!tok) return json({ error: 'Please log in' }, 401);
  let uid = '';
  try {
    const u = await fetch(SB + '/auth/v1/user', { headers: { Authorization: 'Bearer ' + tok, apikey: ANON || tok } });
    const uj = await u.json().catch(() => ({}));
    uid = u.ok && uj && uj.id ? String(uj.id) : '';
  } catch { /* neeche 401 */ }
  if (!uid) return json({ error: 'Please log in' }, 401);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: 'Invalid request' }, 400); }
  const image = String(body.image || '').replace(/^data:[^,]*,/, '');
  const mime = ['image/jpeg', 'image/png', 'image/webp'].includes(body.mime) ? body.mime : 'image/jpeg';
  if (image.length < 200 || image.length > 4_500_000 || /[^A-Za-z0-9+/=\s]/.test(image)) return json({ error: 'Invalid photo' }, 400);

  // 2) roz ki limit
  try {
    const q = await fetch(SB + '/rest/v1/rpc/scan_quota', {
      method: 'POST',
      headers: { apikey: SRV, Authorization: 'Bearer ' + SRV, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_uid: uid, p_max: MAX_PER_DAY }),
    });
    const ok = await q.json().catch(() => null);
    if (!q.ok) return json({ error: 'Setup pending (kwiknook-list-scan.sql)' }, 500);
    if (ok !== true) return json({ error: 'You have reached today’s scan limit. Try again tomorrow or use search.' }, 429);
  } catch { return json({ error: 'Could not check limit' }, 500); }

  // 3) Gemini vision
  let lastErr = 'AI could not read the list';
  for (let pass = 0; pass < 2; pass++) {
    if (pass) await sleep(1500);
    for (const model of MODELS) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
          signal: AbortSignal.timeout(30000),
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: PROMPT }, { inlineData: { mimeType: mime, data: image } }] }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 2048,
              responseMimeType: 'application/json',
              ...(model.includes('2.5') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
            },
          }),
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok) {
          const txt = (j.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('').trim();
          const items = parseItems(txt);
          if (items) return json({ items });
          lastErr = 'Could not understand AI response';
          continue;
        }
        lastErr = model + ': ' + (j.error?.message || 'AI error ' + r.status);
        console.log('gemini fail', model, r.status);
        if ([404, 400, 429, 500, 503].includes(r.status)) continue;
        return json({ error: lastErr }, 502);
      } catch (e) {
        lastErr = model + ': ' + String((e as any)?.message || e);
      }
    }
  }
  return json({ error: lastErr }, 502);
});

function parseItems(t: string): { name: string; alt: string; qty: number }[] | null {
  let a: any;
  try { a = JSON.parse(t); } catch {
    const m = t.match(/\[[\s\S]*\]/);
    if (!m) return null;
    try { a = JSON.parse(m[0]); } catch { return null; }
  }
  if (a && !Array.isArray(a) && Array.isArray(a.items)) a = a.items;
  if (!Array.isArray(a)) return null;
  const out: { name: string; alt: string; qty: number }[] = [];
  for (const x of a) {
    const name = String(x?.name ?? '').replace(/[%_\\]/g, ' ').trim().slice(0, 40);
    if (!name) continue;
    const alt = String(x?.alt ?? '').replace(/[%_\\]/g, ' ').trim().slice(0, 40);
    const qty = Math.min(Math.max(Math.round(Number(x?.qty)) || 1, 1), 50);
    out.push({ name, alt, qty });
    if (out.length >= 40) break;
  }
  return out;
}
