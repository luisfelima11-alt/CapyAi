/* ══════════════════════════════════════════════════════════════════════════
   treino-passado.js — "🔁 Past verbs", o treino de verbos no passado
   (pedido do Luis, 23/dez/2026; English for Diplomacy, aulas 5 a 8).

   Quatro etapas, uma por vez, sempre com exemplos:
     1. Ouça e repita: os verbos em grupos que mudam do mesmo jeito.
     2. Escreva o passado de cada verbo.
     3. Mude a frase: negativa e pergunta com did/didn't.
     4. Verbos que voltam: os das aulas anteriores, dentro de uma frase.
   Nas etapas 2 a 4 a resposta certa aparece SEMPRE escrita, no acerto e no erro,
   e o que o aluno errou volta no fim da fila até ele acertar.

   A forma do verbo é o que se treina aqui, por isso a conferência é exata: só
   contração, maiúscula e pontuação não contam. Dados em window.PASSADO_DATA
   (scripts/build-diplomacy-aula.mjs); nada da aula vira HTML cru.
   Teste: tests/treino-passado.{test,spec}.js
   ══════════════════════════════════════════════════════════════════════════ */
(function (raiz) {
    'use strict';

    const MAX_VOLTAS = 3;      // quantas vezes um item errado volta antes de a fila seguir

    function normalizar(t) {
        const p = raiz.CapyAula && raiz.CapyAula.puras;
        if (p) return p.normalizarResposta(t);
        return String(t || '').toLowerCase().replace(/[‘’ʼ]/g, "'").replace(/\b(\w+)n't\b/g, '$1 not')
            .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    }
    function certo(dito, aceitas) {
        const d = normalizar(dito);
        return !!d && [].concat(aceitas).some(a => normalizar(a) === d);
    }
    // O que cada etapa pergunta, a partir dos dados da aula.
    function itensDe(dados) {
        const verbos = dados.grupos.flatMap(g => g.verbos);
        return {
            escrever: verbos.map(v => ({
                topo: v.base, pt: v.pt, rotulo: 'Passado de ' + v.base, aceitas: [v.passado],
                certa: v.base + ' → ' + v.passado, exemplo: v.ex, exemploPt: v.exPt, diga: v.ex,
            })),
            mudar: dados.transformar.flatMap(f => [
                { selo: 'Negativa', topo: f.frase, pt: f.pt, rotulo: 'Negativa de: ' + f.frase, aceitas: f.negativa, certa: f.negativa[0], diga: f.negativa[0] },
                { selo: 'Pergunta', topo: f.frase, pt: f.pt, rotulo: 'Pergunta de: ' + f.frase, aceitas: f.pergunta, certa: f.pergunta[0], diga: f.pergunta[0] },
            ]),
            voltam: dados.voltam.map(v => {
                const inteira = v.frase.replace('___', v.passado);
                return { selo: v.base, topo: v.frase, pt: v.pt, rotulo: 'Passado de ' + v.base + ' em: ' + v.frase.replace('___', '…'), aceitas: [v.passado, inteira], certa: inteira, diga: inteira };
            }),
        };
    }

    // Fila de estudo: o errado volta para o fim; depois de MAX_VOLTAS a fila segue.
    function criarFila(itens) {
        const fila = itens.map((_, i) => i);
        const erros = new Array(itens.length).fill(0);
        let deprimeira = 0;
        return {
            atual: () => (fila.length ? itens[fila[0]] : null),
            feitos: () => itens.length - new Set(fila).size,
            deprimeira: () => deprimeira,
            errados: () => itens.filter((_, i) => erros[i]),
            responder(ok) {
                const i = fila.shift();
                if (ok) { if (!erros[i]) deprimeira++; return; }
                erros[i]++;
                if (erros[i] < MAX_VOLTAS) fila.push(i);
            },
        };
    }

    const puras = { normalizar, certo, itensDe, criarFila };
    if (typeof document === 'undefined') { raiz.CapyTreinoPassado = { puras }; return; }

    function el(tag, classe, texto) {
        const n = document.createElement(tag);
        if (classe) n.className = classe;
        if (texto != null) n.textContent = texto;
        return n;
    }
    function falar(t) { if (t && typeof raiz.speak === 'function') raiz.speak(t); }
    function ouvir(texto, rotulo) {
        const b = el('button', 'flex-shrink-0 w-11 h-11 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-700 flex items-center justify-center transition-all active:scale-95', '🔊');
        b.type = 'button';
        b.setAttribute('aria-label', rotulo || 'Ouvir: ' + texto);
        b.addEventListener('click', () => falar(texto));
        return b;
    }
    // No celular o menu de baixo e os botões flutuantes cobriam a resposta: o cartão vai para o topo.
    function subir(cartao) { if (raiz.innerWidth < 768) cartao.scrollIntoView({ block: 'start' }); }
    const PRINCIPAL = 'bg-navy text-white font-black px-6 py-3 rounded-2xl hover:opacity-90 active:scale-95 transition-all';

    function montar(caixa, dados, aoTerminar) {
        const itens = itensDe(dados);
        const comWas = dados.transformar.some(f => /\b(was|were)\b/i.test(f.frase));
        const ETAPAS = [
            { id: 'ouvir', nome: 'Ouça', titulo: 'Ouça e repita', sub: 'Os verbos estão em grupos que mudam do mesmo jeito. Ouça cada par e repita em voz alta.' },
            { id: 'escrever', nome: 'Escreva', titulo: 'Escreva o passado', sub: 'Veja o verbo e escreva como ele fica no passado. O que você errar volta no fim.', itens: itens.escrever },
            { id: 'mudar', nome: 'Mude', titulo: 'Mude a frase', sub: 'Reescreva a frase inteira. Com did e didn’t, o verbo volta para a forma do começo: She sent it. → Did she send it?' + (comWas ? ' Was e were só mudam de lugar: She was here. → Was she here?' : ''), itens: itens.mudar },
            { id: 'voltam', nome: 'Relembre', titulo: 'Verbos que voltam', sub: 'Verbos das aulas anteriores. Complete com o passado.', itens: itens.voltam },
        ];
        const feitas = new Set();
        let atual = 0;

        const abas = el('div', 'grid grid-cols-4 gap-1.5 mb-5');
        abas.setAttribute('role', 'group');
        abas.setAttribute('aria-label', 'Etapas do treino');
        const botoes = ETAPAS.map((e, i) => {
            const b = el('button', '');
            b.type = 'button';
            b.style.minHeight = '3rem';
            b.addEventListener('click', () => ir(i));
            abas.appendChild(b);
            return b;
        });
        const palco = el('div');
        caixa.replaceChildren(abas, palco);
        const telas = ETAPAS.map(() => null);   // cada etapa guarda onde o aluno parou

        function pintarAbas() {
            botoes.forEach((b, i) => {
                const on = i === atual, ok = feitas.has(ETAPAS[i].id);
                b.className = 'px-1 py-2 rounded-xl text-xs sm:text-sm font-black transition-all ' + (on ? 'bg-navy text-white' : ok ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600');
                b.textContent = (ok ? '✓ ' : (i + 1) + '. ') + ETAPAS[i].nome;
                if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
            });
        }
        function ir(i) {
            atual = i;
            pintarAbas();
            if (!telas[i]) {
                const e = ETAPAS[i];
                telas[i] = el('section');
                const h = el('h3', 'text-xl font-black text-navy mb-1', e.titulo);
                h.tabIndex = -1;
                h.style.outline = 'none';
                telas[i].append(h, el('p', 'text-slate-600 text-sm mb-4', e.sub));
                if (e.itens) telaFila(telas[i], e); else telaOuvir(telas[i], e);
            }
            palco.replaceChildren(telas[i]);
        }
        function concluir(e) {
            feitas.add(e.id);
            pintarAbas();
            if (feitas.size === ETAPAS.length && typeof aoTerminar === 'function') aoTerminar();
        }
        function seguir(e) {
            const falta = ETAPAS.findIndex(x => !feitas.has(x.id));
            if (falta < 0) return el('p', 'font-black text-emerald-700', '🎉 Treino completo! +20 XP');
            const b = el('button', PRINCIPAL, 'Próxima etapa: ' + ETAPAS[falta].titulo + ' →');
            b.type = 'button';
            b.addEventListener('click', () => { ir(falta); caixa.scrollIntoView({ block: 'start' }); telas[falta].querySelector('h3').focus({ preventScroll: true }); });
            return b;
        }

        function telaOuvir(tela, e) {
            dados.grupos.forEach(g => {
                const c = el('div', 'bg-white border-2 border-emerald-100 rounded-2xl p-4 mb-3');
                c.appendChild(el('h4', 'font-black text-emerald-800 mb-1', g.titulo));
                g.verbos.forEach(v => {
                    const l = el('div', 'flex items-start gap-3 py-2.5 border-t border-slate-100');
                    l.appendChild(ouvir(v.base + '. ' + (v.fala || v.passado) + '. ' + v.ex, 'Ouvir ' + v.base + ', ' + v.passado + ' e o exemplo'));
                    const d = el('div', 'min-w-0');
                    const p = el('p', 'font-black text-navy text-lg leading-snug');
                    p.append(v.base + ' → ', el('span', 'text-emerald-700', v.passado));
                    d.append(p, el('p', 'text-slate-500 text-sm', v.pt), el('p', 'text-navy font-semibold text-sm mt-1', v.ex), el('p', 'text-slate-500 text-sm', v.exPt));
                    l.appendChild(d);
                    c.appendChild(l);
                });
                tela.appendChild(c);
            });
            const b = el('button', PRINCIPAL + ' mt-2', 'Ouvi e repeti →');
            b.type = 'button';
            b.addEventListener('click', () => { concluir(e); b.replaceWith(seguir(e)); });
            tela.appendChild(b);
        }

        function telaFila(tela, e) {
            const fila = criarFila(e.itens);
            const total = e.itens.length;
            const placar = el('p', 'text-xs font-black text-slate-500 mb-2');
            placar.setAttribute('aria-live', 'polite');
            const trilho = el('div', 'h-2 rounded-full bg-slate-100 overflow-hidden mb-4');
            const barra = el('div', 'h-full bg-emerald-500 rounded-full transition-all');
            trilho.appendChild(barra);
            const area = el('div');
            tela.append(placar, trilho, area);

            function pintarPlacar() {
                placar.textContent = fila.feitos() + ' de ' + total;
                barra.style.width = (fila.feitos() / total * 100) + '%';
            }
            function proximo(focar) {
                pintarPlacar();
                const it = fila.atual();
                if (!it) return fim();
                const cartao = el('form', 'bg-white border-2 border-slate-200 rounded-2xl p-4');
                cartao.style.scrollMarginTop = '9rem';   // abaixo do cabeçalho e da barra da aula
                if (it.selo) cartao.appendChild(el('span', 'inline-block mb-2 text-xs font-black text-emerald-800 bg-emerald-100 rounded-full px-3 py-1', it.selo));
                cartao.append(el('p', 'tp-topo text-2xl font-black text-navy leading-snug', it.topo), el('p', 'text-slate-500 text-sm mt-1 mb-4', it.pt));
                const linha = el('div', 'flex flex-col sm:flex-row gap-2');
                const inp = el('input', 'tp-inp flex-1 min-w-0 border-2 border-slate-200 rounded-xl px-3 py-3 text-base focus:border-emerald-400 focus:outline-none');
                inp.type = 'text';
                inp.autocomplete = 'off';
                inp.setAttribute('autocapitalize', 'off');
                inp.setAttribute('autocorrect', 'off');
                inp.spellcheck = false;
                inp.placeholder = 'Escreva em inglês…';
                inp.setAttribute('aria-label', it.rotulo);
                const btn = el('button', PRINCIPAL, 'Conferir');
                btn.type = 'submit';
                linha.append(inp, btn);
                const volta = el('div', 'hidden');
                volta.setAttribute('role', 'status');
                cartao.append(linha, volta);
                let respondido = false;
                cartao.addEventListener('submit', ev => {
                    ev.preventDefault();
                    if (respondido) { proximo(true); return; }
                    if (!inp.value.trim()) { inp.focus(); return; }
                    respondido = true;
                    const ok = certo(inp.value, it.aceitas);
                    fila.responder(ok);
                    pintarPlacar();
                    inp.readOnly = true;
                    inp.classList.replace('border-slate-200', ok ? 'border-emerald-400' : 'border-red-300');
                    volta.className = 'mt-3 rounded-xl p-3 border ' + (ok ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200');
                    volta.appendChild(el('p', 'font-black text-sm ' + (ok ? 'text-emerald-700' : 'text-red-700'), ok ? '✅ Isso!' : '❌ Quase. O certo é:'));
                    const r = el('div', 'flex items-center gap-3 mt-2');
                    const tx = el('div', 'min-w-0');
                    tx.appendChild(el('p', 'tp-certa font-black text-navy', it.certa));
                    if (it.exemplo) tx.append(el('p', 'text-navy text-sm font-semibold mt-1', it.exemplo), el('p', 'text-slate-600 text-sm', it.exemploPt));
                    r.append(ouvir(it.diga), tx);
                    volta.appendChild(r);
                    btn.textContent = fila.atual() ? 'Próxima →' : 'Terminar →';
                    btn.focus({ preventScroll: true });
                    subir(cartao);
                });
                area.replaceChildren(cartao);
                if (focar) { inp.focus({ preventScroll: true }); subir(cartao); }
            }
            function fim() {
                const c = el('div', 'bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-5');
                c.appendChild(el('p', 'tp-fim font-black text-emerald-800 text-lg', fila.deprimeira() + ' de ' + total + ' certas de primeira'));
                const err = fila.errados();
                if (err.length) {
                    c.appendChild(el('p', 'font-black text-navy text-sm mt-3 mb-1', 'Para rever:'));
                    const ul = el('ul', '');
                    err.forEach(x => ul.appendChild(el('li', 'text-navy text-sm font-semibold mt-1', x.certa)));
                    c.appendChild(ul);
                }
                concluir(e);
                const acoes = el('div', 'flex flex-wrap items-center gap-3 mt-4');
                const de = el('button', 'border-2 border-slate-200 bg-white text-slate-600 font-black px-5 py-3 rounded-2xl hover:border-emerald-300', 'Fazer de novo');
                de.type = 'button';
                de.addEventListener('click', () => { telas[atual] = null; ir(atual); });
                acoes.append(seguir(e), de);
                c.appendChild(acoes);
                area.replaceChildren(c);
            }
            proximo(false);
        }
        ir(0);
    }

    raiz.CapyTreinoPassado = { montar, puras };

    function ligar() {
        const caixa = document.getElementById('passado-area');
        if (caixa && raiz.PASSADO_DATA) montar(caixa, raiz.PASSADO_DATA, () => { if (typeof raiz.markSection === 'function') raiz.markSection('passado'); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
    else ligar();
})(typeof window !== 'undefined' ? window : globalThis);
