/* Google Analytics 4 e pixel da Meta com aviso de cookies (LGPD), regra do Luis em 19/out/2026.
 * Pixel da Meta e analytics da Vercel: pedido do Luis em 31/dez/2026, para medir os anúncios.
 *
 * Nada do Google carrega antes de o visitante aceitar: o gtag.js só é baixado depois do
 * "Aceitar" (Consent Mode no modo básico). Recusar fica guardado e o aviso não volta.
 * A escolha mora em localStorage.capyCookies ('aceito' | 'recusado'), e
 * CapyAnalytics.preferencias() reabre o aviso (link na política de privacidade).
 *
 * Eventos: os do funil próprio (window.capyTrack, components.js) vão também para o GA com o
 * mesmo nome, e os cliques em checkout (Kiwify) e WhatsApp viram begin_checkout e
 * generate_lead. Nunca vai dado pessoal: só o nome do evento e o id da lição.
 *
 * Pixel da Meta (META_PIXEL_ID): mesmo aviso, mesma regra. Só carrega depois do "Aceitar".
 * Eventos: PageView; CompleteRegistration quando uma conta nasce (marca capyContaNova, gravada pelo
 * cadastro por e-mail, ou #conta-nova na volta do Google); InitiateCheckout na Kiwify; Lead no WhatsApp.
 * Nunca vai dado pessoal à Meta: nem nome, nem e-mail, nem o que o aluno escreve.
 *
 * Analytics da Vercel: não usa cookie, então carrega sem o aviso (só conta visitas e de onde vêm).
 * Precisa estar ligado no projeto da Vercel (Analytics → Enable).
 *
 * Fora do domínio de produção (Preview, localhost) não faz nada. GA e pixel ligam cada um com o seu ID.
 */
