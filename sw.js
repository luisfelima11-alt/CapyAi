// ════════════════════════════════════════════════════════════════════════════
// CAPY ENGLISH SERVICE WORKER v5
// ════════════════════════════════════════════════════════════════════════════
// Regras (aprendido com o SW antigo que servia conteúdo velho):
//  - HTML NUNCA é cacheado. Navegações vão sempre à rede; se offline → offline.html.
//  - /api/ passa direto, sempre.
//  - IMAGENS/mídia: cache-first (mudam de nome quando mudam; exceção: PRECACHE).
//  - JS/CSS (v5, 18/dez/2026): cache-first SÓ quando a URL tem ?v= (do próprio site,
//    GET, resposta 200 'basic'). O ?v= muda quando o arquivo muda, então endereço novo
//    = rede. JS/CSS sem ?v= passa direto para a rede, como antes.
//    Rede de segurança para quem mudar um JS e ESQUECER de trocar o ?v=: a cópia com
//    mais de 1 dia (header Date) é servida e atualizada em segundo plano; o aluno
//    recebe o arquivo novo na visita seguinte. Por isso: mudou o JS/CSS, troque o ?v=.
//  - Teto: o cache de código guarda só a versão mais nova de cada arquivo e no máximo
//    LIMITE_CODIGO entradas (as mais antigas saem primeiro).
//  - A decisão de cada pedido fica em funções puras (destinoDoPedido, deveGuardar,
//    respostaGuardavel), testadas em tests/sw-cache.test.js.
//  - Push notifications: handlers de push e notificationclick.
// ════════════════════════════════════════════════════════════════════════════

// v3: troca do ícone do app. As imagens são cache-first partindo do princípio
// de que "mudam de nome quando mudam" — o icon-192 é a exceção, tem nome fixo.
// Sem subir a versão aqui, quem já instalou ficaria com o ícone antigo.
// v4 (6/dez/2026): a home e o login paravam de apagar o worker a cada visita
// (o components.js registrava de novo logo depois). Subir a versão faz todo
// aparelho trocar de worker e o activate apagar os caches antigos.
// v5 (18/dez/2026): JS/CSS com ?v= em cache-first. O yara-avatar.png e as
// assets/skins/*.png foram recomprimidos com o MESMO nome: subir a versão apaga as
// cópias pesadas que os aparelhos já tinham.
const CACHE = 'capy-v5';
const CACHE_CODIGO = CACHE + '-codigo';
const CACHES_ATUAIS = [CACHE, CACHE_CODIGO];
const LIMITE_CODIGO = 300;
const REVALIDAR_DEPOIS_MS = 24 * 60 * 60 * 1000;
const PRECACHE = ['/offline.html', '/icon-192.png'];

const RE_MIDIA = /\.(png|jpg|jpeg|gif|webp|svg|ico|mp3|mp4)$/;
const RE_CODIGO = /\.(js|css)$/;

// O que fazer com um pedido: 'passar' (o worker não responde: vai à rede como sem
// worker), 'navegacao', 'midia' (cache-first) ou 'codigo' (cache-first por ?v=).
function destinoDoPedido(href, method, mode, origem, temRange) {
    if (method !== 'GET') return 'passar';
    let url;
    try { url = new URL(href); } catch (_) { return 'passar'; }
    if (url.origin !== origem) return 'passar';
    if (url.pathname.startsWith('/api/')) return 'passar'; // API: sempre rede
    if (mode === 'navigate') return 'navegacao';
    // Pedido com Range (o Safari pede video assim): passa direto. Devolver o
    // arquivo inteiro do cache (200) num pedido de faixa faz o Safari recusar o
    // video, e uma resposta 206 nem pode ser guardada no cache.
    if (temRange) return 'passar';
    if (RE_MIDIA.test(url.pathname)) return 'midia';
    if (deveGuardar(href, method, mode, origem)) return 'codigo';
    return 'passar';
}

// JS/CSS do próprio site, GET, com ?v= não vazio. Nada de HTML, /api/ ou navegação.
function deveGuardar(href, method, mode, origem) {
    if (method !== 'GET' || mode === 'navigate') return false;
    let url;
    try { url = new URL(href); } catch (_) { return false; }
    if (url.origin !== origem) return false;
    if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return false;
    if (!RE_CODIGO.test(url.pathname)) return false;
    return !!url.searchParams.get('v');
}

