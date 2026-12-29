// Aulas ao vivo no admin (07/dez/2026): o Luis lança a aula que deu.
//
// Dia, hora, aluno, o curso e a aula do curso; 5 notas de 1 a 5 estrelas
// (Speaking, Listening, Vocabulário, Pronúncia, Estrutura das frases), "teve
// dificuldade em" e "o que melhorar". Ao salvar, o servidor marca a aula como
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
  const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  // ── Os cursos e as aulas de cada um (a lista vem do servidor) ───────────
  const cursos = () => carregar('cursos-de-aula', '/api/admin/aulas/cursos').then(r => r.cursos || []);
  const rotuloLicao = l => `Aula ${l.n} · ${l.titulo}`;
  // As aulas lançadas até 27/dez/2026 eram lições da Trilha Diária.
  const rotuloDaAula = a => `${a.cursoNome || 'Trilha'} · ${a.curso ? 'Aula' : 'Lição'} ${a.licao}${a.titulo ? ` · ${a.titulo}` : ''}`;
  const media = notas => {
    const v = Object.values(notas || {}).map(Number).filter(n => n >= 1 && n <= 5);
    return v.length ? (v.reduce((s, n) => s + n, 0) / v.length) : null;
  };
  const estrelasTexto = n => '★'.repeat(n) + '☆'.repeat(5 - n);

  // ── O formulário de lançar (ou corrigir) uma aula ──────────────────────
  // alunos: [{id, name}] para escolher; alunoFixo: id já escolhido (ficha).
  async function formAula({ alunos, alunoFixo, aula, aoSalvar, aoCancelar }) {
    const lista = await cursos().catch(() => []);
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

    // O curso e a aula. O curso já vem o da última aula do aluno, com um botão
    // para a aula seguinte; a aula quem escolhe é sempre o professor.
    const campoCurso = el('select', { id: id('curso') });
    const campoAula = el('select', { id: id('licao') });
    const sugestao = el('div', { class: 'voz__aviso' });
    const cursoDe = v => lista.find(c => c.id === v) || null;
    campoCurso.append(el('option', { value: '', text: lista.length ? 'Escolha o curso' : 'Não consegui carregar os cursos' }), ...lista.map(c => el('option', { value: c.id, text: c.nome })));
    function escolher(curso, aula) {
      const c = cursoDe(curso);
      campoCurso.value = c ? c.id : '';
      campoAula.replaceChildren(el('option', { value: '', text: c ? 'Escolha a aula' : 'Escolha o curso primeiro' }), ...(c ? c.aulas : []).map(l => el('option', { value: l.id, text: rotuloLicao(l) })));
      campoAula.value = aula || '';
      campoAula.disabled = !c;
    }
    campoCurso.addEventListener('change', () => { automatico = false; sugestao.textContent = ''; escolher(campoCurso.value); });
    escolher(ed ? ed.curso : '', ed ? ed.aula : '');

    // A última aula lançada do aluno (a lista vem da mais nova para a mais antiga).
    let pedido = 0, automatico = true;   // automatico: o curso na tela não foi escolha do professor
    async function pelaUltima(aluno) {
      const meu = ++pedido;
      sugestao.textContent = '';
      const r = aluno ? await carregar('aulas:' + aluno, '/api/admin/aulas?aluno=' + encodeURIComponent(aluno)).catch(() => null) : null;
      if (meu !== pedido) return;
      const ultima = ((r && r.aulas) || []).find(a => a.curso);
      if (!ultima || campoAula.value || !automatico) return;
      escolher(ultima.curso);
      const prox = cursoDe(ultima.curso) && cursoDe(ultima.curso).aulas.find(l => l.n === ultima.licao + 1);
      if (prox) sugestao.appendChild(el('button', { type: 'button', class: 'botao botao--pequeno', text: `A próxima: ${rotuloLicao(prox)}`, onclick: () => { escolher(ultima.curso, prox.id); sugestao.textContent = ''; } }));
    }
    if (!ed && campoAluno) campoAluno.addEventListener('change', () => { if (automatico && !campoAula.value) escolher(''); pelaUltima(campoAluno.value); });
    if (!ed && alunoFixo) pelaUltima(alunoFixo);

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
    const melhorar = el('textarea', { id: id('mel'), rows: '3', maxlength: '1000', placeholder: 'Ex.: treinar o listening da aula 12 duas vezes na semana' });
    if (ed) { dificuldades.value = ed.dificuldades || ''; melhorar.value = ed.melhorar || ''; }

    // Por voz: o que o professor falou preenche os campos; ele confere e lança.
    const avisoVoz = el('div', { class: 'voz__aviso' });
    async function preencher(d) {
      const falta = [];
      avisoVoz.textContent = '';
      if (campoAluno) {
        const achados = (d.alunos || []).filter(a => (alunos || []).some(b => b.id === a.id));
        campoAluno.value = achados.length === 1 ? achados[0].id : '';
        if (achados.length > 1) {
          avisoVoz.appendChild(el('div', { class: 'painel__acoes' }, el('span', { text: `Qual ${d.nomeFalado}?` }),
            achados.map(a => el('button', { type: 'button', class: 'botao botao--pequeno', text: a.nome, onclick: ev => { campoAluno.value = a.id; campoAluno.dispatchEvent(new Event('change')); ev.target.parentNode.remove(); } }))));
        }
        if (!campoAluno.value) falta.push('o aluno');
      }
      if (d.data) campoData.value = d.data;
      if (d.hora) campoHora.value = d.hora; else falta.push('a hora');
      // Sem o curso na fala, vale o da última aula do aluno; sem nenhum, a tela pergunta.
      automatico = !d.curso;
      escolher(d.curso || '');
      if (!d.curso) await pelaUltima(alunoFixo || (campoAluno && campoAluno.value));
      else { pedido++; sugestao.textContent = ''; }
      const curso = cursoDe(campoCurso.value);
      const palavras = String(d.tema || '').toLowerCase().split(/[^a-z0-9]+/).filter(p => p.length > 2);
      const doTema = !palavras.length ? [] : (curso ? [curso] : lista).flatMap(c => c.aulas.map(l => ({ c, l }))).filter(({ l }) => palavras.every(p => l.titulo.toLowerCase().includes(p)));
      const peloNumero = curso && curso.aulas.find(l => l.n === d.licao);
      if (peloNumero) escolher(curso.id, peloNumero.id);
      else if (doTema.length === 1) escolher(doTema[0].c.id, doTema[0].l.id);
      if (campoAula.value) sugestao.textContent = '';
      else if (doTema.length) {
        sugestao.replaceChildren(el('div', { class: 'painel__acoes' }, el('span', { text: 'Qual destas?' }),
          doTema.slice(0, 5).map(({ c, l }) => el('button', { type: 'button', class: 'botao botao--pequeno', text: `${c.nome} · ${rotuloLicao(l)}`, onclick: () => { escolher(c.id, l.id); sugestao.textContent = ''; } }))));
      }
      if (!campoCurso.value) falta.push('o curso');
      if (!campoAula.value) falta.push(d.licao ? `a aula (você falou a ${d.licao})` : d.tema ? `a aula (você falou de “${d.tema}”)` : 'a aula');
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
      // Corrigir uma aula antiga (da trilha) sem escolher curso mantém a lição dela.
      const antiga = ed && !ed.curso && !campoCurso.value;
      if (!campoAula.value && !antiga) { toast(campoCurso.value ? 'Escolha a aula.' : 'Escolha o curso.', 'erro'); (campoCurso.value ? campoAula : campoCurso).focus(); return; }
      const corpo = {
        aluno, data: campoData.value, hora: campoHora.value.slice(0, 5),
        ...(antiga ? { lang: ed.lang, licao: ed.licao, titulo: ed.titulo } : { aula: campoAula.value }),
        notas: Object.fromEntries(Object.entries(notas).filter(([, v]) => v >= 1 && v <= 5)),
        dificuldades: dificuldades.value.trim(), melhorar: melhorar.value.trim(),
      };
      if (ed) corpo.id = ed.id;
      salvar.disabled = true;
      try {
        const r = await postar(ed ? '/api/admin/aulas/editar' : '/api/admin/aulas', corpo);
        esquecer('aulas', 'aulas:' + aluno, 'aluno:' + aluno);
        const nome = alunoFixo ? '' : ((alunos || []).find(a => a.id === aluno) || {}).name;
        if ((r.avisos || []).includes('progresso')) toast('Aula salva, mas não foi marcada como feita no progresso do aluno. Tente de novo mais tarde em "Corrigir".', 'erro');
        else if (ed) toast('Aula corrigida.');
        else toast(`Aula lançada. ${rotuloDaAula(r.aula)} já aparece como feita${nome ? ` para ${primeiroNome(nome)}` : ' para o aluno'}.`);
        if (aoSalvar) aoSalvar(r.aula);
      } catch (e) {
        if (e.message === 'unauthorized') return;
        const msg = { aluno_nao_encontrado: 'Aluno não encontrado.', data_invalida: 'Dia inválido.', hora_invalida: 'Hora inválida.', licao_invalida: 'Aula inválida.', indisponivel: 'Falta rodar a migração das aulas no Supabase.' }[e.message];
        toast(msg || 'Não consegui salvar a aula.', 'erro');
      } finally { salvar.disabled = false; }
    } },
      el('strong', { text: ed ? 'Corrigir aula' : 'Lançar aula' }),
      voz && !ed ? voz.caixa({ aoPreencher: preencher }) : null, avisoVoz,
      campoAluno ? el('div', { class: 'campo' }, el('label', { for: id('aluno'), text: 'Aluno' }), campoAluno) : null,
      el('div', { class: 'linha-campos' },
        el('div', { class: 'campo' }, el('label', { for: id('data'), text: 'Dia' }), campoData),
        el('div', { class: 'campo' }, el('label', { for: id('hora'), text: 'Hora' }), campoHora)),
      el('div', { class: 'campo' }, el('label', { for: id('curso'), text: 'Curso' }), campoCurso),
      el('div', { class: 'campo' }, el('label', { for: id('licao'), text: 'Aula' }), campoAula, sugestao,
        ed && !ed.curso ? el('p', { class: 'nota-meta', text: `Hoje está: ${rotuloDaAula(ed)}. Escolha o curso e a aula se quiser trocar.` }) : null),
      el('div', { class: 'campo' }, el('span', { class: 'campo__rotulo', text: 'Como ele foi (toque de novo para tirar a nota)' }), linhasNotas),
      el('div', { class: 'campo' }, el('label', { for: id('dif'), text: 'Teve dificuldade em' }), dificuldades),
      el('div', { class: 'campo' }, el('label', { for: id('mel'), text: 'O que melhorar' }), melhorar),
      ed ? el('p', { class: 'nota-meta', text: 'Se você trocar a aula, a nova também fica marcada como feita.' }) : null,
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
          if (!window.confirm(`Apagar a aula de ${dataCurta(a.data)} (${rotuloDaAula(a)})? Ela continua marcada como feita para o aluno.`)) return;
          try { await postar('/api/admin/aulas/apagar', { id: a.id }); esquecer('aulas', 'aulas:' + a.aluno); toast('Aula apagada.'); aoMudar(); }
          catch (e) { if (e.message !== 'unauthorized') toast('Não consegui apagar.', 'erro'); }
        } })));
    li.appendChild(corpo);
    return li;
  }

  // ── Na ficha do aluno ───────────────────────────────────────────────────
  // O botão da grade de ações abre este painel.
  function painelLancar(aluno, aoSalvar) {
    const caixa = el('div', null, el('p', { class: 'carregando', text: 'Carregando os cursos…' }));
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
  // verTodos: por padrão a escolha do aluno mostra só os particulares (29/dez,
  // pedido do Luis: o site tem muitos cadastros e ele procurava o aluno no meio deles).
  const filtro = { mes: null, aluno: '', verTodos: false };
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
    const cadastros = (alunos.students || []).map(a => ({ id: a.id, name: a.name, email: a.email, particular: !!a.particular }));
    const particulares = cadastros.filter(a => a.particular);
    // Sem nenhum particular marcado, mostra todos (para não deixar a lista vazia).
    const soParticulares = !filtro.verTodos && particulares.length > 0;
    const escolhido = filtro.aluno && cadastros.find(a => a.id === filtro.aluno);
    const todos = soParticulares ? particulares.concat(escolhido && !escolhido.particular ? [escolhido] : []) : cadastros;
    const aulas = r.aulas || [];
    const [ano, mes] = filtro.mes.split('-').map(Number);
    const mudarMes = delta => { const d = new Date(Date.UTC(ano, mes - 1 + delta, 1)); filtro.mes = d.toISOString().slice(0, 7); telaAulas(); };

    const espacoForm = el('div');
    const abrirForm = async () => {
      const form = await formAula({ alunos: todos, alunoFixo: filtro.aluno || null, aoSalvar: aula => { if (aula && /^\d{4}-\d{2}/.test(aula.data || '')) filtro.mes = aula.data.slice(0, 7); telaAulas(); }, aoCancelar: () => { espacoForm.textContent = ''; } });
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
      particulares.length ? el('label', { class: 'nota-meta', style: 'display:flex;gap:6px;align-items:center' },
        el('input', { type: 'checkbox', id: 'aulas-ver-todos', checked: filtro.verTodos, onchange: ev => { filtro.verTodos = ev.target.checked; telaAulas(); } }),
        `Mostrar todos os cadastros do site (agora: ${soParticulares ? `${particulares.length} particulares` : `${cadastros.length} cadastros`})`) : null,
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
