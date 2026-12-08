'use strict';
// Supabase falso para testar o site local: Auth (/auth/v1) + PostgREST (/rest/v1)
// em memória. Só dados inventados. Registra cada pedido em fake-supabase.log.
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.FAKE_SB_PORT || 54321);
const LOG = process.env.FAKE_SB_LOG || path.join(require('os').tmpdir(), 'capy-fake-supabase.log');
fs.writeFileSync(LOG, '');
const log = line => fs.appendFileSync(LOG, `[${new Date().toISOString()}] ${line}\n`);

const users = new Map();      // id -> user
const passwords = new Map();  // email -> { id, password }
const refreshTokens = new Map();
const tables = new Map();     // name -> array of rows

const b64 = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
function jwt(user) {
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, email: user.email, role: 'authenticated', aal: 'aal1', iat: now, exp: now + 3600 })}.fakesig`;
}
function decode(token) {
  try { return JSON.parse(Buffer.from(String(token).split('.')[1], 'base64url').toString()); } catch { return null; }
}
function session(user) {
  const refresh = crypto.randomBytes(24).toString('base64url');
  refreshTokens.set(refresh, user.id);
  return { access_token: jwt(user), token_type: 'bearer', expires_in: 3600, refresh_token: refresh, user };
}
function send(res, status, data, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(data === undefined ? '' : JSON.stringify(data));
}
function bearerUser(req) {
  const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const p = decode(tok);
  return p && p.exp > Date.now() / 1000 ? users.get(p.sub) : null;
}

function handleAuth(req, res, url, body) {
  const p = url.pathname.replace('/auth/v1', '');
  if (p === '/settings') return send(res, 200, { external: { email: true, google: process.env.FAKE_GOOGLE === '1' }, disable_signup: false, mailer_autoconfirm: true });
  if (p === '/signup' && req.method === 'POST') {
    const email = String(body.email || '').toLowerCase();
    if (passwords.has(email)) return send(res, 422, { error_code: 'user_already_exists', msg: 'User already registered' });
    const user = { id: crypto.randomUUID(), aud: 'authenticated', email, email_confirmed_at: new Date().toISOString(),
      user_metadata: body.data || {}, app_metadata: { provider: 'email', role: 'student' }, created_at: new Date().toISOString() };
    users.set(user.id, user); passwords.set(email, { id: user.id, password: body.password });
    return send(res, 200, session(user));
  }
  if (p === '/token') {
    const grant = url.searchParams.get('grant_type');
    if (grant === 'password') {
      const rec = passwords.get(String(body.email || '').toLowerCase());
      if (!rec || rec.password !== body.password) return send(res, 400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      return send(res, 200, session(users.get(rec.id)));
    }
    if (grant === 'refresh_token') {
      const id = refreshTokens.get(body.refresh_token);
      if (!id) return send(res, 400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
      refreshTokens.delete(body.refresh_token);
      return send(res, 200, session(users.get(id)));
    }
    return send(res, 400, { error_code: 'unsupported_grant', msg: 'unsupported in fake' });
  }
  if (p === '/user' && req.method === 'GET') {
    const u = bearerUser(req);
    return u ? send(res, 200, u) : send(res, 401, { error_code: 'bad_jwt', msg: 'invalid JWT' });
  }
  if (p === '/user' && req.method === 'PUT') {
    const u = bearerUser(req);
    if (!u) return send(res, 401, { error_code: 'bad_jwt' });
    if (body.password) passwords.set(u.email, { id: u.id, password: body.password });
    return send(res, 200, u);
  }
  if (p === '/logout') return send(res, 204);
  if (p === '/recover' || p === '/otp') return send(res, 200, {});
  if (p === '/admin/generate_link') return send(res, 200, { hashed_token: 'fake-hash', properties: { hashed_token: 'fake-hash' } });
  log(`AUTH NÃO TRATADO ${req.method} ${url.pathname}${url.search}`);
  return send(res, 404, { error_code: 'not_found_in_fake', msg: 'fake: ' + p });
}

// ── PostgREST mínimo ─────────────────────────────────────────────────────────
function parseVal(v) {
  if (v === 'null') return null;
  if (v === 'true') return true;
  if (v === 'false') return false;
  return v;
}
function matches(row, key, expr) {
  const m = /^(not\.)?(eq|neq|gt|gte|lt|lte|in|is|like|ilike|cs)\.(.*)$/s.exec(expr);
  if (!m) return true;
  const [, neg, op, raw] = m;
  const val = row[key];
  let ok;
  const cmp = (a, b) => (typeof a === 'number' || !isNaN(Number(a))) && !isNaN(Number(b)) && b !== '' ? Number(a) - Number(b) : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
  switch (op) {
    case 'eq': ok = String(val) === String(parseVal(raw)); break;
    case 'neq': ok = String(val) !== String(parseVal(raw)); break;
    case 'gt': ok = val != null && cmp(val, raw) > 0; break;
    case 'gte': ok = val != null && cmp(val, raw) >= 0; break;
    case 'lt': ok = val != null && cmp(val, raw) < 0; break;
    case 'lte': ok = val != null && cmp(val, raw) <= 0; break;
    case 'in': ok = raw.replace(/^\(|\)$/g, '').split(',').map(s => s.replace(/^"|"$/g, '')).includes(String(val)); break;
    case 'is': ok = raw === 'null' ? val == null : val === parseVal(raw); break;
    case 'like': case 'ilike': {
      const re = new RegExp('^' + raw.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/%/g, '.*') + '$', op === 'ilike' ? 'i' : '');
      ok = re.test(String(val ?? '')); break;
    }
    default: ok = true;
  }
  return neg ? !ok : ok;
}
const RESERVED = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']);
function filterRows(rows, sp) {
  let out = rows.filter(r => [...sp.entries()].every(([k, v]) => RESERVED.has(k) || k === 'or' || matches(r, k, v)));
  const order = sp.get('order');
  if (order) {
    const [col, dir] = order.split(',')[0].split('.');
    out = [...out].sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (dir === 'desc' ? -1 : 1));
  }
  const off = Number(sp.get('offset') || 0);
  const lim = sp.get('limit') ? Number(sp.get('limit')) : Infinity;
  return out.slice(off, off + lim);
}
function project(rows, sp) {
  const sel = sp.get('select');
  if (!sel || sel === '*') return rows;
  const cols = sel.split(',').map(c => c.split(':').pop().split('(')[0].trim());
  return rows.map(r => Object.fromEntries(cols.map(c => [c, r[c] === undefined ? null : r[c]])));
}
const tableOf = name => { if (!tables.has(name)) tables.set(name, []); return tables.get(name); };
const PK_GUESS = {
  accounts: ['id'], user_state: ['user_id'], user_profiles: ['id'], user_streaks: ['user_id'],
  lesson_progress: ['user_id', 'lesson_id', 'item'], activity_days: ['user_id', 'day'],
};
function conflictKeys(table, sp, row) {
  if (sp.get('on_conflict')) return sp.get('on_conflict').split(',');
  if (PK_GUESS[table]) return PK_GUESS[table];
  return 'id' in row ? ['id'] : Object.keys(row).slice(0, 1);
}

function handleRest(req, res, url, body) {
  const name = decodeURIComponent(url.pathname.replace('/rest/v1/', ''));
  const sp = url.searchParams;
  const prefer = String(req.headers.prefer || '');
  if (name.startsWith('rpc/')) {
    const fn = name.slice(4);
    if (fn === 'consume_rate_limit') return send(res, 200, [{ allowed: true, used: 1, retry_after: 60, limit_value: 999 }]);
    log(`RPC sem dublê: ${fn} ${JSON.stringify(body).slice(0, 200)}`);
    return send(res, 200, null);
  }
  const rows = tableOf(name);
  if (req.method === 'GET' || req.method === 'HEAD') {
    const out = project(filterRows(rows, sp), sp);
    const single = String(req.headers.accept || '').includes('vnd.pgrst.object');
    return send(res, 200, single ? (out[0] || null) : out, { 'Content-Range': `0-${Math.max(0, out.length - 1)}/${out.length}` });
  }
  if (req.method === 'POST') {
    const list = Array.isArray(body) ? body : [body];
    const merge = /resolution=(merge|ignore)-duplicates/.test(prefer);
    const out = [];
    for (const raw of list) {
      const row = { ...raw };
      const keys = conflictKeys(name, sp, row);
      const found = rows.find(r => keys.every(k => String(r[k]) === String(row[k])));
      if (found) {
        if (!merge) return send(res, 409, { code: '23505', message: 'duplicate key value (fake)' });
        if (/merge-duplicates/.test(prefer)) Object.assign(found, row);
        out.push(found);
      } else {
        if (!('created_at' in row)) row.created_at = new Date().toISOString();
        rows.push(row); out.push(row);
      }
    }
    return /return=representation/.test(prefer) ? send(res, 201, project(out, sp)) : send(res, 201);
  }
  if (req.method === 'PATCH') {
    const hit = filterRows(rows, new URLSearchParams([...sp.entries()].filter(([k]) => k !== 'limit')));
    hit.forEach(r => Object.assign(r, body));
    return /return=representation/.test(prefer) ? send(res, 200, project(hit, sp)) : send(res, 204);
  }
  if (req.method === 'DELETE') {
    const hit = new Set(filterRows(rows, sp));
    tables.set(name, rows.filter(r => !hit.has(r)));
    return /return=representation/.test(prefer) ? send(res, 200, [...hit]) : send(res, 204);
  }
  return send(res, 405, {});
}

http.createServer((req, res) => {
  let raw = '';
  req.on('data', c => { raw += c; });
  req.on('end', () => {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    let body = {};
    try { body = raw ? JSON.parse(raw) : {}; } catch { body = {}; }
    log(`${req.method} ${url.pathname}${url.search}`);
    try {
      if (url.pathname.startsWith('/auth/v1')) return handleAuth(req, res, url, body);
      if (url.pathname.startsWith('/rest/v1/')) return handleRest(req, res, url, body);
      if (url.pathname === '/__dump') return send(res, 200, Object.fromEntries([...tables].map(([k, v]) => [k, v.length])));
      send(res, 404, {});
    } catch (e) {
      log('ERRO ' + e.stack);
      send(res, 500, { message: String(e) });
    }
  });
}).listen(PORT, '127.0.0.1', () => console.log('fake supabase on', PORT));
