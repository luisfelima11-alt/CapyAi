'use strict';

const crypto = require('crypto');

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_PUBLIC_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '';
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_KEY || '';
const APP_ORIGIN = (process.env.APP_ORIGIN || 'https://www.capyenglish.com.br').replace(/\/$/, '');
const IS_PRODUCTION = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
// A Vercel Preview runs in production mode but is served from its own URLs, so
// with APP_ORIGIN alone nobody could sign in there to test a PR (28/set). Only
// in Preview, the deployment's URLs count as our own origin too.
const PREVIEW_ORIGINS = process.env.VERCEL_ENV === 'preview'
  ? [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
      .filter(Boolean)
      .map(host => `https://${String(host).replace(/^https?:\/\//, '').replace(/\/$/, '')}`)
  : [];

const COOKIE_NAMES = IS_PRODUCTION
  ? {
      access: '__Host-capy-access',
      refresh: '__Host-capy-refresh',
      csrf: '__Host-capy-csrf',
      guest: '__Host-capy-guest',
      pkce: '__Host-capy-pkce',
      oauthState: '__Host-capy-oauth-state',
    }
  : {
      access: 'capy-access',
      refresh: 'capy-refresh',
      csrf: 'capy-csrf',
      guest: 'capy-guest',
      pkce: 'capy-pkce',
      oauthState: 'capy-oauth-state',
    };

class HttpError extends Error {
  constructor(status, code, message) {
    super(message || code);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers?.cookie || '';
  for (const pair of raw.split(';')) {
    const idx = pair.indexOf('=');
    if (idx < 0) continue;
    const key = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    if (!key) continue;
    try { out[key] = decodeURIComponent(value); }
    catch { out[key] = value; }
  }
  return out;
}

function cookie(name, value, options = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/'];
  if (options.maxAge !== undefined) parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAge))}`);
  if (options.httpOnly !== false) parts.push('HttpOnly');
  if (IS_PRODUCTION) parts.push('Secure');
  parts.push(`SameSite=${options.sameSite || 'Lax'}`);
  return parts.join('; ');
}

function appendSetCookie(res, value) {
  const current = res.getHeader?.('Set-Cookie');
  const list = current ? (Array.isArray(current) ? current : [current]) : [];
  res.setHeader('Set-Cookie', [...list, value]);
}

function clearCookie(res, name, httpOnly = true) {
  appendSetCookie(res, cookie(name, '', { maxAge: 0, httpOnly }));
}

function setCsrfCookie(res, token) {
  appendSetCookie(res, cookie(COOKIE_NAMES.csrf, token, {
    maxAge: 30 * 24 * 60 * 60,
    httpOnly: false,
    sameSite: 'Strict',
  }));
}

// A silent renewal keeps the CSRF token the tab already holds: the page reads it
// once, at load, and a new value here made every later POST from that tab fail
// with 403 invalid_csrf until a reload (29/set). A new session (login, sign-up,
// MFA, e-mail link) still gets a new token.
const CSRF_TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/;

function setSessionCookies(res, session, { keepCsrf } = {}) {
  if (!session?.access_token || !session?.refresh_token) {
    throw new HttpError(502, 'invalid_auth_response', 'Authentication provider returned an invalid session.');
  }
  const accessMaxAge = Math.max(60, Number(session.expires_in) || 3600);
  appendSetCookie(res, cookie(COOKIE_NAMES.access, session.access_token, { maxAge: accessMaxAge }));
  appendSetCookie(res, cookie(COOKIE_NAMES.refresh, session.refresh_token, { maxAge: 30 * 24 * 60 * 60 }));
  clearCookie(res, COOKIE_NAMES.guest);
  const csrfToken = CSRF_TOKEN_FORMAT.test(String(keepCsrf || ''))
    ? keepCsrf : crypto.randomBytes(32).toString('base64url');
  setCsrfCookie(res, csrfToken);
  return csrfToken;
}

function clearSessionCookies(res) {
  clearCookie(res, COOKIE_NAMES.access);
  clearCookie(res, COOKIE_NAMES.refresh);
  clearCookie(res, COOKIE_NAMES.guest);
  clearCookie(res, COOKIE_NAMES.csrf, false);
  clearCookie(res, COOKIE_NAMES.pkce);
}

function createPkceChallenge(res) {
  const verifier = crypto.randomBytes(48).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  appendSetCookie(res, cookie(COOKIE_NAMES.pkce, verifier, { maxAge: 60 * 60, sameSite: 'Lax' }));
  return challenge;
}

function clearPkceCookie(res) {
  clearCookie(res, COOKIE_NAMES.pkce);
}

// ── Login com Google/Apple (OAuth via Supabase, 7/dez) ──────────────────────
// O `state` é nosso: vai num cookie HttpOnly e volta na URL do callback (`st`).
// O PKCE já impede trocar o code de outra pessoa; o state garante, além disso,
// que o retorno começou neste navegador, por um clique nesta página.
const OAUTH_PROVIDERS = ['google', 'apple'];

function createOAuthState(res) {
  const state = crypto.randomBytes(32).toString('base64url');
  appendSetCookie(res, cookie(COOKIE_NAMES.oauthState, state, { maxAge: 10 * 60, sameSite: 'Lax' }));
  return state;
}

function clearOAuthStateCookie(res) {
  clearCookie(res, COOKIE_NAMES.oauthState);
}

// Origem para onde o Supabase devolve o navegador. Em produção é sempre
// APP_ORIGIN; no Preview, a URL do próprio deploy (senão os cookies de state e
// PKCE, gravados no Preview, não voltariam). Nunca o Host do pedido sem conferir.
function oauthReturnOrigin(req) {
  const host = String(req?.headers?.host || '').toLowerCase();
  const doPreview = PREVIEW_ORIGINS.find(o => o === `https://${host}`);
  if (doPreview) return doPreview;
  if (!IS_PRODUCTION && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return `http://${host}`;
  return APP_ORIGIN;
}

