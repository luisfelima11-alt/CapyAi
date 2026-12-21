// Smart Notebook (smart_notebook.html), 1/dez/2026.
//
// As palavras salvas pelo "＋ Smart Notebook" do balão de tradução moram na
// memória do aluno (linha mem_<id>, GET /api/memory): uma palavra está no
// caderno quando salvaEm > removidaEm. Sem conta, ficam no aparelho
// (CapyNotebook.LOCAL) e são importadas aqui quando o aluno entra.
//
// Revisão do dia: até 5 palavras vencidas (srs.nextDue <= agora, não
// dominadas), mesma régua das palavras fracas da trilha (lessons.html,
// updateWeakWordSRS): acerto 1 → +1 dia, acerto 2 → +3 dias, acerto 3 →
// dominada; "Não lembrei" zera e a palavra volta logo. Cada resposta vai ao
// servidor com revistaEm, e a revisão mais recente vence na união.
(function () {
    'use strict';
    const $ = id => document.getElementById(id);
    const DIA = 24 * 60 * 60 * 1000;
    const POR_SESSAO = 5;
    const IDIOMAS = { en: '🇺🇸 Inglês', fr: '🇫🇷 Francês', es: '🇪🇸 Espanhol', it: '🇮🇹 Italiano', tr: '🇹🇷 Turco' };
    const VOZ = { es: 'es-ES', it: 'it-IT', tr: 'tr-TR', en: 'en-US', fr: 'fr-FR' };

    const nb = window.CapyNotebook;
    const chave = w => String(w || '').trim().toLowerCase();
    const n = v => Number(v) || 0;
    const noCaderno = w => n(w && w.salvaEm) > n(w && w.removidaEm);
    const semAcento = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const status = w => w.mastered ? 'dominada' : (n(w.srs && w.srs.streak) >= 1 ? 'aprendendo' : 'nova');
    const SELO = { nova: '🌱 Nova', aprendendo: '🌿 Aprendendo', dominada: '🌳 Dominada' };
    const vencida = (w, agora) => !w.mastered && n(w.srs && w.srs.nextDue) <= agora;

    let palavras = [];       // só as do caderno
    let logado = false;
    const filtro = { busca: '', status: '', lang: '', origem: '' };

    // ── Dados ───────────────────────────────────────────────────────────────
    function lerLocal() {
        try { return JSON.parse(localStorage.getItem(nb.LOCAL) || '[]') || []; } catch (e) { return []; }
    }
    function gravarLocal(lista) {
        try { localStorage.setItem(nb.LOCAL, JSON.stringify(lista)); } catch (e) {}
    }
    function localComoPalavras() {
        return lerLocal().map(w => ({
            en: w.en, pt: w.pt, ctx: w.ctx, origem: w.origem, lang: w.lang,
            salvaEm: n(w.criadaEm) || 1, removidaEm: 0, mastered: w.mastered === true,
            srs: w.srs || { streak: 0, nextDue: 0 },
        }));
    }

    async function post(url, corpo) {
        const r = await fetch(url, {
            method: 'POST', credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(corpo),
        });
        if (!r.ok) throw new Error('http_' + r.status);
        return r.json().catch(() => ({}));
    }

    async function carregar() {
        logado = nb.logado();
        if (!logado) {
            palavras = localComoPalavras();
            $('nb-visitante').classList.toggle('hidden', !palavras.length);
            return;
        }
        // Quem salvou sem conta e depois entrou: traz as palavras do aparelho.
        const locais = lerLocal();
        if (locais.length) {
            try {
                for (let i = 0; i < locais.length; i += 50) {
                    await post('/api/notebook/importar', { words: locais.slice(i, i + 50) });
                }
                gravarLocal([]);
            } catch (e) { /* tenta de novo na próxima visita */ }
        }
        try {
            const r = await fetch('/api/memory', { credentials: 'same-origin' });
            if (r.status === 401) { logado = false; palavras = localComoPalavras(); return; }
            const d = await r.json();
            palavras = (d.words || []).filter(noCaderno);
        } catch (e) {
            palavras = [];
            $('nb-carregando').textContent = 'Não consegui abrir o caderno agora. Confira sua internet e recarregue.';
            throw e;
        }
        nb.marcar(palavras.map(w => w.en));
    }

    // ── Lista ───────────────────────────────────────────────────────────────
    function fraseDestacada(el, ctx, palavra) {
        el.textContent = '';
        const texto = String(ctx || '');
        if (!texto) return;
        const alvo = chave(palavra);
        const baixo = texto.toLowerCase();
        let i = 0;
        while (alvo) {
            const j = baixo.indexOf(alvo, i);
            if (j < 0) break;
            el.append(texto.slice(i, j));
            const m = document.createElement('mark');
            m.textContent = texto.slice(j, j + alvo.length);
            el.append(m);
            i = j + alvo.length;
        }
        el.append(texto.slice(i));
    }

    function ouvir(w) {
        const t = String(w.en || '');
        const lang = w.lang || 'en';
        try {
            if (lang === 'en' && typeof window.speakEn === 'function') return window.speakEn(t);
            if (lang === 'fr' && typeof window.speakFr === 'function') return window.speakFr(t);
            if (!('speechSynthesis' in window)) return;
            speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(t);
            u.lang = VOZ[lang] || 'en-US';
            u.rate = 0.9;
            speechSynthesis.speak(u);
        } catch (e) {}
    }

    function preencherSelects() {
        const sel = $('nb-idioma'), selO = $('nb-origem');
        const langs = [...new Set(palavras.map(w => w.lang || 'en'))];
        sel.length = 1;
        langs.forEach(l => sel.add(new Option(IDIOMAS[l] || l, l)));
        sel.classList.toggle('hidden', langs.length < 2);
        const origens = [...new Set(palavras.map(w => (w.origem && w.origem.titulo) || '').filter(Boolean))].sort();
        selO.length = 1;
        origens.forEach(o => selO.add(new Option(o, o)));
        selO.classList.toggle('hidden', origens.length < 2);
        if (langs.length < 2 || !langs.includes(filtro.lang)) filtro.lang = '';
        if (origens.length < 2 || !origens.includes(filtro.origem)) filtro.origem = '';
        sel.value = filtro.lang;
        selO.value = filtro.origem;
    }

    function atualizarStatus() {
        $('nb-status').querySelectorAll('[data-status]').forEach(b => {
            const ativo = b.dataset.status === filtro.status;
            b.classList.toggle('ativo', ativo);
            b.setAttribute('aria-pressed', String(ativo));
        });
    }

    function passaNoFiltro(w) {
        if (filtro.status && status(w) !== filtro.status) return false;
        if (filtro.lang && (w.lang || 'en') !== filtro.lang) return false;
        if (filtro.origem && ((w.origem && w.origem.titulo) || '') !== filtro.origem) return false;
        if (filtro.busca) {
            const alvo = semAcento([w.en, w.pt, w.ctx, w.origem && w.origem.titulo].join(' '));
            if (!semAcento(filtro.busca).split(/\s+/).every(termo => alvo.includes(termo))) return false;
        }
        return true;
    }

    function cartaoPalavra(w) {
        const art = document.createElement('article');
        art.className = 'nb-palavra rounded-[1.5rem] bg-white p-5 shadow-sm';
        art.dataset.en = chave(w.en);

        const topo = document.createElement('div');
        topo.className = 'flex items-start justify-between gap-3';
        const txt = document.createElement('div');
        txt.className = 'min-w-0';
        const h = document.createElement('h3');
        h.className = 'text-xl font-black break-words';
        h.textContent = w.en;
        const pt = document.createElement('p');
        pt.className = 'text-pink-600 font-bold';
        pt.textContent = w.pt || '';
        txt.append(h, pt);

        const botoes = document.createElement('div');
        botoes.className = 'flex gap-2 shrink-0';
        const bOuvir = document.createElement('button');
        bOuvir.type = 'button';
        bOuvir.className = 'nb-btn nb-ouvir w-10 h-10 bg-pink-50 text-pink-500 flex items-center justify-center';
        bOuvir.title = 'Ouvir';
        bOuvir.setAttribute('aria-label', 'Ouvir ' + w.en);
        bOuvir.innerHTML = '<span class="material-symbols-outlined">volume_up</span>';
        bOuvir.addEventListener('click', () => ouvir(w));
        const bTirar = document.createElement('button');
        bTirar.type = 'button';
        bTirar.className = 'nb-btn nb-remover w-10 h-10 bg-slate-100 text-slate-500 flex items-center justify-center';
        bTirar.title = 'Tirar do caderno';
        bTirar.setAttribute('aria-label', 'Tirar ' + w.en + ' do caderno');
        bTirar.innerHTML = '<span class="material-symbols-outlined">delete</span>';
        bTirar.addEventListener('click', () => remover(w, bTirar));
        botoes.append(bOuvir, bTirar);
        topo.append(txt, botoes);
        art.append(topo);

        if (w.ctx) {
            const c = document.createElement('p');
            c.className = 'nb-ctx mt-3 text-slate-600 text-sm italic';
            fraseDestacada(c, w.ctx, w.en);
            art.append(c);
        }

        const rodape = document.createElement('div');
        rodape.className = 'mt-3 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500';
        const selo = document.createElement('span');
        selo.className = 'nb-selo rounded-full bg-slate-100 px-3 py-1';
        selo.textContent = SELO[status(w)];
        rodape.append(selo);
        if (w.lang && w.lang !== 'en') {
            const l = document.createElement('span');
            l.className = 'rounded-full bg-slate-100 px-3 py-1';
            l.textContent = IDIOMAS[w.lang] || w.lang;
            rodape.append(l);
        }
        if (w.origem && (w.origem.titulo || w.origem.url)) {
            const o = document.createElement(w.origem.url ? 'a' : 'span');
            o.className = 'rounded-full bg-slate-100 px-3 py-1 hover:text-pink-500 truncate max-w-[16rem]';
            o.textContent = '📍 ' + (w.origem.titulo || 'Ver aula');
            if (w.origem.url) o.href = w.origem.url;   // o servidor só guarda endereço relativo do site
            rodape.append(o);
        }
        art.append(rodape);
        return art;
    }

    function desenhar() {
        $('nb-carregando').classList.add('hidden');
        const agora = Date.now();
        $('nb-visitante').classList.toggle('hidden', logado || !palavras.length);
        $('nb-total').textContent = palavras.length;
        const dominadas = palavras.filter(w => w.mastered).length;
        $('nb-dominadas').textContent = dominadas;
        $('nb-dominadas-txt').textContent = dominadas === 1 ? 'dominada' : 'dominadas';
        $('nb-total-txt').textContent = palavras.length === 1 ? 'palavra' : 'palavras';

        const vencidas = palavras.filter(w => vencida(w, agora)).length;
        $('nb-vencidas').textContent = vencidas === 1 ? '1 palavra esperando' : vencidas + ' palavras esperando';
        const nSessao = Math.min(POR_SESSAO, vencidas);
        $('nb-revisar-n').textContent = 'Revisar ' + nSessao + (nSessao === 1 ? ' palavra' : ' palavras');
        $('nb-revisao-card').classList.toggle('hidden', !vencidas || !$('nb-sessao').classList.contains('hidden'));

        const vazio = !palavras.length;
        $('nb-vazio').classList.toggle('hidden', !vazio);
        $('nb-ferramentas').classList.toggle('hidden', vazio);

        const lista = $('nb-lista');
        lista.textContent = '';
        const visiveis = palavras
            .filter(passaNoFiltro)
            .sort((a, b) => n(b.salvaEm) - n(a.salvaEm));
        const filtrando = Object.values(filtro).some(Boolean);
        const qtd = Math.min(POR_SESSAO, visiveis.filter(w => vencida(w, agora)).length);
        $('nb-limpar').classList.toggle('hidden', !filtrando);
        $('nb-contagem').textContent = visiveis.length + ' de ' + palavras.length + (palavras.length === 1 ? ' palavra' : ' palavras');
        const revisar = $('nb-revisar-filtro');
        revisar.classList.toggle('hidden', !filtrando || !qtd || !$('nb-sessao').classList.contains('hidden'));
        revisar.textContent = 'Revisar ' + qtd + (qtd === 1 ? ' pendente' : ' pendentes');
        atualizarStatus();
        visiveis.forEach(w => lista.append(cartaoPalavra(w)));
        $('nb-sem-resultado').classList.toggle('hidden', vazio || visiveis.length > 0);
    }

    async function remover(w, botao) {
        botao.disabled = true;
        try {
            if (logado) {
                const d = await post('/api/notebook/remover', { en: w.en });
                palavras = Array.isArray(d.words) ? d.words : palavras.filter(x => chave(x.en) !== chave(w.en));
            } else {
                gravarLocal(lerLocal().filter(x => chave(x.en) !== chave(w.en)));
                palavras = palavras.filter(x => chave(x.en) !== chave(w.en));
            }
            nb.marcar(palavras.map(x => x.en));
            preencherSelects();
            desenhar();
        } catch (e) {
            botao.disabled = false;
            botao.title = 'Não deu para tirar agora. Tente de novo.';
        }
    }

    // ── Revisão ─────────────────────────────────────────────────────────────
    let fila = [], pos = 0, lembrou = 0;

    function iniciarRevisao(somenteFiltro = false) {
        const agora = Date.now();
        fila = palavras
            .filter(w => vencida(w, agora) && (!somenteFiltro || passaNoFiltro(w)))
            .sort((a, b) => n(a.srs && a.srs.nextDue) - n(b.srs && b.srs.nextDue))
            .slice(0, POR_SESSAO);
        if (!fila.length) return;
        pos = 0; lembrou = 0;
        $('nb-revisao-card').classList.add('hidden');
        $('nb-fim').classList.add('hidden');
        $('nb-sessao').classList.remove('hidden');
        $('nb-revisar-filtro').classList.add('hidden');
        mostrarCartao();
        $('nb-sessao').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function mostrarCartao() {
        const w = fila[pos];
        $('nb-sessao-pos').textContent = (pos + 1) + ' de ' + fila.length;
        $('nb-cartao-palavra').textContent = w.en;
        $('nb-cartao-traducao').textContent = w.pt || '';
        fraseDestacada($('nb-cartao-ctx'), w.ctx, w.en);
        $('nb-cartao-verso').classList.add('hidden');
        $('nb-acoes-verso').classList.add('hidden');
        $('nb-acoes-frente').classList.remove('hidden');
    }

    function virar() {
        $('nb-cartao-verso').classList.remove('hidden');
        $('nb-acoes-frente').classList.add('hidden');
        $('nb-acoes-verso').classList.remove('hidden');
    }

    function aplicarResposta(w, acertou) {
        const agora = Date.now();
        if (acertou) {
            const streak = n(w.srs && w.srs.streak) + 1;
            if (streak >= 3) { w.mastered = true; w.srs = { streak, nextDue: agora }; }
            else w.srs = { streak, nextDue: agora + (streak === 1 ? 1 : 3) * DIA };
        } else {
            w.srs = { streak: 0, nextDue: agora };
        }
        w.revistaEm = agora;
    }

    async function responder(acertou) {
        const w = fila[pos];
        aplicarResposta(w, acertou);
        if (acertou) lembrou++;
        if (logado) {
            post('/api/memory', { words: [w] }).catch(() => {});
        } else {
            gravarLocal(lerLocal().map(x => chave(x.en) === chave(w.en) ? { ...x, srs: w.srs, mastered: w.mastered } : x));
        }
        pos++;
        if (pos < fila.length) return mostrarCartao();
        terminar();
    }

    function terminar() {
        $('nb-sessao').classList.add('hidden');
        $('nb-fim').classList.remove('hidden');
        $('nb-fim-placar').textContent = 'Você lembrou de ' + lembrou + ' de ' + fila.length + ' palavras.';
        // +10 XP uma vez por dia (addXP já conta o dia de estudo na sequência).
        let hoje = '';
        try { hoje = typeof window.capyHojeBR === 'function' ? window.capyHojeBR() : new Date().toISOString().slice(0, 10); } catch (e) {}
        const k = 'capyNotebookXP_' + hoje;
        let pago = false;
        try { pago = localStorage.getItem(k) === '1'; } catch (e) {}
        if (!pago && window.Store && typeof Store.addXP === 'function') {
            Store.addXP(10);
            try { localStorage.setItem(k, '1'); } catch (e) {}
            $('nb-fim-xp').classList.remove('hidden');
        } else {
            $('nb-fim-xp').classList.add('hidden');
        }
        // O passo "Revisão" do Plano de hoje (plano-hoje.js) conta como feito.
        try { localStorage.setItem('capyRevisaoDia', new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })); } catch (e) {}
        try { if (typeof window.capyTrack === 'function') window.capyTrack('notebook_review_done', { total: fila.length, lembrou }); } catch (e) {}
        desenhar();
    }

    function sairDaSessao() {
        $('nb-sessao').classList.add('hidden');
        $('nb-fim').classList.add('hidden');
        desenhar();
    }

    // ── Ligações ────────────────────────────────────────────────────────────
    function limparFiltros() {
        filtro.busca = filtro.lang = filtro.origem = filtro.status = '';
        $('nb-busca').value = $('nb-idioma').value = $('nb-origem').value = '';
    }

    function ligarCadastro() {
        const abrir = $('nb-add'), form = $('nb-new'), aviso = $('nb-result');
        const termo = $('nb-term'), traducao = $('nb-pt'), idioma = $('nb-lang');
        const normalizar = v => v.trim().normalize('NFC').replace(/\s+/g, ' ');
        const identidade = () => JSON.parse(localStorage.getItem('capySession') || 'null')?.id || '';
        const dono = identidade();
        const mesmaSessao = () => identidade() === dono && logado === nb.logado();
        Object.entries(IDIOMAS).forEach(([lang, nome]) => idioma.add(new Option(nome, lang)));
        abrir.disabled = false;
        function mostrar(aberto) {
            aviso.textContent = '';
            form.hidden = !aberto;
            abrir.setAttribute('aria-expanded', String(aberto));
            if (aberto) {
                idioma.value = filtro.lang || idioma.value || 'en';
                termo.focus();
            } else {
                termo.value = traducao.value = $('nb-context').value = '';
                abrir.focus();
            }
        }
        abrir.onclick = () => mostrar(form.hidden);
        $('nb-cancel').onclick = () => mostrar(false);
        form.onkeydown = e => {
            if (e.key === 'Escape' && !abrir.disabled) mostrar(false);
        };
        form.oninput = () => { aviso.textContent = ''; };
        form.onsubmit = async e => {
            e.preventDefault();
            if (abrir.disabled) return;
            const en = normalizar(termo.value), pt = traducao.value.trim();
            if (!en || !pt) {
                aviso.textContent = 'Preencha a expressão e a tradução.';
                (!en ? termo : traducao).focus();
                return;
            }
            const item = { en, pt, lang: idioma.value, ctx: $('nb-context').value.trim(),
                origem: { titulo: 'Adicionada no caderno', url: '' } };
            const contem = lista => lista.some(w => chave(normalizar(w.en)) === chave(en));
            aviso.textContent = 'Salvando…';
            form.setAttribute('aria-busy', 'true');
            abrir.disabled = true;
            for (const el of form.elements) el.disabled = true;
            try {
                // A chave no serviço é a expressão, não o par expressão/idioma.
                // Confira também inclusões de outra aba antes de enviar.
                let atuais;
                if (logado) {
                    const r = await fetch('/api/memory', { credentials: 'same-origin', cache: 'no-store' });
                    if (!r.ok) throw new Error();
                    atuais = (await r.json()).words.filter(noCaderno);
                } else {
                    atuais = JSON.parse(localStorage.getItem(nb.LOCAL) || '[]');
                }
                if (!mesmaSessao()) throw new Error();
                if (contem(atuais)) {
                    aviso.textContent = 'Essa expressão já está no caderno. Mantivemos a tradução e o progresso.';
                    return;
                }
                if (atuais.length >= (logado ? 2000 : 500)) {
                    aviso.textContent = 'Caderno cheio. Remova uma palavra para guardar outra.';
                    return;
                }
                const resultado = await nb.salvar(item);
                if (!resultado.ok || !mesmaSessao()) throw new Error();
                const lista = resultado.local ? localComoPalavras() : resultado.words;
                if (!Array.isArray(lista) || !contem(lista)) throw new Error();
                palavras = lista;
                limparFiltros();
                preencherSelects();
                desenhar();
                abrir.disabled = false;
                mostrar(false);
                aviso.textContent = 'Salva: ' + en + ' · ' + pt;
            } catch {
                aviso.textContent = 'Não foi possível confirmar o salvamento. Confira a conexão e tente novamente.';
            } finally {
                form.removeAttribute('aria-busy');
                abrir.disabled = false;
                for (const el of form.elements) el.disabled = false;
            }
        };
    }

    function ligar() {
        $('nb-busca').addEventListener('input', e => { filtro.busca = e.target.value.trim(); desenhar(); });
        $('nb-status').addEventListener('click', e => {
            const b = e.target.closest('[data-status]');
            if (!b) return;
            filtro.status = b.dataset.status;
            desenhar();
        });
        $('nb-idioma').addEventListener('change', e => { filtro.lang = e.target.value; desenhar(); });
        $('nb-origem').addEventListener('change', e => { filtro.origem = e.target.value; desenhar(); });
        $('nb-limpar').addEventListener('click', () => {
            limparFiltros();
            desenhar();
            $('nb-busca').focus();
        });
        $('nb-revisar').addEventListener('click', () => iniciarRevisao());
        $('nb-revisar-filtro').addEventListener('click', () => iniciarRevisao(true));
        $('nb-mostrar').addEventListener('click', virar);
        $('nb-cartao-ouvir').addEventListener('click', () => fila[pos] && ouvir(fila[pos]));
        $('nb-lembrei').addEventListener('click', () => responder(true));
        $('nb-nao-lembrei').addEventListener('click', () => responder(false));
        $('nb-sessao-sair').addEventListener('click', sairDaSessao);
        $('nb-fim-ok').addEventListener('click', sairDaSessao);
    }

    async function iniciar() {
        if (!nb) return;
        ligar();
        if (window.Auth?.ready) await window.Auth.ready().catch(() => null);
        try { await carregar(); } catch (e) { return; }
        preencherSelects();
        desenhar();
        if ($('nb-add')) ligarCadastro();
        if (/[?&]revisar=1\b/.test(location.search)) iniciarRevisao();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();
