/* Home nova (PR 3 de 3, 29/out/2026): saudação, semana, ligação com a Yara e
 * "Continuar o curso". O plano de hoje é o plano-hoje-cartao.js, que avisa com o
 * evento `capyPlanoHoje` (traz plano e vozTeste do /api/me, sem um 2º fetch).
 *
 * Tudo por textContent: o nome e o título da aula vêm de dados do aluno.
 */
(function () {
    'use strict';
    const $ = id => document.getElementById(id);
    const TZ = 'America/Sao_Paulo';
    const TOTAL_AULAS = 44;
    const estado = () => (window.Store && Store.state) || {};
    const hojeBR = () => (window.capyHojeBR ? capyHojeBR() : new Date().toLocaleDateString('en-CA', { timeZone: TZ }));
    const ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const medir = (evento, meta) => { try { if (window.capyTrack) capyTrack(evento, meta || {}); } catch (e) {} };

    function saudacao(d = new Date()) {
        const h = Number(d.toLocaleString('en-US', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' }));
        return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
    }

    function primeiroNome(sessao, nomeDoStore) {
        const nome = String((sessao && sessao.name) || nomeDoStore || '').trim().split(/\s+/)[0] || '';
        return nome.slice(0, 24);
    }

    // Segunda a domingo da semana de hoje. "Feito" = dia em diasPraticados
    // (a lista de dias com prática, sincronizada com a conta desde 12/dez) ou
    // dentro da sequência atual (streakDays dias terminando em lastPracticeDate).
    // Dia coberto por 🧊 mostra 🧊, e dia que a missão recuperou mostra
    // "recuperado" (21/dez/2026): antes os dois apareciam com ✓, como estudo.
    function semana(hoje, streak, ultimo, praticados, extras) {
        const feitos = new Set(Array.isArray(praticados) ? praticados : []);
        const gelo = new Set((extras && extras.congelados) || []);
        const recuperados = new Set((extras && extras.recuperados) || []);
        const dow = (new Date(hoje + 'T12:00:00Z').getUTCDay() + 6) % 7;
        const dias = [];
        for (let i = 0; i < 7; i++) {
            const dia = capyDiaBR(i - dow, hoje);
            const gap = ultimo ? capyDiasEntre(dia, ultimo) : null;
            const ponte = !feitos.has(dia) && (gelo.has(dia) || recuperados.has(dia));
            const feito = dia <= hoje && !ponte && (feitos.has(dia) || (streak > 0 && gap !== null && gap >= 0 && gap < streak));
            dias.push({
                dia, n: Number(dia.slice(8)), letra: 'STQQSSD'[i], feito,
                estado: feito ? 'feito' : (dia <= hoje && ponte ? (recuperados.has(dia) ? 'recuperado' : 'gelo') : ''),
                hoje: dia === hoje,
            });
        }
        return dias;
    }

    // normal (visitante ou sem informação) | teste (1ª ligação grátis) | super | convite (teste já usado)
    function estadoLigacao(plano, vozTeste) {
        if (plano === 'super') return 'super';
        if (vozTeste === 'disponivel') return 'teste';
        if (vozTeste === 'usado') return 'convite';
        return 'normal';
    }

    const LIGAR = {
        selo: '● YARA ONLINE', titulo: 'Pratique conversando agora',
        texto: 'Ligação de voz em inglês, no seu nível. Ela corrige com carinho e te devolve um resumo no fim.',
        acao: 'Ligar para a Yara', href: 'ai_chat.html#ligar', bola: '📞',
    };
    const CARTAO = {
        normal: { ...LIGAR, sub: 'Fale em inglês no seu ritmo' },
        teste: { ...LIGAR, sub: '🎁 1ª ligação: 3 min grátis' },
        super: { ...LIGAR, sub: '💎 Incluída no seu plano Super' },
        convite: {
            selo: '💎 PLANO SUPER', titulo: 'Gostou de falar com a Yara?',
            texto: 'No Super você liga para a Yara todo mês e treina a conversa de verdade, além de tudo do Pro.',
            acao: 'Conhecer o plano Super', sub: 'Ligações de voz com a Yara', href: 'landing.html#pricing', bola: '💎',
        },
    };

    // A última aula aberta no classes.html (capyUltimaAula). Todas as aulas são
    // grátis desde 01/nov/2026: o card leva direto à aula em qualquer plano.
    function cursoAtual(registro, plano) {
        const r = registro || {};
        const n = Number(r.n);
        const ok = Number.isInteger(n) && n >= 1 && n <= TOTAL_AULAS
            && typeof r.href === 'string' && /^aula_\d{2}\.html$/.test(r.href) && typeof r.title === 'string';
        if (!ok) {
            return { sub: 'Comece o curso de inglês', titulo: 'Aula 1 — To Have, Want, Need & Like', pct: 0, href: 'classes.html' };
        }
        return {
            sub: `Continuar o curso de inglês · Aula ${n} de ${TOTAL_AULAS}`,
            titulo: `Aula ${n} — ${r.title.slice(0, 80)}`,
            pct: Math.round((n / TOTAL_AULAS) * 100),
            href: r.href,
        };
    }

    window.CapyHome = { saudacao, primeiroNome, semana, estadoLigacao, cursoAtual, CARTAO };
    if (!$('home-ligar')) return;   // carregado só para os testes

    let plano = null;
    let ligacao = 'normal';

    function desenharTopo() {
        const s = estado();
        let sessao = null;
        try { sessao = JSON.parse(ler('capySession') || 'null'); } catch (e) {}
        const nome = primeiroNome(sessao, s.playerName);
        $('home-saudacao').textContent = saudacao();
        $('home-nome').textContent = nome ? `${nome}!` : 'explorador!';
        $('home-streak').textContent = String(s.streakDays || 0);
        // Topo da home A (16/dez/2026): a inicial no avatar (o Perfil) e o recado da sequência.
        if ($('home-inicial') && nome) $('home-inicial').textContent = nome.charAt(0).toUpperCase();
        const seq = window.Store && Store.resumoSequencia ? Store.resumoSequencia() : null;
        if ($('home-streak-msg')) $('home-streak-msg').textContent = s.lastPracticeDate === hojeBR()
            ? 'Hoje já está garantido. Até amanhã!'
            : (seq && seq.recuperacao ? `Sua sequência de ${seq.recuperacao.valor} dias acabou, mas dá para recuperar`
                : 'Pratique hoje para manter a chama acesa');
        // A chama da home acompanha a do topo: apagada até estudar hoje.
        const chama = document.querySelector('.home-chama');
        if (chama) chama.style.filter = s.lastPracticeDate === hojeBR() ? 'none' : 'grayscale(1)';
        $('home-nivel').textContent = String(window.Store && Store.getLevel ? Store.getLevel() : 1);

        const ol = $('home-semana');
        ol.textContent = '';
        const extras = seq ? { congelados: seq.congelados, recuperados: seq.recuperados } : null;
        for (const d of semana(hojeBR(), s.streakDays || 0, s.lastPracticeDate || '', s.diasPraticados, extras)) {
            const li = document.createElement('li');
            li.className = 'dia text-center text-[10px] font-extrabold text-slate-500' + (d.estado ? ' ' + d.estado : '') + (d.hoje ? ' hoje' : '');
            li.textContent = d.letra;
            const b = document.createElement('b');
            b.textContent = d.estado === 'feito' ? '✓' : d.estado === 'gelo' ? '🧊' : d.estado === 'recuperado' ? '↺' : String(d.n);
            const rotulo = { feito: ', estudou', gelo: ', protegido por 🧊', recuperado: ', recuperado' }[d.estado] || '';
            li.setAttribute('aria-label', `${d.dia}${rotulo}${d.hoje ? ', hoje' : ''}`);
            if (d.estado === 'gelo' || d.estado === 'recuperado') li.title = d.estado === 'gelo' ? 'Protegido por 🧊' : 'Recuperado';
            li.appendChild(b);
            ol.appendChild(li);
        }
        desenharRecuperar(seq);
    }

    // Missão de recuperação (21/dez/2026): logo abaixo do cartão da sequência.
    function desenharRecuperar(seq) {
        const rec = seq && seq.recuperacao;
        let box = $('home-recuperar');
        if (!rec) { if (box) box.style.display = 'none'; return; }
        if (!box) {
            const cartao = document.querySelector('[data-feed="sequencia"]');
            if (!cartao) return;
            box = document.createElement('section');
            box.id = 'home-recuperar';
            box.className = 'lg-cartao block p-5';
            box.setAttribute('aria-label', 'Recuperar a sequência');
            box.style.background = 'linear-gradient(135deg,#f97316,#db2777)';
            box.style.color = '#fff';
            const titulo = document.createElement('b');
            titulo.id = 'hr-titulo';
            titulo.className = 'block text-lg font-extrabold leading-snug';
            const texto = document.createElement('p');
            texto.id = 'hr-texto';
            texto.className = 'text-sm mt-1';
            const barra = document.createElement('span');
            barra.className = 'block mt-3 rounded-full overflow-hidden';
            barra.style.height = '8px';
            barra.style.background = 'rgba(255,255,255,.3)';
            const cheio = document.createElement('i');
            cheio.id = 'hr-barra';
            cheio.className = 'block h-full rounded-full';
            cheio.style.background = '#fff';
            barra.appendChild(cheio);
            const conta = document.createElement('small');
            conta.id = 'hr-conta';
            conta.className = 'block text-xs font-extrabold mt-1';
            const ir = document.createElement('a');
            ir.id = 'hr-acao';
            ir.href = 'learn.html';
            ir.className = 'inline-block mt-3 rounded-full px-5 py-2.5 text-sm font-extrabold';
            ir.style.background = '#fff';
            ir.style.color = '#c2410c';
            ir.textContent = 'Fazer a trilha agora';
            box.append(titulo, texto, barra, conta, ir);
            cartao.insertAdjacentElement('afterend', box);
        }
        box.style.display = '';
        const quando = rec.diasRestantes <= 0 ? 'até hoje, 23h59' : rec.diasRestantes === 1 ? 'até amanhã, 23h59' : `até ${rec.ate.slice(8)}/${rec.ate.slice(5, 7)}, 23h59`;
        $('hr-titulo').textContent = `Recupere seus ${rec.valor} dias 🔥`;
        $('hr-texto').textContent = `Faça ${rec.meta} dias da trilha ${quando} e a sua sequência volta, sem buraco.`;
        $('hr-barra').style.width = `${Math.round((rec.feitos / rec.meta) * 100)}%`;
        $('hr-conta').textContent = `${rec.feitos} de ${rec.meta} dias da trilha`;
    }

    function desenharLigacao() {
        const c = CARTAO[ligacao];
        const card = $('home-ligar');
        card.dataset.estado = ligacao;
        card.classList.toggle('convite', ligacao === 'convite');
        $('hl-selo').textContent = c.selo;
        $('hl-selo').className = 'text-[11px] font-extrabold tracking-widest ' + (ligacao === 'convite' ? 'text-pink-200' : 'text-emerald-300');
        $('hl-titulo').textContent = c.titulo;
        $('hl-texto').textContent = c.texto;
        $('hl-acao').href = c.href;
        $('hl-bola').textContent = c.bola;
        $('hl-bola').classList.toggle('pulso', ligacao !== 'convite');
        $('hl-acao-titulo').textContent = c.acao;
        $('hl-acao-sub').textContent = c.sub;
    }

    function desenharCurso() {
        let reg = null;
        try { reg = JSON.parse(ler('capyUltimaAula') || 'null'); } catch (e) {}
        const c = cursoAtual(reg, plano || estado().planType);
        $('hc-sub').textContent = c.sub;
        $('hc-titulo').textContent = c.titulo;
        $('hc-barra').style.width = `${c.pct}%`;
        $('home-curso').href = c.href;
    }

    function tudo() { desenharTopo(); desenharCurso(); }

    document.addEventListener('capyPlanoHoje', e => {
        const p = e.detail || {};
        plano = p.plano || null;
        ligacao = estadoLigacao(p.plano, p.vozTeste);
        desenharLigacao();
        desenharCurso();
    });
    document.addEventListener('stateChanged', tudo);

    $('hl-acao').addEventListener('click', () => medir(ligacao === 'convite' ? 'home_super' : 'home_ligar', { estado: ligacao }));
    $('hl-chat').addEventListener('click', () => medir('home_chat', {}));
    $('home-curso').addEventListener('click', () => medir('home_curso', {}));
    $('ph-itens').addEventListener('click', e => {
        const a = e.target.closest('a');
        if (a) medir('home_plano', { item: a.dataset.item || '' });
    });

    tudo();
    desenharLigacao();
})();
