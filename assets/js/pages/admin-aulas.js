// Aulas ao vivo no admin (07/dez/2026): o Luis lança a aula que deu.
//
// Dia, hora, aluno e a lição da Trilha Diária; 5 notas de 1 a 5 estrelas
// (Speaking, Listening, Vocabulário, Pronúncia, Estrutura das frases), "teve
// dificuldade em" e "o que melhorar". Ao salvar, o servidor marca a lição como
// feita no progresso do aluno e o aluno vê a aula na conta dele.
//
// Telas: #aulas (todas, por mês e por aluno). Na ficha do aluno: o botão
// "Lançar aula" e o cartão "Aulas com o professor" (admin-v2.js chama daqui).
// Tudo com el()/textContent, nunca HTML em texto (CSP estrita do admin).
'use strict';

window.CapyAdminAulas = function CapyAdminAulas(f) {
  const { el, icone, api, postar, toast, montar, carregando, mostrarErro, aindaEm, carregar, esquecer, hojeISO, dataCurta, primeiroNome, calendario, voz } = f;
  // O calendário da ficha escuta isto para se redesenhar.
  const avisarMudou = () => document.dispatchEvent(new CustomEvent('capy-aulas-mudaram'));
  const $ = id => document.getElementById(id);

  const NOTAS = [['speaking', 'Speaking'], ['listening', 'Listening'], ['vocabulario', 'Vocabulário'], ['pronuncia', 'Pronúncia'], ['estrutura', 'Estrutura das frases']];
  const IDIOMAS = { en: 'Inglês', fr: 'Francês', tr: 'Turco', es: 'Espanhol', it: 'Italiano' };
  const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  // ── As lições da trilha (o mesmo índice que a lessons.html usa) ─────────
  let indice = null;
  async function licoes() {
    if (indice) return indice;
    try {
      const r = await fetch('data/lessons-index.json?v=esit2', { credentials: 'same-origin' });
      const lista = r.ok ? await r.json() : [];
      indice = (Array.isArray(lista) ? lista : [])
        .filter(l => l && Number.isInteger(l.id) && IDIOMAS[l.lang || 'en'])
        .map(l => ({ id: l.id, lang: l.lang || 'en', titulo: String(l.title || '').slice(0, 120) }));
    } catch (e) { indice = []; }
    return indice;
  }
  const chaveLicao = l => `${l.lang}:${l.id}`;
  const rotuloLicao = l => `${l.id} · ${l.titulo}${l.lang !== 'en' ? ` (${IDIOMAS[l.lang]})` : ''}`;
  const rotuloDaAula = a => `Lição ${a.licao}${a.titulo ? ` · ${a.titulo}` : ''}`;
  const media = notas => {
    const v = Object.values(notas || {}).map(Number).filter(n => n >= 1 && n <= 5);
    return v.length ? (v.reduce((s, n) => s + n, 0) / v.length) : null;
  };
  const estrelasTexto = n => '★'.repeat(n) + '☆'.repeat(5 - n);

  // ── O formulário de lançar (ou corrigir) uma aula ──────────────────────
  // alunos: [{id, name}] para escolher; alunoFixo: id já escolhido (ficha).
  async function formAula({ alunos, alunoFixo, aula, aoSalvar, aoCancelar }) {
    const todas = await licoes();
    const ed = aula || null;
    const sufixo = Math.random().toString(36).slice(2, 7);
    const id = n => `aula-${n}-${sufixo}`;

    const campoAluno = alunoFixo ? null : el('select', { id: id('aluno') },
      el('option', { value: '', text: 'Escolha o aluno' }),
      (alunos || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR'))
        .map(a => el('option', { value: a.id, selected: ed && ed.aluno === a.id, text: a.name || a.email || a.id })));
    const agora = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Sao_Paulo' });
    const campoData = el('input', { id: id('data'), type: 'date', value: ed ? ed.data : hojeISO(), required: true });
    const campoHora = el('input', { id: id('hora'), type: 'time', value: ed ? ed.hora : agora, required: true });

    // Lição: busca por número ou nome e uma lista filtrada.
    const busca = el('input', { id: id('busca'), type: 'search', placeholder: 'Número ou nome da lição (ex.: 20)' });
    const lista = el('select', { id: id('licao'), size: '6' });
    let escolhida = ed ? (todas.find(l => l.id === ed.licao && l.lang === ed.lang) || { id: ed.licao, lang: ed.lang, titulo: ed.titulo }) : null;
    const desenharLista = () => {
      const t = busca.value.trim().toLowerCase();
      const achadas = todas.filter(l => !t || String(l.id) === t || String(l.id).startsWith(t) || l.titulo.toLowerCase().includes(t)).slice(0, 80);
      lista.textContent = '';
      for (const l of achadas) lista.appendChild(el('option', { value: chaveLicao(l), selected: escolhida && chaveLicao(escolhida) === chaveLicao(l), text: rotuloLicao(l) }));
      if (!achadas.length) lista.appendChild(el('option', { value: '', disabled: true, text: todas.length ? 'Nenhuma lição com essa busca' : 'Não consegui carregar as lições' }));
    };
    const mostraEscolhida = el('p', { class: 'nota-meta' });
    const atualizarEscolhida = () => { mostraEscolhida.textContent = escolhida ? `Escolhida: ${rotuloLicao(escolhida)}` : 'Nenhuma lição escolhida ainda.'; };
    busca.addEventListener('input', desenharLista);
    lista.addEventListener('change', () => { escolhida = todas.find(l => chaveLicao(l) === lista.value) || null; atualizarEscolhida(); });
    desenharLista();
    atualizarEscolhida();

    // As 5 notas: botões de estrela (tocar de novo na mesma nota tira a nota).
    const notas = Object.assign({}, ed ? ed.notas : {});
    const pintarNotas = [];
    const linhasNotas = NOTAS.map(([chave, rotulo]) => {
      const botoes = [1, 2, 3, 4, 5].map(n => el('button', {
        type: 'button', class: 'estrela', 'aria-label': `${rotulo}: ${n} de 5`,
        onclick: () => { notas[chave] = notas[chave] === n ? 0 : n; pintar(); },
      }, '★'));
      const pintar = () => botoes.forEach((b, i) => {
        const ligada = i < (notas[chave] || 0);
        b.classList.toggle('estrela--ligada', ligada);
        b.setAttribute('aria-pressed', String(i + 1 === notas[chave]));
      });
      pintarNotas.push(pintar);
      pintar();
      return el('div', { class: 'estrelas-linha' },
        el('span', { class: 'estrelas-linha__rotulo', text: rotulo }),
        el('div', { class: 'estrelas', role: 'group', 'aria-label': rotulo }, botoes));
    });

    const dificuldades = el('textarea', { id: id('dif'), rows: '3', maxlength: '1000', placeholder: 'Ex.: travou no past simple; não entendeu o áudio rápido' });
    const melhorar = el('textarea', { id: id('mel'), rows: '3', maxlength: '1000', placeholder: 'Ex.: treinar o listening da lição 20 duas vezes na semana' });
    if (ed) { dificuldades.value = ed.dificuldades || ''; melhorar.value = ed.melhorar || ''; }

    // Por voz: o que o professor falou preenche os campos; ele confere e lança.
    const avisoVoz = el('div', { class: 'voz__aviso' });
    function preencher(d) {
      const falta = [];
      avisoVoz.textContent = '';
      if (campoAluno) {
        const achados = (d.alunos || []).filter(a => (alunos || []).some(b => b.id === a.id));
        campoAluno.value = achados.length === 1 ? achados[0].id : '';
        if (achados.length > 1) {
          avisoVoz.appendChild(el('div', { class: 'painel__acoes' }, el('span', { text: `Qual ${d.nomeFalado}?` }),
            achados.map(a => el('button', { type: 'button', class: 'botao botao--pequeno', text: a.nome, onclick: ev => { campoAluno.value = a.id; ev.target.parentNode.remove(); } }))));
        }
        if (!campoAluno.value) falta.push('o aluno');
      }
      if (d.data) campoData.value = d.data;
      if (d.hora) campoHora.value = d.hora; else falta.push('a hora');
      const palavras = String(d.tema || '').toLowerCase().split(/[^a-z0-9]+/).filter(p => p.length > 2);
      const doTema = palavras.length ? todas.filter(l => palavras.every(p => l.titulo.toLowerCase().includes(p))) : [];
      escolhida = todas.find(l => l.lang === 'en' && l.id === d.licao) || (doTema.length === 1 ? doTema[0] : null);
      busca.value = escolhida ? String(escolhida.id) : doTema.length ? palavras.join(' ') : '';
      desenharLista();
      // Tema com várias lições: a busca do campo é por texto seguido, então mostro as achadas aqui.
      if (!escolhida && doTema.length) { lista.textContent = ''; for (const l of doTema.slice(0, 80)) lista.appendChild(el('option', { value: chaveLicao(l), text: rotuloLicao(l) })); }
      atualizarEscolhida();
      if (!escolhida) falta.push(d.tema ? `a lição (você falou de “${d.tema}”)` : 'a lição');
      for (const [k] of NOTAS) notas[k] = (d.notas && d.notas[k]) || 0;
      pintarNotas.forEach(p => p());
      dificuldades.value = d.dificuldades || '';
      melhorar.value = d.melhorar || '';
      if (d.faltou) {
        const dia = campoData.value;
        avisoVoz.appendChild(el('div', { class: 'painel__acoes' }, el('span', { text: 'Você disse que o aluno faltou. Falta não se lança como aula:' }),
          el('button', { type: 'button', class: 'botao botao--pequeno', text: `Marcar falta em ${dataCurta(dia)}`, onclick: async ev => {
            const b = ev.target, quem = alunoFixo || (campoAluno && campoAluno.value);
            if (!quem) { toast('Escolha o aluno primeiro.', 'erro'); campoAluno.focus(); return; }
            b.disabled = true;
            try { await postar('/api/admin/calendario', { aluno: quem, dia, marca: 'falta' }); b.parentNode.replaceChildren(`✓ Falta marcada em ${dataCurta(dia)}.`); avisarMudou(); }
            catch (e) { b.disabled = false; if (e.message !== 'unauthorized') toast(e.message === 'nao_particular' ? 'Esse aluno não está marcado como particular.' : 'Não consegui marcar a falta.', 'erro'); }
          } })));
      }
      return falta.length ? `Preenchi o que você falou. Falta conferir: ${falta.join(', ')}.` : 'Preenchi tudo. Confira e toque em "Lançar aula".';
    }

    const salvar = el('button', { type: 'submit', class: 'botao botao--principal', text: ed ? 'Salvar correção' : 'Lançar aula' });
    const form = el('form', { class: 'painel', onsubmit: async ev => {
      ev.preventDefault();
      const aluno = alunoFixo || (campoAluno && campoAluno.value);
      if (!aluno) { toast('Escolha o aluno.', 'erro'); campoAluno && campoAluno.focus(); return; }
      if (!campoData.value || !campoHora.value) { toast('Preencha o dia e a hora.', 'erro'); return; }
      if (!escolhida) { toast('Escolha a lição.', 'erro'); busca.focus(); return; }
      const corpo = {
        aluno, data: campoData.value, hora: campoHora.value.slice(0, 5), lang: escolhida.lang, licao: escolhida.id, titulo: escolhida.titulo,
        notas: Object.fromEntries(Object.entries(notas).filter(([, v]) => v >= 1 && v <= 5)),
        dificuldades: dificuldades.value.trim(), melhorar: melhorar.value.trim(),
      };
      if (ed) corpo.id = ed.id;
      salvar.disabled = true;
      try {
        const r = await postar(ed ? '/api/admin/aulas/editar' : '/api/admin/aulas', corpo);
        esquecer('aulas', 'aulas:' + aluno, 'aluno:' + aluno);
        const nome = alunoFixo ? '' : ((alunos || []).find(a => a.id === aluno) || {}).name;
        if (ed) toast('Aula corrigida.');
        else if ((r.avisos || []).includes('progresso')) toast('Aula lançada, mas a lição não foi marcada no progresso do aluno. Tente lançar de novo mais tarde.', 'erro');
        else toast(`Aula lançada. A lição ${escolhida.id} já aparece como feita${nome ? ` para ${primeiroNome(nome)}` : ' para o aluno'}.`);
        if (aoSalvar) aoSalvar(r.aula);
      } catch (e) {
        if (e.message === 'unauthorized') return;
        const msg = { aluno_nao_encontrado: 'Aluno não encontrado.', data_invalida: 'Dia inválido.', hora_invalida: 'Hora inválida.', licao_invalida: 'Lição inválida.', indisponivel: 'Falta rodar a migração das aulas no Supabase.' }[e.message];
        toast(msg || 'Não consegui salvar a aula.', 'erro');
      } finally { salvar.disabled = false; }
    } },
      el('strong', { text: ed ? 'Corrigir aula' : 'Lançar aula' }),
      voz && !ed ? voz.caixa({ aoPreencher: preencher }) : null, avisoVoz,
      campoAluno ? el('div', { class: 'campo' }, el('label', { for: id('aluno'), text: 'Aluno' }), campoAluno) : null,
      el('div', { class: 'linha-campos' },
        el('div', { class: 'campo' }, el('label', { for: id('data'), text: 'Dia' }), campoData),
        el('div', { class: 'campo' }, el('label', { for: id('hora'), text: 'Hora' }), campoHora)),
      el('div', { class: 'campo' }, el('label', { for: id('busca'), text: 'Lição da Trilha Diária' }), busca, lista, mostraEscolhida),
      el('div', { class: 'campo' }, el('span', { class: 'campo__rotulo', text: 'Como ele foi (toque de novo para tirar a nota)' }), linhasNotas),
      el('div', { class: 'campo' }, el('label', { for: id('dif'), text: 'Teve dificuldade em' }), dificuldades),
      el('div', { class: 'campo' }, el('label', { for: id('mel'), text: 'O que melhorar' }), melhorar),
      ed ? el('p', { class: 'nota-meta', text: 'Corrigir não muda a lição que já ficou marcada como feita.' }) : null,
      el('div', { class: 'painel__acoes' }, salvar,
        aoCancelar ? el('button', { type: 'button', class: 'botao', text: 'Cancelar', onclick: aoCancelar }) : null));
    return form;
  }

  // Uma aula na lista: dia e hora, lição, estrelas, textos, corrigir e apagar.
  function itemAula(a, { comNome, aoMudar, alunos }) {
    const m = media(a.notas);
    const detalhes = el('div', { class: 'aula__detalhes' },
      NOTAS.filter(([k]) => a.notas && a.notas[k]).map(([k, r]) => el('span', { class: 'aula__nota', text: `${r} ${estrelasTexto(a.notas[k])}` })),
      a.dificuldades ? el('p', null, el('strong', { text: 'Dificuldade: ' }), a.dificuldades) : null,
      a.melhorar ? el('p', null, el('strong', { text: 'Melhorar: ' }), a.melhorar) : null);
    const li = el('li', { class: 'aula divisor' });
    const corpo = el('div', { class: 'aula__corpo' },
      el('span', { class: 'aula__topo' },
        el('strong', { text: comNome ? `${a.nome} · ${rotuloDaAula(a)}` : rotuloDaAula(a) }),
        el('span', { class: 'nota-meta', text: `${dataCurta(a.data)} às ${a.hora}${m != null ? ` · média ${m.toFixed(1).replace('.', ',')} ★` : ''}` })),
      detalhes,
      el('div', { class: 'painel__acoes' },
        el('button', { type: 'button', class: 'botao botao--pequeno', text: 'Corrigir', onclick: async () => {
          const form = await formAula({ alunos, alunoFixo: a.aluno, aula: a, aoSalvar: () => aoMudar(), aoCancelar: () => { li.textContent = ''; li.appendChild(corpo); } });
          li.textContent = '';
          li.appendChild(form);
        } }),
        el('button', { type: 'button', class: 'botao botao--pequeno botao--perigo', text: 'Apagar', onclick: async () => {
          if (!window.confirm(`Apagar a aula de ${dataCurta(a.data)} (${rotuloDaAula(a)})? A lição continua marcada como feita para o aluno.`)) return;
          try { await postar('/api/admin/aulas/apagar', { id: a.id }); esquecer('aulas', 'aulas:' + a.aluno); toast('Aula apagada.'); aoMudar(); }
          catch (e) { if (e.message !== 'unauthorized') toast('Não consegui apagar.', 'erro'); }
        } })));
    li.appendChild(corpo);
    return li;
  }

  // ── Na ficha do aluno ───────────────────────────────────────────────────
  // O botão da grade de ações abre este painel.
  function painelLancar(aluno, aoSalvar) {
    const caixa = el('div', null, el('p', { class: 'carregando', text: 'Carregando as lições…' }));
    formAula({ alunoFixo: aluno.id, aoSalvar }).then(form => { caixa.textContent = ''; caixa.appendChild(form); });
    return caixa;
  }

  // O cartão com o histórico das aulas do aluno.
  function cartaoAulas(aluno) {
    const lista = el('ul', { class: 'itens' });
    const vazio = el('p', { class: 'vazio', text: 'Carregando…' });
    const desenhar = async () => {
      try {
        const r = await carregar('aulas:' + aluno.id, '/api/admin/aulas?aluno=' + encodeURIComponent(aluno.id));
        lista.textContent = '';
        const aulas = (r.aulas || []).map(a => ({ ...a, aluno: aluno.id, nome: aluno.name }));
        for (const a of aulas) lista.appendChild(itemAula(a, { aoMudar: () => { esquecer('aulas:' + aluno.id); desenhar(); avisarMudou(); } }));
        vazio.textContent = r.tabela === false ? 'Falta rodar a migração das aulas no Supabase.' : aulas.length ? '' : 'Nenhuma aula lançada ainda. Use "Lançar aula" acima.';
        vazio.classList.toggle('hidden', !vazio.textContent);
      } catch (e) { if (e.message !== 'unauthorized') vazio.textContent = 'Não consegui carregar as aulas.'; }
    };
    desenhar();
    return el('div', { class: 'cartao' },
      el('h2', { text: 'Aulas com o professor' }),
      el('p', { class: 'vazio', text: 'O aluno vê estas aulas, as notas e o "o que melhorar" na conta dele.' }),
      vazio, lista);
  }

  // ── Tela #aulas: todas as aulas, por mês e por aluno ───────────────────
  const filtro = { mes: null, aluno: '' };
  async function telaAulas() {
    const S = 'secao-aulas';
    if (!$(S).childElementCount) carregando(S);
    if (!filtro.mes) filtro.mes = hojeISO().slice(0, 7);
    let alunos, r;
    try {
      [alunos, r] = await Promise.all([
        carregar('alunos', '/api/admin/students'),
        api(`/api/admin/aulas?mes=${filtro.mes}${filtro.aluno ? `&aluno=${encodeURIComponent(filtro.aluno)}` : ''}`),
      ]);
    } catch (e) { return mostrarErro(S, e, telaAulas); }
    if (!aindaEm('aulas')) return;
    const todos = (alunos.students || []).map(a => ({ id: a.id, name: a.name, email: a.email }));
    const aulas = r.aulas || [];
    const [ano, mes] = filtro.mes.split('-').map(Number);
    const mudarMes = delta => { const d = new Date(Date.UTC(ano, mes - 1 + delta, 1)); filtro.mes = d.toISOString().slice(0, 7); telaAulas(); };

    const espacoForm = el('div');
    const abrirForm = async () => {
      const form = await formAula({ alunos: todos, alunoFixo: filtro.aluno || null, aoSalvar: () => telaAulas(), aoCancelar: () => { espacoForm.textContent = ''; } });
      espacoForm.textContent = '';
      espacoForm.appendChild(form);
      form.scrollIntoView && form.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    const escolheAluno = el('select', { id: 'aulas-filtro-aluno', 'aria-label': 'Filtrar por aluno', onchange: ev => { filtro.aluno = ev.target.value; telaAulas(); } },
      el('option', { value: '', text: 'Todos os alunos' }),
      todos.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR')).map(a => el('option', { value: a.id, selected: a.id === filtro.aluno, text: a.name || a.email })));

    // Das mais novas para as mais antigas (o servidor já ordena).
    const lista = el('ul', { class: 'itens' });
    for (const a of aulas) lista.appendChild(itemAula(a, { comNome: !filtro.aluno, alunos: todos, aoMudar: () => telaAulas() }));

    montar(S,
      r.tabela === false ? el('p', { class: 'aviso', text: 'Para lançar aulas, falta rodar a migração 202612070001_aulas_ao_vivo.sql no Supabase.' }) : null,
      el('div', { class: 'cal__topo' },
        el('button', { type: 'button', class: 'botao-icone', 'aria-label': 'Mês anterior', onclick: () => mudarMes(-1) }, icone('voltar')),
        el('h2', { class: 'cal__mes', text: `${NOMES_MES[mes - 1].charAt(0).toUpperCase()}${NOMES_MES[mes - 1].slice(1)} de ${ano}` }),
        el('button', { type: 'button', class: 'botao-icone', 'aria-label': 'Próximo mês', onclick: () => mudarMes(1) }, icone('seta'))),
      el('div', { class: 'linha-campos' }, el('div', { class: 'campo' }, el('label', { for: 'aulas-filtro-aluno', text: 'Aluno' }), escolheAluno)),
      el('button', { type: 'button', class: 'botao botao--principal', style: 'align-self:flex-start', onclick: abrirForm }, icone('mais', 16), 'Lançar aula'),
      espacoForm,
      calendario && !filtro.aluno ? calendario.cartaoResumo(filtro.mes) : null,
      el('div', { class: 'cartao' },
        el('h2', { text: `${aulas.length} aula${aulas.length === 1 ? ' lançada' : 's lançadas'} em ${NOMES_MES[mes - 1]}` }),
        aulas.length ? lista : el('p', { class: 'vazio', text: 'Nenhuma aula lançada neste mês.' })));
  }

  return {
    titulos: { aulas: 'Aulas' },
    telas: { aulas: telaAulas },
    painelLancar, cartaoAulas,
  };
};
