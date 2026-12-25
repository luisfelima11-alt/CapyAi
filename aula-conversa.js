/**
 * aula-conversa.js — a aula de CONVERSAÇÃO de revisão (Diplomacy 9, 24/dez/2026).
 *
 * Um molde diferente das aulas normais: não ensina conteúdo novo, junta as últimas
 * aulas do curso em atividades de prática e de fixação. Os dados vêm de
 * window.CONVERSA (scripts/<curso>NN-conversa.json, gravado pelo
 * scripts/build-aula-conversa.mjs). Serve para qualquer curso: o JSON diz as vozes,
 * a chave de conclusão e o hub.
 *
 * Percurso (uma seção por vez, como as aulas do molde novo):
 *   recap → sprint → listening → cena → detetive → escolha → conversa → homework
 *
 * Regras do site que este arquivo cumpre:
 *   - toda resposta diz em texto se acertou e mostra a certa (nunca só cor);
 *   - o listening é SÓ áudio: o texto aparece frase a frase depois de cada resposta
 *     e a transcrição inteira só no fim;
 *   - voz da Yara/Clara e do Andrei pela ElevenLabs (CapyVoz → /api/tts), com a voz
 *     do navegador de reserva;
 *   - tudo o que vai para a tela sai por textContent;
 *   - o Homework fica em #tab-homework com um botão submit…(): o components.js
 *     manda as respostas ao professor sozinho.
 */