(function () {
    if (window.CapyAnalytics) return;

    const GA_ID = 'G-XXXXXXXXXX';   // trocar pelo ID do fluxo da Web (Admin → Fluxos de dados)
    const META_PIXEL_ID = '1199430359267999';   // conjunto de dados "Capy English - site" (conta Capy Yara)
    const DOMINIOS = ['www.capyenglish.com.br', 'capyenglish.com.br'];
    const CHAVE = 'capyCookies';
    const CONTA_NOVA = 'capyContaNova';

    const noSite = DOMINIOS.includes(location.hostname) && window.top === window.self;
    const gaAtivo = noSite && /^G-[A-Z0-9]{6,12}$/.test(GA_ID) && GA_ID !== 'G-XXXXXXXXXX';
    const metaAtivo = noSite && /^\d{10,20}$/.test(META_PIXEL_ID);
    const ativo = gaAtivo || metaAtivo;

    let carregado = false;
    let contaNovaAgora = false;
    const fila = [];

    function lerEscolha() { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } }
    function gravarEscolha(v) { try { localStorage.setItem(CHAVE, v); } catch (e) {} }

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }

    // Analytics da Vercel: sem cookie e sem dado pessoal, então não espera o aviso.
    function carregarVercel() {
        if (!noSite || window.va) return;
        window.va = function () { (window.vaq = window.vaq || []).push(arguments); };
        const v = document.createElement('script');
        v.defer = true;
        v.src = '/_vercel/insights/script.js';
        document.head.appendChild(v);
    }

    // Código base do pixel da Meta (o mesmo do Gerenciador de Eventos, sem script inline).
    function carregarMeta() {
        if (!metaAtivo || window.fbq) return;
        const f = window.fbq = function () {
            f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments);
        };
        if (!window._fbq) window._fbq = f;
        f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
        const s = document.createElement('script');
        s.async = true;
        s.src = 'https://connect.facebook.net/en_US/fbevents.js';
        document.head.appendChild(s);
        window.fbq('init', META_PIXEL_ID);
        window.fbq('track', 'PageView');
    }

    function meta(nome) {
        if (carregado && metaAtivo && window.fbq) window.fbq('track', nome);
    }

    // A conta nasceu agora: o cadastro por e-mail grava a marca, e a volta do Google
    // chega com #conta-nova. Conta uma vez só, e só depois do "Aceitar".
    function contaNova() {
        let nova = false;
        if (location.hash === '#conta-nova') {
            nova = true;
            try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        }
        try {
            const marca = Number(localStorage.getItem(CONTA_NOVA) || 0);
            if (marca) {
                localStorage.removeItem(CONTA_NOVA);
                if (Date.now() - marca < 30 * 60000) nova = true;
            }
        } catch (e) {}
        return nova;
    }

    function carregar() {
        if (carregado || !ativo) return;
        carregado = true;
        if (gaAtivo) {
            window.gtag = gtag;
            gtag('consent', 'default', {
                analytics_storage: 'granted', ad_storage: 'denied',
                ad_user_data: 'denied', ad_personalization: 'denied',
            });
            gtag('js', new Date());
            gtag('config', GA_ID);
            const s = document.createElement('script');
            s.async = true;
            s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
            document.head.appendChild(s);
        }
        carregarMeta();
        while (fila.length) { const [n, p] = fila.shift(); if (gaAtivo) gtag('event', n, p); }
        if (contaNovaAgora) { contaNovaAgora = false; meta('CompleteRegistration'); if (gaAtivo) gtag('event', 'sign_up', {}); }
    }

    function apagarCookiesDoGa() {
        const dominio = '.' + location.hostname.replace(/^www\./, '');
        document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => /^_ga/.test(n)).forEach(n => {
            document.cookie = `${n}=; Max-Age=0; path=/; domain=${dominio}`;
            document.cookie = `${n}=; Max-Age=0; path=/`;
        });
        // Cookies do pixel da Meta (_fbp, _fbc).
        document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => /^_fb[pc]$/.test(n)).forEach(n => {
            document.cookie = `${n}=; Max-Age=0; path=/; domain=${dominio}`;
            document.cookie = `${n}=; Max-Age=0; path=/`;
        });
    }

    function evento(nome, params) {
        if (!ativo || !/^[a-z][a-z0-9_]{0,39}$/.test(String(nome))) return;
        const p = {};
        if (params && params.lessonId != null && /^[A-Za-z0-9_.-]{1,40}$/.test(String(params.lessonId))) p.lesson_id = String(params.lessonId);
        if (params && typeof params.valor === 'string' && /^[a-z0-9_-]{1,40}$/.test(params.valor)) p.valor = params.valor;
        if (carregado) { if (gaAtivo) gtag('event', nome, p); }
        else if (lerEscolha() !== 'recusado' && fila.length < 20) fila.push([nome, p]);
    }

    // ── Aviso de cookies ─────────────────────────────────────────────────────
    function botao(texto, primario, acao) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = texto;
        b.style.cssText = 'border:0;border-radius:9999px;padding:10px 18px;font:800 14px "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer;'
            + (primario ? 'background:#ec4899;color:#fff' : 'background:rgba(255,255,255,.14);color:#fff');
        b.addEventListener('click', acao);
        return b;
    }

    function mostrarAviso() {
        if (!ativo || document.getElementById('capy-cookies')) return;
        const caixa = document.createElement('div');
        caixa.id = 'capy-cookies';
        caixa.setAttribute('role', 'dialog');
        caixa.setAttribute('aria-label', 'Aviso de cookies');
        caixa.setAttribute('translate', 'no');
        const celular = window.matchMedia('(max-width: 767px)').matches;
        caixa.style.cssText = 'position:fixed;left:12px;right:12px;z-index:250;margin:0 auto;max-width:640px;'
            + `bottom:calc(env(safe-area-inset-bottom, 0px) + ${celular ? 88 : 16}px);`
            + 'background:#001f3f;color:#fff;border-radius:1.5rem;padding:16px 18px;box-shadow:0 12px 32px rgba(0,31,63,.35);'
            + 'font:500 14px/1.45 "Plus Jakarta Sans",system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:12px;align-items:center';
        const texto = document.createElement('p');
        texto.style.cssText = 'margin:0;flex:1 1 260px';
        texto.append('🍪 Usamos cookies do Google Analytics e do pixel da Meta (Facebook e Instagram) para entender como o site é usado e medir nossos anúncios. ');
        const link = document.createElement('a');
        link.href = '/privacidade.html#cookies';
        link.textContent = 'Saiba mais';
        link.style.cssText = 'color:#f9a8d4;font-weight:800';
        texto.appendChild(link);
        const acoes = document.createElement('div');
        acoes.style.cssText = 'display:flex;gap:8px;margin-left:auto';
        acoes.append(
            botao('Recusar', false, () => { gravarEscolha('recusado'); fila.length = 0; apagarCookiesDoGa(); caixa.remove(); }),
            botao('Aceitar', true, () => { gravarEscolha('aceito'); caixa.remove(); carregar(); }),
        );
        caixa.append(texto, acoes);
        document.body.appendChild(caixa);
    }

    function preferencias() {
        if (!ativo) return;
        const antes = lerEscolha();
        try { localStorage.removeItem(CHAVE); } catch (e) {}
        if (antes === 'aceito' && carregado) {
            // Para de medir já; o gtag.js e o pixel carregados só saem com um novo carregamento da página.
            if (gaAtivo) gtag('consent', 'update', { analytics_storage: 'denied' });
            if (window.fbq) window.fbq('consent', 'revoke');
        }
        mostrarAviso();
    }

    // ── Liga nos eventos que o site já tem ───────────────────────────────────
    function ligarEventos() {
        const original = window.capyTrack;
        if (typeof original === 'function' && !original.__capyGa) {
            const embrulhado = function (event, meta) {
                try { evento(event, meta); } catch (e) {}
                return original.apply(this, arguments);
            };
            embrulhado.__capyGa = true;
            window.capyTrack = embrulhado;
        }
        document.addEventListener('click', e => {
            const a = e.target && e.target.closest && e.target.closest('a[href]');
            if (!a) return;
            const href = a.getAttribute('href') || '';
            if (/kiwify\.com|pay\.kiwify/i.test(href)) { evento('begin_checkout', {}); meta('InitiateCheckout'); }
            else if (/wa\.me|api\.whatsapp\.com/i.test(href)) { evento('generate_lead', { valor: 'whatsapp' }); meta('Lead'); }
        }, true);
    }

    window.CapyAnalytics = { evento, preferencias, ativo };

    function iniciar() {
        carregarVercel();
        if (!ativo) return;
        contaNovaAgora = contaNova();
        ligarEventos();
        const escolha = lerEscolha();
        if (escolha === 'aceito') carregar();
        else if (escolha !== 'recusado') mostrarAviso();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();
