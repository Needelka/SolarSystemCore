// Тонкий серверный прокси без зависимостей (только встроенные модули Node 18+).
// 1) POST /api/assistant  — вызов Groq; ключ берётся из GROQ_API_KEY и никогда не уходит в браузер.
// 2) GET  /api/fetch?url= — CORS-прокси ТОЛЬКО для разрешённых научных хостов (IRSA, Gaia, CDS).
// Защита: ограничение origin, лимит запросов на IP, лимит размера, белый список хостов, кэш.
import http from 'node:http';

const PORT = Number(process.env.PORT || 8787);
const GROQ_KEY = process.env.GROQ_API_KEY || '';
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'openai/gpt-oss-120b';
const FETCH_HOSTS = new Set([
  'irsa.ipac.caltech.edu',
  'gea.esac.esa.int',
  'simbad.cds.unistra.fr',
  'cds.unistra.fr',
  'vizier.cds.unistra.fr',
  'alasky.cds.unistra.fr',
]);
const MAX_BODY = 32 * 1024;
const MAX_RESPONSE = 8 * 1024 * 1024;
const RATE = { windowMs: 60_000, assistant: 20, fetch: 60 };

const hits = new Map();
const cache = new Map();

function limited(ip, kind) {
  const now = Date.now();
  const key = `${kind}:${ip}`;
  const arr = (hits.get(key) || []).filter((t) => now - t < RATE.windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length > RATE[kind];
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of hits) if (!v.some((t) => now - t < RATE.windowMs)) hits.delete(k);
  for (const [k, v] of cache) if (v.exp < now) cache.delete(k);
}, 60_000).unref();

function cors(req, res) {
  const origin = req.headers.origin || '';
  const ok = !ALLOWED_ORIGIN || origin === ALLOWED_ORIGIN || /^http:\/\/localhost:\d+$/.test(origin);
  if (ok && origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  return ok;
}
const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, { 'Content-Type': type });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};
const readBody = (req) => new Promise((resolve, reject) => {
  let size = 0; const chunks = [];
  req.on('data', (c) => { size += c.length; if (size > MAX_BODY) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  req.on('error', reject);
});

async function assistant(req, res) {
  if (!GROQ_KEY) return send(res, 503, { error: 'assistant not configured' });
  let payload;
  try { payload = JSON.parse(await readBody(req)); } catch { return send(res, 400, { error: 'bad json' }); }
  const messages = Array.isArray(payload.messages) ? payload.messages.slice(-14) : [];
  const clean = messages
    .filter((m) => m && ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!clean.length) return send(res, 400, { error: 'no messages' });
  const upstream = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_KEY}` },
    body: JSON.stringify({ model: MODEL, messages: clean, max_tokens: 900 }),
    signal: AbortSignal.timeout(30_000),
  });
  const text = await upstream.text();
  send(res, upstream.status, text);
}

async function proxyFetch(req, res, url) {
  const target = url.searchParams.get('url') || '';
  let u;
  try { u = new URL(target); } catch { return send(res, 400, { error: 'bad url' }); }
  if (u.protocol !== 'https:' || !FETCH_HOSTS.has(u.hostname)) return send(res, 403, { error: 'host not allowed' });
  const hit = cache.get(u.href);
  if (hit && hit.exp > Date.now()) { res.writeHead(200, { 'Content-Type': hit.type, 'X-Cache': 'HIT' }); return res.end(hit.buf); }
  const upstream = await fetch(u, { signal: AbortSignal.timeout(60_000), headers: { 'User-Agent': 'solar-explorer-proxy/1.0' } });
  const buf = Buffer.from(await upstream.arrayBuffer());
  if (buf.length > MAX_RESPONSE) return send(res, 413, { error: 'too large' });
  const type = upstream.headers.get('content-type') || 'application/octet-stream';
  if (upstream.ok) cache.set(u.href, { buf, type, exp: Date.now() + 10 * 60_000 });
  res.writeHead(upstream.status, { 'Content-Type': type, 'X-Cache': 'MISS' });
  res.end(buf);
}

http.createServer(async (req, res) => {
  const ok = cors(req, res);
  if (req.method === 'OPTIONS') return send(res, ok ? 204 : 403, '');
  const url = new URL(req.url || '/', 'http://x');
  if (url.pathname === '/healthz') return send(res, 200, { ok: true });
  if (!ok) return send(res, 403, { error: 'origin not allowed' });
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString().split(',')[0].trim();
  try {
    if (url.pathname === '/api/assistant' && req.method === 'POST') {
      if (limited(ip, 'assistant')) return send(res, 429, { error: 'rate limit' });
      return await assistant(req, res);
    }
    if (url.pathname === '/api/fetch' && req.method === 'GET') {
      if (limited(ip, 'fetch')) return send(res, 429, { error: 'rate limit' });
      return await proxyFetch(req, res, url);
    }
    send(res, 404, { error: 'not found' });
  } catch (e) {
    send(res, 502, { error: 'upstream error' });
  }
}).listen(PORT, () => console.log(`proxy on :${PORT}`));