(function () {
  'use strict';
  const D = window.CONVERSA;
  if (!D || window.__capyConversa) return;
  window.__capyConversa = true;

  const NN = String(D.aula).padStart(2, '0');
  const PREF = 'capy' + D.curso.charAt(0).toUpperCase() + D.curso.slice(1) + NN;
  const K_DONE = PREF + 'Done';
  const K_PASSO = PREF + 'Passo';
  const VOZ_CLARA = (D.vozes && D.vozes.clara) || 'nova';
  const VOZ_ANDREI = (D.vozes && D.vozes.andrei) || 'onyx';

  // Os rótulos podem vir do JSON (D.rotulos), para cada curso dar o nome dele às etapas.
  // Sem eles, ficam os da primeira aula do molde (Diplomacy 9).
  const ROT = Object.assign({
    recap: '🔁 Remember?', sprint: '⚡ Verb Sprint', listening: '🎧 Listening', cena: '🧩 Build the scene',
    detetive: '🔍 Error detective', escolha: '🎯 What would you say?', conversa: '☕ Coffee with Andrei', homework: '📝 Homework',
  }, D.rotulos || {});
  const ROTA = ['recap', 'sprint', 'listening', 'cena', 'detetive', 'escolha', 'conversa', 'homework'].map(id => ({ id, rotulo: ROT[id] }));
  const PARCEIRO = Object.assign({ nome: 'Andrei', emoji: '🎻' }, (D.conversa && D.conversa.parceiro) || {});
  const aulasTexto = () => D.revisa.join(', ').replace(/, (\d+)$/, ' e $1');

  // ── Utilidades ────────────────────────────────────────────────────────────
  function el(tag, cls, txt) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }
  function botao(txt, cls, fn) {
    const b = el('button', cls, txt);
    b.type = 'button';
    if (fn) b.addEventListener('click', fn);
    return b;
  }
  const B_PRIM = 'inline-flex items-center justify-center gap-2 bg-navy text-white font-black px-6 py-3 rounded-2xl hover:opacity-90 transition-opacity disabled:opacity-40';
  const B_SEC = 'inline-flex items-center justify-center gap-2 bg-white border-2 border-slate-200 text-navy font-black px-4 py-2.5 rounded-2xl hover:border-emerald-300 transition-colors disabled:opacity-40';
  const B_SOM = 'cv-som';
  const CARD = 'bg-white rounded-3xl p-5 md:p-6 shadow-sm mb-5';

  function embaralhar(a) {
    const c = a.slice();
    for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
    return c;
  }
  const norm = s => (window.CapyFala ? CapyFala.normalizar(String(s || ''), 'en') : String(s || '').toLowerCase()
    .replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ')).replace(/\s+/g, ' ').trim();
  const palavrasDe = s => String(s || '').trim().split(/\s+/).filter(Boolean).length;

  // ── Voz ───────────────────────────────────────────────────────────────────
  let velocidade = 0.9;          // 0.9 = normal no CapyVoz; abaixo de 0.85 toca mais devagar
  let turnoVoz = 0;
  function pararVoz() {
    turnoVoz++;
    try { if (window.CapyVoz) CapyVoz.parar(); } catch (e) { /* segue */ }
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* segue */ }
  }
  function falar(texto, voz, rate) {
    const r = rate || 0.9;
    if (window.CapyVoz) return CapyVoz.falar(texto, { voice: voz || VOZ_CLARA, rate: r });
    return new Promise(res => {
      if (!window.speechSynthesis) { res(false); return; }
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = 'en-US'; u.rate = r;
      u.onend = () => res(true); u.onerror = () => res(false);
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    });
  }
  async function falarLista(frases, voz, aoComecar) {
    pararVoz();
    const meu = turnoVoz;
    for (let i = 0; i < frases.length; i++) {
      if (meu !== turnoVoz) return false;
      if (aoComecar) aoComecar(i);
      const ok = await falar(frases[i], voz, velocidade);
      if (!ok || meu !== turnoVoz) return false;
    }
    return true;
  }
  function botaoSom(texto, voz, rotulo) {
    const b = botao(rotulo || '🔊', B_SOM, () => { pararVoz(); falar(texto, voz, velocidade); });
    b.setAttribute('aria-label', 'Ouvir: ' + texto);
    return b;
  }

  // ── Microfone (voz do navegador; sem ela, só digitar) ─────────────────────
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function botaoMic(aoOuvir) {
    if (!SR) return null;
    const b = botao('🎙️ Falar', B_SEC);
    b.addEventListener('click', () => {
      pararVoz();
      let r;
      try { r = new SR(); } catch (e) { b.textContent = '🎙️ Sem microfone aqui: digite'; b.disabled = true; return; }
      r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
      let ouviu = false;
      b.disabled = true; b.textContent = '👂 Ouvindo…';
      r.onresult = e => { ouviu = true; aoOuvir(String(e.results[0][0].transcript || '')); };
      r.onerror = () => { /* onend cuida */ };
      r.onend = () => {
        b.disabled = false;
        b.textContent = ouviu ? '🎙️ Falar de novo' : '🎙️ Não ouvi. Tente de novo ou digite';
      };
      try { r.start(); } catch (e) { b.disabled = false; b.textContent = '🎙️ Falar'; }
    });
    return b;
  }

  // ── Feedback em texto ─────────────────────────────────────────────────────
  function caixaFeedback(certo, titulo, linhas) {
    const c = el('div', certo ? 'cv-fb cv-fb-ok' : 'cv-fb cv-fb-no');
    c.setAttribute('role', 'status');
    c.appendChild(el('p', 'font-black', titulo));
    (linhas || []).forEach(l => { if (l) c.appendChild(typeof l === 'string' ? el('p', 'text-sm mt-1', l) : l); });
    return c;
  }
  function tagAula(n) { return el('span', 'cv-tag', 'Aula ' + n); }

  // ── Estado e progresso ────────────────────────────────────────────────────
  const feitas = new Set();
  try { JSON.parse(localStorage.getItem(K_DONE) || '[]').forEach(x => feitas.add(x)); } catch (e) { /* vazio */ }
  const fracos = { verbos: [], detetive: [] };
  let passo = 0;

  function xpPop(txt) {
    const p = el('div', 'cv-xp', txt);
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 1600);
  }
  function marcar(id) {
    if (feitas.has(id)) return;
    feitas.add(id);
    try { localStorage.setItem(K_DONE, JSON.stringify([...feitas])); } catch (e) { /* cheio */ }
    if (typeof Store !== 'undefined' && Store.addXP) Store.addXP(20);
    xpPop('+20 XP 🔥');
    pintarProgresso();
  }
  function pintarProgresso() {
    const total = ROTA.length;
    const dots = document.getElementById('section-dots');
    if (dots) {
      dots.textContent = '';
      ROTA.forEach(r => dots.appendChild(el('span', 'prog-dot ' + (feitas.has(r.id) ? 'bg-emerald-400' : 'bg-white/20'))));
    }
    const lab = document.getElementById('section-label');
    if (lab) lab.textContent = feitas.size + ' / ' + total + ' etapas feitas';
    const fill = document.getElementById('rota-preenche');
    if (fill) fill.style.width = Math.round((passo + 1) / total * 100) + '%';
    const t = document.getElementById('rota-titulo');
    if (t) t.textContent = ROTA[passo].rotulo;
    const p = document.getElementById('rota-passo');
    if (p) p.textContent = 'Passo ' + (passo + 1) + ' de ' + total;
    const v = document.getElementById('rota-voltar');
    if (v) v.disabled = passo === 0;
    const a = document.getElementById('rota-avancar');
    if (a) a.disabled = passo === total - 1;
    const lista = document.getElementById('rota-indice-lista');
    if (lista) {
      lista.textContent = '';
      ROTA.forEach((r, i) => {
        const b = botao('', 'rota-item', () => { irPara(i); fecharIndice(); });
        if (i === passo) b.setAttribute('aria-current', 'true');
        b.appendChild(el('span', 'rota-num ' + (feitas.has(r.id) ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'), feitas.has(r.id) ? '✓' : String(i + 1)));
        b.appendChild(el('span', 'font-bold text-sm text-navy', r.rotulo));
        lista.appendChild(b);
      });
    }
  }
  function irPara(i) {
    pararVoz();
    passo = Math.max(0, Math.min(ROTA.length - 1, i));
    ROTA.forEach((r, k) => { const s = document.getElementById('tab-' + r.id); if (s) s.classList.toggle('hidden', k !== passo); });
    try { localStorage.setItem(K_PASSO, String(passo)); } catch (e) { /* segue */ }
    pintarProgresso();
    const barra = document.getElementById('rota-titulo');
    const topo = barra ? barra.closest('.sticky') : null;
    const alvo = document.getElementById('tab-' + ROTA[passo].id);
    if (alvo && topo) window.scrollTo({ top: Math.max(0, alvo.getBoundingClientRect().top + window.scrollY - topo.offsetHeight - 16), behavior: 'smooth' });
  }
  function fecharIndice() {
    const ind = document.getElementById('rota-indice');
    if (ind) ind.classList.add('hidden');
    const b = document.getElementById('rota-indice-btn');
    if (b) b.setAttribute('aria-expanded', 'false');
  }
  window.proximoPasso = () => irPara(passo + 1);
  window.passoAnterior = () => irPara(passo - 1);
  window.toggleIndice = () => {
    const ind = document.getElementById('rota-indice');
    if (!ind) return;
    const abrir = ind.classList.contains('hidden');
    ind.classList.toggle('hidden', !abrir);
    const b = document.getElementById('rota-indice-btn');
    if (b) b.setAttribute('aria-expanded', abrir ? 'true' : 'false');
  };
  function botaoContinuar(rotulo) {
    const w = el('div', 'mt-6 pt-6 border-t border-slate-100');
    w.appendChild(botao(rotulo || 'Continuar →', B_PRIM, () => window.proximoPasso()));
    return w;
  }
  function cabecalho(sec, titulo, sub) {
    sec.appendChild(el('h2', 'text-2xl font-black text-navy mb-2', titulo));
    if (sub) sec.appendChild(el('p', 'text-slate-500 text-sm mb-5', sub));
  }
  // Um item por vez, com contador: as atividades de lista (cena, detetive, escolha).
  function sequencia(sec, itens, desenhar, aoFim) {
    const cont = el('p', 'text-xs font-black text-slate-400 uppercase tracking-wider mb-2');
    const palco = el('div');
    sec.appendChild(cont); sec.appendChild(palco);
    let i = 0, acertos = 0;
    function mostra() {
      palco.textContent = '';
      if (i >= itens.length) { cont.textContent = ''; aoFim(acertos, palco); return; }
      cont.textContent = (i + 1) + ' de ' + itens.length;
      desenhar(itens[i], palco, ok => {
        if (ok) acertos++;
        const prox = botao(i + 1 < itens.length ? 'Próxima →' : 'Ver resultado →', B_PRIM + ' mt-4', () => { i++; mostra(); });
        palco.appendChild(prox);
        prox.focus({ preventScroll: true });
      });
    }
    mostra();
  }
  function placar(palco, acertos, total, frase) {
    const c = el('div', 'cv-placar');
    c.appendChild(el('p', 'text-4xl font-black', acertos + ' / ' + total));
    c.appendChild(el('p', 'font-bold mt-1', frase));
    palco.appendChild(c);
  }

  // ── 1. Remember? ──────────────────────────────────────────────────────────
  function montarRecap(sec) {
    cabecalho(sec, ROT.recap, D.recap.sub);
    const g = el('div', 'grid md:grid-cols-3 gap-4');
    D.recap.padroes.forEach(p => {
      const c = el('div', 'bg-white rounded-3xl p-5 shadow-sm');
      const topo = el('div', 'flex items-center justify-between mb-2');
      topo.appendChild(el('span', 'text-3xl', p.emoji));
      topo.appendChild(tagAula(p.aula));
      c.appendChild(topo);
      c.appendChild(el('p', 'font-black text-navy mb-3', p.titulo));
      p.exemplos.forEach(x => {
        const l = el('div', 'flex items-start gap-2 mb-2');
        l.appendChild(botaoSom(x, VOZ_CLARA));
        l.appendChild(el('span', 'text-sm text-slate-700 pt-1', x));
        c.appendChild(l);
      });
      g.appendChild(c);
    });
    sec.appendChild(g);
    const w = el('div', 'mt-6 pt-6 border-t border-slate-100');
    w.appendChild(botao('Lembrei! Vamos praticar (+20 XP) →', B_PRIM, () => { marcar('recap'); window.proximoPasso(); }));
    sec.appendChild(w);
  }

  // ── 2. Sprint ─────────────────────────────────────────────────────────────
  // Dois jeitos: D.sprint.verbos (base → passado, Diplomacy) ou D.sprint.itens, genérico:
  // {som, mostra?, pede, ans, aceitas?, ex, aula}. Sem "mostra", o aluno só ouve (bom para
  // números). A conferência do genérico ignora espaço, vírgula e ponto ("3,000" = "3000").
  function montarSprint(sec) {
    if (D.sprint.itens) { montarSprintItens(sec); return; }
    cabecalho(sec, ROT.sprint, D.sprint.sub);
    const card = el('div', CARD + ' text-center');
    sec.appendChild(card);
    let fila = embaralhar(D.sprint.verbos.map(v => ({ v, volta: false })));
    let primeira = 0;
    const total = D.sprint.verbos.length;
    const errados = new Set();

    function mostra() {
      card.textContent = '';
      if (!fila.length) {
        placar(card, primeira, total, 'acertos de primeira');
        if (errados.size) {
          card.appendChild(el('p', 'text-sm text-slate-500 mt-4', 'Revise estes, que voltaram na rodada:'));
          const l = el('div', 'flex flex-wrap justify-center gap-2 mt-2');
          D.sprint.verbos.filter(v => errados.has(v.base)).forEach(v => l.appendChild(el('span', 'cv-chip', v.base + ' → ' + v.passado)));
          card.appendChild(l);
        } else card.appendChild(el('p', 'text-sm text-emerald-700 font-bold mt-3', '🏆 Todos de primeira!'));
        fracos.verbos = D.sprint.verbos.filter(v => errados.has(v.base)).map(v => v.base + ' → ' + v.passado);
        marcar('sprint');
        card.appendChild(botaoContinuar());
        return;
      }
      const { v, volta } = fila[0];
      card.appendChild(el('p', 'text-xs font-black text-slate-400 uppercase tracking-wider', volta ? 'Voltou para treinar' : 'Restam ' + fila.length));
      const topo = el('div', 'flex items-center justify-center gap-3 mt-3 mb-3');
      topo.appendChild(botaoSom(v.base, VOZ_CLARA, '🔊 Ouvir'));
      topo.appendChild(el('span', 'text-3xl font-black text-navy', v.base));
      card.appendChild(topo);
      card.appendChild(el('p', 'text-sm text-slate-500 mb-4', v.pt + ' · qual é o passado?'));
      const linha = el('div', 'flex flex-wrap items-center justify-center gap-2');
      const inp = el('input', 'cv-input text-center');
      inp.type = 'text'; inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('spellcheck', 'false');
      inp.setAttribute('aria-label', 'O passado de ' + v.base);
      inp.placeholder = 'past…';
      linha.appendChild(inp);
      const conf = botao('Conferir', B_PRIM);
      linha.appendChild(conf);
      const mic = botaoMic(t => { inp.value = (t.split(/\s+/).find(w => norm(w) === norm(v.passado)) || t).toLowerCase(); conferir(); });
      if (mic) linha.appendChild(mic);
      card.appendChild(linha);
      const fb = el('div', 'mt-4');
      card.appendChild(fb);
      function conferir() {
        if (conf.disabled) return;
        const dito = norm(inp.value).split(' ')[0];
        if (!dito) { inp.focus(); return; }
        conf.disabled = true; inp.disabled = true; if (mic) mic.disabled = true;
        const ok = dito === norm(v.passado);
        if (ok && !volta) primeira++;
        if (!ok) { errados.add(v.base); fila.push({ v, volta: true }); }
        const ex = el('p', 'text-sm mt-2 flex items-center justify-center gap-2');
        ex.appendChild(botaoSom(v.ex, VOZ_CLARA));
        ex.appendChild(el('span', '', v.ex));
        fb.appendChild(caixaFeedback(ok, ok ? '✅ Isso! ' + v.base + ' → ' + v.passado : '💡 Quase. O passado de ' + v.base + ' é: ' + v.passado, [ex, el('p', 'text-xs mt-1 opacity-75', 'Da Aula ' + v.aula + (ok ? '' : ' · ele volta no fim da rodada'))]));
        falar(v.passado, VOZ_CLARA, 0.9);
        const prox = botao('Próximo →', B_PRIM + ' mt-4', () => { fila.shift(); mostra(); });
        fb.appendChild(prox);
        prox.focus({ preventScroll: true });
      }
      conf.addEventListener('click', conferir);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') conferir(); });
    }
    let começou = false;
    const iniciar = el('div', CARD + ' text-center');
    iniciar.appendChild(el('p', 'text-5xl mb-2', '⚡'));
    iniciar.appendChild(el('p', 'font-black text-navy', total + ' verbos das aulas ' + aulasTexto()));
    iniciar.appendChild(el('p', 'text-sm text-slate-500 mb-4', 'Responda de memória, sem olhar as aulas.'));
    iniciar.appendChild(botao('Começar', B_PRIM, () => { if (começou) return; começou = true; iniciar.remove(); card.classList.remove('hidden'); mostra(); falar(fila[0].v.base, VOZ_CLARA, 0.9); }));
    card.classList.add('hidden');
    sec.insertBefore(iniciar, card);
  }

  function montarSprintItens(sec) {
    const S = D.sprint;
    cabecalho(sec, ROT.sprint, S.sub);
    const card = el('div', CARD + ' text-center hidden');
    const itens = S.itens;
    let fila = embaralhar(itens.map((it, i) => ({ it, i, volta: false })));
    let primeira = 0;
    const errados = new Set();
    const compacto = s => norm(s).replace(/ /g, '');
    const certo = (it, v) => [it.ans, ...(it.aceitas || [])].some(a => compacto(a) === compacto(v));
    function mostra() {
      card.textContent = '';
      if (!fila.length) {
        placar(card, primeira, itens.length, 'acertos de primeira');
        if (errados.size) {
          card.appendChild(el('p', 'text-sm text-slate-500 mt-4', 'Revise estes, que voltaram na rodada:'));
          const l = el('div', 'flex flex-wrap justify-center gap-2 mt-2');
          itens.filter((x, i) => errados.has(i)).forEach(x => l.appendChild(el('span', 'cv-chip', x.som + ' → ' + x.ans)));
          card.appendChild(l);
        } else card.appendChild(el('p', 'text-sm text-emerald-700 font-bold mt-3', '🏆 Todos de primeira!'));
        fracos.verbos = itens.filter((x, i) => errados.has(i)).map(x => x.som + ' → ' + x.ans);
        marcar('sprint');
        card.appendChild(botaoContinuar());
        return;
      }
      const { it, i, volta } = fila[0];
      card.appendChild(el('p', 'text-xs font-black text-slate-400 uppercase tracking-wider', volta ? 'Voltou para treinar' : 'Restam ' + fila.length));
      const topo = el('div', 'flex items-center justify-center gap-3 mt-3 mb-3');
      topo.appendChild(botaoSom(it.som, VOZ_CLARA, it.mostra ? '🔊' : '🔊 Ouvir de novo'));
      if (it.mostra) topo.appendChild(el('span', 'text-2xl font-black text-navy', it.mostra));
      card.appendChild(topo);
      card.appendChild(el('p', 'text-sm text-slate-500 mb-4', it.pede));
      const linha = el('div', 'flex flex-wrap items-center justify-center gap-2');
      const inp = el('input', 'cv-input text-center');
      inp.type = 'text'; inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('spellcheck', 'false');
      inp.setAttribute('aria-label', it.pede);
      if (S.placeholder) inp.placeholder = S.placeholder;
      linha.appendChild(inp);
      const conf = botao('Conferir', B_PRIM);
      linha.appendChild(conf);
      card.appendChild(linha);
      const fb = el('div', 'mt-4');
      card.appendChild(fb);
      function conferir() {
        if (conf.disabled) return;
        if (!inp.value.trim()) { inp.focus(); return; }
        conf.disabled = true; inp.disabled = true;
        const ok = certo(it, inp.value);
        if (ok && !volta) primeira++;
        if (!ok) { errados.add(i); fila.push({ it, i, volta: true }); }
        const ouviu = el('p', 'text-sm mt-1');
        ouviu.appendChild(el('b', '', 'Você ouviu: '));
        ouviu.appendChild(document.createTextNode('“' + it.som + '”'));
        const ex = el('p', 'text-sm mt-2 flex items-center justify-center gap-2');
        ex.appendChild(botaoSom(it.ex, VOZ_CLARA));
        ex.appendChild(el('span', '', it.ex));
        fb.appendChild(caixaFeedback(ok, ok ? '✅ Isso! ' + it.ans : '💡 Quase. A resposta é: ' + it.ans, [ouviu, ex, el('p', 'text-xs mt-1 opacity-75', 'Da Aula ' + it.aula + (ok ? '' : ' · ele volta no fim da rodada'))]));
        const prox = botao('Próximo →', B_PRIM + ' mt-4', () => { fila.shift(); mostra(); if (fila.length) falar(fila[0].it.som, VOZ_CLARA, 0.9); });
        fb.appendChild(prox);
        prox.focus({ preventScroll: true });
      }
      conf.addEventListener('click', conferir);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') conferir(); });
    }
    const iniciar = el('div', CARD + ' text-center');
    iniciar.appendChild(el('p', 'text-5xl mb-2', S.emoji || '⚡'));
    iniciar.appendChild(el('p', 'font-black text-navy', itens.length + ' desafios rápidos das aulas ' + aulasTexto()));
    iniciar.appendChild(el('p', 'text-sm text-slate-500 mb-4', 'Ligue o som. Responda de memória, sem olhar as aulas.'));
    let começou = false;
    iniciar.appendChild(botao('Começar', B_PRIM, () => { if (começou) return; começou = true; iniciar.remove(); card.classList.remove('hidden'); mostra(); falar(fila[0].it.som, VOZ_CLARA, 0.9); }));
    sec.appendChild(iniciar);
    sec.appendChild(card);
  }

  // ── 3. Listening (só áudio) ───────────────────────────────────────────────
  function montarListening(sec) {
    const L = D.listening;
    cabecalho(sec, ROT.listening + ': only audio', 'Você só ouve: o texto não aparece. Depois de cada resposta, a frase que tinha a resposta aparece escrita. A transcrição inteira fica para o fim.');
    const textoDe = f => f.tts || f.en;
    const VOZ_L = L.voz || VOZ_CLARA;   // quem fala no áudio (L.voz no JSON)

    // Pré-escuta
    const pre = el('div', CARD);
    pre.appendChild(el('p', 'text-xs font-black text-slate-400 uppercase tracking-wider mb-1', 'Antes de ouvir'));
    pre.appendChild(el('p', 'text-navy font-bold mb-3', L.situacao));
    const pal = el('div', 'flex flex-wrap gap-2 mb-3');
    L.palavras.forEach(p => {
      const c = el('span', 'cv-chip inline-flex items-center gap-1');
      c.appendChild(botaoSom(p.en, VOZ_L));
      c.appendChild(el('b', '', p.en));
      c.appendChild(el('span', 'text-slate-500', '· ' + p.pt));
      pal.appendChild(c);
    });
    pre.appendChild(pal);
    pre.appendChild(el('p', 'text-sm text-slate-500', '🤔 ' + L.previsao));
    sec.appendChild(pre);

    // Controles
    const ctrl = el('div', 'cv-ctrl');
    const contador = el('span', 'text-xs font-bold text-slate-500');
    let escutas = 0;
    const pintaContador = () => { contador.textContent = escutas ? 'Você ouviu ' + escutas + '× · tente responder com até 3 escutas' : 'Toque para ouvir'; };
    const vel = botao('🐢 Mais devagar', B_SEC, () => {
      velocidade = velocidade < 0.85 ? 0.9 : 0.8;
      vel.textContent = velocidade < 0.85 ? '🐇 Velocidade normal' : '🐢 Mais devagar';
    });
    const parar = botao('⏹ Parar', B_SEC, () => pararVoz());
    ctrl.appendChild(vel); ctrl.appendChild(parar); ctrl.appendChild(contador);
    pintaContador();
    sec.appendChild(ctrl);

    const todasFrases = L.partes.flatMap(p => p.frases.map(textoDe));
    function tocar(quais, aoTocar) {
      escutas++; pintaContador();
      if (aoTocar) aoTocar();
      return falarLista(quais, VOZ_L);
    }

    const etapasBox = el('div');
    sec.appendChild(etapasBox);
    const final = el('div', 'hidden');
    sec.appendChild(final);
    let acertos = 0;
    const total = L.etapas.reduce((n, e) => n + e.perguntas.length, 0);

    function pergunta(q, liberada) {
      const c = el('div', 'cv-q');
      c.appendChild(el('p', 'font-black text-navy', q.q));
      if (q.pt) c.appendChild(el('p', 'text-xs text-slate-400 mb-2', q.pt));
      const ops = el('div', 'grid gap-2');
      const fb = el('div');
      const bts = q.opts.map((o, i) => {
        const b = botao(o, 'cv-op', () => responder(i));
        b.disabled = !liberada.v;
        ops.appendChild(b);
        return b;
      });
      liberada.bts.push(...bts);
      function responder(i) {
        bts.forEach(b => { b.disabled = true; });
        const ok = i === q.ans;
        if (ok) acertos++;
        bts[q.ans].classList.add('cv-op-ok');
        if (!ok) bts[i].classList.add('cv-op-no');
        const frase = L.partes[q.prova[0]].frases[q.prova[1]];
        const ouvida = el('p', 'text-sm mt-2 flex items-start gap-2');
        ouvida.appendChild(botaoSom(textoDe(frase), VOZ_L));
        const t = el('span');
        t.appendChild(el('b', '', 'Você ouviu: '));
        t.appendChild(document.createTextNode('“' + frase.en + '”'));
        ouvida.appendChild(t);
        fb.appendChild(caixaFeedback(ok, ok ? '✅ Isso!' : '💡 Quase. A resposta é: ' + q.opts[q.ans], [ouvida]));
        c.dataset.feita = '1';
        liberada.aoResponder();
      }
      c.appendChild(ops); c.appendChild(fb);
      return c;
    }

    function etapa(k) {
      if (k >= L.etapas.length) { fim(); return; }
      const E = L.etapas[k];
      const box = el('div', CARD + ' fade-in');
      box.appendChild(el('p', 'text-xs font-black text-emerald-600 uppercase tracking-wider mb-1', E.titulo));
      box.appendChild(el('p', 'text-sm text-slate-500 mb-4', E.instrucao));
      let faltam = E.perguntas.length;
      const aoResponder = () => { faltam--; if (!faltam) etapa(k + 1); };
      if (E.tocar === 'tudo') {
        const lib = { v: false, bts: [], aoResponder };
        box.appendChild(botao('▶️ Ouvir o áudio inteiro', B_PRIM + ' mb-4', () => tocar(todasFrases, () => { lib.v = true; lib.bts.forEach(b => { if (!b.closest('.cv-q').dataset.feita) b.disabled = false; }); })));
        E.perguntas.forEach(q => box.appendChild(pergunta(q, lib)));
      } else {
        L.partes.forEach((P, pi) => {
          const qs = E.perguntas.filter(q => q.parte === pi);
          if (!qs.length) return;
          const lib = { v: false, bts: [], aoResponder };
          const bloco = el('div', 'cv-parte');
          bloco.appendChild(botao('▶️ ' + P.titulo, B_PRIM + ' mb-3', () => tocar(P.frases.map(textoDe), () => { lib.v = true; lib.bts.forEach(b => { if (!b.closest('.cv-q').dataset.feita) b.disabled = false; }); })));
          qs.forEach(q => bloco.appendChild(pergunta(q, lib)));
          box.appendChild(bloco);
        });
      }
      etapasBox.appendChild(box);
      if (k > 0) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function transcricao() {
      const t = el('div', CARD + ' cv-transcricao');
      t.appendChild(el('p', 'text-xs font-black text-slate-400 uppercase tracking-wider mb-3', '📜 Transcrição · em destaque, o que vem das aulas ' + aulasTexto()));
      const destaques = (L.destaques || []).slice().sort((a, b) => b.length - a.length);
      const re = destaques.length ? new RegExp('(' + destaques.map(d => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'g') : null;
      L.partes.forEach(P => {
        t.appendChild(el('p', 'font-black text-navy mt-3 mb-1', P.titulo));
        const p = el('p', 'text-slate-700 leading-relaxed');
        P.frases.forEach(f => {
          const pedacos = re ? f.en.split(re) : [f.en];
          pedacos.forEach(x => { if (!x) return; if (re && destaques.includes(x)) p.appendChild(el('mark', 'cv-mark', x)); else p.appendChild(document.createTextNode(x)); });
          p.appendChild(document.createTextNode(' '));
        });
        t.appendChild(p);
      });
      return t;
    }

    function ditado() {
      const f = L.partes[L.ditado.parte].frases[L.ditado.frase];
      const c = el('div', CARD);
      c.appendChild(el('p', 'text-xs font-black text-emerald-600 uppercase tracking-wider mb-1', '✍️ Ditado'));
      c.appendChild(el('p', 'text-sm text-slate-500 mb-3', 'Ouça uma frase do áudio e escreva tudo o que entender. Pode ouvir até 3 vezes, e mais devagar.'));
      let vezes = 0;
      const ouvir = botao('🔊 Ouvir a frase', B_PRIM + ' mb-3', () => { if (vezes >= 3) return; vezes++; pararVoz(); falar(f.tts || f.en, VOZ_L, velocidade); if (vezes >= 3) { ouvir.disabled = true; ouvir.textContent = '🔊 Já ouviu 3×'; } });
      c.appendChild(ouvir);
      const area = el('textarea', 'cv-input w-full');
      area.rows = 2; area.placeholder = 'Escreva o que ouviu…'; area.setAttribute('aria-label', 'O que você ouviu');
      c.appendChild(area);
      const fb = el('div', 'mt-3');
      const conf = botao('Conferir', B_PRIM + ' mt-3', () => {
        if (!area.value.trim()) { area.focus(); return; }
        conf.disabled = true;
        const r = window.CapyFala ? CapyFala.acerto(f.en, area.value, 'en') : { pct: norm(area.value) === norm(f.en) ? 100 : 0, faltando: [] };
        const falta = new Set(r.faltando);
        const linha = el('p', 'text-base mt-2');
        f.en.split(/\s+/).forEach(w => {
          const n = norm(w);
          linha.appendChild(el('span', falta.has(n) ? 'cv-w-falta' : 'cv-w-ok', w));
          linha.appendChild(document.createTextNode(' '));
        });
        const ok = r.pct >= 80;
        fb.appendChild(caixaFeedback(ok, ok ? '✅ Muito bem! Você pegou ' + r.pct + '% das palavras.' : '💡 Você pegou ' + r.pct + '% das palavras. A frase é:', [linha, el('p', 'text-xs mt-1 opacity-75', 'Em vermelho, as palavras que faltaram.')]));
        const reconte = el('div', 'cv-reconte mt-4');
        const RC = L.reconte || { titulo: '🗣️ Agora reconte em voz alta o dia ruim da Clara, em 3 frases:', linhas: ['On Monday, Clara…', 'She was … when…', 'In the end…'] };
        reconte.appendChild(el('p', 'font-black text-navy', RC.titulo));
        RC.linhas.forEach(s => reconte.appendChild(el('p', 'text-sm text-slate-600', '• ' + s)));
        fb.appendChild(reconte);
        marcar('listening');
        fb.appendChild(botaoContinuar());
      });
      c.appendChild(conf); c.appendChild(fb);
      return c;
    }

    function fim() {
      final.classList.remove('hidden');
      final.textContent = '';
      const c = el('div', CARD + ' text-center');
      placar(c, acertos, total, acertos >= 6 ? 'Ótimo ouvido! 🎧' : 'Ouça a transcrição e tente de novo depois.');
      const ver = botao('📜 Ver a transcrição', B_PRIM + ' mt-4', () => { ver.remove(); final.insertBefore(transcricao(), final.children[1] || null); });
      c.appendChild(ver);
      final.appendChild(c);
      final.appendChild(ditado());
      c.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    etapa(0);
  }

  // ── 4. Build the scene ────────────────────────────────────────────────────
  function montarCena(sec) {
    cabecalho(sec, ROT.cena, D.cena.sub);
    sequencia(sec, D.cena.itens, (it, palco, pronto) => {
      const alvo = it.pecas.join(' ');
      const c = el('div', CARD);
      c.appendChild(el('p', 'text-sm text-slate-500 mb-3', '🇧🇷 ' + it.pt));
      const ans = el('div', 'cv-ans');
      const bank = el('div', 'cv-bank');
      const montada = [];
      let tentativas = 0, fechado = false;
      const banco = embaralhar([...it.pecas, ...it.erradas]);
      function pinta() {
        ans.textContent = ''; bank.textContent = '';
        if (!montada.length) ans.appendChild(el('span', 'text-slate-300 text-sm', 'Toque nos pedaços para montar a frase'));
        montada.forEach((p, i) => ans.appendChild(botao(p, 'cv-tile cv-tile-on', () => { if (fechado) return; montada.splice(i, 1); pinta(); })));
        banco.forEach((p, i) => {
          const usada = montada.filter(x => x === p).length > banco.slice(0, i).filter(x => x === p).length;
          if (usada) return;
          bank.appendChild(botao(p, 'cv-tile', () => { if (fechado) return; montada.push(p); pinta(); }));
        });
      }
      c.appendChild(ans); c.appendChild(bank);
      const fb = el('div', 'mt-3');
      const conf = botao('Conferir', B_PRIM + ' mt-4', () => {
        if (!montada.length) return;
        fb.textContent = '';
        tentativas++;
        // it.alternativas: outras ordens que também são inglês certo ("next season" no fim).
        const ok = [alvo, ...(it.alternativas || [])].some(x => norm(x) === norm(montada.join(' ')));
        const errada = montada.find(p => it.erradas.includes(p));
        if (ok || tentativas >= 2) {
          fechado = true; conf.disabled = true;
          const ouvir = el('p', 'text-sm mt-2 flex items-start gap-2');
          ouvir.appendChild(botaoSom(alvo, VOZ_CLARA));
          ouvir.appendChild(el('span', 'font-bold', alvo));
          const linhas = [ouvir, el('p', 'text-sm mt-1', '🗣️ Agora fale a frase inteira em voz alta.')];
          if (!ok && errada) linhas.push(el('p', 'text-xs mt-1', 'O pedaço com erro era: “' + errada + '”.'));
          fb.appendChild(caixaFeedback(ok, ok ? (D.cena.okTitulo || '✅ Isso! A cena e o que aconteceu no meio:') : '💡 Quase. A frase certa é:', linhas));
          const mic = botaoMic(t => {
            const r = window.CapyFala ? CapyFala.acerto(alvo, t, 'en') : { pct: 0 };
            const linha = el('p', 'text-sm mt-2 font-bold ' + (r.pct >= 80 ? 'text-emerald-700' : 'text-slate-600'), (r.pct >= 80 ? '✅ ' : '💡 ') + 'Ouvi: “' + t + '” (' + r.pct + '% da frase)');
            fb.insertBefore(linha, mic.nextSibling);
          });
          if (mic) fb.appendChild(mic);
          falar(alvo, VOZ_CLARA, 0.9);
          pronto(ok && tentativas === 1);
        } else {
          fb.appendChild(caixaFeedback(false, '🔄 Ainda não. Tente de novo.', [errada ? 'Dica: um dos pedaços que você usou tem erro.' : (D.cena.dica || 'Dica: comece pela cena (o que estava acontecendo).')]));
        }
      });
      c.appendChild(conf); c.appendChild(fb);
      palco.appendChild(c);
      pinta();
    }, (acertos, palco) => {
      placar(palco, acertos, D.cena.itens.length, 'frases montadas de primeira');
      marcar('cena');
      palco.appendChild(botaoContinuar());
    });
  }

  // ── 5. Error detective ────────────────────────────────────────────────────
  function montarDetetive(sec) {
    cabecalho(sec, ROT.detetive, D.detetive.sub);
    const errados = [];
    sequencia(sec, D.detetive.itens, (it, palco, pronto) => {
      const c = el('div', CARD);
      c.appendChild(el('p', 'text-xs font-black text-slate-400 mb-2', '1. Toque no pedaço errado'));
      const frase = el('div', 'flex flex-wrap gap-2 mb-2');
      const dica = el('p', 'text-sm text-slate-500 min-h-[1.25rem]');
      const opsBox = el('div', 'hidden mt-3');
      const fb = el('div', 'mt-3');
      let achou = false, errosToque = 0;
      it.partes.forEach((p, i) => {
        const b = botao(p, 'cv-tile', () => {
          if (achou) return;
          if (i === it.erro) {
            achou = true;
            b.classList.add('cv-tile-erro');
            dica.textContent = '🔎 Achou! Agora escolha a correção:';
            opsBox.classList.remove('hidden');
          } else {
            errosToque++;
            dica.textContent = errosToque >= 2 ? '💡 Dica: o erro está em “' + it.partes[it.erro] + '”.' : 'Esse pedaço está certo. Procure outro.';
          }
        });
        frase.appendChild(b);
      });
      c.appendChild(frase); c.appendChild(dica);
      const g = el('div', 'grid sm:grid-cols-3 gap-2');
      const bts = it.opts.map((o, i) => {
        const b = botao(o, 'cv-op', () => {
          bts.forEach(x => { x.disabled = true; });
          const ok = i === it.ans && errosToque === 0;
          bts[it.ans].classList.add('cv-op-ok');
          if (i !== it.ans) bts[i].classList.add('cv-op-no');
          if (!ok) errados.push(it.aula);
          const certa = el('p', 'text-sm mt-2 flex items-start gap-2');
          certa.appendChild(botaoSom(it.certa, VOZ_CLARA));
          certa.appendChild(el('span', 'font-bold', it.certa));
          const linhaAula = el('p', 'text-xs mt-1');
          linhaAula.appendChild(tagAula(it.aula));
          fb.appendChild(caixaFeedback(i === it.ans, i === it.ans ? '✅ Correto!' : '💡 Quase. A correção é: ' + it.opts[it.ans], [certa, it.porque, linhaAula]));
          pronto(ok);
        });
        g.appendChild(b);
        return b;
      });
      opsBox.appendChild(el('p', 'text-xs font-black text-slate-400 mb-2', '2. Escolha a correção'));
      opsBox.appendChild(g);
      c.appendChild(opsBox); c.appendChild(fb);
      palco.appendChild(c);
    }, (acertos, palco) => {
      placar(palco, acertos, D.detetive.itens.length, 'erros achados e corrigidos de primeira');
      fracos.detetive = errados;
      marcar('detetive');
      palco.appendChild(botaoContinuar());
    });
  }

  // ── 6. What would you say? (as três aulas misturadas) ─────────────────────
  function montarEscolha(sec) {
    cabecalho(sec, ROT.escolha, D.escolha.sub);
    sequencia(sec, embaralhar(D.escolha.itens), (it, palco, pronto) => {
      const c = el('div', CARD);
      c.appendChild(el('p', 'font-black text-navy text-lg mb-4', '🇧🇷 ' + it.pt));
      const g = el('div', 'grid gap-2');
      const fb = el('div', 'mt-3');
      const bts = it.opts.map((o, i) => {
        const b = botao(o, 'cv-op', () => {
          bts.forEach(x => { x.disabled = true; });
          const ok = i === it.ans;
          bts[it.ans].classList.add('cv-op-ok');
          if (!ok) bts[i].classList.add('cv-op-no');
          const l = el('p', 'text-sm mt-2 flex items-center gap-2');
          l.appendChild(botaoSom(it.opts[it.ans], VOZ_CLARA));
          l.appendChild(el('span', 'font-bold', it.opts[it.ans]));
          l.appendChild(tagAula(it.aula));
          fb.appendChild(caixaFeedback(ok, ok ? '✅ Isso!' : '💡 Quase. Aqui você diria:', [l, '🗣️ Ouça e repita em voz alta.']));
          falar(it.opts[it.ans].replace(/…/g, ''), VOZ_CLARA, 0.9);
          pronto(ok);
        });
        g.appendChild(b);
        return b;
      });
      c.appendChild(g); c.appendChild(fb);
      palco.appendChild(c);
    }, (acertos, palco) => {
      placar(palco, acertos, D.escolha.itens.length, 'situações certas');
      marcar('escolha');
      palco.appendChild(botaoContinuar());
    });
  }

  // ── 7. Coffee with Andrei ─────────────────────────────────────────────────
  // O que cada turno procura na resposta: só para dar a dica certa. A conversa
  // nunca trava: toda resposta conta, e a resposta-modelo aparece sempre.
  const PASSADOS = {};
  (D.sprint.verbos || []).forEach(v => { PASSADOS[v.passado] = v.aula; });
  ['grew', 'came', 'spoke', 'knew', 'took', 'flew', 'understood', 'felt', 'forgot', 'found', 'fell', 'ran', 'drove', 'heard', 'made', 'sat',
    'met', 'held', 'sold', 'fought', 'shook', 'said', 'read', 'went', 'had', 'was', 'were', 'did', 'saw', 'got'].forEach(w => { if (!PASSADOS[w]) PASSADOS[w] = 0; });
  // Turno com "procura" ([{re, nome}], do JSON): diz quais peças das aulas a resposta usou.
  function analisarProcura(procura, txt) {
    const t = ' ' + String(txt || '').toLowerCase().replace(/[’']/g, "'") + ' ';
    const achou = procura.filter(p => { try { return new RegExp(p.re, 'i').test(t); } catch (e) { return false; } }).map(p => p.nome);
    return achou.length ? 'Você usou ' + achou.join(', ') : '';
  }
  function analisar(busca, txt, procura) {
    if (procura) return analisarProcura(procura, txt);
    const t = ' ' + norm(txt) + ' ';
    const pal = t.trim().split(' ');
    const passados = [...new Set(pal.filter(w => Object.prototype.hasOwnProperty.call(PASSADOS, w) || (/ed$/.test(w) && w.length > 4)))];
    switch (busca) {
      case 'passado6': case 'passado7': return passados.length ? 'Você usou o passado: ' + passados.slice(0, 4).join(', ') : '';
      case 'cena': return /\b(was|were) \w+ing\b/.test(t) ? 'Você montou a cena com was/were …ing' + (/\b(when|while)\b/.test(t) ? ' e ligou com when/while' : '') : '';
      case 'noticia': { const m = t.match(/according to|i read that|there were|there was/); return m ? 'Você usou “' + m[0] + '”' : ''; }
      case 'numeros': return /\b(rose|fell|went up|went down)\b/.test(t) ? 'Você contou o que subiu ou caiu' : '';
      case 'tudo': {
        // A produção que junta as três aulas: conta quantas das três peças apareceram.
        const pecas = [passados.length ? 'o passado' : '', /\b(was|were) \w+ing\b/.test(t) ? 'was/were …ing' : '',
          /according to|i read that|there were|there was/.test(t) ? 'a notícia' : ''].filter(Boolean);
        return pecas.length >= 2 ? 'Você juntou ' + pecas.join(', ') : '';
      }
      default: return '';
    }
  }
  function montarConversa(sec) {
    cabecalho(sec, ROT.conversa, D.conversa.sub);
    const chat = el('div', 'cv-chat');
    sec.appendChild(chat);
    const area = el('div', CARD + ' mt-4');
    sec.appendChild(area);
    let k = 0;
    function bolha(quem, texto, pt) {
      const b = el('div', 'cv-bolha ' + (quem === 'andrei' ? 'cv-bolha-a' : 'cv-bolha-eu'));
      b.appendChild(el('p', 'text-[11px] font-black uppercase tracking-wider opacity-60 mb-1', quem === 'andrei' ? PARCEIRO.emoji + ' ' + PARCEIRO.nome : '🙋 Você'));
      b.appendChild(el('p', '', texto));
      if (quem === 'andrei') {
        const acoes = el('div', 'flex flex-wrap gap-2 mt-2');
        acoes.appendChild(botaoSom(texto, VOZ_ANDREI, '🔊 Ouvir'));
        if (pt) {
          const tr = el('p', 'hidden text-xs opacity-70 mt-1', pt);
          acoes.appendChild(botao('Ver tradução', 'cv-link', e => { tr.classList.toggle('hidden'); e.currentTarget.textContent = tr.classList.contains('hidden') ? 'Ver tradução' : 'Esconder tradução'; }));
          b.appendChild(acoes); b.appendChild(tr);
        } else b.appendChild(acoes);
      }
      chat.appendChild(b);
      b.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return b;
    }
    function turno() {
      area.textContent = '';
      if (k >= D.conversa.turnos.length) {
        bolha('andrei', D.conversa.fechamento);
        falar(D.conversa.fechamento, VOZ_ANDREI, 0.9);
        area.appendChild(el('p', 'font-black text-navy text-center text-lg', '🎉 Você conversou com o ' + PARCEIRO.nome + ' sobre as três aulas!'));
        marcar('conversa');
        area.appendChild(botaoContinuar('Ir para o Homework →'));
        return;
      }
      const T = D.conversa.turnos[k];
      bolha('andrei', T.q, T.pt);
      falar(T.q, VOZ_ANDREI, 0.9);
      area.appendChild(el('p', 'text-xs font-black text-slate-400 uppercase tracking-wider mb-2', 'Sua vez · ' + (k + 1) + ' de ' + D.conversa.turnos.length));
      const apoio = el('div', 'flex flex-wrap gap-2 mb-3');
      const txt = el('textarea', 'cv-input w-full');
      txt.rows = 3; txt.placeholder = 'Responda em inglês, com 2 ou 3 frases…'; txt.setAttribute('aria-label', 'Sua resposta ao ' + PARCEIRO.nome);
      T.apoio.forEach(a => apoio.appendChild(botao(a, 'cv-chip cv-chip-btn', () => {
        const base = a.replace(/…$/, ' ').replace(/ …/, ' ');
        txt.value = (txt.value.trim() ? txt.value.trim() + ' ' : '') + base;
        txt.focus();
      })));
      area.appendChild(apoio);
      area.appendChild(txt);
      const linha = el('div', 'flex flex-wrap gap-2 mt-3');
      const mic = botaoMic(t => { txt.value = (txt.value.trim() ? txt.value.trim() + ' ' : '') + t; });
      const enviar = botao('Responder ➤', B_PRIM, () => {
        const v = txt.value.trim();
        if (palavrasDe(v) < 3) { aviso.textContent = 'Escreva ou fale uma frase um pouco maior (3 palavras ou mais).'; txt.focus(); return; }
        bolha('eu', v);
        area.textContent = '';
        const achado = analisar(T.busca, v, T.procura);
        const fb = caixaFeedback(!!achado, achado ? '✅ Boa! ' + achado + (/[.?!…]$/.test(achado) ? '' : '.') : '💡 Resposta registrada.', [achado ? '' : 'Dica para a próxima: ' + T.dica]);
        area.appendChild(fb);
        const modelo = el('div', 'hidden cv-modelo');
        const ml = el('p', 'text-sm flex items-start gap-2');
        ml.appendChild(botaoSom(T.modelo, VOZ_CLARA));
        ml.appendChild(el('span', '', T.modelo));
        modelo.appendChild(el('p', 'text-xs font-black uppercase tracking-wider text-slate-400 mb-1', 'Resposta-modelo'));
        modelo.appendChild(ml);
        const ver = botao('👀 Ver uma resposta-modelo', B_SEC + ' mt-3', () => { modelo.classList.remove('hidden'); ver.remove(); });
        area.appendChild(ver); area.appendChild(modelo);
        const prox = botao(k + 1 < D.conversa.turnos.length ? 'Próxima pergunta do ' + PARCEIRO.nome + ' →' : 'Terminar a conversa →', B_PRIM + ' mt-4', () => { k++; turno(); });
        area.appendChild(el('div')).appendChild(prox);
      });
      if (mic) linha.appendChild(mic);
      linha.appendChild(enviar);
      area.appendChild(linha);
      const aviso = el('p', 'text-sm text-red-700 font-bold mt-2');
      area.appendChild(aviso);
    }
    const ini = el('div', CARD + ' text-center');
    ini.appendChild(el('p', 'text-5xl mb-2', PARCEIRO.icone || '☕'));
    ini.appendChild(el('p', 'font-black text-navy', 'O ' + PARCEIRO.nome + ' vai fazer ' + D.conversa.turnos.length + ' perguntas.'));
    ini.appendChild(el('p', 'text-sm text-slate-500 mb-4', 'Ligue o som. Não existe resposta errada: o importante é falar.'));
    ini.appendChild(botao('Começar a conversa', B_PRIM, () => { ini.remove(); turno(); }));
    area.appendChild(ini);
  }

  // ── 8. Homework (vai para o professor) ────────────────────────────────────
  function montarHomework(sec) {
    const H = D.homework;
    const alvo = document.getElementById('hw-conteudo') || sec;
    const topo = el('div', 'bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl p-6 mb-6 text-white');
    topo.appendChild(el('h2', 'text-2xl font-black mb-1', H.titulo || '📋 Homework · Breaking News'));
    // Textos das duas tarefas: do JSON (H.tarefa1/H.tarefa2) ou os da Diplomacy 9.
    const T1 = Object.assign({ titulo: '1. Sua notícia', instrucao: 'Sorteie três cartões e escreva uma notícia de 4 a 6 frases com eles.',
      placeholder: 'Last week, … According to …, there were … Then …', rotulo: 'Sua notícia' }, H.tarefa1 || {});
    const T2 = Object.assign({ titulo: '2. A sua semana', placeholder: 'I grew up in… Last Monday, I was … when … I read that …', rotulo: 'A sua semana' }, H.tarefa2 || {});
    // Cartões: lista [{emoji, rotulo, opcoes}] ou o objeto antigo {fato, numero, verbo}.
    const CARTOES = Array.isArray(H.cartoes) ? H.cartoes
      : [{ emoji: '📰', rotulo: 'fato', opcoes: H.cartoes.fato }, { emoji: '🔢', rotulo: 'número', opcoes: H.cartoes.numero }, { emoji: '🔁', rotulo: 'verbo', opcoes: H.cartoes.verbo }];
    topo.appendChild(el('p', 'text-white/80 text-sm', H.sub));
    alvo.appendChild(topo);

    const c1 = el('div', CARD);
    c1.appendChild(el('p', 'font-black text-navy mb-1', T1.titulo));
    c1.appendChild(el('p', 'text-sm text-slate-500 mb-3', T1.instrucao));
    const cartas = el('div', 'grid grid-cols-3 gap-2 mb-3');
    const campoCartoes = el('input', 'cv-input w-full text-sm mb-3');
    campoCartoes.type = 'text'; campoCartoes.id = 'cartoes'; campoCartoes.readOnly = true;
    campoCartoes.setAttribute('aria-label', 'Os cartões sorteados');
    function sortear() {
      cartas.textContent = '';
      const esc = CARTOES.map(k => [k.emoji, k.rotulo, embaralhar(k.opcoes)[0]]);
      esc.forEach(([e, r, v]) => {
        const k = el('div', 'cv-carta');
        k.appendChild(el('p', 'text-2xl', e));
        k.appendChild(el('p', 'text-[10px] font-black uppercase tracking-wider text-slate-400', r));
        k.appendChild(el('p', 'font-black text-navy', v));
        cartas.appendChild(k);
      });
      campoCartoes.value = 'Cartões: ' + esc.map(x => x[2]).join(' · ');
    }
    sortear();
    c1.appendChild(cartas);
    c1.appendChild(botao('🎲 Sortear outros', B_SEC + ' mb-3', sortear));
    c1.appendChild(campoCartoes);
    const noticia = el('textarea', 'cv-input w-full');
    noticia.id = 'noticia'; noticia.rows = 6;
    noticia.placeholder = T1.placeholder;
    noticia.setAttribute('aria-label', T1.rotulo);
    c1.appendChild(noticia);
    const cont1 = el('p', 'text-xs text-slate-400 mt-1');
    c1.appendChild(cont1);
    const chk = el('div', 'grid sm:grid-cols-2 gap-1 mt-3');
    c1.appendChild(el('p', 'text-xs font-black text-slate-400 uppercase tracking-wider mt-3', 'Marque o que você usou'));
    H.checklist.forEach((t, i) => {
      const l = el('label', 'flex items-center gap-2 text-sm text-slate-600');
      const cb = el('input'); cb.type = 'checkbox'; cb.id = 'chk-' + i;
      l.appendChild(cb); l.appendChild(document.createTextNode(t));
      chk.appendChild(l);
    });
    c1.appendChild(chk);
    alvo.appendChild(c1);

    const c2 = el('div', CARD);
    c2.appendChild(el('p', 'font-black text-navy mb-1', T2.titulo));
    c2.appendChild(el('p', 'text-sm text-slate-500 mb-3', H.semanaPrompt));
    const semana = el('textarea', 'cv-input w-full');
    semana.id = 'minha-semana'; semana.rows = 5;
    semana.placeholder = T2.placeholder;
    semana.setAttribute('aria-label', T2.rotulo);
    c2.appendChild(semana);
    const cont2 = el('p', 'text-xs text-slate-400 mt-1');
    c2.appendChild(cont2);
    alvo.appendChild(c2);

    const pinta = () => {
      cont1.textContent = palavrasDe(noticia.value) + ' palavras (mínimo ' + H.noticiaMin + ')';
      cont2.textContent = palavrasDe(semana.value) + ' palavras (mínimo ' + H.semanaMin + ')';
    };
    noticia.addEventListener('input', pinta); semana.addEventListener('input', pinta); pinta();

    // O botão de entrega, o aviso e a caixa de "feito" vêm prontos no HTML (o gerador escreve):
    // o teste de segurança e o components.js procuram o onclick="submit…()" na página.
    const aviso = document.getElementById('hw-aviso') || el('p');
    const feito = document.getElementById('hw-feito') || el('div', 'hidden');

    // Chamado pelo submitHomeworkConversa() da página. Devolve true quando a entrega vale:
    // aí a página desabilita o botão, e o components.js manda as respostas ao professor.
    window.__capyConversaEntregar = function (b) {
      const nN = palavrasDe(noticia.value), nS = palavrasDe(semana.value);
      if (nN < H.noticiaMin || nS < H.semanaMin) {
        aviso.textContent = 'Falta pouco: a tarefa 1 precisa de ' + H.noticiaMin + ' palavras e a tarefa 2 de ' + H.semanaMin + '.';
        return false;
      }
      aviso.textContent = '';
      b.textContent = '✓ Lição entregue! +75 XP';
      if (typeof Store !== 'undefined' && Store.addXP) Store.addXP(75);
      marcar('homework');
      concluirAula();
      feito.textContent = '';
      feito.appendChild(el('p', 'text-3xl mb-2', '🏆'));
      feito.appendChild(el('p', 'font-black text-emerald-700', 'Aula de conversação concluída! +75 XP'));
      const pontos = [...new Set(fracos.verbos)].slice(0, 4);
      const aulas = [...new Set(fracos.detetive)];
      if (pontos.length || aulas.length) {
        feito.appendChild(el('p', 'text-sm font-black text-navy mt-3', '🎯 Seus pontos para revisar'));
        if (pontos.length) feito.appendChild(el('p', 'text-sm text-slate-600', (D.sprint.itens ? 'Do sprint: ' : 'Verbos: ') + pontos.join(' · ')));
        if (aulas.length) feito.appendChild(el('p', 'text-sm text-slate-600', 'Releia as frases da ' + aulas.map(n => 'Aula ' + n).join(' e da ')));
      }
      const links = el('div', 'flex flex-wrap justify-center gap-2 mt-4');
      const rev = el('a', 'bg-white border-2 border-emerald-200 text-emerald-700 font-black px-5 py-2.5 rounded-full text-sm', '🔁 Revisão das aulas');
      rev.href = 'course_review.html?course=' + encodeURIComponent(D.curso);
      const hub = el('a', 'bg-emerald-500 text-white font-black px-6 py-2.5 rounded-full hover:scale-105 transition-all text-sm', 'Voltar ao curso →');
      hub.href = D.hub;
      links.appendChild(rev); links.appendChild(hub);
      feito.appendChild(links);
      feito.classList.remove('hidden');
      return true;
    };
  }
  function concluirAula() {
    try {
      const arr = JSON.parse(localStorage.getItem(D.chaveCurso) || '[]');
      if (!arr.includes(D.aula)) { arr.push(D.aula); localStorage.setItem(D.chaveCurso, JSON.stringify(arr)); }
    } catch (e) { /* segue */ }
    try { if (typeof Store !== 'undefined' && Store.cursoMarcarFeita) Store.cursoMarcarFeita(D.curso, D.aula); } catch (e) { /* segue */ }
  }

  // ── Montagem ──────────────────────────────────────────────────────────────
  const MONTAR = { recap: montarRecap, sprint: montarSprint, listening: montarListening, cena: montarCena,
    detetive: montarDetetive, escolha: montarEscolha, conversa: montarConversa, homework: montarHomework };
  function iniciar() {
    ROTA.forEach(r => {
      const sec = document.getElementById('tab-' + r.id);
      if (sec && !sec.dataset.montada) { sec.dataset.montada = '1'; MONTAR[r.id](sec); }
    });
    let i = 0;
    try { const s = Number(localStorage.getItem(K_PASSO)); if (Number.isInteger(s) && s >= 0 && s < ROTA.length) i = s; } catch (e) { /* segue */ }
    passo = i;
    ROTA.forEach((r, k) => { const s = document.getElementById('tab-' + r.id); if (s) s.classList.toggle('hidden', k !== passo); });
    pintarProgresso();
    window.__capyConversaPronta = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
