// Página /apresentacao (08/dez/2026): as aulas particulares do Luis.
// "Planos" e "Combinados" vêm do Plano do admin
// (GET /api/apresentacao). Se a API falhar, vale o padrão abaixo — o mesmo do
// admin (api/index.js, PLANO_PAGINAS_PADRAO). Tudo vai para a tela por
// textContent: o que se digita no admin nunca vira HTML aqui.
//
// 20/dez/2026: os planos viraram telas clicáveis, para o Luis ir mostrando na
// ligação. #planos (os dois planos) → #<plano> (o que inclui + Individual ou
// Em grupo) → #<plano>-individual / #<plano>-grupo (valores e regras). Cada
// tela tem endereço próprio, o voltar do navegador funciona, e Esc ou a seta
// para a esquerda voltam uma tela (serve para passador de slides).
(function () {
  'use strict';

  const WHATSAPP = '5567998667499';
  const MENSAGEM = 'Oi, Luis! Vi a apresentação das aulas particulares e quero começar.';

  // A seção "Quem é o professor" só aparece quando isto tiver conteúdo.
  // foto: caminho da imagem (ex.: 'assets/img/luis.webp'); texto: parágrafos.
  const PROFESSOR = { foto: '', texto: [] };

  const PADRAO = {
    precos: { blocos: [
      { titulo: 'Do Zero à Fluência', texto: 'O curso completo, montado para você: trilha, material, folha de cada aula e a Yara para treinar entre as aulas.', itens: ['Trilha montada pelo seu objetivo e profissão', 'Material e folha da aula em PDF', 'Aulas ao vivo com o professor Luis', 'A Yara para treinar conversa entre as aulas', 'Avaliação de cada aula na sua conta', 'Aula experimental grátis'] },
      { titulo: 'Do Zero à Fluência · Individual', itens: ['1 aula por semana: R$ 280', '2 aulas por semana: R$ 400 (o mais escolhido)', '3 aulas por semana: R$ 600', 'Aula experimental: grátis'] },
      { titulo: 'Do Zero à Fluência · Grupo', itens: ['Dupla: R$ 300', 'Trio: R$ 250', '4 pessoas: R$ 220', 'Dupla em 1 aula por semana: R$ 200', 'Aula experimental: grátis'] },
      { titulo: 'Fale Sem Medo', texto: 'Só conversação. Para quem já sabe o básico e quer destravar a fala, com temas livres e correção na hora.', itens: ['Conversa do começo ao fim da aula', 'Temas que você escolhe: trabalho, viagem, séries', 'Correção na hora, sem constrangimento', 'A Yara para treinar entre as aulas', 'Sem trilha e sem material: o foco é falar', 'Aula experimental grátis'] },
      { titulo: 'Fale Sem Medo · Individual', itens: ['1 aula por semana: R$ 220', '2 aulas por semana: R$ 320 (o mais escolhido)', '3 aulas por semana: R$ 450', 'Aula experimental: grátis'] },
      { titulo: 'Fale Sem Medo · Grupo', itens: ['Dupla: R$ 240', 'Trio: R$ 200', '4 pessoas: R$ 180', 'Dupla em 1 aula por semana: R$ 160', 'Aula experimental: grátis'] },
      { titulo: 'Como é o individual', itens: ['A aula inteira é sua: você fala o tempo todo', 'Horário combinado com você', 'Faltou? 1 reposição grátis no fim de semana', 'Remarcar em outro horário: avise com 24 horas', 'Falta sem aviso ou a partir da 2ª no mês: aula avulsa de R$ 50'] },
      { titulo: 'Como é a aula em grupo', itens: ['Turma pequena: de 2 a 4 pessoas, todas no mesmo nível', 'Horário fixo: combinado com a turma', 'Vocês conversam entre si: não só com o professor', 'Mais barato por pessoa: com menos tempo de fala para cada um do que no individual', 'A Yara continua só sua: para treinar entre as aulas', 'Faltou? A aula da turma acontece. 1 vez por mês você tem 30 minutos de reposição grátis no fim de semana', 'As outras faltas: aula avulsa de R$ 50'] },
      { titulo: 'Empresa', texto: 'Por hora da turma, com nota fiscal. Valor a definir.' },
    ] },
    contratos: { blocos: [
      { titulo: 'Fidelidade', itens: ['1º mês sem fidelidade', 'Depois, ciclos de 6 meses', 'Cancelar no meio do ciclo: multa de 1 mensalidade (exceto força maior comprovada)'] },
      { titulo: 'Faltas e reposição', itens: ['Individual: 1 reposição grátis no fim de semana', 'Grupo: 1 vez por mês, 30 minutos de reposição grátis no fim de semana', 'Remarcar em outro horário: avisar com 24 horas', 'Falta sem aviso ou além da reposição: aula avulsa de R$ 50'] },
      { titulo: 'Pagamento', itens: ['Todo dia 5, por Pix; cartão com a taxa da maquininha', 'Atraso de mais de 5 dias: multa de 2% + juros de 1% ao mês', 'Reajuste só na renovação, com 30 dias de aviso'] },
    ] },
  };

  // "Como funciona" é texto para o aluno (o Pedagógico do admin é anotação
  // interna do Luis, com o roteiro da aula grátis).
  const COMO_FUNCIONA = [
    { titulo: 'Um curso montado para você', texto: 'Na aula experimental eu descubro a sua profissão, o seu objetivo e do que você gosta. A partir disso, monto a sua trilha e os temas das aulas.' },
    { titulo: 'Aulas ao vivo comigo', texto: 'Conversa de verdade, no seu nível, com aulas temáticas sobre o que você vai usar no dia a dia e no trabalho.' },
    { titulo: 'A Yara entre as aulas', texto: 'A Yara é a nossa professora de IA: você pratica com ela todos os dias, por mensagem ou por voz, e ela corrige com carinho.' },
    { titulo: 'Faltou? Tem reposição', texto: 'Se precisar faltar, você tem reposição grátis no fim de semana.' },
  ];

  // Textos fixos das telas de cada formato.
  const FORMATOS = {
    individual: { rotulo: 'Individual', chamada: 'Só você e o professor. A aula inteira no seu ritmo.', titulo: 'Só você e o professor', precos: 'Valores do individual', regras: 'Como é o individual' },
    grupo: { rotulo: 'Em grupo', chamada: 'Turma pequena, de 2 a 4 pessoas do mesmo nível.', titulo: 'Aprender junto sai mais em conta', precos: 'Valores por pessoa (2 aulas por semana)', regras: 'Como é a aula em grupo' },
  };

  const el = (tag, cls, texto) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = texto;
    return n;
  };

  // Itens que são recado interno do Luis, não para o aluno.
  const INTERNO = /advogado|texto final/i;

  const linkWhats = msg => 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg);
  const rastrear = () => { try { if (window.capyTrack) window.capyTrack('apresentacao_whatsapp'); } catch (e) { /* segue */ } };

  function cardsSimples(alvo, blocos) {
    alvo.textContent = '';
    blocos.forEach(b => {
      const card = el('article', 'card');
      card.appendChild(el('h3', null, b.titulo));
      if (b.texto) card.appendChild(el('p', null, b.texto));
      if (Array.isArray(b.itens)) {
        const ul = el('ul');
        b.itens.filter(i => !INTERNO.test(i)).forEach(i => ul.appendChild(el('li', null, i)));
        card.appendChild(ul);
      }
      alvo.appendChild(card);
    });
  }

  // "2 aulas por semana: R$ 400 (o mais escolhido)" → nome, valor e destaque.
  function linhaDePreco(texto) {
    const destaque = /mais escolhido/i.test(texto);
    const limpo = texto.replace(/\s*\((?:o )?mais escolhido\)\s*/i, '').trim();
    const i = limpo.lastIndexOf(':');
    if (i < 0) return { nome: limpo, valor: '', destaque };
    return { nome: limpo.slice(0, i).trim(), valor: limpo.slice(i + 1).trim(), destaque };
  }

  const slugDe = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

  // Lê os blocos de Preços pelos títulos: "<Plano>", "<Plano> · Individual",
  // "<Plano> · Grupo", "Como é o individual", "Como é a aula em grupo".
  // O resto (ex.: Empresa) vira nota na tela dos planos.
  function lerPlanos(blocos) {
    const lista = [];
    const porNome = {};
    const regras = { individual: [], grupo: [] };
    const soltos = [];
    const plano = nome => {
      if (!porNome[nome]) { porNome[nome] = { nome, slug: slugDe(nome), texto: '', inclui: [], individual: null, grupo: null }; lista.push(porNome[nome]); }
      return porNome[nome];
    };
    blocos.forEach(b => {
      const t = String((b && b.titulo) || '').trim();
      const itens = Array.isArray(b && b.itens) ? b.itens.map(String).filter(i => !INTERNO.test(i)) : [];
      const m = t.match(/^(.+?)\s*[·|–—-]\s*(individual|em grupo|grupo)$/i);
      if (m) { plano(m[1].trim())[/grupo/i.test(m[2]) ? 'grupo' : 'individual'] = itens; return; }
      if (/^como [eé] o individual/i.test(t)) { regras.individual = itens; return; }
      if (/^como [eé] a aula em grupo/i.test(t)) { regras.grupo = itens; return; }
      soltos.push({ titulo: t, texto: (b && typeof b.texto === 'string') ? b.texto : '', itens });
    });
    const outros = [];
    soltos.forEach(b => {
      if (porNome[b.titulo]) { porNome[b.titulo].texto = b.texto; porNome[b.titulo].inclui = b.itens; }
      else outros.push(b);
    });
    return { planos: lista.filter(p => p.slug && (p.individual || p.grupo)), regras, outros };
  }

  let dados = lerPlanos(PADRAO.precos.blocos);

  // ── Telas ────────────────────────────────────────────────────────────────
  const palco = () => document.getElementById('planos-palco');

  function botaoIr(cls, destino) {
    const b = el('button', cls);
    b.type = 'button';
    b.dataset.ir = destino;
    return b;
  }

  function voltar(destino) {
    const b = botaoIr('voltar', destino);
    b.textContent = '← Voltar';
    return b;
  }

  function telaEscolha(alvo) {
    alvo.appendChild(el('p', 'selo selo-escuro', 'Planos e valores'));
    alvo.appendChild(el('h2', 'tela-titulo', 'Qual é o seu momento no inglês?'));
    alvo.appendChild(el('p', 'tela-lead', 'Dois caminhos. Escolha um e eu te mostro como funciona.'));
    const grade = el('div', 'escolha');
    dados.planos.forEach((p, i) => {
      // O primeiro plano da lista é o que mais queremos vender: ganha o selo
      // e o brilho que pulsa (a ordem é a dos blocos em Plano → Preços).
      const b = botaoIr('plano-card plano-cor-' + (i % 2) + (i === 0 ? ' em-destaque' : ''), p.slug);
      if (i === 0) b.appendChild(el('span', 'selo-destaque', 'O mais procurado'));
      b.appendChild(el('h3', null, p.nome));
      if (p.texto) b.appendChild(el('p', null, p.texto));
      b.appendChild(el('span', 'ir', 'Ver o plano →'));
      grade.appendChild(b);
    });
    alvo.appendChild(grade);
    dados.outros.forEach(o => {
      const n = el('p', 'nota');
      n.appendChild(el('strong', null, o.titulo + ': '));
      n.appendChild(document.createTextNode([o.texto].concat(o.itens).filter(Boolean).join(' · ')));
      alvo.appendChild(n);
    });
  }

  function telaPlano(alvo, p) {
    alvo.appendChild(voltar('planos'));
    alvo.appendChild(el('p', 'selo selo-escuro', 'Plano'));
    alvo.appendChild(el('h2', 'tela-titulo', p.nome));
    if (p.texto) alvo.appendChild(el('p', 'tela-lead', p.texto));
    if (p.inclui.length) {
      const ul = el('ul', 'inclui');
      p.inclui.forEach(i => ul.appendChild(el('li', null, i)));
      alvo.appendChild(ul);
    }
    const grade = el('div', 'escolha');
    ['individual', 'grupo'].filter(f => p[f]).forEach(f => {
      const b = botaoIr('formato-card', p.slug + '-' + f);
      b.appendChild(el('h3', null, FORMATOS[f].rotulo));
      b.appendChild(el('p', null, FORMATOS[f].chamada));
      b.appendChild(el('span', 'ir', 'Ver valores →'));
      grade.appendChild(b);
    });
    alvo.appendChild(grade);
  }

  function cartaoPrecos(titulo, itens) {
    const card = el('article', 'plano');
    card.appendChild(el('h3', null, titulo));
    const ul = el('ul', 'precos');
    itens.forEach(item => {
      const { nome, valor, destaque } = linhaDePreco(item);
      const li = el('li', destaque ? 'destaque' : null);
      const n = el('span', 'nome', nome);
      if (destaque) n.appendChild(el('span', 'tag', 'o mais escolhido'));
      li.appendChild(n);
      if (valor) {
        const v = el('span', 'valor', valor);
        if (/^R\$/.test(valor) && !/avulsa|experimental/i.test(nome)) v.appendChild(el('small', null, '/mês'));
        li.appendChild(v);
      }
      ul.appendChild(li);
    });
    card.appendChild(ul);
    return card;
  }

  // "Turma pequena: de 2 a 4 pessoas" → o começo em negrito.
  function cartaoRegras(titulo, itens) {
    const card = el('article', 'plano');
    card.appendChild(el('h3', null, titulo));
    const ul = el('ul', 'regras');
    itens.forEach(item => {
      const li = el('li');
      const i = item.indexOf(':');
      const q = item.indexOf('?');
      const corte = q > 0 && q < 40 && (i < 0 || q < i) ? q + 1 : (i > 0 && i < 40 ? i + 1 : -1);
      if (corte > 0) {
        li.appendChild(el('strong', null, item.slice(0, corte) + ' '));
        li.appendChild(document.createTextNode(item.slice(corte).trim()));
      } else li.textContent = item;
      ul.appendChild(li);
    });
    card.appendChild(ul);
    return card;
  }

  function telaFormato(alvo, p, f) {
    const F = FORMATOS[f];
    alvo.appendChild(voltar(p.slug));
    alvo.appendChild(el('p', 'selo selo-escuro', p.nome + ' · ' + F.rotulo));
    alvo.appendChild(el('h2', 'tela-titulo', F.titulo));
    const grade = el('div', 'planos');
    grade.appendChild(cartaoPrecos(F.precos, p[f]));
    if (dados.regras[f].length) grade.appendChild(cartaoRegras(F.regras, dados.regras[f]));
    alvo.appendChild(grade);
    alvo.appendChild(el('p', 'nota', f === 'grupo'
      ? 'Valores mensais, por pessoa. A primeira aula é experimental, sem compromisso.'
      : 'Valores mensais. A primeira aula é experimental, sem compromisso.'));
    const acoes = el('div', 'acoes');
    const w = el('a', 'btn btn-rosa', 'Quero começar pelo WhatsApp');
    w.href = linkWhats('Oi, Luis! Vi a apresentação e quero começar o ' + p.nome + ' (' + F.rotulo.toLowerCase() + ').');
    w.target = '_blank';
    w.rel = 'noopener';
    w.addEventListener('click', rastrear);
    acoes.appendChild(w);
    const outro = f === 'individual' ? 'grupo' : 'individual';
    if (p[outro]) {
      const b = botaoIr('btn btn-contorno', p.slug + '-' + outro);
      b.textContent = 'Ver ' + FORMATOS[outro].rotulo.toLowerCase();
      acoes.appendChild(b);
    }
    alvo.appendChild(acoes);
  }

  // Qual tela o endereço pede: null = a escolha dos planos.
  function rota() {
    const h = decodeURIComponent(location.hash.slice(1));
    for (const p of dados.planos) {
      if (h === p.slug) return { plano: p };
      for (const f of ['individual', 'grupo']) if (p[f] && h === p.slug + '-' + f) return { plano: p, formato: f };
    }
    return null;
  }

  function mostrar(rolar) {
    const alvo = palco();
    if (!alvo) return;
    const r = rota();
    alvo.textContent = '';
    const tela = el('div', 'tela-plano');
    if (!r) telaEscolha(tela);
    else if (r.formato) telaFormato(tela, r.plano, r.formato);
    else telaPlano(tela, r.plano);
    alvo.appendChild(tela);
    document.body.classList.toggle('modo-plano', !!r);
    if (rolar && (r || location.hash === '#planos')) {
      // Salto direto (sem a rolagem suave do html): parece abrir outra página.
      document.getElementById('precos').scrollIntoView({ behavior: 'instant', block: 'start' });
      const t = tela.querySelector('.tela-titulo');
      if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
    }
  }

  function professor() {
    const temTexto = Array.isArray(PROFESSOR.texto) && PROFESSOR.texto.length > 0;
    if (!temTexto && !PROFESSOR.foto) return;
    const sec = document.getElementById('professor');
    if (PROFESSOR.foto) {
      const img = document.getElementById('prof-foto');
      img.src = PROFESSOR.foto;
      img.hidden = false;
    }
    const caixa = document.getElementById('prof-texto');
    (PROFESSOR.texto || []).forEach(p => caixa.appendChild(el('p', null, p)));
    sec.hidden = false;
  }

  function desenhar(paginas, rolar) {
    const pg = slug => (paginas && paginas[slug] && Array.isArray(paginas[slug].blocos) && paginas[slug].blocos.length)
      ? paginas[slug].blocos : PADRAO[slug].blocos;
    // Preços salvos no formato antigo (sem "<Plano> · Individual") não montam
    // as telas: aí vale o padrão.
    const lidos = lerPlanos(pg('precos'));
    const padrao = lerPlanos(PADRAO.precos.blocos);
    dados = lidos.planos.length ? lidos : padrao;
    if (!dados.regras.individual.length) dados.regras.individual = padrao.regras.individual;
    if (!dados.regras.grupo.length) dados.regras.grupo = padrao.regras.grupo;
    mostrar(rolar);
    cardsSimples(document.getElementById('condicoes-blocos'), pg('contratos'));
  }

  // Botões do WhatsApp com a mensagem pronta.
  document.querySelectorAll('[data-whatsapp]').forEach(a => {
    a.href = linkWhats(MENSAGEM);
    a.target = '_blank';
    a.rel = 'noopener';
    a.addEventListener('click', rastrear);
  });

  // Navegação entre as telas dos planos.
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ir]');
    if (b) location.hash = b.dataset.ir;
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' && e.key !== 'ArrowLeft') return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    // Pelo endereço, não pelo botão da tela: logo depois de um "Voltar" o
    // endereço já mudou e a tela ainda é a anterior, e o botão dela levava ao
    // mesmo lugar (o Esc não fazia nada).
    const r = rota();
    if (!r) return;
    e.preventDefault();
    location.hash = r.formato ? r.plano.slug : 'planos';
  });
  window.addEventListener('hashchange', () => mostrar(true));

  cardsSimples(document.getElementById('como-blocos'), COMO_FUNCIONA);
  desenhar(null, true);
  professor();
  fetch('/api/apresentacao', { credentials: 'omit' })
    .then(r => (r.ok ? r.json() : null))
    .then(d => { if (d && d.paginas) desenhar(d.paginas, false); })
    .catch(() => { /* fica o padrão */ });
})();
