/* Home em feed (Liquid Glass "Meia-noite", 09/dez/2026).
 *
 * Monta os cartões que se usam na própria home: 3 mini-jogos (Monte a frase,
 * Ache o par, Ouça e escolha), a palavra do dia, a vitrine de cursos e o resto
 * do feed, que continua ao rolar (alternando jogos e palavras).
 *
 * - Sem IA e sem rede: as frases e palavras vêm daqui (A1–A2, vida adulta e
 *   trabalho). A palavra do dia é a mesma para todos no dia (data de Brasília).
 * - XP: +10 na primeira vitória de cada jogo no dia (Store.addXP já mantém a
 *   sequência viva). Jogar de novo é livre, sem XP.
 * - Tudo por createElement/textContent.
 */
(function () {
    'use strict';

    const FRASES = [
        { pt: 'Eu trabalho para uma organização internacional.', en: 'I work for an international organization' },
        { pt: 'Onde você mora?', en: 'Where do you live' },
        { pt: 'Eu gostaria de um café, por favor.', en: 'I would like a coffee please' },
        { pt: 'Ela estuda inglês todo dia.', en: 'She studies English every day' },
        { pt: 'Que horas começa a reunião?', en: 'What time does the meeting start' },
        { pt: 'Nós vamos viajar no próximo mês.', en: 'We are going to travel next month' },
        { pt: 'Você pode repetir, por favor?', en: 'Can you repeat that please' },
        { pt: 'Eu moro aqui há dois anos.', en: 'I have lived here for two years' },
        { pt: 'Ontem eu fui ao cinema.', en: 'Yesterday I went to the cinema' },
        { pt: 'Qual é o seu trabalho?', en: 'What do you do for a living' },
        { pt: 'Eu não entendi a pergunta.', en: 'I did not understand the question' },
        { pt: 'A conta, por favor.', en: 'Can I have the bill please' },
        { pt: 'Ele está trabalhando de casa hoje.', en: 'He is working from home today' },
        { pt: 'Eu prefiro chá a café.', en: 'I prefer tea to coffee' },
        { pt: 'Quanto custa esta camiseta?', en: 'How much is this shirt' },
        { pt: 'Nós nos conhecemos no ano passado.', en: 'We met last year' },
    ];
    const PARES = [
        ['meeting', 'reunião'], ['bill', 'conta'], ['weather', 'tempo (clima)'], ['schedule', 'agenda'],
        ['ticket', 'passagem'], ['colleague', 'colega'], ['agreement', 'acordo'], ['neighbor', 'vizinho'],
        ['breakfast', 'café da manhã'], ['receipt', 'recibo'], ['skill', 'habilidade'], ['deadline', 'prazo'],
        ['luggage', 'bagagem'], ['salary', 'salário'], ['appointment', 'consulta'], ['library', 'biblioteca'],
        ['actually', 'na verdade'], ['pretend', 'fingir'], ['push', 'empurrar'], ['lunch', 'almoço'],
    ];
    const PALAVRAS = [
        { en: 'negotiation', pt: 'negociação', ex: 'The negotiations took two years.' },
        { en: 'achieve', pt: 'alcançar, conquistar', ex: 'I want to achieve my goals this year.' },
        { en: 'actually', pt: 'na verdade', ex: 'Actually, I live in São Paulo.' },
        { en: 'schedule', pt: 'agenda, cronograma', ex: "Let's check our schedule." },
        { en: 'improve', pt: 'melhorar', ex: 'I practice every day to improve my English.' },
        { en: 'deadline', pt: 'prazo', ex: 'The deadline is on Friday.' },
        { en: 'borrow', pt: 'pegar emprestado', ex: 'Can I borrow your pen?' },
        { en: 'available', pt: 'disponível', ex: 'Are you available tomorrow?' },
        { en: 'remind', pt: 'lembrar alguém', ex: 'Please remind me about the meeting.' },
        { en: 'journey', pt: 'viagem, jornada', ex: 'The journey took six hours.' },
        { en: 'confident', pt: 'confiante', ex: 'I feel more confident speaking English.' },
        { en: 'suggest', pt: 'sugerir', ex: 'I suggest we start at nine.' },
        { en: 'background', pt: 'formação, experiência', ex: 'My background is in political science.' },
        { en: 'afford', pt: 'ter condições de pagar', ex: "I can't afford a new car now." },
    ];
    const CURSOS = [
        { em: '🌍', nome: 'English for Diplomacy', sub: 'Novo · A1+ → B1', img: 'assets/img/diplomacy01-dialogue.jpg', href: 'classes_diplomacy.html' },
        { em: '🎓', nome: 'Starter', sub: 'Do zero · 44 aulas', img: 'yara-welcome.jpg', href: 'classes.html' },
        { em: '✈️', nome: 'Travel', sub: 'A2 → B1', img: 'yara-travel-v1.jpg', href: 'classes_travel.html' },
        { em: '💼', nome: 'Business', sub: 'B1 → B2', img: 'yara-business-v1.jpg', href: 'classes_business.html' },
        { em: '🩺', nome: 'Medical English', sub: 'A0 → A2', img: 'yara-med-v1.jpg', href: 'classes_med.html' },
        { em: '🇫🇷', nome: 'Français', sub: 'A1 → A2', img: 'yara-francais-v1.jpg', href: 'classes_fr.html' },
    ];

    const $ = id => document.getElementById(id);
    const hoje = () => (window.capyHojeBR ? capyHojeBR() : new Date().toISOString().slice(0, 10));
    const medir = (evento, meta) => { try { if (window.capyTrack) capyTrack(evento, meta || {}); } catch (e) {} };
    const ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
    const embaralhar = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const sortear = (a, n) => embaralhar(a).slice(0, n);
    const diaDoAno = d => { const t = Date.parse(d + 'T12:00:00Z'); return Number.isNaN(t) ? 0 : Math.floor(t / 86400000); };

    function el(tag, attrs, ...filhos) {
        const e = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs || {})) {
            if (k === 'class') e.className = v;
            else if (k === 'text') e.textContent = v;
            else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
            else e.setAttribute(k, v);
        }
        for (const f of filhos) if (f) e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f);
        return e;
    }

    // XP só na primeira vitória do jogo no dia.
    function premiar(jogo, aviso) {
        const k = `capyFeedXP_${hoje()}_${jogo}`;
        medir('feed_card_action', { card: jogo, acao: 'venceu' });
        if (ler(k)) { aviso.textContent = '🎉 Mandou bem! (o XP de hoje deste jogo já foi)'; return; }
        gravar(k, '1');
        try { if (window.Store && Store.addXP) Store.addXP(10); } catch (e) {}
        aviso.textContent = '🎉 Mandou bem! +10 XP';
    }

    function falar(texto) {
        try {
            if (window.speakEnEnd) { window.speakEnEnd(texto); return; }
            if (window.speakEn) { window.speakEn(texto); return; }
            const u = new SpeechSynthesisUtterance(texto); u.lang = 'en-US'; speechSynthesis.speak(u);
        } catch (e) {}
    }

    function cabecalho(etq, titulo, sub) {
        return el('div', {},
            el('div', { class: 'flex items-center justify-between gap-2' },
                el('p', { class: 'lg-etq', text: etq }), el('span', { class: 'lg-chip', text: '+10 XP' })),
            el('h2', { class: 'text-xl font-extrabold mt-2', text: titulo }),
            sub ? el('p', { class: 'lg-sub text-sm mt-0.5', text: sub }) : null);
    }

    // ── Jogo 1: Monte a frase ───────────────────────────────────────────
    function jogoFrase(caixa) {
        caixa.textContent = '';
        const f = FRASES[Math.floor(Math.random() * FRASES.length)];
        const palavras = f.en.split(' ');
        const encaixe = el('div', { class: 'lg-encaixe', 'data-teste': 'encaixe' });
        const banco = el('div', { class: 'mt-1' });
        const aviso = el('p', { class: 'text-sm font-bold mt-2 min-h-[1.25rem]', 'aria-live': 'polite' });
        const montada = [];
        function desenhar() {
            encaixe.textContent = ''; banco.textContent = '';
            montada.forEach((p, i) => encaixe.appendChild(el('button', { type: 'button', class: 'lg-peca', text: p.w, onclick: () => { montada.splice(i, 1); p.usada = false; desenhar(); } })));
            pecas.forEach(p => banco.appendChild(el('button', { type: 'button', class: 'lg-peca', text: p.w, onclick: () => { if (p.usada) return; p.usada = true; montada.push(p); desenhar(); } })));
            banco.querySelectorAll('button').forEach((b, i) => { b.disabled = !!pecas[i].usada; });
        }
        const pecas = embaralhar(palavras).map(w => ({ w, usada: false }));
        const conferir = el('button', { type: 'button', class: 'lg-botao lg-rosa flex-1', text: 'Conferir', onclick: () => {
            const ok = montada.map(p => p.w).join(' ').toLowerCase() === f.en.toLowerCase();
            if (ok) { encaixe.querySelectorAll('.lg-peca').forEach(b => b.classList.add('certa')); premiar('frase', aviso); }
            else if (montada.length < palavras.length) aviso.textContent = 'Use todas as palavras 😉';
            else { encaixe.querySelectorAll('.lg-peca').forEach(b => b.classList.add('errada')); aviso.textContent = 'Quase! Toque numa palavra para tirar e tente de novo.'; }
        } });
        caixa.append(
            cabecalho('🎮 Jogue agora · 30 s', 'Monte a frase', `“${f.pt}”`),
            encaixe, banco, aviso,
            el('div', { class: 'flex gap-2 mt-2' },
                el('button', { type: 'button', class: 'lg-botao lg-claro flex-1', text: '↻ Outra frase', onclick: () => jogoFrase(caixa) }), conferir),
            el('a', { href: 'sentence_builder_game.html', class: 'block text-xs font-bold lg-sub mt-3', text: 'Jogar a versão completa →' }));
        desenhar();
    }

    // ── Jogo 2: Ache o par ──────────────────────────────────────────────
    function jogoPar(caixa) {
        caixa.textContent = '';
        const pares = sortear(PARES, 4);
        const esq = embaralhar(pares.map(p => p[0])), dir = embaralhar(pares.map(p => p[1]));
        const certo = Object.fromEntries(pares);
        let escolhida = null, feitos = 0;
        const aviso = el('p', { class: 'text-sm font-bold mt-2 min-h-[1.25rem]', 'aria-live': 'polite' });
        const colE = el('div', { class: 'flex flex-col gap-2' }), colD = el('div', { class: 'flex flex-col gap-2' });
        const botoesE = esq.map(w => el('button', { type: 'button', class: 'lg-peca !m-0 text-left', text: w, onclick: e => {
            botoesE.forEach(b => b.style.outline = ''); escolhida = w; e.currentTarget.style.outline = '2px solid #f9a8d4';
        } }));
        const botoesD = dir.map(w => el('button', { type: 'button', class: 'lg-peca !m-0 text-left', text: w, onclick: e => {
            if (!escolhida) { aviso.textContent = 'Toque primeiro numa palavra em inglês.'; return; }
            const b = e.currentTarget, be = botoesE.find(x => x.textContent === escolhida);
            if (certo[escolhida] === w) {
                [b, be].forEach(x => { x.classList.add('certa'); x.disabled = true; x.style.outline = ''; });
                feitos++; escolhida = null; aviso.textContent = '';
                if (feitos === pares.length) premiar('par', aviso);
            } else {
                b.classList.add('errada'); setTimeout(() => b.classList.remove('errada'), 600);
                aviso.textContent = 'Não é esse par. Tente outro!';
            }
        } }));
        botoesE.forEach(b => colE.appendChild(b)); botoesD.forEach(b => colD.appendChild(b));
        caixa.append(
            cabecalho('🃏 Jogue agora · 30 s', 'Ache o par', 'Toque na palavra em inglês e depois na tradução.'),
            el('div', { class: 'grid grid-cols-2 gap-3 mt-3' }, colE, colD), aviso,
            el('div', { class: 'flex gap-2 mt-2' }, el('button', { type: 'button', class: 'lg-botao lg-claro flex-1', text: '↻ Outras palavras', onclick: () => jogoPar(caixa) })),
            el('a', { href: 'matching_pairs_game.html', class: 'block text-xs font-bold lg-sub mt-3', text: 'Jogar a versão completa →' }));
    }

    // ── Jogo 3: Ouça e escolha ──────────────────────────────────────────
    function jogoOuvir(caixa) {
        caixa.textContent = '';
        const opcoes = sortear(PARES, 4).map(p => p[0]);
        const alvo = opcoes[Math.floor(Math.random() * opcoes.length)];
        const aviso = el('p', { class: 'text-sm font-bold mt-2 min-h-[1.25rem]', 'aria-live': 'polite' });
        let venceu = false;
        const grade = el('div', { class: 'grid grid-cols-2 gap-2 mt-3' });
        opcoes.forEach(w => grade.appendChild(el('button', { type: 'button', class: 'lg-peca !m-0', text: w, onclick: e => {
            if (venceu) return;
            if (w === alvo) { venceu = true; e.currentTarget.classList.add('certa'); premiar('ouvir', aviso); }
            else { e.currentTarget.classList.add('errada'); aviso.textContent = 'Ouça de novo e tente outra.'; }
        } })));
        caixa.append(
            cabecalho('🎧 Jogue agora · 20 s', 'Ouça e escolha', 'Toque no play e escolha a palavra que você ouviu.'),
            el('button', { type: 'button', class: 'lg-botao lg-rosa w-full mt-3', 'data-teste': 'ouvir', text: '▶ Ouvir a palavra', onclick: () => { falar(alvo); medir('feed_card_action', { card: 'ouvir', acao: 'ouviu' }); } }),
            grade, aviso,
            el('div', { class: 'flex gap-2 mt-2' }, el('button', { type: 'button', class: 'lg-botao lg-claro flex-1', text: '↻ Outra palavra', onclick: () => jogoOuvir(caixa) })),
            el('a', { href: 'listening_sprint_game.html', class: 'block text-xs font-bold lg-sub mt-3', text: 'Jogar a versão completa →' }));
        caixa.dataset.alvo = alvo;
    }

    // ── Palavra do dia (a mesma para todos no dia) ──────────────────────
    function palavraDoDia(caixa, deslocamento) {
        caixa.textContent = '';
        const p = PALAVRAS[(diaDoAno(hoje()) + (deslocamento || 0)) % PALAVRAS.length];
        const salvar = el('button', { type: 'button', class: 'lg-botao lg-claro', text: '＋ Smart Notebook' });
        if (window.CapyNotebook && CapyNotebook.jaSalva(p.en)) salvar.textContent = '✓ No seu Smart Notebook';
        salvar.addEventListener('click', async () => {
            if (!window.CapyNotebook) return;
            salvar.textContent = 'Salvando…';
            const r = await CapyNotebook.salvar({ en: p.en, pt: p.pt, ctx: p.ex });
            salvar.textContent = r && r.ok ? '✓ No seu Smart Notebook' : 'Não deu para salvar agora';
            medir('feed_card_action', { card: 'palavra', acao: 'salvou' });
        });
        caixa.append(
            el('div', { class: 'flex items-center justify-between' },
                el('p', { class: 'lg-etq', text: deslocamento ? '✨ Mais uma palavra' : '✨ Palavra do dia' }),
                el('button', { type: 'button', class: 'lg-botao lg-claro !px-3 !py-2', 'aria-label': 'Ouvir', text: '🔊', onclick: () => falar(p.en) })),
            el('p', { class: 'text-[34px] font-extrabold tracking-tight mt-1', text: p.en }),
            el('p', { class: 'lg-sub', text: p.pt }),
            el('p', { class: 'font-semibold mt-2 mb-3', text: `“${p.ex}”` }),
            salvar);
    }

    // ── Cursos (carrossel) ──────────────────────────────────────────────
    function cursos(caixa) {
        caixa.textContent = '';
        const trilho = el('div', { class: 'flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 snap-x', style: 'scrollbar-width:none' });
        for (const c of CURSOS) {
            trilho.appendChild(el('a', { href: c.href, class: 'lg-foto flex-none w-[230px] snap-start', onclick: () => medir('feed_card_action', { card: 'curso', acao: c.href }) },
                el('img', { src: c.img, alt: '', loading: 'lazy', class: 'h-[160px]' }),
                el('span', { class: 'lg-cartao lg-sobre block !py-2.5 !px-3' },
                    el('b', { class: 'block text-[15px] font-extrabold', text: `${c.em} ${c.nome}` }),
                    el('small', { class: 'block lg-sub text-xs font-semibold', text: c.sub }))));
        }
        caixa.append(
            el('div', { class: 'flex items-baseline justify-between px-1 mb-2' },
                el('h2', { class: 'text-xl font-extrabold', text: 'Cursos para você' }),
                el('a', { href: 'classes.html', class: 'text-sm font-extrabold text-pink-300', text: 'Ver todos' })),
            trilho);
    }

    // ── O feed continua ao rolar ────────────────────────────────────────
    const SEQUENCIA = ['frase', 'palavra', 'par', 'ouvir'];
    let extras = 0;
    const MAX_EXTRAS = 24;
    function maisUm() {
        const mais = $('feed-mais');
        if (!mais || extras >= MAX_EXTRAS) return false;
        const tipo = SEQUENCIA[extras % SEQUENCIA.length];
        const caixa = el('section', { class: 'lg-cartao p-5 lg-entra', 'data-feed': 'extra-' + tipo });
        mais.appendChild(caixa);
        if (tipo === 'frase') jogoFrase(caixa);
        else if (tipo === 'palavra') palavraDoDia(caixa, 1 + Math.floor(extras / SEQUENCIA.length));
        else if (tipo === 'par') jogoPar(caixa);
        else jogoOuvir(caixa);
        extras++;
        return true;
    }

    window.CapyFeed = { FRASES, PARES, PALAVRAS, CURSOS, jogoFrase, jogoPar, jogoOuvir, palavraDoDia, maisUm };
    if (!$('feed-jogo-frase')) return;   // carregado só para os testes

    jogoFrase($('feed-jogo-frase'));
    palavraDoDia($('feed-palavra'));
    jogoPar($('feed-jogo-par'));
    cursos($('feed-cursos'));
    jogoOuvir($('feed-jogo-ouvir'));

    if ('IntersectionObserver' in window) {
        // Cartões surgindo ao rolar (o CSS só anima sem "reduzir movimento").
        const revelar = new IntersectionObserver(entradas => {
            for (const en of entradas) if (en.isIntersecting) { en.target.classList.add('lg-visivel'); revelar.unobserve(en.target); }
        }, { threshold: 0.12 });
        const preparar = c => { if (c.getBoundingClientRect().top > innerHeight) { c.classList.add('lg-revela'); revelar.observe(c); } };
        document.querySelectorAll('main [data-feed]').forEach(preparar);
        new MutationObserver(m => m.forEach(r => r.addedNodes.forEach(n => n.nodeType === 1 && n.dataset && n.dataset.feed && preparar(n))))
            .observe($('feed-mais'), { childList: true });
        const vistos = new Set();
        const olho = new IntersectionObserver(entradas => {
            for (const en of entradas) {
                if (!en.isIntersecting) continue;
                const card = en.target.dataset.feed;
                if (card && !vistos.has(card)) { vistos.add(card); medir('feed_card_view', { card }); }
            }
        }, { threshold: 0.5 });
        document.querySelectorAll('[data-feed]').forEach(c => olho.observe(c));
        const fim = $('feed-fim');
        if (fim) new IntersectionObserver(entradas => {
            if (entradas.some(e => e.isIntersecting)) { maisUm(); maisUm(); }
        }, { rootMargin: '600px' }).observe(fim);
    }
})();