function oauthAuthorizeUrl(provider, redirectTo, codeChallenge) {
  if (!SUPABASE_URL) throw new HttpError(503, 'auth_not_configured', 'SUPABASE_URL is not configured.');
  const qs = new URLSearchParams({
    provider,
    redirect_to: redirectTo,
    code_challenge: codeChallenge,
    code_challenge_method: 's256',
  });
  return `${SUPABASE_URL}/auth/v1/authorize?${qs.toString()}`;
}

function safeEqual(a, b) {
  const aa = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  return aa.length === bb.length && aa.length > 0 && crypto.timingSafeEqual(aa, bb);
}

function isAllowedOrigin(origin) {
  if (!origin) return !IS_PRODUCTION;
  const normalized = origin.replace(/\/$/, '');
  if (normalized === APP_ORIGIN || PREVIEW_ORIGINS.includes(normalized)) return true;
  if (!IS_PRODUCTION && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}

function assertOrigin(req) {
  const origin = req.headers?.origin || '';
  if (!isAllowedOrigin(origin)) throw new HttpError(403, 'invalid_origin', 'Request origin is not allowed.');
}

function assertCsrf(req) {
  assertOrigin(req);
  const cookies = parseCookies(req);
  const header = req.headers?.['x-csrf-token'];
  if (!safeEqual(cookies[COOKIE_NAMES.csrf], header)) {
    throw new HttpError(403, 'invalid_csrf', 'CSRF validation failed.');
  }
}

async function authRequest(path, options = {}, useSecret = false) {
  if (!SUPABASE_URL) throw new HttpError(503, 'auth_not_configured', 'SUPABASE_URL is not configured.');
  const key = useSecret ? SUPABASE_SECRET_KEY : SUPABASE_PUBLIC_KEY;
  if (!key) {
    throw new HttpError(503, 'auth_not_configured', useSecret
      ? 'SUPABASE_SECRET_KEY is not configured.'
      : 'SUPABASE_PUBLISHABLE_KEY is not configured.');
  }
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    ...options,
    headers: {
      apikey: key,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; }
  catch { data = { message: text || 'Invalid authentication response.' }; }
  if (!response.ok) {
    const message = data?.msg || data?.message || data?.error_description || 'Authentication failed.';
    const status = response.status === 400 ? 400 : response.status;
    throw new HttpError(status, data?.error_code || data?.code || 'auth_error', message);
  }
  return data;
}

async function signInWithPassword(email, password) {
  return authRequest('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

// Cadastro que entra na hora (11/dez/2026): a conta nasce pela API de admin,
// já confirmada, e o login com senha vem logo depois. O signup público exigia
// confirmar o e-mail, e o e-mail quase nunca chegava (51 de 63 contas presas).
// Por isso `email_confirmed_at` deixou de provar posse da caixa de entrada:
// quem prova é `emailComprovado(user)`.
// `senha_sem_prova`: a senha foi escolhida por alguém que nunca provou abrir
// aquele e-mail. Na primeira prova (link ou Google) o callback troca a senha e
// derruba as outras sessões: quem cadastrou o e-mail de outra pessoa perde o acesso.
async function createConfirmedUser(email, password, metadata = {}) {
  return authRequest('/auth/v1/admin/users', {
    method: 'POST',
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: metadata, app_metadata: { senha_sem_prova: true } }),
  }, true);
}

// Grava app_metadata pela API de admin, mesclando com o que já existe
// (role, plan): nunca manda um app_metadata menor do que o atual.
async function mergeAppMetadata(user, extra, outros = {}) {
  const app_metadata = { ...(user?.app_metadata || {}), ...extra };
  return authRequest(`/auth/v1/admin/users/${encodeURIComponent(user.id)}`, {
    method: 'PUT',
    body: JSON.stringify({ ...outros, app_metadata }),
  }, true);
}

// Desconecta as OUTRAS sessões do usuário; a do token passado continua.
// O GoTrue não tem logout por id na API de admin: o `auth.admin.signOut` do
// supabase-js chama este mesmo `/logout?scope=` com o JWT do usuário.
async function signOutOthers(accessToken) {
  await authRequest('/auth/v1/logout?scope=others', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

// Posse comprovada do e-mail: a marca que só o link por e-mail ou o login
// social gravam (app_metadata, que o aluno não edita), ou uma conta Google.
function emailComprovado(user) {
  const meta = user?.app_metadata || {};
  // Senha escolhida sem prova ainda não trocada: nem o Google vale até a troca.
  if (meta.senha_sem_prova === true) return false;
  if (meta.email_comprovado === true) return true;
  if (meta.provider === 'google') return true;
  return Array.isArray(meta.providers) && meta.providers.includes('google');
}

async function requestPasswordReset(email, codeChallenge = '') {
  const redirectTo = `${APP_ORIGIN}/api/auth/callback?next=${encodeURIComponent('/set-password.html')}`;
  return authRequest(`/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
    method: 'POST',
    body: JSON.stringify({ email, ...(codeChallenge ? { code_challenge: codeChallenge, code_challenge_method: 's256' } : {}) }),
  });
}

async function exchangePkceCode(code, verifier) {
  return authRequest('/auth/v1/token?grant_type=pkce', {
    method: 'POST',
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
  });
}

async function verifyEmailToken(tokenHash, type) {
  return authRequest('/auth/v1/verify', {
    method: 'POST',
    body: JSON.stringify({ token_hash: tokenHash, type }),
  });
}

async function updatePassword(accessToken, password) {
  return authRequest('/auth/v1/user', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ password }),
  });
}

// Sair encerra só a sessão DESTE aparelho. Sem `scope`, o GoTrue usa
// `global` e derruba a sessão em todos os aparelhos: sair no computador fazia o
// celular virar "anônimo" (plano grátis) sem a página saber (12/dez/2026).
async function signOut(accessToken) {
  if (!accessToken) return;
  await authRequest('/auth/v1/logout?scope=local', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

async function getUser(accessToken) {
  if (!accessToken) return null;
  try {
    return await authRequest('/auth/v1/user', {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch (error) {
    if (error.status === 401 || error.status === 403) return null;
    throw error;
  }
}

async function refreshSession(refreshToken) {
  if (!refreshToken) return null;
  try {
    return await authRequest('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  } catch (error) {
    if (error.status === 400 || error.status === 401) return null;
    throw error;
  }
}

// ── MFA (TOTP) — Supabase Auth factors API, called with the user's own token ──
// Verifying a code returns a new aal2 session (and Supabase signs the user's
// other sessions out), which the caller stores with setSessionCookies.
function bearer(accessToken) {
  if (!accessToken) throw new HttpError(401, 'authentication_required', 'Authentication required.');
  return { Authorization: `Bearer ${accessToken}` };
}

async function mfaEnroll(accessToken, friendlyName) {
  return authRequest('/auth/v1/factors', {
    method: 'POST',
    headers: bearer(accessToken),
    body: JSON.stringify({ factor_type: 'totp', friendly_name: friendlyName }),
  });
}

async function mfaUnenroll(accessToken, factorId) {
  return authRequest(`/auth/v1/factors/${encodeURIComponent(factorId)}`, {
    method: 'DELETE',
    headers: bearer(accessToken),
  });
}

async function mfaChallengeAndVerify(accessToken, factorId, code) {
  const id = encodeURIComponent(factorId);
  const challenge = await authRequest(`/auth/v1/factors/${id}/challenge`, {
    method: 'POST',
    headers: bearer(accessToken),
    body: JSON.stringify({}),
  });
  if (!challenge?.id) throw new HttpError(502, 'mfa_challenge_failed', 'Could not start the MFA challenge.');
  return authRequest(`/auth/v1/factors/${id}/verify`, {
    method: 'POST',
    headers: bearer(accessToken),
    body: JSON.stringify({ challenge_id: challenge.id, code }),
  });
}

function decodeJwtPayload(token) {
  try {
    const part = String(token).split('.')[1];
    return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
  } catch { return {}; }
}

async function getAuthenticatedSession(req, res) {
  if (req._capyAuthSession !== undefined) return req._capyAuthSession;
  const cookies = parseCookies(req);
  let accessToken = cookies[COOKIE_NAMES.access] || '';
  let user = await getUser(accessToken);
  if (!user && cookies[COOKIE_NAMES.refresh]) {
    const refreshed = await refreshSession(cookies[COOKIE_NAMES.refresh]);
    if (refreshed?.access_token) {
      req._capyCsrfToken = setSessionCookies(res, refreshed, { keepCsrf: cookies[COOKIE_NAMES.csrf] });
      accessToken = refreshed.access_token;
      user = refreshed.user || await getUser(accessToken);
    }
  }
  if (!user) {
    // Havia cookie de sessão, mas ela morreu (renovação recusada, sessão
    // encerrada em outro aparelho). A rota segue como anônima; o aviso de
    // limite diz "entre de novo" em vez de "assine o Pro".
    if (cookies[COOKIE_NAMES.access] || cookies[COOKIE_NAMES.refresh]) req._capySessaoCaiu = true;
    req._capyAuthSession = null;
    return null;
  }
  const jwt = decodeJwtPayload(accessToken);
  req._capyAuthSession = { user, accessToken, jwt };
  return req._capyAuthSession;
}

function guestSecret() {
  return process.env.SESSION_COOKIE_SECRET || process.env.GUEST_SESSION_SECRET || (!IS_PRODUCTION ? 'local-development-guest-secret-change-me' : '');
}

function signGuest(payload) {
  const secret = guestSecret();
  if (!secret) throw new HttpError(503, 'guest_not_configured', 'Guest sessions are not configured.');
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

function verifyGuest(token) {
  const secret = guestSecret();
  if (!secret || !token) return null;
  const [encoded, signature] = String(token).split('.');
  if (!encoded || !signature) return null;
  const expected = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  if (!safeEqual(signature, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.id || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch { return null; }
}

// ── Chave da extensão do navegador (07/nov/2026) ─────────────────────────────
// A extensão (YouTube) fala com a API de outra origem (chrome-extension://…),
// onde os cookies da sessão não valem. O aluno logado gera esta chave em
// /extensao.html; ela vai no cabeçalho Authorization: Bearer e só abre as rotas
// /api/extensao/*. Como não é credencial ambiente (cookie), não há CSRF.
// - assinada com uma chave DERIVADA (domínio separado): uma assinatura de
//   visitante nunca vale como chave de extensão, e vice-versa;
// - `r` é a revisão: "Desconectar" sobe a revisão no servidor e mata todas as
//   chaves antigas; `exp` limita a 90 dias.
function extensaoSecret() {
  const base = guestSecret();
  return base ? crypto.createHmac('sha256', base).update('capy-extensao-v1').digest() : null;
}

function signExtensao({ appUserId, authUserId, rev = 0, dias = 90 }) {
  const secret = extensaoSecret();
  if (!secret) throw new HttpError(503, 'extensao_not_configured', 'Extension tokens are not configured.');
  const agora = Math.floor(Date.now() / 1000);
  const payload = { t: 'ext', u: String(appUserId), a: String(authUserId), r: Number(rev) || 0, iat: agora, exp: agora + dias * 86400 };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return { token: `cx1.${encoded}.${signature}`, exp: payload.exp };
}

function verifyExtensao(token) {
  const secret = extensaoSecret();
  const partes = String(token || '').split('.');
  if (!secret || partes.length !== 3 || partes[0] !== 'cx1') return null;
  const [, encoded, signature] = partes;
  const expected = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  if (!safeEqual(signature, expected)) return null;
  try {
    const p = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (p.t !== 'ext' || !p.u || !p.a || !p.exp || p.exp < Math.floor(Date.now() / 1000)) return null;
    return p;
  } catch { return null; }
}

function createGuestSession(res) {
  const payload = {
    id: `guest_${crypto.randomBytes(16).toString('hex')}`,
    exp: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
  };
  appendSetCookie(res, cookie(COOKIE_NAMES.guest, signGuest(payload), { maxAge: 24 * 60 * 60 }));
  clearCookie(res, COOKIE_NAMES.access);
  clearCookie(res, COOKIE_NAMES.refresh);
  const csrfToken = crypto.randomBytes(32).toString('base64url');
  setCsrfCookie(res, csrfToken);
  return { guest: payload, csrfToken };
}

async function getRequestIdentity(req, res, options = {}) {
  if (req._capyIdentity) return req._capyIdentity;
  const session = await getAuthenticatedSession(req, res);
  if (session) {
    req._capyIdentity = { kind: 'user', authUserId: session.user.id, session };
    return req._capyIdentity;
  }
  if (options.allowGuest !== false) {
    const guest = verifyGuest(parseCookies(req)[COOKIE_NAMES.guest]);
    if (guest) {
      req._capyIdentity = { kind: 'guest', guestId: guest.id, guest };
      return req._capyIdentity;
    }
  }
  return null;
}

async function requireIdentity(req, res, options = {}) {
  const identity = await getRequestIdentity(req, res, options);
  if (!identity) throw new HttpError(401, 'authentication_required', 'Authentication is required.');
  return identity;
}

async function requireRole(req, res, allowedRoles) {
  const identity = await requireIdentity(req, res, { allowGuest: false });
  const role = identity.session.user?.app_metadata?.role || 'student';
  if (!allowedRoles.includes(role)) throw new HttpError(403, 'forbidden', 'Insufficient permissions.');
  const requireMfa = process.env.ADMIN_REQUIRE_MFA !== 'false';
  if (requireMfa && IS_PRODUCTION && identity.session.jwt?.aal !== 'aal2') {
    throw new HttpError(403, 'mfa_required', 'Multi-factor authentication is required.');
  }
  return { ...identity, role };
}

// Name and avatar are student-controlled (the account row and the Supabase
// user_metadata are both writable by their owner) and the browser caches them
// for the nav and the leaderboard. Strip markup here so no page has to be the
// last line of defence.
function semMarcacao(value, max) {
  return String(value == null ? '' : value).replace(/[<>]/g, '').slice(0, max);
}

function publicUser(user, appUser = null) {
  return {
    id: appUser?.id || user?.id,
    authUserId: user?.id,
    name: semMarcacao(appUser?.name || user?.user_metadata?.name || '', 80),
    email: user?.email || '',
    avatar: semMarcacao(appUser?.avatar || user?.user_metadata?.avatar || '🐾', 32) || '🐾',
    role: user?.app_metadata?.role || 'student',
    emailComprovado: emailComprovado(user),
  };
}

function applyApiHeaders(res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

module.exports = {
  APP_ORIGIN,
  COOKIE_NAMES,
  HttpError,
  applyApiHeaders,
  assertCsrf,
  assertOrigin,
  authRequest,
  OAUTH_PROVIDERS,
  clearOAuthStateCookie,
  clearPkceCookie,
  clearSessionCookies,
  createOAuthState,
  oauthAuthorizeUrl,
  oauthReturnOrigin,
  createPkceChallenge,
  createGuestSession,
  getAuthenticatedSession,
  getRequestIdentity,
  exchangePkceCode,
  mfaChallengeAndVerify,
  mfaEnroll,
  mfaUnenroll,
  parseCookies,
  publicUser,
  requestPasswordReset,
  requireIdentity,
  requireRole,
  safeEqual,
  setSessionCookies,
  signExtensao,
  signInWithPassword,
  signOut,
  signOutOthers,
  createConfirmedUser,
  emailComprovado,
  mergeAppMetadata,
  updatePassword,
  verifyEmailToken,
  verifyExtensao,
};
