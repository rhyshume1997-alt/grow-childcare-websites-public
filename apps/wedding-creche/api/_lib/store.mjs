// The private store for wedding bookings: Upstash Redis, reached over its REST API with plain fetch (no package).
// Files in api/_lib are shared code, not functions: Vercel only deploys api/*.mjs at the top level.
//
// Settings (Vercel, set by the Upstash integration; never in this repository):
//   KV_REST_API_URL and KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.
// Everything in the store is private: every call needs the token, and nothing in it is ever a public URL.
//
// A store is { cmd(...args), pipeline([[...args], ...]) }. memoryStore() is the same thing in memory, for tests and local runs.

export function storeSettings(env = process.env) {
  const url = (env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = (env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token || !/^https:\/\//.test(url)) return null;
  return { url, token };
}

export class StoreError extends Error {}

/** Upstash Redis over REST. Any failure (network, timeout, an error from Redis) throws StoreError, so callers can fall back. */
export function upstashStore({ url, token }, fetchImpl = fetch) {
  const call = async (path, body) => {
    let res;
    try {
      res = await fetchImpl(`${url}${path}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(4000),
      });
    } catch { throw new StoreError('unreachable'); }
    if (!res.ok) throw new StoreError(`status_${res.status}`);
    let out;
    try { out = await res.json(); } catch { throw new StoreError('bad_reply'); }
    return out;
  };
  return {
    async cmd(...args) {
      const out = await call('', args.map(String));
      if (out?.error) throw new StoreError('redis_error');
      return out?.result ?? null;
    },
    async pipeline(cmds) {
      if (!cmds.length) return [];
      const out = await call('/pipeline', cmds.map((c) => c.map(String)));
      if (!Array.isArray(out) || out.some((r) => r?.error)) throw new StoreError('redis_error');
      return out.map((r) => r.result ?? null);
    },
  };
}

/** The same commands in memory. Only what the booking code uses. `fail: true` makes every call throw, like an unreachable store. */
export function memoryStore({ fail = false, now = () => Date.now() } = {}) {
  const data = new Map(); // key -> { v, exp }
  const live = (k) => { const e = data.get(k); if (e && e.exp && e.exp <= now()) { data.delete(k); return undefined; } return e?.v; };
  const put = (k, v) => { const e = data.get(k); data.set(k, { v, exp: e?.exp ?? 0 }); };
  const hash = (k) => { let h = live(k); if (!(h instanceof Map)) { h = new Map(); put(k, h); } return h; };
  const set = (k) => { let s = live(k); if (!(s instanceof Set)) { s = new Set(); put(k, s); } return s; };
  const ops = {
    GET: (k) => { const v = live(k); return typeof v === 'string' ? v : null; },
    SET: (k, v, ...opt) => {
      const nx = opt.map((o) => String(o).toUpperCase()).includes('NX');
      if (nx && live(k) !== undefined) return null;
      const ex = opt.findIndex((o) => String(o).toUpperCase() === 'EX');
      data.set(k, { v: String(v), exp: ex >= 0 ? now() + Number(opt[ex + 1]) * 1000 : 0 });
      return 'OK';
    },
    DEL: (...ks) => ks.reduce((n, k) => n + (data.delete(k) ? 1 : 0), 0),
    INCR: (k) => { const n = Number(live(k) ?? 0) + 1; put(k, String(n)); return n; },
    EXPIRE: (k, s) => { const e = data.get(k); if (!e) return 0; e.exp = now() + Number(s) * 1000; return 1; },
    HSET: (k, ...fv) => { const h = hash(k); let n = 0; for (let i = 0; i < fv.length; i += 2) { if (!h.has(String(fv[i]))) n++; h.set(String(fv[i]), String(fv[i + 1])); } return n; },
    HGET: (k, f) => { const h = live(k); return h instanceof Map ? h.get(String(f)) ?? null : null; },
    HDEL: (k, ...fs) => { const h = live(k); if (!(h instanceof Map)) return 0; return fs.reduce((n, f) => n + (h.delete(String(f)) ? 1 : 0), 0); },
    HGETALL: (k) => { const h = live(k); return h instanceof Map ? [...h].flat() : []; },
    SADD: (k, ...ms) => { const s = set(k); let n = 0; for (const m of ms) if (!s.has(String(m))) { s.add(String(m)); n++; } return n; },
    SREM: (k, ...ms) => { const s = live(k); if (!(s instanceof Set)) return 0; return ms.reduce((n, m) => n + (s.delete(String(m)) ? 1 : 0), 0); },
    SMEMBERS: (k) => { const s = live(k); return s instanceof Set ? [...s] : []; },
    SCARD: (k) => { const s = live(k); return s instanceof Set ? s.size : 0; },
    SISMEMBER: (k, m) => { const s = live(k); return s instanceof Set && s.has(String(m)) ? 1 : 0; },
  };
  const run = (args) => {
    if (fail) throw new StoreError('unreachable');
    const [name, ...rest] = args;
    const op = ops[String(name).toUpperCase()];
    if (!op) throw new StoreError(`unsupported_${name}`);
    return op(...rest.map(String));
  };
  return {
    data,
    async cmd(...args) { return run(args); },
    async pipeline(cmds) { if (fail) throw new StoreError('unreachable'); return cmds.map(run); },
  };
}

/** The store for this environment, or null when none is set up. */
export function storeFrom(env = process.env, fetchImpl = fetch) {
  const s = storeSettings(env);
  return s ? upstashStore(s, fetchImpl) : null;
}
