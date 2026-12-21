// @ts-nocheck
// NOVA push bhejne wala Supabase Edge Function ("nova-push"). Deno aur Node dono me chalta hai (test ke liye).
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };

async function hkdf(salt, ikm, info, len) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, len * 8));
}

// RFC 8291 (aes128gcm) se payload encrypt
export async function encryptPayload(text, p256dhB64, authB64) {
  const uaPub = unb64u(p256dhB64), authSecret = unb64u(authB64);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(authSecret, ecdh, cat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const plain = cat(enc.encode(text), new Uint8Array([2]));
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, plain));
  const rs = new Uint8Array([0, 0, 0x10, 0]); // 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}

// VAPID JWT (ES256)
export async function vapidAuth(endpoint, jwk, pubB64, subject) {
  const aud = new URL(endpoint).origin;
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body)));
  return 'vapid t=' + head + '.' + body + '.' + b64u(sig) + ', k=' + pubB64;
}

export async function sendOne(sub, payload, cfg) {
  const body = await encryptPayload(JSON.stringify(payload), sub.p256dh, sub.auth);
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '3600', Urgency: 'high',
      Authorization: await vapidAuth(sub.endpoint, cfg.jwk, cfg.pub, cfg.subject),
    },
    body,
  });
  return r.status;
}

async function rest(env, path, init = {}) {
  return fetch(env.url + '/rest/v1/' + path, { ...init, headers: { apikey: env.key, Authorization: 'Bearer ' + env.key, 'Content-Type': 'application/json', ...(init.headers || {}) } });
}

export async function handle(req, env) {
  if (req.method !== 'POST') return new Response('ok');
  const cfgRows = await (await rest(env, 'nova_config?select=k,v')).json();
  const cfg = Object.fromEntries((cfgRows || []).map((r) => [r.k, r.v]));
  if (!cfg.push_secret || req.headers.get('x-nova-secret') !== cfg.push_secret) return new Response('no', { status: 401 });
  const { users, title, body, url, tag } = await req.json();
  if (!Array.isArray(users) || !users.length) return new Response(JSON.stringify({ sent: 0 }));
  const ids = users.filter((u) => /^[0-9a-f-]{36}$/i.test(u));
  if (!ids.length) return new Response(JSON.stringify({ sent: 0 }));
  const subs = await (await rest(env, 'nova_push?select=endpoint,p256dh,auth&user_id=in.(' + ids.join(',') + ')')).json();
  const vc = { jwk: JSON.parse(cfg.vapid_jwk), pub: cfg.vapid_pub, subject: cfg.vapid_subject || 'mailto:admin@nova.app' };
  let sent = 0, dead = 0, fail = 0;
  for (const s of subs || []) {
    try {
      const st = await sendOne(s, { title, body, url, tag }, vc);
      if (st >= 200 && st < 300) sent++;
      else if (st === 404 || st === 410) { dead++; await rest(env, 'nova_push?endpoint=eq.' + encodeURIComponent(s.endpoint), { method: 'DELETE' }); }
      else fail++;
    } catch (e) { fail++; }
  }
  return new Response(JSON.stringify({ sent, dead, fail }), { headers: { 'Content-Type': 'application/json' } });
}

if (typeof Deno !== 'undefined' && Deno.serve) {
  Deno.serve((req) => handle(req, { url: Deno.env.get('SUPABASE_URL'), key: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') }));
}
