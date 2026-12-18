'use strict';

/**
 * api/monid.js — Server-side Monid API gateway client for TikTok marketing radar.
 *
 * Uses Monid's official REST API (https://api.monid.ai):
 *   - GET  /v1/wallet/balance
 *   - GET  /v1/auth/whoami
 *   - POST /v1/discover  ($0.00)
 *   - POST /v1/inspect   ($0.00)
 *   - POST /v1/run       (sync 200 or async 202 -> poll GET /v1/runs/:runId)
 *
 * Security:
 *   - MONID_API_KEY lives ONLY in server env (process.env.MONID_API_KEY).
 *   - Hard price ceiling ($0.05/call) prevents accidental expensive runs.
 *   - Prefers $0.00 free social tier (provider `sft`) whenever available.
 */

const MONID_BASE_URL = 'https://api.monid.ai';
const MAX_AUTO_PRICE_USD = 0.05;
const CACHE_TTL_MS = 15 * 60 * 1000;
const _endpointCache = new Map();

const INTENT_SPECS = {
  videos: {
    discoverQuery: 'tiktok search videos by keyword free social',
    preferProviders: ['sft', 'litescrape', 'tikhub', 'apify'],
    endpointHint: /tiktok.*(search|video|feed|hashtag)/i,
    avoidEndpoint: /comment|following|follower|music|sound|transcript/i,
  },
  comments: {
    discoverQuery: 'tiktok video comments by url or video id free social',
    preferProviders: ['sft', 'litescrape', 'tikhub', 'apify'],
    endpointHint: /tiktok.*comment/i,
    avoidEndpoint: /following|follower|transcript/i,
  },
  profile: {
    discoverQuery: 'tiktok user profile info followers by username free social',
    preferProviders: ['sft', 'litescrape', 'tikhub', 'apify'],
    endpointHint: /tiktok.*(profile|user|info|author)/i,
    avoidEndpoint: /comment|following|follower|search|video/i,
  },
  users: {
    discoverQuery: 'tiktok search users creators influencers by keyword',
    preferProviders: ['sft', 'litescrape', 'tikhub', 'apify'],
    endpointHint: /tiktok.*(user|creator|account).*search|tiktok.*search.*(user|creator)/i,
    avoidEndpoint: /comment|following|follower|transcript/i,
  },
};

function getApiKey(env = process.env) {
  return String((env && env.MONID_API_KEY) || '').trim();
}

function isConfigured(env = process.env) {
  return Boolean(getApiKey(env));
}

function getFetchImpl(customFetch) {
  const fn = customFetch || globalThis.fetch;
  if (typeof fn !== 'function') throw new Error('fetch_unavailable');
  return fn;
}