// Só 200 do próprio site ('basic'); opaca, redirecionada, 206, 304 ou erro: não.
function respostaGuardavel(res) {
    return !!res && res.status === 200 && res.type === 'basic' && !res.redirected;
}

// Cópia guardada há mais de REVALIDAR_DEPOIS_MS (ou sem Date): atualizar em 2º plano.
function precisaRevalidar(dataHeader, agora) {
    const t = Date.parse(dataHeader || '');
    return !Number.isFinite(t) || agora - t > REVALIDAR_DEPOIS_MS;
}

// Quais chaves apagar depois de guardar `novaHref`: as outras versões do mesmo
// arquivo e, passando do limite, as mais antigas (cache.keys() vem na ordem em que
// entraram).
function chavesParaApagar(hrefs, novaHref, limite) {
    const caminho = h => { try { const u = new URL(h); return u.origin + u.pathname; } catch (_) { return h; } };
    const alvo = caminho(novaHref);
    const apagar = hrefs.filter(h => h !== novaHref && caminho(h) === alvo);
    const restantes = hrefs.filter(h => !apagar.includes(h));
    const excesso = restantes.length - limite;
    if (excesso > 0) apagar.push(...restantes.filter(h => h !== novaHref).slice(0, excesso));
    return apagar;
}

async function guardarCodigo(href, res) {
    const cache = await caches.open(CACHE_CODIGO);
    await cache.put(href, res);
    const hrefs = (await cache.keys()).map(r => r.url);
    await Promise.all(chavesParaApagar(hrefs, href, LIMITE_CODIGO).map(h => cache.delete(h)));
}

async function atualizarCodigo(href) {
    try {
        const res = await fetch(href, { cache: 'no-cache', credentials: 'same-origin' });
        if (respostaGuardavel(res)) await guardarCodigo(href, res);
    } catch (_) { /* offline: fica a cópia que já está */ }
}

function responderCodigo(event) {
    const href = event.request.url;
    event.respondWith((async () => {
        let guardada;
        try {
            const cache = await caches.open(CACHE_CODIGO);
            guardada = await cache.match(href, { ignoreVary: true });
        } catch (_) { guardada = undefined; }
        if (guardada) {
            if (precisaRevalidar(guardada.headers.get('date'), Date.now())) {
                event.waitUntil(atualizarCodigo(href));
            }
            return guardada;
        }
        const res = await fetch(event.request);
        if (respostaGuardavel(res)) {
            event.waitUntil(guardarCodigo(href, res.clone()).catch(() => {}));
        }
        return res;
    })());
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter(k => !CACHES_ATUAIS.includes(k)).map(k => caches.delete(k)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    const destino = destinoDoPedido(req.url, req.method, req.mode, self.location.origin, req.headers.has('range'));
    if (destino === 'passar') return;

    // Navegações (HTML): rede sempre; offline → página offline
    if (destino === 'navegacao') {
        event.respondWith(
            fetch(req).catch(() => caches.match('/offline.html'))
        );
        return;
    }

    if (destino === 'codigo') { responderCodigo(event); return; }

    // Imagens e mídia: cache-first (seguro — assets trocam de nome/versão)
    event.respondWith((async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        try {
            const res = await fetch(req);
            if (res.ok) {
                const clone = res.clone();
                caches.open(CACHE).then(c => c.put(req, clone));
            }
            return res;
        } catch (e) {
            return cached || Response.error();
        }
    })());
});

// ── Push notifications ───────────────────────────────────────────────────────
self.addEventListener('push', (event) => {
    let data = {};
    try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
    const title = data.title || 'Capy English 🐾';
    const options = {
        body: data.body || 'A Yara está esperando você para praticar!',
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: data.tag || 'capy-reminder',
        data: { url: data.url || '/learn.html' },
        renotify: true
    };
    event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const requestedUrl = (event.notification.data && event.notification.data.url) || '/learn.html';
    let url = '/learn.html';
    try {
        const parsed = new URL(requestedUrl, self.location.origin);
        if (parsed.origin === self.location.origin) url = parsed.pathname + parsed.search;
    } catch (_) {}
    event.waitUntil((async () => {
        const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clientList) {
            if ('focus' in client) { await client.focus(); client.navigate(url); return; }
        }
        await self.clients.openWindow(url);
    })());
});
