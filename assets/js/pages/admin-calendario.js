// Calendário das aulas particulares no admin (24/dez/2026, pedido do Luis).
//
// Na ficha do aluno particular: quantas aulas FALTAM no mês, bem grande, o mês com
// os dias pintados (verde = aula dada, vermelho = falta sem aviso) e a escolha de
// quantas aulas ele tem por mês. Um toque no dia: dada → falta → limpo. A aula
// lançada em "Lançar aula" já pinta o dia sozinha.
// Em #aulas: o mês com todos os particulares (aulas dadas, reais recebidos e o botão
// "pago" de cada um) e a visão geral do ano, mês a mês.
// A conta é do servidor (contarMes, api/index.js). Tudo com el()/textContent.
'use strict';

window.CapyAdminCalendario = function CapyAdminCalendario(f) {
  const { el, icone, api, postar, toast, esquecer, hojeISO, reais } = f;
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const PLANOS = [[4, '1x por semana'], [8, '2x por semana'], [12, '3x por semana'], [16, '4x por semana'], [20, '5x por semana']];
  const nomeMes = mes => `${MESES[Number(mes.slice(5)) - 1]} de ${mes.slice(0, 4)}`;
  const maiuscula = t => t.charAt(0).toUpperCase() + t.slice(1);
  const mudarMes = (mes, d) => new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5)) - 1 + d, 1)).toISOString().slice(0, 7);
  const aulas = n => `${n} aula${n === 1 ? '' : 's'}`;
  const PROXIMA = { '': 'dada', dada: 'falta', falta: null };

  function resumo(c) {
    const partes = [`${aulas(c.dadas)} dada${c.dadas === 1 ? '' : 's'}`];
    if (c.faltas) partes.push(`${c.faltas} falta${c.faltas === 1 ? '' : 's'}`);
    partes.push(`${c.total} no mês`);
    return partes.join(' · ');
  }
  function textoFaltam(c) {
    if (c.extras) return { numero: `+${c.extras}`, frase: `aula${c.extras === 1 ? '' : 's'} além do combinado` };
    if (!c.faltam) return { numero: '0', frase: 'Mês fechado: todas as aulas feitas' };
    return { numero: String(c.faltam), frase: c.faltam === 1 ? 'aula falta para fechar o mês' : 'aulas faltam para fechar o mês' };
  }

  // O cartão da ficha. aluno: { id, name }.
  function cartaoCalendario(aluno) {
    let mes = hojeISO().slice(0, 7);
    let cal = null;
    let fila = Promise.resolve();   // um toque por vez: dois toques rápidos não se atropelam
    let pedido = 0;
    const caixa = el('section', { class: 'cartao calp', 'aria-label': 'Calendário das aulas' }, el('p', { class: 'carregando', text: 'Carregando o calendário…' }));

    async function carregarMes() {
      const meu = ++pedido;
      try {
        const r = await api(`/api/admin/calendario?aluno=${encodeURIComponent(aluno.id)}&mes=${mes}`);
        if (meu !== pedido) return;
        cal = (r.alunos || [])[0] || null;
        desenhar();
      } catch (e) {
        if (e.message === 'unauthorized' || meu !== pedido) return;
        caixa.replaceChildren(el('h2', { text: 'Calendário das aulas' }), el('p', { class: 'aviso', text: 'Não consegui carregar o calendário.' }),
          el('button', { type: 'button', class: 'botao', text: 'Tentar de novo', onclick: carregarMes }));
      }
    }
    function salvar(rota, corpo, erros, aoSalvar) {
      const doMes = mes;
      fila = fila.then(async () => {
        try {
          const r = await postar(rota, { aluno: aluno.id, ...corpo });
          if (mes === doMes) { cal = { ...cal, ...r.calendario }; desenhar(); }
          if (aoSalvar) aoSalvar();
        } catch (e) {
          if (e.message === 'unauthorized') return;
          toast(erros[e.message] || 'Não consegui salvar. Tente de novo.', 'erro');
          carregarMes();
        }
      });
      return fila;
    }
    function tocar(dia) {
      const d = cal.dias[dia];
      if (d && d.lancadas) { toast('Este dia tem aula lançada. Para tirar, apague em "Aulas com o professor".'); return; }
      const marca = PROXIMA[d ? d.marca : ''];
      // Pinta já; a conta certa volta do servidor.
      if (marca) cal.dias[dia] = { marca, lancadas: 0 }; else delete cal.dias[dia];
      desenhar(dia);
      salvar('/api/admin/calendario', { dia, marca }, { dia_futuro: 'Esse dia ainda não chegou.' });
    }
    function escolherTotal(n) {
      if (!Number.isInteger(n) || n < 1 || n > 60) { toast('Escolha de 1 a 60 aulas.', 'erro'); return; }
      salvar('/api/admin/calendario/total', { total: n, mes }, { total_invalido: 'Escolha de 1 a 60 aulas.' },
        () => { esquecer('aluno:' + aluno.id, 'alunos'); toast(`${aulas(n)} por mês, a partir de ${nomeMes(mes)}.`); });
    }

    function desenhar(focarDia) {
      if (!cal) { caixa.replaceChildren(el('p', { class: 'aviso', text: 'Este aluno não está marcado como particular.' })); return; }
      const foco = focarDia || (caixa.contains(document.activeElement) && document.activeElement.dataset.foco) || '';
      const hoje = hojeISO();
      const t = textoFaltam(cal);
      const usadas = cal.dadas + cal.faltas;
      const [ano, m] = mes.split('-').map(Number);
      const vazios = new Date(Date.UTC(ano, m - 1, 1)).getUTCDay();
      const ultimo = new Date(Date.UTC(ano, m, 0)).getUTCDate();

      const dias = [];
      for (let i = 0; i < vazios; i++) dias.push(el('span', { 'aria-hidden': 'true' }));
      for (let n = 1; n <= ultimo; n++) {
        const dia = `${mes}-${String(n).padStart(2, '0')}`;
        const d = cal.dias[dia];
        const estado = !d ? '' : d.marca === 'falta' ? 'falta' : 'dada';
        const sinal = estado === 'falta' ? '✕' : estado ? (d.lancadas > 1 ? `✓${d.lancadas}` : '✓') : '';
        dias.push(el('button', {
          type: 'button', 'data-foco': dia, disabled: dia > hoje,
          class: `calp__dia${estado ? ` calp__dia--${estado}` : ''}${dia === hoje ? ' calp__dia--hoje' : ''}`,
          'aria-label': `${n} de ${MESES[m - 1]}: ${estado === 'dada' ? 'aula dada' : estado === 'falta' ? 'o aluno faltou' : 'sem aula'}`,
          onclick: () => tocar(dia),
        }, el('span', { class: 'calp__n', text: n }), el('span', { class: 'calp__sinal', 'aria-hidden': 'true', text: sinal })));
      }

      const outro = el('input', { id: 'calp-outro', type: 'number', min: '1', max: '60', inputmode: 'numeric', 'data-foco': 'outro', value: PLANOS.some(([n]) => n === cal.total) ? '' : String(cal.total), placeholder: 'ex.: 10' });
      caixa.replaceChildren(
        el('h2', { text: 'Calendário das aulas' }),
        el('div', { class: 'cal__topo' },
          el('button', { type: 'button', class: 'botao-icone', 'data-foco': 'antes', 'aria-label': 'Mês anterior', onclick: () => { mes = mudarMes(mes, -1); carregarMes(); } }, icone('voltar')),
          el('h3', { class: 'cal__mes', text: maiuscula(nomeMes(mes)) }),
          el('button', { type: 'button', class: 'botao-icone', 'data-foco': 'depois', 'aria-label': 'Próximo mês', onclick: () => { mes = mudarMes(mes, 1); carregarMes(); } }, icone('seta'))),
        el('div', { class: `calp__faltam${!cal.faltam ? ' calp__faltam--fechado' : ''}`, role: 'status' },
          el('strong', { class: 'calp__numero', text: t.numero }),
          el('span', { class: 'calp__frase', text: t.frase }),
          el('span', { class: 'calp__resumo', text: resumo(cal) }),
          el('div', { class: 'barra barra--grossa', 'aria-hidden': 'true' }, el('span', { style: `width:${Math.min(100, Math.round(usadas / cal.total * 100))}%` }))),
        el('div', { class: 'cal__semana', 'aria-hidden': 'true' }, SEMANA.map(s => el('span', { text: s }))),
        el('div', { class: 'cal__grade' }, dias),
        el('p', { class: 'calp__legenda' },
          el('span', { class: 'calp__chave calp__chave--dada', text: '✓ Aula dada' }),
          el('span', { class: 'calp__chave calp__chave--falta', text: '✕ Faltou (conta como usada)' })),
        el('p', { class: 'nota-meta', text: 'Toque no dia: 1ª vez, aula dada; 2ª, faltou; 3ª, limpa. Aula lançada pinta o dia sozinha. O aluno vê este mês na conta dele.' }),
        el('div', { class: 'divisor calp__total' },
          el('span', { class: 'campo__rotulo', id: 'calp-rotulo', text: 'Quantas aulas por mês?' }),
          el('div', { class: 'calp__planos', role: 'group', 'aria-labelledby': 'calp-rotulo' },
            PLANOS.map(([n, texto]) => el('button', { type: 'button', class: 'calp__plano', 'data-foco': `plano${n}`, 'aria-pressed': String(cal.total === n), onclick: () => escolherTotal(n) },
              el('strong', { text: aulas(n) }), el('span', { text: texto })))),
          el('form', { class: 'linha-form', onsubmit: ev => { ev.preventDefault(); escolherTotal(Number(outro.value)); } },
            el('label', { class: 'so-leitor', for: 'calp-outro', text: 'Outro número de aulas por mês' }), outro,
            el('button', { type: 'submit', class: 'botao', 'data-foco': 'usar', text: 'Usar outro número' })),
          el('p', { class: 'nota-meta', text: 'Mudar vale deste mês em diante; os meses de antes não mudam.' })));
      if (foco) { const alvo = caixa.querySelector(`[data-foco="${foco}"]`); if (alvo) alvo.focus({ preventScroll: true }); }
    }

    // Lançou, corrigiu ou apagou uma aula na ficha: o calendário acompanha.
    const aoMudar = () => { if (caixa.isConnected) carregarMes(); else document.removeEventListener('capy-aulas-mudaram', aoMudar); };
    document.addEventListener('capy-aulas-mudaram', aoMudar);
    carregarMes();
    return caixa;
  }

  // O resumo de #aulas: o mês em números, cada particular (quem tem mais aula por
  // fazer primeiro) com o botão da mensalidade, e o ano mês a mês.
  function cartaoResumo(mes) {
    const caixa = el('div', { class: 'calp__visao' });
    const doMes = el('section', { class: 'cartao', 'aria-label': 'Particulares no mês' }, el('p', { class: 'carregando', text: 'Carregando…' }));
    const doAno = el('section', { class: 'cartao', 'aria-label': 'Particulares no ano' });
    caixa.append(doMes, doAno);

    // Mês e ano vêm juntos: o total de aulas do mês é o mesmo da tabela do ano
    // (que conta também quem já saiu).
    async function atualizar() {
      try {
        const [r, a] = await Promise.all([api(`/api/admin/calendario?mes=${mes}`), api(`/api/admin/particulares/ano?ano=${mes.slice(0, 4)}`)]);
        desenharMes(r, (a.meses.find(m => m.mes === mes) || {}).dadas || 0);
        desenharAno(a);
      } catch (e) {
        if (e.message === 'unauthorized') return;
        doAno.replaceChildren();
        doMes.replaceChildren(el('p', { class: 'aviso', text: 'Não consegui carregar os particulares.' }), el('button', { type: 'button', class: 'botao', text: 'Tentar de novo', onclick: atualizar }));
      }
    }

    function desenharMes(r, dadas) {
      const alunos = (r.alunos || []).slice().sort((a, b) => b.faltam - a.faltam || String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
      const faltam = alunos.reduce((s, a) => s + a.faltam, 0);
      const titulo = el('h2', { text: `Particulares em ${MESES[Number(mes.slice(5)) - 1]}` });
      if (!alunos.length && !(r.outros || []).length) { doMes.replaceChildren(titulo, el('p', { class: 'vazio', text: 'Nenhum aluno particular ainda. Marque na ficha do aluno.' })); return; }
      doMes.replaceChildren(titulo,
        el('div', { class: 'calp__numeros' },
          el('div', null, el('strong', { text: String(dadas) }), el('span', { text: dadas === 1 ? 'aula dada' : 'aulas dadas' }), el('span', { class: 'nota-meta', text: faltam ? `${faltam === 1 ? 'falta 1' : `faltam ${faltam}`} para fechar o mês` : 'mês fechado' })),
          el('div', null, el('strong', { class: 'calp__reais', text: reais(r.recebido) }), el('span', { text: 'recebidos' }), el('span', { class: 'nota-meta', text: r.aReceber ? `${reais(r.aReceber)} a receber` : 'nada em aberto' }))),
        el('ul', { class: 'itens' }, alunos.map(linhaDoAluno),
          (r.outros || []).map(o => el('li', null, el('span', { class: 'calp__quem' }, el('strong', { text: o.nome }), el('span', { class: 'nota-meta', text: `Pagou ${reais(o.pago)} · não é mais particular` }))))));
    }

    function linhaDoAluno(a) {
      const t = textoFaltam(a);
      const pago = a.pago != null;
      const botao = a.mensalidade > 0 || pago
        ? el('button', { type: 'button', class: `botao botao--pequeno calp__pago${pago ? ' calp__pago--sim' : ''}`, 'aria-pressed': String(pago), 'aria-label': `${a.nome}: ${pago ? `pagou ${reais(a.pago)}, toque para desmarcar` : `marcar ${reais(a.mensalidade)} como pago`}`,
          text: pago ? `✓ Pago · ${reais(a.pago)}` : `Marcar ${reais(a.mensalidade)} como pago`, onclick: async () => {
            if (pago && !window.confirm(`Desmarcar o pagamento de ${a.nome} em ${nomeMes(mes)}?`)) return;
            botao.disabled = true;
            try {
              await postar('/api/admin/particulares/pago', { aluno: a.id, mes, pago: !pago });
              toast(pago ? 'Pagamento desmarcado.' : `${a.nome}: ${reais(a.mensalidade)} recebidos em ${nomeMes(mes)}.`);
              await atualizar();
            } catch (e) { botao.disabled = false; if (e.message !== 'unauthorized') toast('Não consegui salvar o pagamento.', 'erro'); }
          } })
        : el('a', { class: 'nota-meta', href: '#aluno/' + encodeURIComponent(a.id), text: 'Sem mensalidade: ponha o valor na ficha' });
      return el('li', { class: 'calp__item' },
        el('a', { class: 'calp__linha', href: '#aluno/' + encodeURIComponent(a.id) },
          el('span', { class: 'calp__quem' }, el('strong', { text: a.nome }), el('span', { class: 'nota-meta', text: resumo(a) })),
          el('span', { class: `calp__mini${!a.faltam ? ' calp__mini--fechado' : ''}` }, el('strong', { text: a.faltam || a.extras ? t.numero : '✓' }), el('span', { text: a.extras ? 'a mais' : a.faltam ? (a.faltam === 1 ? 'falta' : 'faltam') : 'fechado' }))),
        el('div', { class: 'calp__pagar' }, botao, !pago && a.emAberto && a.diaPagamento ? el('span', { class: 'nota-meta', text: `paga dia ${a.diaPagamento}` }) : null));
    }

    function desenharAno(r) {
      const atual = hojeISO().slice(0, 7);
      const meses = r.meses.filter(m => m.dadas || m.faltas || m.recebido || m.mes === mes || m.mes === atual).reverse();
      doAno.replaceChildren(el('h2', { text: `Visão geral de ${r.ano}` }),
        el('table', { class: 'calp__ano' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Mês' }), el('th', { scope: 'col', text: 'Aulas dadas' }), el('th', { scope: 'col', text: 'Faturei' }))),
          el('tbody', null, meses.map(m => el('tr', { class: m.mes === mes ? 'calp__ano--aberto' : null },
            el('th', { scope: 'row', text: maiuscula(MESES[Number(m.mes.slice(5)) - 1]) }), el('td', { text: String(m.dadas) }), el('td', { text: reais(m.recebido) })))),
          el('tfoot', null, el('tr', null, el('th', { scope: 'row', text: 'Total do ano' }), el('td', { text: String(r.dadas) }), el('td', { text: reais(r.recebido) })))),
        el('p', { class: 'nota-meta', text: 'Faturei = mensalidades marcadas como pagas. Para completar um mês passado, volte nele pelas setas, marque os pagamentos e pinte as aulas na ficha do aluno.' }));
    }

    atualizar();
    return caixa;
  }

  return { cartaoCalendario, cartaoResumo };
};