async function monidRequest(path, { method = 'GET', body, apiKey, fetchImpl, timeoutMs = 20000 } = {}) {
  const key = apiKey || getApiKey();
  if (!key) {
    const err = new Error('monid_not_configured');
    err.status = 503;
    throw err;
  }
  const fn = getFetchImpl(fetchImpl);
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const headers = { Authorization: `Bearer ${key}` };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fn(`${MONID_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller ? controller.signal : undefined,
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) { data = { raw: text }; }
    return { status: res.status, ok: res.ok, data };
  } catch (e) {
    if (e && e.name === 'AbortError') {
      const err = new Error('monid_timeout');
      err.status = 504;
      throw err;
    }
    throw e;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function getStatus({ apiKey, fetchImpl } = {}) {
  const key = apiKey || getApiKey();
  if (!key) {
    return {
      configured: false,
      envVar: 'MONID_API_KEY',
      dashboardUrl: 'https://app.monid.ai/access/api-keys',
    };
  }
  const [balRes, whoRes] = await Promise.all([
    monidRequest('/v1/wallet/balance', { apiKey: key, fetchImpl }).catch(e => ({ status: 0, ok: false, error: e.message })),
    monidRequest('/v1/auth/whoami', { apiKey: key, fetchImpl }).catch(e => ({ status: 0, ok: false, error: e.message })),
  ]);
  if (balRes.status === 401 || whoRes.status === 401) {
    return {
      configured: true,
      valid: false,
      error: 'monid_invalid_key',
      dashboardUrl: 'https://app.monid.ai/access/api-keys',
    };
  }
  const balData = balRes.ok && balRes.data ? balRes.data : {};
  const whoData = whoRes.ok && whoRes.data ? whoRes.data : {};
  return {
    configured: true,
    valid: Boolean(balRes.ok || whoRes.ok),
    balance: balData.balance ? Number(balData.balance.value || 0) : null,
    held: balData.held ? Number(balData.held.value || 0) : null,
    currency: (balData.balance && balData.balance.currency) || 'USD',
    workspace: (whoData.workspace && (whoData.workspace.name || whoData.workspace.id)) || null,
    user: (whoData.user && (whoData.user.email || whoData.user.name)) || null,
    dashboardUrl: 'https://app.monid.ai',
  };
}

function endpointPriceUsd(item) {
  const v = item && item.price && item.price.amount ? Number(item.price.amount.value) : NaN;
  return Number.isFinite(v) ? v : 999;
}

function rankDiscoveredEndpoints(results, spec) {
  if (!Array.isArray(results)) return [];
  const filtered = results.filter(r => {
    if (!r || !r.provider || !r.endpoint) return false;
    const price = endpointPriceUsd(r);
    if (price > MAX_AUTO_PRICE_USD) return false;
    const text = `${r.provider} ${r.endpoint} ${r.description || ''}`;
    if (spec.avoidEndpoint && spec.avoidEndpoint.test(r.endpoint)) return false;
    return /tiktok/i.test(text);
  });
  return filtered.sort((a, b) => {
    const aFree = endpointPriceUsd(a) === 0 ? 1 : 0;
    const bFree = endpointPriceUsd(b) === 0 ? 1 : 0;
    if (aFree !== bFree) return bFree - aFree;

    const aMatch = spec.endpointHint.test(a.endpoint) ? 1 : 0;
    const bMatch = spec.endpointHint.test(b.endpoint) ? 1 : 0;
    if (aMatch !== bMatch) return bMatch - aMatch;

    const aPref = spec.preferProviders.indexOf(String(a.provider).toLowerCase());
    const bPref = spec.preferProviders.indexOf(String(b.provider).toLowerCase());
    const aPrefRank = aPref === -1 ? 99 : aPref;
    const bPrefRank = bPref === -1 ? 99 : bPref;
    if (aPrefRank !== bPrefRank) return aPrefRank - bPrefRank;

    const pDiff = endpointPriceUsd(a) - endpointPriceUsd(b);
    if (Math.abs(pDiff) > 0.00001) return pDiff;
    return Number(b.score || 0) - Number(a.score || 0);
  });
}

async function resolveEndpoint(intent, { apiKey, fetchImpl, forceRefresh = false } = {}) {
  const spec = INTENT_SPECS[intent];
  if (!spec) throw new Error(`unknown_intent_${intent}`);
  const cached = _endpointCache.get(intent);
  if (!forceRefresh && cached && (Date.now() - cached.at) < CACHE_TTL_MS) return cached.candidates;

  const disc = await monidRequest('/v1/discover', {
    method: 'POST',
    body: { query: spec.discoverQuery, limit: 12 },
    apiKey,
    fetchImpl,
  });
  if (!disc.ok || !disc.data) {
    const err = new Error((disc.data && disc.data.message) || `monid_discover_http_${disc.status}`);
    err.status = disc.status || 502;
    throw err;
  }
  const ranked = rankDiscoveredEndpoints(disc.data.results || [], spec).slice(0, 3);
  const inspected = [];
  for (const item of ranked) {
    const ins = await monidRequest('/v1/inspect', {
      method: 'POST',
      body: { provider: item.provider, endpoint: item.endpoint },
      apiKey,
      fetchImpl,
    }).catch(() => ({ ok: false }));
    const detail = (ins && ins.ok && ins.data) ? ins.data : item;
    inspected.push({
      provider: item.provider,
      endpoint: item.endpoint,
      description: detail.description || item.description || '',
      priceUsd: endpointPriceUsd(detail.price ? detail : item),
      inputSchema: detail.inputSchema || detail.input_schema || detail.schema || detail.parameters || null,
    });
  }
  if (inspected.length) _endpointCache.set(intent, { at: Date.now(), candidates: inspected });
  return inspected;
}

function buildAdaptedInput(intent, params, schema) {
  const props = (schema && typeof schema === 'object')
    ? (schema.properties || (schema.input && schema.input.properties) || schema)
    : null;
  const keys = props && typeof props === 'object' ? Object.keys(props) : [];
  const out = {};
  const setFirst = (candidates, value) => {
    if (value === undefined || value === null || value === '') return false;
    if (keys.length) {
      const hit = candidates.find(c => keys.includes(c));
      if (hit) {
        const def = props[hit];
        out[hit] = (def && def.type === 'array' && !Array.isArray(value)) ? [value] : value;
        return true;
      }
    }
    return false;
  };

  if (intent === 'videos') {
    const q = String(params.query || '').trim();
    const cleanTag = q.replace(/^#/, '');
    if (!setFirst(['query', 'keyword', 'keywords', 'searchQuery', 'searchQueries', 'searchTerms', 'q', 'hashtag', 'hashtags'], q)) {
      out.query = q;
    } else if (out.hashtag || out.hashtags) {
      if (out.hashtag) out.hashtag = cleanTag;
      if (out.hashtags) out.hashtags = [cleanTag];
    }
    const limit = Math.min(30, Math.max(5, Number(params.limit) || 15));
    if (!setFirst(['limit', 'count', 'maxItems', 'resultsPerPage', 'maxResults', 'size'], limit)) {
      out.limit = limit;
    }
    if (params.postedWithin) setFirst(['postedWithin', 'publishTime', 'dateRange', 'timeRange'], params.postedWithin);
    if (params.sortBy) setFirst(['sortBy', 'sort', 'sortType', 'orderBy'], params.sortBy);
  } else if (intent === 'comments') {
    const url = String(params.videoUrl || '').trim();
    const id = String(params.videoId || extractTikTokVideoId(url) || '').trim();
    const filledUrl = url && setFirst(['url', 'videoUrl', 'video_url', 'postURLs', 'postUrl', 'tiktokUrl', 'link'], url);
    const filledId = id && setFirst(['videoId', 'video_id', 'aweme_id', 'awemeId', 'itemId', 'id'], id);
    if (!filledUrl && !filledId) {
      if (url) out.url = url;
      if (id) out.videoId = id;
    }
    const limit = Math.min(50, Math.max(10, Number(params.limit) || 20));
    if (!setFirst(['limit', 'count', 'commentsPerPost', 'maxComments', 'maxItems'], limit)) {
      out.limit = limit;
    }
  } else if (intent === 'profile') {
    const handle = String(params.username || '').replace(/^@/, '').trim();
    if (!setFirst(['username', 'uniqueId', 'handle', 'user', 'profiles', 'profile'], handle)) {
      out.username = handle;
    }
  } else if (intent === 'users') {
    const q = String(params.query || '').trim();
    if (!setFirst(['query', 'keyword', 'keywords', 'searchQuery', 'q'], q)) {
      out.query = q;
    }
    const limit = Math.min(30, Math.max(5, Number(params.limit) || 15));
    if (!setFirst(['limit', 'count', 'maxItems', 'maxResults'], limit)) {
      out.limit = limit;
    }
  }
  return out;
}

async function runMonidEndpoint(provider, endpoint, input, { apiKey, fetchImpl, maxPollMs = 24000, pollIntervalMs = 2000 } = {}) {
  const res = await monidRequest('/v1/run', {
    method: 'POST',
    body: { provider, endpoint, input },
    apiKey,
    fetchImpl,
  });
  let data = res.data || {};
  if (res.status === 202 && data.runId) {
    const started = Date.now();
    while ((Date.now() - started) < maxPollMs) {
      await new Promise(r => setTimeout(r, pollIntervalMs));
      const poll = await monidRequest(`/v1/runs/${encodeURIComponent(data.runId)}`, { apiKey, fetchImpl });
      data = poll.data || {};
      if (['COMPLETED', 'FAILED', 'BLOCKED', 'STOPPED', 'TIMED_OUT'].includes(data.status)) break;
    }
  }
  const providerHttp = (data.providerResponse && data.providerResponse.httpStatus) || res.status;
  const failed = !res.ok && res.status !== 202
    || ['FAILED', 'BLOCKED', 'STOPPED', 'TIMED_OUT'].includes(data.status)
    || (providerHttp >= 400);
  return {
    ok: !failed,
    status: data.status || (res.ok ? 'COMPLETED' : 'ERROR'),
    httpStatus: res.status,
    providerHttpStatus: providerHttp,
    provider,
    endpoint,
    runId: data.runId || null,
    costUsd: data.cost && data.cost.amount ? Number(data.cost.amount.value || 0) : 0,
    reason: data.reason || data.message || null,
    output: data.output !== undefined ? data.output : data,
  };
}

async function runIntentWithFallback(intent, params, opts = {}) {
  const candidates = await resolveEndpoint(intent, opts);
  if (!candidates.length) {
    const err = new Error('monid_no_endpoint_found');
    err.status = 502;
    throw err;
  }
  let lastRun = null;
  for (const cand of candidates) {
    const adapted = buildAdaptedInput(intent, params, cand.inputSchema);
    const run = await runMonidEndpoint(cand.provider, cand.endpoint, adapted, opts);
    lastRun = run;
    if (run.ok && run.output != null) return run;
  }
  return lastRun;
}

// ── TIKTOK NORMALIZERS & MARKETING INTELLIGENCE ──────────────────────────────
function extractTikTokVideoId(value) {
  const s = String(value || '').trim();
  if (/^\d{15,22}$/.test(s)) return s;
  const m = s.match(/\/(?:video|photo)\/(\d{15,22})/i) || s.match(/[?&](?:item_id|aweme_id|video_id)=(\d{15,22})/i);
  return m ? m[1] : '';
}

function cleanHandle(v) {
  return String(v || '').replace(/^@+/, '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 60);
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function findArray(raw, preferredKeys, depth = 0) {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'object' || depth > 4) return [];
  for (const k of preferredKeys) {
    if (Array.isArray(raw[k])) return raw[k];
  }
  for (const k of ['data', 'result', 'results', 'output', 'body', 'payload']) {
    if (raw[k] && typeof raw[k] === 'object') {
      const found = findArray(raw[k], preferredKeys, depth + 1);
      if (found.length) return found;
    }
  }
  return [];
}

function normalizeVideos(raw) {
  const rows = findArray(raw, ['videos', 'items', 'aweme_list', 'posts', 'list', 'videoList']);
  const seen = new Set();
  const out = [];
  for (const item of rows) {
    if (!item || typeof item !== 'object') continue;
    const v = item.item || item.video_info || item.aweme_info || item;
    const author = v.author || v.authorMeta || v.user || {};
    const stats = v.stats || v.statistics || v.statsV2 || {};
    const id = String(v.id || v.aweme_id || v.videoId || extractTikTokVideoId(v.webVideoUrl || v.url || v.share_url) || '');
    const handle = cleanHandle(author.uniqueId || author.unique_id || author.username || author.name || v.authorUsername || '');
    const url = String(v.webVideoUrl || v.url || v.share_url || (handle && id ? `https://www.tiktok.com/@${handle}/video/${id}` : ''));
    const key = id || url;
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const views = num(stats.playCount || stats.play_count || v.playCount || v.views || v.play_count);
    const likes = num(stats.diggCount || stats.digg_count || stats.likeCount || v.diggCount || v.likes);
    const commentsCount = num(stats.commentCount || stats.comment_count || v.commentCount || v.comments);
    const shares = num(stats.shareCount || stats.share_count || v.shareCount || v.shares);
    const authorFollowers = num(author.followerCount || author.follower_count || author.fans || (v.authorStats && v.authorStats.followerCount));
    const engagementRate = views > 0 ? Math.round(((likes + commentsCount * 2 + shares * 3) / views) * 1000) / 10 : 0;
    const createdRaw = v.createTimeISO || v.createTime || v.create_time || v.createdAt || null;
    const createdAt = typeof createdRaw === 'number'
      ? new Date(createdRaw > 1e12 ? createdRaw : createdRaw * 1000).toISOString()
      : (createdRaw ? String(createdRaw) : null);

    out.push({
      id: id || key,
      url,
      authorHandle: handle,
      authorName: String(author.nickname || author.name || handle || 'Criador').slice(0, 80),
      authorFollowers,
      desc: String(v.desc || v.text || v.title || v.caption || '').replace(/\s+/g, ' ').trim().slice(0, 280),
      views,
      likes,
      commentsCount,
      shares,
      engagementRate,
      createdAt,
      isViral: views >= 50000 || likes >= 3000 || engagementRate >= 8,
    });
  }
  return out.sort((a, b) => (b.commentsCount * 20 + b.views * 0.01 + b.likes) - (a.commentsCount * 20 + a.views * 0.01 + a.likes));
}

