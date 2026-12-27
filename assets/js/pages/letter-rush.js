// Aperta a Letra! (25/dez/2026; tela refeita em 26/dez, pedido do Luis): sai uma categoria;
// na sua vez você diz uma palavra em inglês EM VOZ ALTA e aperta a primeira letra dela antes
// do tempo acabar. Letra usada não vale mais. Quem trava sai da rodada; quem sobra ganha uma
// estrela. Em grupo (2 a 8, na mesma tela) ou contra a Yara. Só toque: nada de teclado.
//
// O que a primeira versão ensinou (BUGS-APRENDIDOS.md, 26/dez):
//  - a partida ocupa a tela toda e não rola; nada aparece ou some no meio do tabuleiro;
//  - os botões das letras são os mesmos do começo ao fim da rodada: refazê-los a cada vez
//    engolia o toque; toda letra sempre responde (joga, ou diz por que não);
//  - a voz da Yara é buscada antes, e o tempo do aluno só corre quando ela termina de falar.
// As regras são funções puras (LetterRush.puras). Só classes .lr-* (letter-rush.css).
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

  // Palavras que valiam com a letra apertada (a Yara mostra depois que você joga).
  function comLetra(categoria, letra, ditas, max = 3, sorte = Math.random) {
    return categoria.palavras.filter(w => letraDe(w.en) === letra && !ditas.has(limpa(w.en)))
      .map(w => [sorte(), w]).sort((a, b) => a[0] - b[0]).slice(0, max).map(x => x[1]);
  }

  const puras = { limpa, letraDe, letrasDa, criarPartida, novaRodada, usarLetra, travou, desfazer, jogadaDaYara, sugestoes, comLetra, vivos };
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

  let p = null, cat = null, ditas = new Map(), jogadas = new Map(), baralho = [], jogando = false, pausado = false;
  let resta = 0, ate = 0, relogio = 0, espera = 0, vez = 0, apito = 0, ultimoToque = { letra: '', em: 0 }, trava = 0;

  function mostrar(id) {
    for (const s of ['setup', 'jogo', 'fim']) $('lr-' + s).hidden = s !== id;
    // Na partida a página não rola nem balança: só o tabuleiro existe.
    document.documentElement.classList.toggle('lr-cheio', id === 'jogo');
    window.scrollTo(0, 0);
  }

  // ── Som ───────────────────────────────────────────────────────────────────
  // O iPhone só libera som a partir de um toque, e suspende de novo quando quer:
  // cada toque na página acorda o áudio, e os bipes do relógio usam o mesmo contexto.
  let audio = null;
  function acordarSom() {
    if (!cfg.som) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state !== 'running') audio.resume().catch(() => {});
    } catch (e) { /* sem som */ }
  }
  function bip(freq, dur = 0.07, vol = 0.06, tipo = 'sine') {
    if (!cfg.som || !audio || audio.state !== 'running') return;
    try {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.type = tipo; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + dur);
    } catch (e) { /* sem som */ }
  }
  // Busca antes e guarda no navegador: quando a Yara for falar, o áudio já está aqui.
  function buscarVoz(t) {
    if (!cfg.som) return Promise.resolve();
    return fetch('/api/tts?text=' + encodeURIComponent(t) + '&voice=nova').then(r => r.blob()).catch(() => {});
  }
  function falar(t) { return t && window.CapyVoz ? window.CapyVoz.falar(t, { lang: 'en' }) : Promise.resolve(false); }
  const depois = ms => new Promise(r => setTimeout(r, ms));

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
    escolhas('lr-modo', 'modo', [['grupo', '👥 Em grupo', '2 a 8, na mesma tela'], ['yara', '🐾 Contra a Yara', 'Você e ela, uma vez cada']]);
    escolhas('lr-seg', 'seg', [[10, '10 s'], [15, '15 s'], [20, '20 s'], [0, 'Livre']]);
    escolhas('lr-alvo', 'alvo', [[1, '★ 1'], [2, '★ 2'], [3, '★ 3'], [5, '★ 5']]);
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
    const quais = todas ? 'todas as categorias' : cfg.cats.length === 1 ? CATS.find(c => c.id === cfg.cats[0]).pt.toLowerCase() : `${cfg.cats.length} categorias`;
    $('lr-resumo').textContent = `Opções: ${cfg.seg ? `${cfg.seg} s` : 'sem tempo'} · ★ ${cfg.alvo} · ${quais}`;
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
    prepararRodada();
  }
  function sortearCategoria() {
    if (!baralho.length) {
      baralho = CATS.filter(c => cfg.cats.includes(c.id)).sort(() => Math.random() - 0.5);
      if (cat && baralho.length > 1 && baralho[baralho.length - 1] === cat) baralho.unshift(baralho.pop());
    }
    return baralho.pop();
  }
  const quemJoga = () => p.jogadores[p.vez];
  const daYara = () => cfg.modo === 'yara' && p.vez === 1;

  function prepararRodada(trocar) {
    parar();
    cat = sortearCategoria();
    ditas = new Map();
    jogadas = new Map();
    if (trocar) { p.abre = (p.abre + p.jogadores.length - 1) % p.jogadores.length; p.rodada--; }
    novaRodada(p, letrasDa(cat, cfg.dificeis));
    jogando = false;
    pausado = false;
    resta = cfg.seg * 1000;
    $('lr-cat').textContent = `${cat.emoji} ${cat.en}`;
    $('lr-cat-pt').textContent = cat.pt;
    $('lr-carta-emoji').textContent = cat.emoji;
    $('lr-carta-en').textContent = cat.en;
    $('lr-carta-pt').textContent = cat.pt;
    $('lr-carta-dica').textContent = 'Na sua vez, diga em voz alta uma palavra em inglês desta categoria e aperte a primeira letra dela.';
    $('lr-comecar').textContent = `Valendo! ${quemJoga().nome === 'Você' ? 'Você começa' : `${quemJoga().nome} começa`}`;
    $('lr-trocar').hidden = cfg.cats.length < 2;
    $('lr-desfazer').hidden = cfg.modo === 'yara';
    montarLetras();
    aviso('');
    pintar();
    mostrar('jogo');
    tampar('carta');
    if (cfg.modo === 'yara') buscarVoz(cat.en);
  }
  // O que fica por cima do tabuleiro: a carta da categoria, a pausa ou nada.
  function tampar(qual) {
    $('lr-carta').hidden = qual !== 'carta';
    $('lr-pausado').hidden = qual !== 'pausa';
    $('lr-mesa').inert = !!qual;
    const foco = qual === 'carta' ? 'lr-comecar' : qual === 'pausa' ? 'lr-continuar' : '';
    if (foco) $(foco).focus({ preventScroll: true });
  }
  function valendo() {
    if (jogando) return;
    jogando = true;
    tampar('');
    abrirVez();
  }

  // ── Uma vez ───────────────────────────────────────────────────────────────
  function parar() { vez++; clearTimeout(espera); pararRelogio(); }
  function abrirVez() {
    parar();
    resta = cfg.seg * 1000;
    pintar();
    if (daYara()) vezDaYara(); else ligarRelogio();
  }
  async function vezDaYara() {
    const minha = vez, segue = () => minha === vez && jogando && !pausado;
    const w = jogadaDaYara(cat, p, ditas, cfg.nivel);
    linhaYara('A Yara está pensando…');
    // A palavra é escolhida já, e o áudio vem enquanto ela "pensa" (no máximo 3 s).
    await Promise.all([depois(1200 + Math.random() * 900), w ? Promise.race([buscarVoz(w.en), depois(3000)]) : depois(900)]);
    if (!segue()) return;
    if (!w) {
      linhaYara('“Hmm… não sei mais nenhuma!”');
      await depois(1500);
      if (segue()) cair();
      return;
    }
    const letra = letraDe(w.en);
    ditas.set(limpa(w.en), w);
    linhaYara(`${letra}: ${w.en} · ${w.pt}`, w.en);
    const r = usarLetra(p, letra, w.en);
    bip(440, 0.09);
    parar();
    resta = cfg.seg * 1000;
    pintar();
    if (r.limpou) aviso('Tabuleiro completo! As letras voltaram.');
    piscar(letra);
    // Você já pode apertar; o tempo só começa quando ela termina de falar.
    const suaVez = vez;
    await Promise.race([cfg.som ? falar(w.en) : depois(500), depois(3500)]);
    if (suaVez === vez && jogando && !pausado) ligarRelogio();
  }

  // Toda letra responde sempre: joga, ou diz por que não.
  function tocarLetra(letra) {
    const agora = performance.now(), repetiu = ultimoToque.letra === letra && agora - ultimoToque.em < 600;
    ultimoToque = { letra, em: agora };
    if (!jogando || pausado) return;
    if (daYara()) { recusar(letra, 'Espere a Yara jogar.'); return; }
    if (p.usadas[letra]) { if (!repetiu) recusar(letra, `A letra ${letra} já foi usada.`); return; }
    if (agora < trava) return;    // o tempo acabou neste instante: o toque era de quem saiu
    const quem = quemJoga().nome, r = usarLetra(p, letra, quem);
    if (!r) return;
    bip(560, 0.09);
    if (cfg.modo === 'yara') {
      const boas = comLetra(cat, letra, ditas);
      jogadas.set(letra + p.volta, boas);
      linhaVoce(`${letra}: valia ${boas.map(w => w.en).join(', ')}`, boas.map(w => w.en).join(', '));
    }
    aviso(r.limpou ? 'Tabuleiro completo! As letras voltaram.' : '');
    piscar(letra);
    abrirVez();
  }
  function recusar(letra, texto) {
    aviso(texto, 'erro');
    bip(170, 0.1);
    const b = botao(letra);
    if (b) { b.classList.remove('lr-letra--nao'); void b.offsetWidth; b.classList.add('lr-letra--nao'); }
  }
  function piscar(letra) {
    const b = botao(letra);
    if (b) { b.classList.remove('lr-letra--foi'); void b.offsetWidth; b.classList.add('lr-letra--foi'); }
  }
  function cair() {
    const quem = quemJoga().nome;
    bip(120, 0.4, 0.1, 'sawtooth');
    const r = travou(p);
    trava = performance.now() + 700;
    if (r.fim) { fimDaRodada(r, quem); return; }
    abrirVez();
    aviso(`${quem} saiu desta rodada.`, 'erro');
  }
  function euTravei() {
    // Dois toques rápidos não podem tirar também o próximo jogador.
    if (!jogando || pausado || daYara() || performance.now() < trava) return;
    cair();
  }
  function voltarJogada() {
    if (!jogando || pausado || !desfazer(p)) return;
    abrirVez();
    aviso(`Não valeu! ${quemJoga().nome} joga de novo.`);
  }

  // ── Relógio ───────────────────────────────────────────────────────────────
  function ligarRelogio() {
    pararRelogio();
    if (!cfg.seg || !jogando || pausado) { pintarRelogio(); return; }
    ate = performance.now() + resta;
    apito = Math.ceil(resta / 1000);
    relogio = setInterval(() => {
      resta = Math.max(0, ate - performance.now());
      pintarRelogio();
      const s = Math.ceil(resta / 1000);
      if (s < apito) { apito = s; if (s > 0 && s <= 5) bip(s <= 2 ? 880 : 660, 0.06, 0.05, 'square'); }
      if (resta <= 0) cair();
    }, 100);
  }
  function pararRelogio() { clearInterval(relogio); relogio = 0; }
  function pintarRelogio() {
    $('lr-barra').style.transform = `scaleX(${cfg.seg ? resta / (cfg.seg * 1000) : 1})`;
    $('lr-tempo').classList.toggle('lr-tempo--fim', !!cfg.seg && jogando && resta <= 5000);
    $('lr-numero').textContent = cfg.seg ? String(Math.ceil(resta / 1000)) : '∞';
  }
  function pausar(sim) {
    if (!jogando || pausado === sim) return;
    pausado = sim;
    if (sim) { parar(); if (window.CapyVoz) window.CapyVoz.parar(); tampar('pausa'); return; }
    tampar('');
    if (daYara()) vezDaYara(); else ligarRelogio();
  }

  // ── Pintura ───────────────────────────────────────────────────────────────
  const botoes = new Map();
  const botao = l => botoes.get(l);
  // As letras nascem uma vez por rodada; depois só mudam de cor.
  function montarLetras() {
    botoes.clear();
    $('lr-letras').replaceChildren(...p.letras.map(l => {
      const b = el('button', 'lr-letra', l);
      b.type = 'button';
      // Vale no encostar do dedo: quem joga rápido escorrega, e o clique se perdia.
      b.addEventListener('pointerdown', e => { if (e.button === 0) { acordarSom(); tocarLetra(l); } });
      b.addEventListener('click', e => { if (e.detail === 0) tocarLetra(l); });   // teclado e leitor de tela
      botoes.set(l, b);
      return b;
    }));
    // Linhas que cabem: 5 por linha em pé, 7 ou mais com a tela larga.
    $('lr-letras').style.setProperty('--n', String(p.letras.length));
    const linhas = c => Math.ceil(p.letras.length / c);
    $('lr-letras').style.setProperty('--linhas5', String(linhas(5)));
    $('lr-letras').style.setProperty('--linhas7', String(linhas(7)));
    $('lr-letras').style.setProperty('--linhas10', String(linhas(10)));
    linhaVoce('');
    linhaYara('');
  }
  function aviso(t, tipo) { const a = $('lr-aviso'); a.textContent = t; a.className = 'lr-aviso' + (tipo ? ' lr-aviso--' + tipo : ''); }
  function linha(id, quem, texto, ouvir) {
    const n = $(id);
    n.replaceChildren(el('strong', '', quem), el('span', '', texto || '—'));
    const b = $(id + '-ouvir');
    b.hidden = !ouvir;
    b.onclick = () => falar(ouvir);
    b.setAttribute('aria-label', ouvir ? `Ouvir: ${ouvir}` : 'Ouvir');
  }
  const linhaVoce = (t, ouvir) => linha('lr-voce', 'Você', t, ouvir);
  const linhaYara = (t, ouvir) => linha('lr-yara', 'Yara', t, ouvir);
  function pintar() {
    const j = quemJoga();
    $('lr-vez').textContent = j.nome === 'Você' ? 'Sua vez!' : `Vez de ${j.nome}`;
    $('lr-placar').replaceChildren(...p.jogadores.map((x, i) => {
      const li = el('li', `lr-jogador${i === p.vez ? ' lr-jogador--vez' : ''}${x.fora ? ' lr-jogador--fora' : ''}`);
      li.append(el('span', '', x.nome), el('strong', '', `★ ${x.estrelas}`));
      li.setAttribute('aria-label', `${x.nome}: ${x.estrelas} de ${p.alvo} estrelas${x.fora ? ', fora desta rodada' : ''}`);
      return li;
    }));
    const atual = $('lr-placar').children[p.vez];
    if (atual) $('lr-placar').scrollLeft = atual.offsetLeft - 16;
    for (const [l, b] of botoes) {
      const usada = !!p.usadas[l];
      b.classList.toggle('lr-letra--usada', usada);
      b.setAttribute('aria-disabled', String(usada || daYara()));
      b.setAttribute('aria-label', usada ? `${l}, já usada` : l);
    }
    $('lr-letras').classList.toggle('lr-letras--espera', daYara());
    $('lr-conversa').hidden = cfg.modo !== 'yara';
    $('lr-desfazer').disabled = !p.antes.length;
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
    d.append(el('strong', '', w.en), el('span', '', w.pt));
    li.append(b, d);
    return li;
  }
  function lista(id, palavras) { $(id).hidden = !palavras.length; $(id).querySelector('ul').replaceChildren(...palavras.map(linhaPalavra)); }
  function fimDaRodada(r, quemCaiu) {
    parar();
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
    lista('lr-ditas', [...ditas.values()]);
    $('lr-seguir').textContent = r.partida ? 'Jogar outra partida' : 'Próxima rodada →';
    $('lr-seguir').onclick = r.partida ? comecar : () => prepararRodada();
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
    $('lr-travei').addEventListener('click', euTravei);
    $('lr-desfazer').addEventListener('click', voltarJogada);
    $('lr-pausa').addEventListener('click', () => pausar(true));
    $('lr-continuar').addEventListener('click', () => pausar(false));
    const sair = () => { parar(); if (window.CapyVoz) window.CapyVoz.parar(); jogando = false; pausado = false; desenharSetup(); mostrar('setup'); };
    for (const id of ['lr-sair', 'lr-sair2', 'lr-config2']) $(id).addEventListener('click', sair);
    const som = () => { $('lr-som').textContent = cfg.som ? 'Som: sim' : 'Som: não'; $('lr-som').setAttribute('aria-pressed', String(cfg.som)); };
    $('lr-som').addEventListener('click', () => { cfg.som = !cfg.som; guardar(); som(); acordarSom(); });
    som();
    // Cada toque acorda o áudio (o iPhone suspende sozinho depois de um tempo parado).
    for (const t of ['touchend', 'pointerup', 'click']) document.addEventListener(t, acordarSom, { capture: true, passive: true });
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
  return { puras, _estado: () => ({ p, cat, ditas, jogando, pausado, cfg, resta }) };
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
