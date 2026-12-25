// Aperta a Letra! (25/dez/2026, pedido do Luis): sai uma categoria; na sua vez você diz
// uma palavra em inglês, aperta a primeira letra dela e passa a vez antes do tempo acabar.
// Letra usada não vale mais. Quem trava sai da rodada; quem sobra ganha uma estrela.
//   Em grupo: 2 a 8 pessoas na mesma tela; a palavra é falada e o grupo decide se valeu.
//   Contra a Yara: o aluno escreve a palavra, o jogo confere, e a Yara responde falando.
// As regras são funções puras (LetterRush.puras), testadas em tests/letter-rush.test.js.
// Palavras: letter-rush-words.js. Tudo com textContent. Só classes .lr-* (letter-rush.css):
// classe do Tailwind aqui refaria o CSS de todas as páginas.
'use strict';

const LetterRush = (function () {
  const FACEIS = 'ABCDEFGHIJKLMNOPRSTW', TODAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const limpa = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z' -]/g, ' ').replace(/[-\s]+/g, ' ').trim();
  const letraDe = en => (limpa(en)[0] || '').toUpperCase();

  // Só letras que têm palavra na categoria: ninguém fica preso numa letra impossível.
  function letrasDa(categoria, dificeis) {
    const tem = new Set(categoria.palavras.map(p => letraDe(p.en)));
    return (dificeis ? TODAS : FACEIS).split('').filter(l => tem.has(l));
  }

  // ── A partida ───────────────────────────────────────────────────────────
  function criarPartida({ nomes, alvo }) {
    return { jogadores: nomes.map(nome => ({ nome, estrelas: 0, fora: false })), alvo, vez: 0, abre: -1, rodada: 0, letras: [], usadas: {}, volta: 1, antes: [] };
  }
  const vivos = p => p.jogadores.filter(j => !j.fora).length;
  function proximo(p, de) {
    const n = p.jogadores.length;
    for (let i = 1; i <= n; i++) { const k = (de + i) % n; if (!p.jogadores[k].fora) return k; }
    return de;
  }
  function novaRodada(p, letras) {
    p.rodada++;
    p.letras = letras.slice();
    p.usadas = {};
    p.volta = 1;
    p.antes = [];
    p.jogadores.forEach(j => { j.fora = false; });
    p.abre = (p.abre + 1) % p.jogadores.length;   // cada rodada começa com o seguinte
    p.vez = p.abre;
  }
  const foto = p => ({ jogadores: p.jogadores.map(j => ({ ...j })), vez: p.vez, usadas: { ...p.usadas }, volta: p.volta });
  function usarLetra(p, letra, palavra) {
    if (!p.letras.includes(letra) || p.usadas[letra]) return null;
    p.antes.push(foto(p));
    p.usadas[letra] = palavra || p.jogadores[p.vez].nome;
    const limpou = p.letras.every(l => p.usadas[l]);
    if (limpou) { p.usadas = {}; p.volta++; }     // acabou o tabuleiro: as letras voltam
    p.vez = proximo(p, p.vez);
    return { limpou };
  }
  function travou(p) {
    p.antes.push(foto(p));
    p.jogadores[p.vez].fora = true;
    p.vez = proximo(p, p.vez);
    if (vivos(p) > 1) return { fim: false };
    const v = p.jogadores[p.vez];
    v.estrelas++;
    p.antes = [];
    return { fim: true, vencedor: v, partida: v.estrelas >= p.alvo };
  }
  // "Não valeu": volta a jogada anterior, com a letra e a vez.
  function desfazer(p) {
    const a = p.antes.pop();
    if (a) Object.assign(p, a);
    return !!a;
  }

  // ── A palavra que o aluno escreve ───────────────────────────────────────
  function distancia(a, b) {
    const m = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      let diag = m[0]; m[0] = i;
      for (let j = 1; j <= b.length; j++) { const x = m[j]; m[j] = a[i - 1] === b[j - 1] ? diag : 1 + Math.min(diag, m[j], m[j - 1]); diag = x; }
    }
    return m[b.length];
  }
  const semArtigo = t => t.replace(/^(a|an|the|to|my) (?=\S)/, '');
  const singular = t => [t, t.replace(/s$/, ''), t.replace(/es$/, ''), t.replace(/ies$/, 'y'), t + 's', t + 'es'];
  // → { tipo: 'certa' | 'quase' | 'desconhecida' | 'vazia' | 'letra' | 'repetida', en, pt, letra }
  function conferir(texto, categoria, p, ditas) {
    const t = semArtigo(limpa(texto));
    if (t.length < 2) return { tipo: 'vazia' };
    const achar = teste => categoria.palavras.find(w => teste(limpa(w.en)));
    let w = achar(x => singular(t).includes(x)), tipo = 'certa';
    // Um deslize de digitação vale, com a grafia certa na tela.
    if (!w && t.length >= 5) { w = achar(x => x[0] === t[0] && x.length >= 5 && distancia(t, x) === 1); tipo = 'quase'; }
    const en = w ? w.en : t, letra = letraDe(en);
    const base = { en, pt: w ? w.pt : '', letra };
    if (ditas && ditas.has(limpa(en))) return { ...base, tipo: 'repetida' };
    if (!p.letras.includes(letra)) return { ...base, tipo: 'letra', motivo: 'fora' };
    if (p.usadas[letra]) return { ...base, tipo: 'letra', motivo: 'usada' };
    return { ...base, tipo: w ? tipo : 'desconhecida' };
  }

  // ── A vez da Yara ───────────────────────────────────────────────────────
  // Quanto mais letras gastas, maior a chance de ela travar.
  const NIVEIS = { calma: [0.08, 0.035], normal: [0.03, 0.018], fera: [0, 0.008] };
  function jogadaDaYara(categoria, p, ditas, nivel, sorte = Math.random) {
    const livres = categoria.palavras.filter(w => { const l = letraDe(w.en); return p.letras.includes(l) && !p.usadas[l] && !ditas.has(limpa(w.en)); });
    const [base, porLetra] = NIVEIS[nivel] || NIVEIS.normal;
    const jogadas = Object.keys(p.usadas).length + (p.volta - 1) * p.letras.length;
    if (!livres.length || (jogadas > 1 && sorte() < base + porLetra * jogadas)) return null;
    return livres[Math.floor(sorte() * livres.length)];
  }

  // O que dava para dizer: uma palavra de cada letra que sobrou.
  function sugestoes(categoria, p, ditas, max = 8, sorte = Math.random) {
    const saida = [];
    for (const l of p.letras.filter(x => !p.usadas[x])) {
      const ws = categoria.palavras.filter(w => letraDe(w.en) === l && !ditas.has(limpa(w.en)));
      if (ws.length) saida.push(ws[Math.floor(sorte() * ws.length)]);
    }
    return saida.sort(() => sorte() - 0.5).slice(0, max).sort((a, b) => (a.en < b.en ? -1 : 1));
  }

  const puras = { limpa, letraDe, letrasDa, criarPartida, novaRodada, usarLetra, travou, desfazer, conferir, jogadaDaYara, sugestoes, vivos };
  if (typeof document === 'undefined') return { puras };

  // ═══ Tela ═══════════════════════════════════════════════════════════════
  const CATS = window.LETTER_RUSH_CATEGORIAS;
  const $ = id => document.getElementById(id);
  const el = (tag, classe, texto) => { const n = document.createElement(tag); if (classe) n.className = classe; if (texto != null) n.textContent = texto; return n; };
  const CHAVE = 'capyLetterRush';
  const cfg = { modo: 'grupo', nomes: ['', ''], seg: 15, alvo: 3, nivel: 'normal', dificeis: false, cats: CATS.map(c => c.id), som: true };
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) || '{}');
    for (const k of Object.keys(cfg)) if (typeof g[k] === typeof cfg[k] && Array.isArray(g[k]) === Array.isArray(cfg[k])) cfg[k] = g[k];
    cfg.nomes = cfg.nomes.filter(n => typeof n === 'string').slice(0, 8);
    while (cfg.nomes.length < 2) cfg.nomes.push('');
    cfg.cats = cfg.cats.filter(id => CATS.some(c => c.id === id));
    if (!cfg.cats.length) cfg.cats = CATS.map(c => c.id);
  } catch (e) { /* primeira vez */ }
  const guardar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(cfg)); } catch (e) { /* sem espaço */ } };

  let p = null, cat = null, ditas = new Map(), baralho = [], jogando = false, pausado = false, resta = 0, ate = 0, quadro = 0, yaraEm = 0, vez = 0, apito = 0;

  function mostrar(id) {
    for (const s of ['setup', 'jogo', 'fim']) $('lr-' + s).hidden = s !== id;
    window.scrollTo(0, 0);
  }
  function falar(t) { if (t && window.CapyVoz) window.CapyVoz.falar(t, { lang: 'en' }); }

  // Sons curtos feitos na hora (sem arquivo).
  let audio = null;
  function bip(freq, dur = 0.07, vol = 0.06, tipo = 'sine') {
    if (!cfg.som) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = tipo; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
      o.connect(g).connect(audio.destination);
      o.start(); o.stop(audio.currentTime + dur);
    } catch (e) { /* sem som */ }
  }

  // ── Montagem da partida ───────────────────────────────────────────────────
  function escolhas(id, chave, valores) {
    const caixa = $(id);
    caixa.replaceChildren(...valores.map(([v, texto, sub]) => {
      const b = el('button', 'lr-opcao');
      b.type = 'button';
      b.append(el('strong', '', texto));
      if (sub) b.append(el('span', '', sub));
      b.setAttribute('aria-pressed', String(cfg[chave] === v));
      b.addEventListener('click', () => { cfg[chave] = v; guardar(); desenharSetup(); caixa.children[valores.findIndex(x => x[0] === v)].focus({ preventScroll: true }); });
      return b;
    }));
  }
  function desenharSetup() {
    escolhas('lr-modo', 'modo', [['grupo', '👥 Em grupo', '2 a 8 pessoas, na mesma tela'], ['yara', '🐾 Contra a Yara', 'Você escreve, ela responde']]);
    escolhas('lr-seg', 'seg', [[10, '10 s'], [15, '15 s'], [20, '20 s'], [0, 'Sem tempo']]);
    escolhas('lr-alvo', 'alvo', [[1, '1 estrela'], [2, '2 estrelas'], [3, '3 estrelas'], [5, '5 estrelas']]);
    escolhas('lr-nivel', 'nivel', [['calma', 'Calma'], ['normal', 'Normal'], ['fera', 'Fera']]);
    escolhas('lr-dificeis', 'dificeis', [[false, 'Letras comuns'], [true, 'Todas', 'com Q, U, V, X, Y e Z']]);
    $('lr-bloco-nomes').hidden = cfg.modo !== 'grupo';
    $('lr-bloco-nivel').hidden = cfg.modo !== 'yara';
    $('lr-nomes').replaceChildren(...cfg.nomes.map((nome, i) => {
      const linha = el('div', 'lr-nome');
      const inp = el('input');
      inp.type = 'text'; inp.maxLength = 16; inp.value = nome; inp.placeholder = `Jogador ${i + 1}`; inp.autocomplete = 'off';
      inp.setAttribute('aria-label', `Nome do jogador ${i + 1}`);
      inp.addEventListener('input', () => { cfg.nomes[i] = inp.value; guardar(); });
      linha.append(inp);
      if (cfg.nomes.length > 2) {
        const x = el('button', 'lr-tirar', '✕');
        x.type = 'button';
        x.setAttribute('aria-label', `Tirar ${nome || `jogador ${i + 1}`}`);
        x.addEventListener('click', () => { cfg.nomes.splice(i, 1); guardar(); desenharSetup(); });
        linha.append(x);
      }
      return linha;
    }));
    $('lr-mais').hidden = cfg.nomes.length >= 8;
    const todas = cfg.cats.length === CATS.length;
    $('lr-cats-resumo').textContent = todas ? `Categorias: todas (${CATS.length}), sorteadas` : `Categorias: ${cfg.cats.length} de ${CATS.length}`;
    $('lr-cats').replaceChildren(...CATS.map(c => {
      const b = el('button', 'lr-cat', `${c.emoji} ${c.pt}`);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(cfg.cats.includes(c.id)));
      b.addEventListener('click', () => {
        cfg.cats = cfg.cats.includes(c.id) ? cfg.cats.filter(x => x !== c.id) : cfg.cats.concat(c.id);
        if (!cfg.cats.length) cfg.cats = [c.id];
        guardar(); desenharSetup();
        $('lr-cats').children[CATS.indexOf(c)].focus({ preventScroll: true });
      });
      return b;
    }));
    $('lr-cats-todas').textContent = todas ? 'Só verbos no passado' : 'Marcar todas';
  }

  function comecar() {
    const nomes = cfg.modo === 'yara' ? ['Você', 'Yara'] : cfg.nomes.map((n, i) => n.trim() || `Jogador ${i + 1}`);
    p = criarPartida({ nomes, alvo: cfg.alvo });
    baralho = [];
    mostrar('jogo');
    prepararRodada();
  }
  function sortearCategoria() {
    if (!baralho.length) {
      baralho = CATS.filter(c => cfg.cats.includes(c.id)).sort(() => Math.random() - 0.5);
      if (cat && baralho.length > 1 && baralho[baralho.length - 1] === cat) baralho.unshift(baralho.pop());
    }
    return baralho.pop();
  }
  function prepararRodada(trocar) {
    pararRelogio();
    cat = sortearCategoria();
    ditas = new Map();
    if (trocar) p.abre = (p.abre + p.jogadores.length - 1) % p.jogadores.length, p.rodada--;
    novaRodada(p, letrasDa(cat, cfg.dificeis));
    jogando = false;
    $('lr-cat-en').textContent = cat.en;
    $('lr-cat-pt').textContent = `${cat.emoji} ${cat.pt}`;
    $('lr-entrada').hidden = true;
    $('lr-acoes').hidden = true;
    $('lr-inicio').hidden = false;
    $('lr-comecar').textContent = `${p.jogadores[p.vez].nome === 'Você' ? 'Você começa' : `${p.jogadores[p.vez].nome} começa`} · Valendo!`;
    aviso(cfg.modo === 'yara' ? 'Pense nas palavras. Quando tocar em Valendo, o tempo corre.' : 'Leiam a categoria. Quem começa toca em Valendo.');
    $('lr-trocar').hidden = cfg.cats.length < 2;
    resta = cfg.seg * 1000;
    pintar();
    if (p.rodada > 1 || trocar) $('lr-comecar').focus({ preventScroll: true });
  }
  function valendo() {
    jogando = true;
    pausado = false;
    $('lr-inicio').hidden = true;
    $('lr-acoes').hidden = false;
    aviso('');
    abrirVez();
  }

  // ── Uma vez ───────────────────────────────────────────────────────────────
  const daYara = () => cfg.modo === 'yara' && p.vez === 1;
  function abrirVez() {
    vez++;
    clearTimeout(yaraEm);
    resta = cfg.seg * 1000;
    $('lr-entrada').hidden = cfg.modo !== 'yara' || daYara();
    $('lr-duvida').hidden = true;
    pintar();
    if (daYara()) { pararRelogio(); pensarYara(); return; }
    if (cfg.modo === 'yara') { $('lr-palavra').value = ''; $('lr-palavra').focus({ preventScroll: true }); }
    ligarRelogio();
  }
  function pensarYara() {
    const minha = vez;
    aviso('A Yara está pensando…', 'yara');
    yaraEm = setTimeout(() => {
      if (minha !== vez || pausado || !jogando) return;
      const w = jogadaDaYara(cat, p, ditas, cfg.nivel);
      if (!w) { aviso('Yara: “Hmm… não sei mais nenhuma!”', 'yara'); yaraEm = setTimeout(() => { if (minha === vez && jogando && !pausado) cair(); }, 1300); return; }
      falar(w.en);
      dizer(w, 'yara');
      aviso(`Yara: ${w.en} · ${w.pt}`, 'yara');
    }, 1100 + Math.random() * 1300);
  }
  function dizer(w, quem) {
    ditas.set(limpa(w.en), { ...w, quem });
    jogar(letraDe(w.en), w.en);
  }
  function jogar(letra, palavra) {
    const r = usarLetra(p, letra, palavra);
    if (!r) { bip(160, 0.12); return; }
    bip(520, 0.09);
    if (r.limpou) aviso('Tabuleiro completo! Todas as letras voltaram.');
    else if (cfg.modo === 'grupo') aviso('');
    abrirVez();
    if (r.limpou) bip(780, 0.2);
  }
  function tocarLetra(letra) {
    if (!jogando || pausado || daYara()) return;
    if (cfg.modo === 'grupo') { jogar(letra); return; }
    const inp = $('lr-palavra');
    inp.value = letra.toLowerCase();
    inp.focus({ preventScroll: true });
  }
  function enviarPalavra() {
    if (!jogando || pausado || daYara()) return;
    const inp = $('lr-palavra'), r = conferir(inp.value, cat, p, ditas);
    const erro = t => { aviso(t, 'erro'); bip(160, 0.12); inp.focus({ preventScroll: true }); inp.select(); };
    if (r.tipo === 'vazia') return erro('Escreva uma palavra em inglês.');
    if (r.tipo === 'repetida') return erro(`“${r.en}” já foi dita. Pense em outra!`);
    if (r.tipo === 'letra') return erro(r.motivo === 'usada' ? `A letra ${r.letra} já foi usada.` : `A letra ${r.letra} não está neste tabuleiro.`);
    if (r.tipo === 'desconhecida') {
      // O tempo para: a dúvida é do jogo, não do aluno.
      pararRelogio();
      $('lr-duvida').hidden = false;
      $('lr-duvida-texto').textContent = `Não conheço “${r.en}”. É uma palavra em inglês de “${cat.pt}”?`;
      $('lr-vale').onclick = () => { dizer({ en: r.en, pt: '' }, 'voce'); };
      $('lr-nao-vale').onclick = () => { $('lr-duvida').hidden = true; ligarRelogio(); inp.focus({ preventScroll: true }); inp.select(); };
      $('lr-vale').focus({ preventScroll: true });
      return;
    }
    const texto = r.tipo === 'quase' ? `Quase: se escreve ${r.en} · ${r.pt}` : `Você: ${r.en} · ${r.pt}`;
    dizer({ en: r.en, pt: r.pt }, 'voce');
    if (jogando && daYara()) aviso(`${texto}. Agora a Yara…`);
  }
  function cair() {
    const quem = p.jogadores[p.vez].nome;
    bip(110, 0.45, 0.12, 'sawtooth');
    const r = travou(p);
    if (r.fim) { fimDaRodada(r, quem); return; }
    aviso(`${quem} saiu desta rodada.`, 'erro');
    abrirVez();
  }
  function voltarJogada() {
    if (!jogando || !desfazer(p)) return;
    aviso(`Não valeu! ${p.jogadores[p.vez].nome} joga de novo.`);
    abrirVez();
  }

  // ── Relógio ───────────────────────────────────────────────────────────────
  function ligarRelogio() {
    pararRelogio();
    if (!cfg.seg || !jogando || pausado) { pintarRelogio(); return; }
    ate = performance.now() + resta;
    apito = Math.ceil(resta / 1000);
    const passo = () => {
      resta = Math.max(0, ate - performance.now());
      pintarRelogio();
      const s = Math.ceil(resta / 1000);
      if (s < apito) { apito = s; if (s > 0 && s <= 5) bip(s <= 2 ? 880 : 660, 0.06, 0.05, 'square'); }
      if (resta <= 0) { quadro = 0; cair(); return; }
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  }
  function pararRelogio() { if (quadro) cancelAnimationFrame(quadro); quadro = 0; }
  function pintarRelogio() {
    const r = $('lr-relogio');
    r.style.setProperty('--resta', cfg.seg ? String(resta / (cfg.seg * 1000)) : '1');
    r.classList.toggle('lr-relogio--fim', !!cfg.seg && jogando && resta <= 5000);
    $('lr-numero').textContent = cfg.seg ? String(Math.ceil(resta / 1000)) : '∞';
  }
  function pausar(sim) {
    if (!jogando || pausado === sim) return;
    pausado = sim;
    $('lr-pausado').hidden = !sim;
    $('lr-tabuleiro').inert = sim;
    if (sim) { pararRelogio(); clearTimeout(yaraEm); $('lr-continuar').focus({ preventScroll: true }); }
    else if (daYara()) pensarYara();
    else if ($('lr-duvida').hidden) ligarRelogio();
  }

  // ── Pintura ───────────────────────────────────────────────────────────────
  function aviso(t, tipo) { const a = $('lr-aviso'); a.textContent = t; a.className = 'lr-aviso' + (tipo ? ' lr-aviso--' + tipo : ''); }
  function pintar() {
    const j = p.jogadores[p.vez];
    $('lr-vez').textContent = j.nome === 'Você' ? 'Sua vez' : `Vez de ${j.nome}`;
    $('lr-placar').replaceChildren(...p.jogadores.map((x, i) => {
      const li = el('li', `lr-jogador${i === p.vez ? ' lr-jogador--vez' : ''}${x.fora ? ' lr-jogador--fora' : ''}`);
      li.append(el('span', '', x.nome), el('strong', '', `★ ${x.estrelas}`));
      li.setAttribute('aria-label', `${x.nome}: ${x.estrelas} de ${p.alvo} estrelas${x.fora ? ', fora desta rodada' : ''}`);
      return li;
    }));
    $('lr-letras').replaceChildren(...p.letras.map(l => {
      const b = el('button', 'lr-letra', l), usada = p.usadas[l];
      b.type = 'button';
      b.disabled = !!usada || !jogando || daYara();
      if (usada) b.classList.add('lr-letra--usada');
      b.setAttribute('aria-label', usada ? `${l}, já usada` : l);
      b.addEventListener('click', () => tocarLetra(l));
      return b;
    }));
    $('lr-desfazer').disabled = cfg.modo === 'yara' || !p.antes.length;
    $('lr-desfazer').hidden = cfg.modo === 'yara';
    $('lr-travei').disabled = daYara();
    pintarRelogio();
  }

  // ── Fim da rodada e da partida ────────────────────────────────────────────
  function linhaPalavra(w) {
    const li = el('li', 'lr-aprender');
    const b = el('button', 'lr-ouvir', '🔊');
    b.type = 'button';
    b.setAttribute('aria-label', `Ouvir: ${w.en}`);
    b.addEventListener('click', () => falar(w.en));
    const d = el('div');
    d.append(el('strong', '', w.en), el('span', '', w.pt || 'palavra sua'));
    li.append(b, d);
    return li;
  }
  function lista(id, palavras) { $(id).hidden = !palavras.length; $(id).querySelector('ul').replaceChildren(...palavras.map(linhaPalavra)); }
  function fimDaRodada(r, quemCaiu) {
    pararRelogio();
    clearTimeout(yaraEm);
    vez++;
    jogando = false;
    const euVenci = r.vencedor.nome === 'Você';
    bip(r.partida ? 784 : 659, 0.3, 0.08);
    $('lr-fim-emoji').textContent = r.partida ? '🏆' : '★';
    $('lr-fim-titulo').textContent = r.partida ? (euVenci ? 'Você venceu a partida!' : `${r.vencedor.nome} venceu a partida!`) : (euVenci ? 'A estrela é sua!' : `Estrela para ${r.vencedor.nome}!`);
    $('lr-fim-sub').textContent = `${quemCaiu === 'Você' ? 'Você travou' : `${quemCaiu} travou`}. Categoria: ${cat.pt}.`;
    $('lr-fim-placar').replaceChildren(...p.jogadores.slice().sort((a, b) => b.estrelas - a.estrelas).map(x => {
      const li = el('li');
      const e = el('strong', '', '★'.repeat(x.estrelas));
      e.append(el('i', '', '★'.repeat(Math.max(0, p.alvo - x.estrelas))));
      e.setAttribute('role', 'img');
      e.setAttribute('aria-label', `${x.estrelas} de ${p.alvo} estrelas`);
      li.append(el('span', '', x.nome), e);
      return li;
    }));
    lista('lr-dava', sugestoes(cat, p, ditas));
    lista('lr-ditas', [...ditas.values()].filter(w => w.pt || w.quem === 'voce'));
    $('lr-seguir').textContent = r.partida ? 'Jogar outra partida' : 'Próxima rodada →';
    $('lr-seguir').onclick = r.partida ? comecar : () => { mostrar('jogo'); prepararRodada(); };
    mostrar('fim');
    $('lr-fim-titulo').focus({ preventScroll: true });
    if (r.partida) window.fimDaPartida({ venceu: euVenci, modo: cfg.modo });
  }

  function ligar() {
    if (!$('lr-setup')) return;
    desenharSetup();
    $('lr-mais').addEventListener('click', () => { cfg.nomes.push(''); guardar(); desenharSetup(); $('lr-nomes').lastChild.querySelector('input').focus(); });
    $('lr-cats-todas').addEventListener('click', () => { cfg.cats = cfg.cats.length === CATS.length ? ['past'] : CATS.map(c => c.id); guardar(); desenharSetup(); });
    $('lr-jogar').addEventListener('click', comecar);
    $('lr-comecar').addEventListener('click', valendo);
    $('lr-trocar').addEventListener('click', () => prepararRodada(true));
    $('lr-ouvir-cat').addEventListener('click', () => falar(cat.en));
    $('lr-entrada').addEventListener('submit', e => { e.preventDefault(); enviarPalavra(); });
    $('lr-travei').addEventListener('click', () => { if (jogando && !pausado && !daYara()) cair(); });
    $('lr-desfazer').addEventListener('click', voltarJogada);
    $('lr-pausa').addEventListener('click', () => pausar(true));
    $('lr-continuar').addEventListener('click', () => pausar(false));
    const sair = () => { pararRelogio(); clearTimeout(yaraEm); vez++; jogando = false; pausado = false; $('lr-pausado').hidden = true; $('lr-tabuleiro').inert = false; desenharSetup(); mostrar('setup'); };
    $('lr-config').addEventListener('click', sair);
    $('lr-config2').addEventListener('click', sair);
    const som = () => { $('lr-som').textContent = cfg.som ? 'Som: sim' : 'Som: não'; $('lr-som').setAttribute('aria-pressed', String(cfg.som)); };
    $('lr-som').addEventListener('click', () => { cfg.som = !cfg.som; guardar(); som(); });
    som();
    // Saiu da aba no meio: pausa, para ninguém perder a vez por causa de uma mensagem.
    document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(true); });
    // No computador, em grupo, o teclado também aperta a letra.
    document.addEventListener('keydown', e => {
      if (cfg.modo !== 'grupo' || !jogando || pausado || e.ctrlKey || e.metaKey || e.altKey || /^[a-z]$/i.test(e.key) === false) return;
      if ($('lr-jogo').hidden) return;
      tocarLetra(e.key.toUpperCase());
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar); else ligar();
  return { puras, _estado: () => ({ p, cat, ditas, jogando, pausado, cfg }) };
})();

// Global de propósito: o game-celebra.js envolve esta função para a comemoração.
function fimDaPartida({ venceu, modo }) {
  try {
    if (typeof Store === 'undefined') return;
    Store.addXP(modo === 'grupo' ? 12 : venceu ? 15 : 5);
    Store.completeActivity('games');
    if (typeof Store.activateStreak === 'function') Store.activateStreak('game');
    if (modo === 'grupo' && typeof Store.unlockBadge === 'function') Store.unlockBadge('party_star');
  } catch (e) { /* o jogo não para por causa do XP */ }
}

if (typeof module !== 'undefined' && module.exports) module.exports = LetterRush;