// ── PT-BR & EN LEAD INTENT SCORER FOR COMMENTS ───────────────────────────────
const HOT_SIGNALS = [
  { re: /\b(quero|queria|preciso|sonho em|to precisando|tô precisando)\b.{0,28}\b(aprender|estudar|falar|destravar|saber|melhorar|fazer)\b/i, pts: 55, label: 'Quer aprender' },
  { re: /\b(quanto custa|qual o valor|qual o pre[çc]o|tem curso|qual curso|onde fa[çc]o|me ensina|quero aula|quero fazer|como fa[çc]o pra come[çc]ar|como come[çc]o)\b/i, pts: 60, label: 'Interesse em aula/curso' },
  { re: /\b(manda o link|cad[eê] o link|qual o app|qual site|tenho interesse|eu quero|eu preciso|me ajuda)\b/i, pts: 45, label: 'Pediu ajuda/link' },
  { re: /\b(n[aã]o consigo falar|travo na hora|entendo mas n[aã]o falo|tenho vergonha de falar|n[aã]o sei nada de ingl[eê]s|come[çc]ar do zero)\b/i, pts: 50, label: 'Dor clara no inglês' },
];

const WARM_SIGNALS = [
  { re: /\b(ingl[eê]s|english|fluente|flu[eê]ncia|pron[uú]ncia|listening|speaking|vocabul[aá]rio)\b/i, pts: 22, label: 'Tema inglês' },
  { re: /\b(viagem|interc[aâ]mbio|entrevista|trabalho|exterior|eua|estados unidos|canad[aá]|londres|emprego)\b/i, pts: 20, label: 'Objetivo prático' },
  { re: /\b(dica|dicas|m[eé]todo|estudar|praticar|treinar|app|aplicativo|professor|professora)\b/i, pts: 18, label: 'Busca método' },
  { re: /\?/, pts: 12, label: 'Fez pergunta' },
];

