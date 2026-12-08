// Página /apresentacao (08/dez/2026): as aulas particulares do Luis.
// "Planos" e "Combinados" vêm do Plano do admin
// (GET /api/apresentacao). Se a API falhar, vale o padrão abaixo — o mesmo do
// admin (api/index.js, PLANO_PAGINAS_PADRAO). Tudo vai para a tela por
// textContent: o que se digita no admin nunca vira HTML aqui.
(function () {
  'use strict';

  const WHATSAPP = '5567998667499';
  const MENSAGEM = 'Oi, Luis! Vi a apresentação das aulas particulares e quero começar.';

  // A seção "Quem é o professor" só aparece quando isto tiver conteúdo.
  // foto: caminho da imagem (ex.: 'assets/img/luis.webp'); texto: parágrafos.
  const PROFESSOR = { foto: '', texto: [] };

  const PADRAO = {
    precos: { blocos: [
      { titulo: 'Individual', itens: ['1 aula por semana: R$ 280', '2 aulas por semana: R$ 400 (o mais escolhido)', '3 aulas por semana: R$ 600', 'Aula avulsa de quem não é aluno: R$ 70', 'Aula experimental: grátis'] },
      { titulo: 'Dupla e grupo (2 aulas por semana, por pessoa)', itens: ['Dupla: R$ 300', 'Trio: R$ 250', '4 pessoas: R$ 220', 'Dupla em 1 aula por semana: R$ 200'] },
      { titulo: 'Empresa', texto: 'Por hora da turma, com nota fiscal. Valor a definir.' },
    ] },
    contratos: { blocos: [
      { titulo: 'Fidelidade', itens: ['1º mês sem fidelidade', 'Depois, ciclos de 6 meses', 'Cancelar no meio do ciclo: multa de 1 mensalidade (exceto força maior comprovada)'] },
      { titulo: 'Faltas e reposição', itens: ['Falta: 1 reposição grátis no fim de semana', 'Remarcar em outro horário: avisar com 24 horas', 'Falta sem aviso ou a partir da 2ª no mês: aula avulsa de R$ 50'] },
      { titulo: 'Pagamento', itens: ['Todo dia 5, por Pix; cartão com a taxa da maquininha', 'Atraso de mais de 5 dias: multa de 2% + juros de 1% ao mês', 'Reajuste só na renovação, com 30 dias de aviso'] },
    ] },
  };

  // "Como funciona" é texto para o aluno (o Pedagógico do admin é anotação
  // interna do Luis, com o roteiro da aula grátis).
  const COMO_FUNCIONA = [
    { titulo: 'Um curso montado para você', texto: 'Na aula experimental eu descubro a sua profissão, o seu objetivo e do que você gosta. A partir disso, monto a sua trilha e os temas das aulas.' },
    { titulo: 'Aulas ao vivo comigo', texto: 'Conversa de verdade, no seu nível, com aulas temáticas sobre o que você vai usar no dia a dia e no trabalho.' },
    { titulo: 'A Yara entre as aulas', texto: 'A Yara é a nossa professora de IA: você pratica com ela todos os dias, por mensagem ou por voz, e ela corrige com carinho.' },
    { titulo: 'Faltou? Tem reposição', texto: 'Se precisar faltar, você tem uma reposição grátis no fim de semana.' },
  ];

  const el = (tag, cls, texto) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = texto;
    return n;
  };

  // Itens que são recado interno do Luis, não para o aluno.
  const INTERNO = /advogado|texto final/i;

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

  function planos(alvo, blocos) {
    alvo.textContent = '';
    blocos.forEach(b => {
      const card = el('article', 'plano');
      card.appendChild(el('h3', null, b.titulo));
      if (b.texto) card.appendChild(el('p', 'plano-texto', b.texto));
      if (Array.isArray(b.itens)) {
        const ul = el('ul', 'precos');
        b.itens.forEach(item => {
          const { nome, valor, destaque } = linhaDePreco(String(item));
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
      }
      alvo.appendChild(card);
    });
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

  function desenhar(paginas) {
    const pg = slug => (paginas && paginas[slug] && Array.isArray(paginas[slug].blocos) && paginas[slug].blocos.length)
      ? paginas[slug].blocos : PADRAO[slug].blocos;
    planos(document.getElementById('precos-blocos'), pg('precos'));
    cardsSimples(document.getElementById('condicoes-blocos'), pg('contratos'));
  }

  // Botões do WhatsApp com a mensagem pronta.
  const link = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(MENSAGEM);
  document.querySelectorAll('[data-whatsapp]').forEach(a => {
    a.href = link;
    a.target = '_blank';
    a.rel = 'noopener';
    a.addEventListener('click', () => { try { if (window.capyTrack) window.capyTrack('apresentacao_whatsapp'); } catch (e) { /* segue */ } });
  });

  cardsSimples(document.getElementById('como-blocos'), COMO_FUNCIONA);
  desenhar(null);
  professor();
  fetch('/api/apresentacao', { credentials: 'omit' })
    .then(r => (r.ok ? r.json() : null))
    .then(d => { if (d && d.paginas) desenhar(d.paginas); })
    .catch(() => { /* fica o padrão */ });
})();
