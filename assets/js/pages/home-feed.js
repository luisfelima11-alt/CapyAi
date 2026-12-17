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
    // Cartões de exercício do feed (o "Exercício A" aprovado em 16/dez/2026):
    // a resposta certa aparece escrita no acerto e no erro.
    const LACUNAS = [
        { f: "I'd like ___ the menu, please.", o: ['to see', 'see', 'seeing'], c: 0 },
        { f: 'She ___ to work by bus.', o: ['go', 'goes', 'going'], c: 1 },
        { f: 'Could you ___ me the salt?', o: ['pass', 'passing', 'passed'], c: 0 },
        { f: "We've been here ___ two hours.", o: ['since', 'for', 'during'], c: 1 },
        { f: 'I ___ to the cinema yesterday.', o: ['go', 'went', 'gone'], c: 1 },
        { f: 'Are you ___ tomorrow morning?', o: ['available', 'availability', 'avail'], c: 0 },
        { f: 'He is ___ from home today.', o: ['work', 'works', 'working'], c: 2 },
        { f: 'How ___ is this shirt?', o: ['many', 'much', 'more'], c: 1 },
    ];
    const VF = [
        { q: '"cheap" quer dizer "caro".', v: false, why: '"cheap" é barato. Caro é "expensive".' },
        { q: '"actually" quer dizer "na verdade".', v: true, why: '"actually" é na verdade, e não "atualmente".' },
        { q: '"pretend" quer dizer "pretender".', v: false, why: '"pretend" é fingir. Pretender é "intend".' },
        { q: '"deadline" quer dizer "prazo".', v: true, why: '"deadline" é o prazo final de uma tarefa.' },
        { q: '"push" quer dizer "puxar".', v: false, why: '"push" é empurrar. Puxar é "pull".' },
        { q: '"library" quer dizer "biblioteca".', v: true, why: '"library" é biblioteca. Livraria é "bookstore".' },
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

    // ── Exercício de escolha (lacuna ou verdadeiro/falso) ───────────────
    function escolha(caixa, etq, pergunta, opcoes, certa, explicar, jogo) {
        caixa.textContent = '';
        const aviso = el('div', { class: 'mt-3 min-h-[1.25rem]', 'aria-live': 'polite' });
        let respondeu = false;
        const botoes = opcoes.map((t, i) => el('button', { type: 'button', class: 'lg-peca !m-0 text-left w-full', text: t, onclick: () => {
            if (respondeu) return;
            respondeu = true;
            botoes.forEach((b, j) => { b.disabled = true; if (j === certa) b.classList.add('certa'); });
            const ok = i === certa;
            if (!ok) botoes[i].classList.add('errada');
            aviso.textContent = '';
            const xp = el('p', { class: 'text-sm font-bold text-pink-200 mt-1' });
            aviso.append(
                el('p', { class: 'font-extrabold', text: ok ? '✅ Isso!' : '💡 Quase. A resposta é: ' + opcoes[certa] }),
                el('p', { class: 'text-sm mt-0.5', text: explicar }), xp);
            if (ok) premiar(jogo, xp);
        } }));
        caixa.append(
            el('p', { class: 'lg-etq', text: etq }),
            el('h2', { class: 'text-xl font-extrabold mt-2', text: pergunta }),
            el('div', { class: 'flex flex-col gap-2 mt-3' }, ...botoes), aviso);
    }
    function lacuna(caixa, n) {
        const d = LACUNAS[(diaDoAno(hoje()) + n) % LACUNAS.length];
        escolha(caixa, '✏️ Complete a frase', d.f, d.o, d.c, '“' + d.f.replace('___', d.o[d.c]) + '”', 'lacuna');
    }
    function verdadeiroFalso(caixa, n) {
        const d = VF[(diaDoAno(hoje()) + n) % VF.length];
        escolha(caixa, '🤔 Verdadeiro ou falso', d.q, ['Verdadeiro', 'Falso'], d.v ? 0 : 1, d.why, 'vf');
    }

    // ── Meta do dia: 12 cartões; depois, "Você fechou o dia" ────────────
    const META = 12;
    function desenharMeta() {
        const txt = $('feed-meta-txt'), barra = $('feed-meta-barra');
        if (!txt || !barra) return;
        const n = Math.min(extras, META);
        txt.textContent = fechou ? 'Dia fechado ✓' : `${n}/${META} hoje`;
        barra.style.width = `${Math.round(100 * n / META)}%`;
    }
    let fechou = false, revisao = false;
    function cartaoFim() {
        fechou = true;
        const chave = `capyFeedFechou_${hoje()}`;
        const caixa = el('section', { class: 'lg-cartao p-6 text-center lg-entra', 'data-feed': 'fim-do-dia',
            style: 'background:linear-gradient(160deg,rgba(236,72,153,.5),rgba(47,128,255,.35))' });
        const premio = el('button', { type: 'button', class: 'lg-botao lg-rosa w-full mt-4', text: 'Pegar meu prêmio · +50 XP' });
        const seguir = el('button', { type: 'button', class: 'lg-botao lg-claro w-full mt-3', text: 'Continuar praticando' });
        const recado = el('p', { class: 'text-sm lg-sub mt-3', text: 'Feed novo amanhã. Quer seguir mais um pouco?' });
        premio.addEventListener('click', () => {
            if (ler(chave)) return;
            gravar(chave, '1');
            try { if (window.Store && Store.addXP) Store.addXP(50); } catch (e) {}
            try { if (window.CapyCelebra) CapyCelebra.mostrar({ titulo: 'Você fechou o dia!', subtitulo: `${META} cartões hoje`, xp: 50 }); } catch (e) {}
            premio.replaceWith(el('p', { class: 'font-extrabold mt-4 text-pink-200', text: '🎉 +50 XP! A Yara está orgulhosa.' }));
            medir('feed_card_action', { card: 'fim-do-dia', acao: 'premio' });
        });
        seguir.addEventListener('click', () => {
            revisao = true; seguir.remove(); recado.remove();
            medir('feed_card_action', { card: 'fim-do-dia', acao: 'continuar' });
            maisUm(); maisUm();
        });
        caixa.append(
            el('img', { src: 'yara-streak.jpg', alt: 'A Yara comemora com os braços para cima', class: 'w-32 h-32 rounded-[28px] object-cover mx-auto', loading: 'lazy' }),
            el('h2', { class: 'text-[26px] font-extrabold mt-3', text: 'Você fechou o dia!' }),
            el('p', { class: 'lg-sub', text: `${META} cartões hoje. Mandou bem.` }),
            // Quem já pegou o prêmio hoje vê o recado no lugar do botão.
            ler(chave) ? el('p', { class: 'font-extrabold mt-4 text-pink-200', text: 'Prêmio de hoje já pego ✓' }) : premio,
            recado, seguir);
        $('feed-mais').appendChild(caixa);
        desenharMeta();
    }

    // ── O feed continua ao rolar ────────────────────────────────────────
    // A ordem gira com o dia, então o feed muda todo dia. Sem teto depois do
    // "Continuar praticando" (nada aqui usa IA nem rede); 300 só evita uma
    // página sem fim na memória.
    const SEQUENCIA = ['frase', 'lacuna', 'palavra', 'par', 'vf', 'ouvir'];
    let extras = 0;
    const MAX_EXTRAS = 300;
    function maisUm() {
        const mais = $('feed-mais');
        if (!mais || extras >= MAX_EXTRAS) return false;
        if (extras >= META && !fechou) { cartaoFim(); return false; }
        if (fechou && !revisao) return false;
        const i = extras + diaDoAno(hoje());
        const tipo = SEQUENCIA[i % SEQUENCIA.length];
        const caixa = el('section', { class: 'lg-cartao p-5 lg-entra', 'data-feed': 'extra-' + tipo });
        if (revisao) caixa.appendChild(el('span', { class: 'lg-chip mb-2', text: 'Revisão extra' }));
        const corpo = revisao ? el('div') : caixa;
        if (revisao) caixa.appendChild(corpo);
        mais.appendChild(caixa);
        const n = Math.floor(extras / SEQUENCIA.length);
        if (tipo === 'frase') jogoFrase(corpo);
        else if (tipo === 'palavra') palavraDoDia(corpo, 1 + n);
        else if (tipo === 'par') jogoPar(corpo);
        else if (tipo === 'lacuna') lacuna(corpo, n);
        else if (tipo === 'vf') verdadeiroFalso(corpo, n);
        else jogoOuvir(corpo);
        extras++;
        desenharMeta();
        return true;
    }

    window.CapyFeed = { FRASES, PARES, PALAVRAS, CURSOS, LACUNAS, VF, META, jogoFrase, jogoPar, jogoOuvir, palavraDoDia, lacuna, verdadeiroFalso, maisUm };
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