function buildLeadDm(displayName, handle, commentText) {
  const first = String(displayName || handle || '').trim().split(/\s+/)[0].replace(/[^a-zA-ZÀ-ÿ0-9_-]/g, '');
  const greeting = first ? `Oi ${first}!` : 'Oi!';
  const lower = String(commentText || '').toLowerCase();
  if (/entrevista|trabalho|emprego/.test(lower)) {
    return `${greeting} Vi seu comentário no TikTok sobre inglês pro trabalho/entrevista. Sou o Luis, professor do Capy English — temos uma trilha focada em conversação e entrevistas que dá pra testar de graça. Qual é seu maior desafio hoje no inglês?`;
  }
  if (/travo|vergonha|n[aã]o consigo falar|entendo mas/.test(lower)) {
    return `${greeting} Vi seu comentário no TikTok sobre travar na hora de falar inglês — isso é super comum! Sou o Luis, professor do Capy English. Criei uma trilha com prática guiada de fala e a Yara (IA de conversação) que dá pra testar grátis. Quer que eu te mande o link?`;
  }
  return `${greeting} Vi seu comentário no TikTok sobre aprender inglês! Sou o Luis, professor do Capy English. Se você quiser, posso te mandar nossa trilha diária gratuita pra você testar hoje mesmo. Me conta: o que você mais quer conseguir fazer em inglês?`;
}

