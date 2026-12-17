/* Explorar B "por objetivo" (escolha do Luis, 16/dez/2026).
 * O aluno escolhe o que quer ("Falar sem travar"…), a Yara mostra o caminho
 * com os recursos daquele objetivo, e cada um abre uma ficha com "Experimentar".
 * Sem IA: tudo sai das listas abaixo. Montado só com textContent. */
(function () {
  'use strict';

  const RECURSOS = [
    { id: 'ligar', nome: 'Ligação com a Yara', icone: '📞', obj: 'falar', url: 'ai_chat.html#ligar', cor: 'linear-gradient(135deg,#ec4899,#7c3aed)', curta: 'Fale em voz com a Yara, como numa ligação de verdade.', min: '3 a 15 min', plano: '1ª ligação grátis (3 min)', treina: ['Falar', 'Ouvir', 'Perder a vergonha'], passos: ['Toque no telefone e a Yara atende', 'Converse sobre o seu dia ou um tema', 'No fim, veja o que ela anotou para você'], telas: ['Hi! How was your day?', 'It was great, thanks!', 'Nice! What did you eat?'], novo: true },
    { id: 'chat', nome: 'Yara AI', icone: '💬', obj: 'falar', url: 'ai_chat.html', cor: 'linear-gradient(135deg,#2f80ff,#1e3a8a)', curta: 'Converse por texto com a Yara sobre qualquer assunto.', min: '5 min', plano: 'Grátis, com limite por dia', treina: ['Escrever', 'Vocabulário'], passos: ['Escreva em inglês ou em português', 'A Yara responde e corrige com carinho', 'Toque numa palavra para salvar'], telas: ['How do I say "saudade"?', 'You can say "I miss you"…', 'Thanks, Yara!'] },
    { id: 'entrevista', nome: 'Entrevista', icone: '🎤', obj: 'falar', url: 'entrevista.html', cor: 'linear-gradient(135deg,#0ea5e9,#1e40af)', curta: 'Treine uma entrevista de emprego em inglês, por ligação.', min: '10 min', plano: 'Plano Super', treina: ['Falar', 'Trabalho'], passos: ['Escolha a vaga', 'Responda às perguntas em voz', 'Receba a devolutiva do recrutador'], telas: ['Tell me about yourself.', 'I am a nurse with 5 years…', 'Great answer!'] },
    { id: 'pronuncia', nome: 'Pronúncia', icone: '🗣️', obj: 'falar', url: 'pronun_practice.html', cor: 'linear-gradient(135deg,#f472b6,#be185d)', curta: 'Fale no microfone e veja o quanto acertou, palavra por palavra.', min: '5 min', plano: 'Grátis', treina: ['Pronúncia'], passos: ['Ouça a palavra', 'Fale no microfone', 'Veja o que soou bem'], telas: ['"Thought"', 'Você disse: "tought"', 'Quase! Língua entre os dentes'] },
    { id: 'music', nome: 'Music Lab', icone: '🎵', obj: 'ouvir', url: 'music_lab.html', cor: 'linear-gradient(135deg,#a855f7,#ec4899)', curta: 'Aprenda com a letra das suas músicas favoritas.', min: '5 min', plano: 'Grátis, com limite por dia', treina: ['Ouvir', 'Vocabulário'], passos: ['Busque uma música', 'Acompanhe a letra', 'Salve as palavras novas'], telas: ['I\'m on the ____ again', 'road', '✓ +10 XP'], novo: true },
    { id: 'youtube', nome: 'YouTube Lab', icone: '▶️', obj: 'ouvir', url: 'youtube_lab.html', cor: 'linear-gradient(135deg,#ef4444,#9f1239)', curta: 'Aprenda com vídeos e converse com a Yara sobre eles.', min: '10 min', plano: 'Grátis, com limite por dia', treina: ['Ouvir', 'Vocabulário'], passos: ['Escolha um vídeo', 'Assista e anote as palavras', 'Converse com a Yara sobre o vídeo'], telas: ['…and that\'s a game changer', 'game changer = virada de jogo', 'Salvar'] },
    { id: 'story', nome: 'Story Time', icone: '📚', obj: 'ler', url: 'story_time.html', cor: 'linear-gradient(135deg,#10b981,#065f46)', curta: 'Histórias curtas no seu nível, com áudio.', min: '5 min', plano: 'Grátis, com limite por dia', treina: ['Ler', 'Ouvir'], passos: ['Escolha as palavras', 'Leia e ouça a história', 'Responda às perguntas'], telas: ['Once upon a time, a capybara…', '🔊', 'Where did she go?'] },
    { id: 'reading', nome: 'Reading Room', icone: '📖', obj: 'ler', url: 'reading_room.html', cor: 'linear-gradient(135deg,#14b8a6,#0f766e)', curta: 'Textos para ler no seu ritmo, com tradução no toque.', min: '8 min', plano: 'Grátis, com limite por dia', treina: ['Ler'], passos: ['Escolha tema e nível', 'Leia no seu ritmo', 'Toque para traduzir'], telas: ['The city never sleeps…', 'never sleeps = nunca dorme', '✓'] },
    { id: 'desafio', nome: 'Desafio do dia', icone: '⭐', obj: 'ler', url: 'daily_challenge.html', cor: 'linear-gradient(135deg,#f59e0b,#c2410c)', curta: 'Um desafio por dia para escrever, corrigido com estrelas.', min: '2 min', plano: 'Grátis, com limite por dia', treina: ['Escrever'], passos: ['Leia o desafio', 'Escreva a sua frase', 'Ganhe de 1 a 3 estrelas'], telas: ['Write about your weekend', 'I go to the beach', '⭐⭐ use "went"'] },
    { id: 'notebook', nome: 'Smart Notebook', icone: '📒', obj: 'palavras', url: 'smart_notebook.html', cor: 'linear-gradient(135deg,#6366f1,#312e81)', curta: 'As palavras que você salvou, com revisão no dia certo.', min: '3 min', plano: 'Grátis', treina: ['Vocabulário', 'Memória'], passos: ['Toque numa palavra em qualquer lugar', 'Ela vai para o caderno', 'Revise quando chegar o dia'], telas: ['breakthrough', 'avanço, virada', 'Revisar amanhã'] },
    { id: 'flash', nome: 'Flashcards', icone: '🃏', obj: 'palavras', url: '2_Flashcard_Journey_Expedition_Edition.html', cor: 'linear-gradient(135deg,#8b5cf6,#4c1d95)', curta: 'Cartões de vira-vira para fixar palavras.', min: '3 min', plano: 'Grátis', treina: ['Vocabulário'], passos: ['Escolha um baralho', 'Vire e diga se sabia', 'Os difíceis voltam'], telas: ['cheap', 'barato', 'Já sei ✓'] },
    { id: 'jogos', nome: 'Jogos', icone: '🎮', obj: 'jogar', url: '5_Game_Pavilion_Forest_Edition.html', cor: 'linear-gradient(135deg,#22c55e,#15803d)', curta: 'Jogos rápidos para treinar palavras e frases.', min: '2 a 5 min', plano: 'Grátis', treina: ['Vocabulário', 'Velocidade'], passos: ['Escolha um jogo', 'Jogue uma partida', 'Ganhe XP'], telas: ['Speed Match', '12 acertos!', '+30 XP'] },
    { id: 'ranking', nome: 'Ranking', icone: '🏆', obj: 'jogar', url: 'leaderboard.html', cor: 'linear-gradient(135deg,#eab308,#a16207)', curta: 'Veja quem mais estudou.', min: '1 min', plano: 'Grátis', treina: ['Motivação'], passos: ['Ganhe XP estudando', 'Suba no ranking', 'Chame os amigos'], telas: ['1. Ana: 980 XP', '2. Você: 940 XP', '3. Leo: 900 XP'] },
    { id: 'plano', nome: 'Meu Plano', icone: '🗓️', obj: 'organizar', url: 'study_plan.html', cor: 'linear-gradient(135deg,#0ea5e9,#0369a1)', curta: 'Um plano da semana pelo seu nível e o seu tempo.', min: '2 min', plano: 'Grátis, com limite por dia', treina: ['Rotina'], passos: ['Conte o seu objetivo', 'Receba o plano da semana', 'Siga um dia por vez'], telas: ['Seg: aula 7', 'Ter: ligação', 'Qua: revisão'] },
    { id: 'prep', nome: 'Preparação de aula', icone: '🎯', obj: 'organizar', url: 'preparacao.html', cor: 'linear-gradient(135deg,#db2777,#831843)', curta: 'Chegue pronto na aula ao vivo, em 10 minutos.', min: '10 min', plano: 'Para quem faz curso', treina: ['Ouvir', 'Falar'], passos: ['Ouça o diálogo sem texto', 'Treine as palavras', 'Fale 3 frases'], telas: ['🎧 Ouvir', '🔤 Palavras', '🗣️ Falar'] },
    { id: 'quadro', nome: 'Quadro Branco', icone: '🖊️', obj: 'organizar', url: 'quadro.html', cor: 'linear-gradient(135deg,#84cc16,#3f6212)', curta: 'O quadro da aula ao vivo, para acompanhar com o professor.', min: 'Na aula', plano: 'Para quem faz curso', treina: ['Aula ao vivo'], passos: ['Abra na hora da aula', 'Acompanhe o que o professor escreve', 'Revise depois'], telas: ['Aula de hoje', 'Palavras novas', 'Exemplos'] }
  ];

  const OBJETIVOS = [
    { id: 'falar', nome: 'Falar sem travar', icone: '🗣️', cor: 'linear-gradient(135deg,#ec4899,#9d174d)' },
    { id: 'ouvir', nome: 'Entender o que ouço', icone: '🎧', cor: 'linear-gradient(135deg,#7c3aed,#3b0764)' },
    { id: 'ler', nome: 'Ler e escrever melhor', icone: '📖', cor: 'linear-gradient(135deg,#0d9488,#134e4a)' },
    { id: 'palavras', nome: 'Guardar palavras', icone: '📒', cor: 'linear-gradient(135deg,#4f46e5,#1e1b4b)' },
    { id: 'jogar', nome: 'Jogar um pouco', icone: '🎮', cor: 'linear-gradient(135deg,#16a34a,#14532d)' },
    { id: 'organizar', nome: 'Me organizar', icone: '🗓️', cor: 'linear-gradient(135deg,#0284c7,#0c4a6e)' }
  ];

  const CHAVE_TESTADOS = 'capyExplorarTestados';
  const CHAVE_OBJ = 'capyExplorarObjetivo';
  const $ = id => document.getElementById(id);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const rastrear = (ev, id) => { try { if (typeof window.capyTrack === 'function') window.capyTrack(ev, { lessonId: id }); } catch (e) { /* sem rede */ } };

  function testados() { try { return JSON.parse(localStorage.getItem(CHAVE_TESTADOS)) || {}; } catch (e) { return {}; } }
  function marcarTestado(id) { const t = testados(); t[id] = new Date().toISOString().slice(0, 10); try { localStorage.setItem(CHAVE_TESTADOS, JSON.stringify(t)); } catch (e) {} }

  let objetivo = null;
  let ultimoFoco = null;

  /* ── objetivos ── */
  function desenharObjetivos() {
    const caixa = $('ex-objetivos');
    caixa.replaceChildren();
    OBJETIVOS.forEach(o => {
      const b = el('button', 'ex-obj ex-toque');
      b.type = 'button';
      b.dataset.objetivo = o.id;
      b.style.background = o.cor;
      b.setAttribute('aria-expanded', String(objetivo === o.id));
      b.setAttribute('aria-controls', 'ex-caminho');
      b.append(el('span', 'ex-obj-ico', o.icone));
      const t = el('span');
      t.append(el('span', 'ex-obj-nome', o.nome), el('span', 'ex-obj-n', RECURSOS.filter(r => r.obj === o.id).length + ' recursos'));
      b.append(t);
      b.addEventListener('click', () => escolherObjetivo(objetivo === o.id ? null : o.id, true));
      caixa.append(b);
    });
  }

  function escolherObjetivo(id, doToque) {
    objetivo = id;
    try { if (id) localStorage.setItem(CHAVE_OBJ, id); else localStorage.removeItem(CHAVE_OBJ); } catch (e) {}
    desenharObjetivos();
    desenharCaminho();
    if (id && doToque) {
      rastrear('explorar_objetivo', id);
      const c = $('ex-caminho');
      if (c.scrollIntoView) c.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    }
  }

  function desenharCaminho() {
    const caixa = $('ex-caminho');
    const o = OBJETIVOS.find(x => x.id === objetivo);
    if (!o) { caixa.classList.add('hidden'); return; }
    caixa.classList.remove('hidden');
    $('ex-caminho-nome').textContent = o.nome.toLowerCase();
    const lista = $('ex-passos');
    lista.replaceChildren();
    const feitos = testados();
    RECURSOS.filter(r => r.obj === objetivo).forEach((r, i) => {
      const li = el('li', 'ex-passo' + (feitos[r.id] ? ' feito' : ''));
      const trilho = el('div', 'ex-trilho');
      trilho.setAttribute('aria-hidden', 'true');
      trilho.append(el('div', 'ex-ponto'), el('div', 'ex-linha'));
      const b = el('button', 'ex-item ex-toque');
      b.type = 'button';
      b.dataset.recurso = r.id;
      b.style.animationDelay = (i * 0.08) + 's';
      const ico = el('span', 'ex-item-ico', r.icone);
      ico.style.background = r.cor;
      ico.setAttribute('aria-hidden', 'true');
      const txt = el('span', 'ex-item-txt');
      if (i === 0 && !feitos[r.id]) txt.append(el('span', 'ex-item-comece', 'COMECE POR AQUI'));
      txt.append(el('span', 'ex-item-nome', r.nome), el('span', 'ex-item-curta', r.curta));
      b.append(ico, txt);
      if (feitos[r.id]) { const c = el('span', 'ex-check', '✓'); c.setAttribute('aria-label', 'já testou'); b.append(c); }
      b.addEventListener('click', () => abrirFicha(r.id, b));
      li.append(trilho, b);
      lista.append(li);
    });
  }

  /* ── tudo de A a Z ── */
  function desenharTodos() {
    const lista = $('ex-todos');
    lista.replaceChildren();
    RECURSOS.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).forEach(r => {
      const li = el('li');
      const a = el('a', 'ex-toque');
      a.href = r.url;
      const ico = el('span', null, r.icone);
      ico.setAttribute('aria-hidden', 'true');
      a.append(ico, document.createTextNode(r.nome));
      a.addEventListener('click', () => { marcarTestado(r.id); rastrear('explorar_abrir', r.id); });
      li.append(a);
      lista.append(li);
    });
  }

  /* ── ficha ── */
  // Com a ficha aberta, o resto da página fica inerte: o Tab e o leitor de tela não saem da ficha.
  const fundoDaPagina = () => [...document.body.children].filter(n => n.id !== 'ex-ficha' && n.id !== 'ex-ficha-fundo' && n.tagName !== 'SCRIPT');
  function inerte(sim) { fundoDaPagina().forEach(n => { if (sim) n.setAttribute('inert', ''); else n.removeAttribute('inert'); }); }

  function abrirFicha(id, origem) {
    const r = RECURSOS.find(x => x.id === id);
    if (!r) return;
    ultimoFoco = origem || document.activeElement;
    $('ex-f-capa').style.background = r.cor;
    $('ex-f-icone').textContent = r.icone;
    $('ex-f-nome').textContent = r.nome;
    $('ex-f-novo').classList.toggle('hidden', !r.novo);
    $('ex-f-curta').textContent = r.curta;
    $('ex-f-min').textContent = r.min;
    $('ex-f-plano').textContent = r.plano;
    const telas = $('ex-f-telas');
    telas.replaceChildren();
    r.telas.forEach((t, i) => {
      const moldura = el('div', 'ex-tela');
      moldura.style.background = r.cor;
      moldura.style.animationDelay = (i * 0.12) + 's';
      const dentro = el('div');
      dentro.append(el('span', 'ex-tela-n', 'PASSO ' + (i + 1)), el('span', 'ex-tela-t', t));
      moldura.append(dentro);
      telas.append(moldura);
    });
    const passos = $('ex-f-passos');
    passos.replaceChildren();
    r.passos.forEach((p, i) => { const li = el('li'); li.append(el('b', null, String(i + 1)), document.createTextNode(p)); passos.append(li); });
    const treina = $('ex-f-treina');
    treina.replaceChildren(...r.treina.map(t => el('span', null, t)));
    const ir = $('ex-f-ir');
    ir.href = r.url;
    ir.textContent = testados()[r.id] ? 'Abrir de novo' : 'Experimentar agora';
    ir.onclick = () => { marcarTestado(r.id); rastrear('explorar_abrir', r.id); };
    $('ex-ficha-fundo').classList.remove('hidden');
    const ficha = $('ex-ficha');
    ficha.classList.remove('hidden');
    ficha.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    inerte(true);
    $('ex-f-fechar').focus();
  }

  function fecharFicha() {
    if ($('ex-ficha').classList.contains('hidden')) return;
    $('ex-ficha').classList.add('hidden');
    $('ex-ficha-fundo').classList.add('hidden');
    document.body.style.overflow = '';
    inerte(false);
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }

  /* ── sorteio ── */
  let girando = false;
  let alvo = 4;
  function desenharFita(inicio) {
    const fita = $('ex-fita');
    fita.replaceChildren();
    for (let i = 0; i < 16; i++) {
      const r = i === 15 ? RECURSOS[alvo] : (i === 0 ? inicio : RECURSOS[(alvo + i + 1) % RECURSOS.length]);
      fita.append(el('div', null, r.icone));
    }
  }
  function sortear() {
    if (girando) return;
    girando = true;
    const antes = RECURSOS[alvo];
    alvo = (alvo + 3 + Math.floor(Math.random() * 9)) % RECURSOS.length;
    desenharFita(antes);
    const fita = $('ex-fita');
    rastrear('explorar_sorteio', RECURSOS[alvo].id);
    const fim = () => {
      fita.removeEventListener('animationend', fim);
      girando = false;
      fita.classList.remove('girando');
      fita.replaceChildren(el('div', null, RECURSOS[alvo].icone));
      abrirFicha(RECURSOS[alvo].id, $('ex-sortear'));
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { fim(); return; }
    fita.classList.remove('girando');
    void fita.offsetWidth;
    fita.addEventListener('animationend', fim);
    fita.classList.add('girando');
  }

  /* ── início ── */
  function iniciar() {
    $('ex-fita').replaceChildren(el('div', null, RECURSOS[alvo].icone));
    $('ex-sortear').addEventListener('click', sortear);
    $('ex-f-fechar').addEventListener('click', fecharFicha);
    $('ex-ficha-fundo').addEventListener('click', fecharFicha);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharFicha(); });
    let salvo = null;
    try { salvo = localStorage.getItem(CHAVE_OBJ); } catch (e) {}
    const pedido = new URLSearchParams(location.search).get('objetivo');
    const inicial = [pedido, salvo].find(x => OBJETIVOS.some(o => o.id === x)) || null;
    escolherObjetivo(inicial, false);
    desenharTodos();
    // Volta de um recurso (botão voltar do navegador): o check aparece no caminho.
    window.addEventListener('pageshow', () => desenharCaminho());
  }

  window.CapyExplorar = { RECURSOS, OBJETIVOS, abrirFicha, fecharFicha, sortear };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