function scoreCommentLead(text, handle = '', displayName = '') {
  const clean = String(text || '').trim();
  let score = 0;
  const matchedSignals = [];
  for (const s of HOT_SIGNALS) {
    if (s.re.test(clean)) { score += s.pts; matchedSignals.push(s.label); }
  }
  for (const s of WARM_SIGNALS) {
    if (s.re.test(clean)) { score += s.pts; matchedSignals.push(s.label); }
  }
  if (clean.length >= 25 && score > 0) score += 8;
  score = Math.min(100, score);
  const intentLevel = score >= 60 ? 'quente' : score >= 30 ? 'morno' : 'comum';
  return {
    intentScore: score,
    intentLevel,
    matchedSignals: [...new Set(matchedSignals)],
    suggestedDm: buildLeadDm(displayName, handle, clean),
  };
}

function normalizeComments(raw, videoUrl = '') {
  const rows = findArray(raw, ['comments', 'items', 'list', 'commentList']);
  const seen = new Set();
  const out = [];
  for (const item of rows) {
    if (!item || typeof item !== 'object') continue;
    const text = String(item.text || item.comment || item.content || '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const user = item.user || item.author || {};
    const handle = cleanHandle(item.uniqueId || item.unique_id || item.username || user.unique_id || user.uniqueId || user.username || '');
    const displayName = String(user.nickname || item.nickname || item.authorName || handle || 'Usuário TikTok').slice(0, 80);
    const cid = String(item.cid || item.id || `${handle}:${text.slice(0, 40)}`);
    if (seen.has(cid)) continue;
    seen.add(cid);

    const lead = scoreCommentLead(text, handle, displayName);
    const createdRaw = item.create_time || item.createTime || item.createTimeISO || item.createdAt || null;
    const createdAt = typeof createdRaw === 'number'
      ? new Date(createdRaw > 1e12 ? createdRaw : createdRaw * 1000).toISOString()
      : (createdRaw ? String(createdRaw) : null);

    out.push({
      commentId: cid,
      handle,
      displayName,
      profileUrl: handle ? `https://www.tiktok.com/@${handle}` : '',
      text: text.slice(0, 500),
      likes: num(item.digg_count || item.diggCount || item.likes),
      createdAt,
      videoUrl: String(videoUrl || ''),
      ...lead,
    });
  }
  return out.sort((a, b) => b.intentScore - a.intentScore || b.likes - a.likes);
}

function classifyInfluencerTier(followers) {
  if (followers >= 500000) return { tier: 'Macro (500k+)', fit: 'Grande alcance' };
  if (followers >= 100000) return { tier: 'Médio (100k–500k)', fit: 'Ótimo p/ campanha' };
  if (followers >= 15000)  return { tier: 'Micro (15k–100k)', fit: 'Ideal p/ parceria' };
  if (followers >= 1000)   return { tier: 'Nano (1k–15k)', fit: 'Alto engajamento' };
  return { tier: 'Iniciante (<1k)', fit: 'Base inicial' };
}

function buildInfluencerDm(displayName, handle) {
  const first = String(displayName || handle || '').trim().split(/\s+/)[0].replace(/[^a-zA-ZÀ-ÿ0-9_-]/g, '');
  const greeting = first ? `Oi ${first}!` : 'Oi!';
  return `${greeting} Adorei seu conteúdo no TikTok! Eu sou o Luis, fundador do Capy English (plataforma interativa de inglês com jogos, trilha diária e conversação por IA). Acho que sua audiência ia curtir muito — topa conversarmos sobre uma parceria ou acesso gratuito pra você conhecer?`;
}

function normalizeInfluencers(raw, { fromVideos = [], minFollowers = 0, maxFollowers = 0 } = {}) {
  const map = new Map();
  const upsert = (entry) => {
    if (!entry.handle) return;
    const prev = map.get(entry.handle);
    if (!prev) {
      map.set(entry.handle, entry);
      return;
    }
    prev.followers = Math.max(prev.followers, entry.followers);
    prev.totalLikes = Math.max(prev.totalLikes, entry.totalLikes);
    prev.sampleVideos += entry.sampleVideos;
    prev.sampleViews += entry.sampleViews;
    if (!prev.bio && entry.bio) prev.bio = entry.bio;
    if (!prev.topVideoUrl && entry.topVideoUrl) prev.topVideoUrl = entry.topVideoUrl;
  };

  // 1) Direct profile/user rows
  const userRows = findArray(raw, ['users', 'userList', 'items', 'creators', 'profiles', 'list']);
  const singleUser = raw && typeof raw === 'object' && !Array.isArray(raw) && (raw.user || raw.userInfo || raw.uniqueId || raw.unique_id)
    ? [raw.userInfo || raw]
    : [];
  for (const row of [...userRows, ...singleUser]) {
    if (!row || typeof row !== 'object') continue;
    const u = row.user || row.user_info || row.author || row;
    const st = row.stats || row.statsV2 || u.stats || {};
    const handle = cleanHandle(u.uniqueId || u.unique_id || u.username || '');
    if (!handle) continue;
    const followers = num(st.followerCount || st.follower_count || u.followerCount || u.follower_count || u.fans);
    const totalLikes = num(st.heartCount || st.heart || u.heartCount || u.total_favorited);
    const videoCount = num(st.videoCount || st.video_count || u.videoCount || u.aweme_count);
    upsert({
      handle,
      displayName: String(u.nickname || u.name || handle).slice(0, 80),
      bio: String(u.signature || u.bio || '').replace(/\s+/g, ' ').trim().slice(0, 240),
      verified: Boolean(u.verified),
      followers,
      totalLikes,
      videoCount,
      sampleVideos: 0,
      sampleViews: 0,
      topVideoUrl: '',
    });
  }

  // 2) Aggregate creators discovered via niche videos
  for (const v of fromVideos) {
    if (!v.authorHandle) continue;
    upsert({
      handle: v.authorHandle,
      displayName: v.authorName || v.authorHandle,
      bio: '',
      verified: false,
      followers: num(v.authorFollowers),
      totalLikes: num(v.likes),
      videoCount: 0,
      sampleVideos: 1,
      sampleViews: num(v.views),
      topVideoUrl: v.url || '',
    });
  }

  const list = [...map.values()].map(c => {
    const avgViews = c.sampleVideos > 0 ? Math.round(c.sampleViews / c.sampleVideos) : 0;
    const { tier, fit } = classifyInfluencerTier(c.followers);
    return {
      ...c,
      avgViews,
      tier,
      fit,
      profileUrl: `https://www.tiktok.com/@${c.handle}`,
      suggestedDm: buildInfluencerDm(c.displayName, c.handle),
    };
  }).filter(c => {
    if (minFollowers > 0 && c.followers > 0 && c.followers < minFollowers) return false;
    if (maxFollowers > 0 && c.followers > maxFollowers) return false;
    return true;
  });

  return list.sort((a, b) => (b.followers || b.avgViews) - (a.followers || a.avgViews));
}

function clearEndpointCache() {
  _endpointCache.clear();
}

module.exports = {
  MONID_BASE_URL,
  MAX_AUTO_PRICE_USD,
  getApiKey,
  isConfigured,
  monidRequest,
  getStatus,
  rankDiscoveredEndpoints,
  resolveEndpoint,
  buildAdaptedInput,
  runMonidEndpoint,
  runIntentWithFallback,
  extractTikTokVideoId,
  normalizeVideos,
  scoreCommentLead,
  normalizeComments,
  classifyInfluencerTier,
  normalizeInfluencers,
  clearEndpointCache,
};
