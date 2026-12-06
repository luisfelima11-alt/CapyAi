// ══════════════════════════════════════════════════════════════════════════
// Vendas no admin (03/dez/2026): leads, ficha do lead, funil e agenda.
//
// Telas: #leads · #lead/<id> · #funil · #agenda. Também manda um bloco para a
// tela Hoje (tarefas vencidas, reuniões de hoje e amanhã, leads esquecidos).
//
// Igual ao admin-plano.js: carrega ANTES do admin-v2.js e só define
// window.CapyAdminVendas; o admin-v2.js chama com as ferramentas dele e registra
// as telas. CSP estrita, nenhum HTML montado de texto, texto só por textContent.
// Dados em /api/admin/crm (tabelas crm_*). As regras de negócio (follow-ups D+2,
// D+5 e D+10, motivo de perda obrigatório, reunião → etapa "marcado") moram no servidor.
// ══════════════════════════════════════════════════════════════════════════
window.CapyAdminVendas = function (A) {
  'use strict';
  const { el, icone, api, postar, toast, montar, carregando, mostrarErro, aindaEm, bloco, carregar, esquecer, copiar, hojeISO, FUSO,
    reais, dataCurta, quandoFoi, iniciais, primeiroNome, semAcento } = A;
  const $ = id => document.getElementById(id);

  const ETAPAS = [
    ['novo', 'Novo', 'tom-novo'],
    ['conversa', 'Em conversa', 'tom-atencao'],
    ['marcado', 'Aula ou reunião marcada', 'tom-novo'],
    ['proposta', 'Proposta', 'tom-atencao'],
    ['ganho', 'Ganho', 'tom-ok'],
    ['perdido', 'Perdido', 'tom-erro'],
  ];
  const ETAPA = Object.fromEntries(ETAPAS.map(([v, nome, tom]) => [v, { nome, tom }]));
  const ABERTAS = ['novo', 'conversa', 'marcado', 'proposta'];
  const ORIGENS = { site: 'Site', whatsapp: 'WhatsApp', indicacao: 'Indicação', instagram: 'Instagram', facebook: 'Grupo do Facebook', manual: 'Manual' };
  const TIPOS_REUNIAO = { experimental: 'Aula experimental', reuniao: 'Reunião', ligacao: 'Ligação' };
  const TIPOS_ATIVIDADE = { whatsapp: 'WhatsApp', ligacao: 'Ligação', email: 'E-mail', reuniao: 'Reunião', nota: 'Nota', etapa: 'Etapa', formulario: 'Formulário', sistema: 'Sistema' };
  const DIAS_ESQUECIDO = 3;
  const VALOR_PADRAO = 400;   // 2 aulas por semana, o plano que o Luis quer vender
  // Tabela de preços aprovada em 02/dez (valores por pessoa, por mês). O valor
  // continua editável no "Fechou!": desconto, empresa, combinado diferente.
  const PLANOS_AULA = [
    ['ind1', 'Individual · 1 aula por semana', 280],
    ['ind2', 'Individual · 2 aulas por semana', 400],
    ['ind3', 'Individual · 3 aulas por semana', 600],
    ['dupla1', 'Dupla · 1 aula por semana (por pessoa)', 200],
    ['dupla2', 'Dupla · 2 aulas por semana (por pessoa)', 300],
    ['trio2', 'Trio · 2 aulas por semana (por pessoa)', 250],
    ['grupo2', 'Grupo de 4 · 2 aulas por semana (por pessoa)', 220],
    ['empresa', 'Empresa · valor combinado', 0],
    ['outro', 'Outro · valor combinado', 0],
  ];

  // ── Dados ────────────────────────────────────────────────────────────────
  let estado = null;
  async function dados(forcar) {
    if (forcar) esquecer('crm');
    estado = await carregar('crm', '/api/admin/crm');
    for (const k of ['contatos', 'reunioes', 'tarefas']) if (!Array.isArray(estado[k])) estado[k] = [];
    return estado;
  }
  const contatoPorId = id => (estado && estado.contatos.find(c => c.id === id)) || null;

  function avisoMigracao() {
    if (!estado || estado.tabelas) return null;
    return el('p', { class: 'aviso' }, 'As vendas ainda não estão ligadas ao banco. Falta rodar a migração ',
      el('code', { text: '202612030001_crm_vendas.sql' }), ' no Supabase; até lá, nada aqui é salvo.');
  }
  function erroAoSalvar(e) {
    if (e && e.message === 'unauthorized') return;
    if (e && e.message === 'motivo_obrigatorio') { toast('Diga o motivo da perda.', 'erro'); return; }
    toast(estado && !estado.tabelas ? 'Ainda não dá para salvar: falta rodar a migração das vendas no Supabase.' : 'Não consegui salvar. Tente de novo.', 'erro');
  }

  // ── Datas e contato ──────────────────────────────────────────────────────
  const somaDias = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const diaDe = iso => new Date(iso).toLocaleDateString('en-CA', { timeZone: FUSO });
  const horaDe = iso => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: FUSO });
  const diaLongo = iso => {
    const t = new Date(iso + 'T12:00:00Z').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  const diasDesde = iso => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : null);
  // Dias sem contato: do último contato registrado, ou da criação.
  const parado = c => diasDesde(c.ultimo_contato || c.criado_em);
  const esquecido = c => ABERTAS.includes(c.etapa) && (parado(c) || 0) > DIAS_ESQUECIDO;

  function numeroWhats(c) {
    const n = String((c && c.whatsapp) || '').replace(/\D/g, '');
    if (n.length < 10) return '';
    return n.length <= 11 ? '55' + n : n;
  }
  function linkWhats(c, texto) {
    const n = numeroWhats(c);
    return `https://wa.me/${n}?text=${encodeURIComponent(texto || '')}`;
  }
  // Modelos de mensagem com o primeiro nome. O método do Luis: perguntar antes de oferecer.
  function modelos(c) {
    const nome = primeiroNome(c.nome) || '';
    return [
      ['Primeiro contato', `Oi, ${nome}! Aqui é o Luis, professor de inglês. Me conta: o que você quer conseguir fazer com o inglês?`],
      ['Follow-up', `Oi, ${nome}! Passando para saber se você pensou no que conversamos sobre as aulas. Ficou alguma dúvida?`],
      ['Confirmar a aula experimental', `Oi, ${nome}! Confirmando nossa aula experimental. Vou montar a aula em cima do que você me contou. Combinado?`],
      ['Proposta', `Oi, ${nome}! Como combinamos: 2 aulas por semana, curso montado para você, a partir de R$ 400 por mês. Quer começar já na semana que vem?`],
    ];
  }

  function seloEtapa(etapa) {
    const e = ETAPA[etapa] || ETAPA.novo;
    return el('span', { class: `selo ${e.tom}`, text: e.nome });
  }
  function subDoLead(c) {
    const partes = [ETAPA[c.etapa] ? ETAPA[c.etapa].nome : c.etapa, ORIGENS[c.origem] || ''];
    if (c.tipo === 'empresa' && c.empresa) partes.unshift(c.empresa);
    const d = parado(c);
    if (ABERTAS.includes(c.etapa) && d != null) partes.push(d === 0 ? 'falou hoje' : `parado há ${d} dia${d === 1 ? '' : 's'}`);
    return partes.filter(Boolean).join(' · ');
  }

  function botaoWhats(c, texto, rotulo) {
    if (!numeroWhats(c)) return null;
    return el('a', { class: 'botao botao--pequeno botao--whats', href: linkWhats(c, texto), target: '_blank', rel: 'noopener', 'aria-label': `${rotulo || 'WhatsApp'}: ${c.nome}` },
      icone('chat', 16), rotulo || 'WhatsApp');
  }

  function kpi(numeroTexto, rotulo, nota) {
    return el('div', { class: 'kpi' },
      el('span', { class: 'kpi__numero', text: numeroTexto }),
      el('span', { class: 'kpi__rotulo', text: rotulo }),
      nota ? el('span', { class: 'kpi__nota', text: nota }) : null);
  }

  // Mudar de etapa, pedindo o motivo quando é perda. "Ganho" não muda direto:
  // abre o "Fechou!" na ficha, que registra o plano, a receita e o acesso.
  async function mudarEtapa(c, etapa) {
    if (c.etapa === etapa) return false;
    if (etapa === 'ganho') {
      ficha.fechando = c.id;
      if (location.hash !== `#lead/${c.id}`) { location.hash = `#lead/${c.id}`; return false; }
      return true;
    }
    let motivo = '';
    if (etapa === 'perdido') {
      motivo = (window.prompt(`Por que ${c.nome} não fechou? (preço, horário, sumiu, escolheu outro…)`) || '').trim();
      if (!motivo) { toast('Sem o motivo, o lead continua onde estava.'); return false; }
    }
    try {
      const r = await postar('/api/admin/crm/etapa', { id: c.id, etapa, motivo });
      Object.assign(c, r.contato || { etapa });
      esquecer('crm');
      toast(`Movido para ${ETAPA[etapa].nome}.`);
      return true;
    } catch (e) { erroAoSalvar(e); return false; }
  }

  // ── Formulário do lead (novo e editar) ──────────────────────────────────
  function formLead(c, aoSalvar) {
    const v = c || { tipo: 'aluno', origem: 'manual', valor: VALOR_PADRAO };
    const campo = (rotulo, no) => el('label', { class: 'campo' }, el('span', { class: 'campo__rotulo', text: rotulo }), no);
    const entrada = (nome, tipo, max, valor, extra) => { const i = el('input', { type: tipo, maxlength: String(max), name: nome, ...(extra || {}) }); i.value = valor == null ? '' : String(valor); return i; };
    const tipo = el('select', { name: 'tipo' }, el('option', { value: 'aluno', text: 'Aluno' }), el('option', { value: 'empresa', text: 'Empresa ou turma' }));
    tipo.value = v.tipo || 'aluno';
    const origem = el('select', { name: 'origem' }, Object.entries(ORIGENS).map(([k, t]) => el('option', { value: k, text: t })));
    origem.value = v.origem || 'manual';
    const nome = entrada('nome', 'text', 100, v.nome, { required: true, placeholder: 'Nome' });
    const empresa = entrada('empresa', 'text', 100, v.empresa, { placeholder: 'Se for empresa' });
    const whatsapp = entrada('whatsapp', 'tel', 30, v.whatsapp, { placeholder: '(67) 99999-9999' });
    const email = entrada('email', 'email', 120, v.email);
    const cidade = entrada('cidade', 'text', 80, v.cidade);
    const indicado = entrada('indicado_por', 'text', 100, v.indicado_por, { placeholder: 'Quem indicou (se veio por indicação)' });
    const objetivo = entrada('objetivo', 'text', 300, v.objetivo, { placeholder: 'Viajar, trabalho, entrevista…' });
    const interesses = entrada('interesses', 'text', 300, v.interesses, { placeholder: 'Profissão, séries, música, esportes…' });
    const valor = entrada('valor', 'number', 9, v.valor, { min: '0', step: '10' });
    const notas = el('textarea', { name: 'notas', rows: '3', maxlength: '2000' }); notas.value = v.notas || '';
    const conversa = el('input', { type: 'checkbox', name: 'conversa' });
    const enviar = el('button', { type: 'submit', class: 'botao botao--principal' }, c ? 'Salvar' : 'Criar lead');
    return el('form', { class: 'cartao form-lead', onsubmit: async ev => {
      ev.preventDefault();
      if (!nome.value.trim()) { toast('Escreva o nome.', 'erro'); return; }
      enviar.disabled = true;
      const corpo = {
        id: c ? c.id : undefined, tipo: tipo.value, nome: nome.value.trim(), empresa: empresa.value.trim(), whatsapp: whatsapp.value.trim(),
        email: email.value.trim(), cidade: cidade.value.trim(), origem: origem.value, indicado_por: indicado.value.trim(),
        objetivo: objetivo.value.trim(), interesses: interesses.value.trim(), valor: Number(valor.value) || 0, notas: notas.value.trim(),
        etapa: !c && conversa.checked ? 'conversa' : undefined,
      };
      try {
        const r = await postar('/api/admin/crm/contato', corpo);
        esquecer('crm');
        toast(c ? 'Lead salvo.' : 'Lead criado.');
        aoSalvar(r.contato);
      } catch (e) { erroAoSalvar(e); enviar.disabled = false; }
    } },
      el('div', { class: 'linha-campos' }, campo('Nome', nome), campo('Tipo', tipo)),
      el('div', { class: 'linha-campos' }, campo('WhatsApp', whatsapp), campo('Origem', origem)),
      el('div', { class: 'linha-campos' }, campo('Empresa', empresa), campo('Valor por mês (R$)', valor)),
      el('div', { class: 'linha-campos' }, campo('Objetivo', objetivo), campo('Interesses', interesses)),
      el('div', { class: 'linha-campos' }, campo('Indicado por', indicado), campo('Cidade', cidade)),
      campo('E-mail', email),
      campo('Notas', notas),
      c ? null : el('label', { class: 'caixa-linha' }, conversa, el('span', { text: 'Já estou conversando com essa pessoa (cria os follow-ups de 2, 5 e 10 dias)' })),
      el('div', { class: 'painel__acoes' }, enviar));
  }

  // ══ LEADS ══════════════════════════════════════════════════════════════
  const filtro = { busca: '', tipo: 'todos', etapa: 'abertos', esquecidos: false, novo: false };

  async function telaLeads() {
    const S = 'secao-leads';
    if (!$(S).childElementCount) carregando(S);
    try { await dados(); } catch (e) { return mostrarErro(S, e, telaLeads); }
    if (!aindaEm('leads')) return;

    const hoje = hojeISO();
    const contatos = estado.contatos;
    const abertos = contatos.filter(c => ABERTAS.includes(c.etapa));
    const semana = somaDias(hoje, -6);
    const mes = hoje.slice(0, 7);
    const ganhosMes = contatos.filter(c => c.etapa === 'ganho' && c.fechado_em && diaDe(c.fechado_em).slice(0, 7) === mes);

    const importar = estado.tabelas && estado.legadoPendente > 0 ? el('div', { class: 'aviso aviso--acao' },
      el('span', { text: `${estado.legadoPendente} lead${estado.legadoPendente === 1 ? '' : 's'} do CRM antigo ainda não ${estado.legadoPendente === 1 ? 'veio' : 'vieram'} para cá.` }),
      el('button', { type: 'button', class: 'botao botao--pequeno botao--principal', onclick: async ev => {
        ev.currentTarget.disabled = true;
        try { const r = await postar('/api/admin/crm/importar'); toast(`${r.importados || 0} lead(s) importado(s).`); await dados(true); telaLeads(); }
        catch (e) { erroAoSalvar(e); }
      } }, 'Importar')) : null;

    const lista = el('ul', { class: 'lista' });
    const pintar = () => {
      const q = semAcento(filtro.busca);
      const itens = contatos.filter(c =>
        (filtro.tipo === 'todos' || c.tipo === filtro.tipo) &&
        (filtro.etapa === 'todos' || (filtro.etapa === 'abertos' ? ABERTAS.includes(c.etapa) : c.etapa === filtro.etapa)) &&
        (!filtro.esquecidos || esquecido(c)) &&
        (!q || semAcento([c.nome, c.empresa, c.whatsapp, c.email, c.objetivo, c.interesses].join(' ')).includes(q)));
      lista.textContent = '';
      if (!itens.length) { lista.appendChild(el('li', null, el('p', { class: 'vazio', text: contatos.length ? 'Nenhum lead com esses filtros.' : 'Nenhum lead ainda. Comece pelo botão "Novo lead".' }))); return; }
      for (const c of itens) {
        lista.appendChild(el('li', null, el('div', { class: 'linha' },
          el('a', { href: `#lead/${encodeURIComponent(c.id)}`, class: 'linha linha--link' },
            el('span', { class: `avatar ${(ETAPA[c.etapa] || ETAPA.novo).tom}`, 'aria-hidden': 'true', text: iniciais(c.nome) }),
            el('span', { class: 'linha__texto' },
              el('span', { class: 'linha__titulo', text: c.nome }),
              el('span', { class: 'linha__sub', text: subDoLead(c) }))),
          esquecido(c) ? el('span', { class: 'selo tom-atencao', text: 'esquecido' }) : null,
          botaoWhats(c, modelos(c)[0][1], 'Chamar'))));
      }
    };

    const busca = el('input', { type: 'search', class: 'busca', placeholder: 'Buscar por nome, empresa, WhatsApp, objetivo…', 'aria-label': 'Buscar leads' });
    busca.value = filtro.busca;
    busca.addEventListener('input', () => { filtro.busca = busca.value; pintar(); });
    const botaoFiltro = (grupo, valor, texto) => el('button', { type: 'button', class: 'filtro', 'aria-pressed': filtro[grupo] === valor ? 'true' : 'false', text: texto,
      onclick: () => { filtro[grupo] = filtro[grupo] === valor && typeof valor === 'boolean' ? !valor : valor; telaLeads(); } });

    const novo = filtro.novo ? formLead(null, c => { filtro.novo = false; if (c) location.hash = `#lead/${c.id}`; else telaLeads(); }) : null;

    montar(S,
      avisoMigracao(),
      importar,
      el('div', { class: 'kpis' },
        kpi(String(abertos.length), 'Leads abertos', `${abertos.filter(esquecido).length} esquecido(s)`),
        kpi(String(contatos.filter(c => c.criado_em && diaDe(c.criado_em) >= semana).length), 'Novos na semana', 'últimos 7 dias'),
        kpi(reais(abertos.reduce((s, c) => s + (Number(c.valor) || 0), 0)), 'Valor no funil', 'por mês, se todos fecharem'),
        kpi(String(ganhosMes.length), 'Fechados no mês', reais(ganhosMes.reduce((s, c) => s + (Number(c.valor) || 0), 0)) + ' por mês')),
      el('div', { class: 'barra-acoes' },
        busca,
        estado.tabelas ? el('a', { class: 'botao', href: '/api/admin/crm/csv', download: '' }, icone('seta', 16), 'Planilha') : null,
        el('button', { type: 'button', class: 'botao botao--principal', onclick: () => { filtro.novo = !filtro.novo; telaLeads(); } }, icone(filtro.novo ? 'fechar' : 'mais', 16), filtro.novo ? 'Fechar' : 'Novo lead')),
      novo,
      el('div', { class: 'filtros' },
        botaoFiltro('etapa', 'abertos', 'Abertos'), botaoFiltro('etapa', 'ganho', 'Ganhos'), botaoFiltro('etapa', 'perdido', 'Perdidos'), botaoFiltro('etapa', 'todos', 'Todos'),
        el('span', { class: 'filtros__sep', 'aria-hidden': 'true' }),
        botaoFiltro('tipo', 'todos', 'Alunos e empresas'), botaoFiltro('tipo', 'aluno', 'Alunos'), botaoFiltro('tipo', 'empresa', 'Empresas'),
        el('span', { class: 'filtros__sep', 'aria-hidden': 'true' }),
        el('button', { type: 'button', class: 'filtro', 'aria-pressed': filtro.esquecidos ? 'true' : 'false', text: `Parados há +${DIAS_ESQUECIDO} dias`,
          onclick: () => { filtro.esquecidos = !filtro.esquecidos; telaLeads(); } })),
      lista);
    pintar();
  }

  // ══ FICHA DO LEAD ══════════════════════════════════════════════════════
  const ficha = { editando: false };

  async function telaLead(id) {
    const S = 'secao-lead';
    carregando(S);
    let f;
    try { f = await api(`/api/admin/crm/contato?id=${encodeURIComponent(id || '')}`); }
    catch (e) {
      if (e && (e.status === 404 || e.status === 400)) { montar(S, el('p', { class: 'vazio', text: 'Lead não encontrado.' }), el('a', { href: '#leads', text: 'Voltar aos leads' })); return; }
      return mostrarErro(S, e, () => telaLead(id));
    }
    if (!aindaEm('lead')) return;
    const c = f.contato;
    const titulo = $('topo-titulo');
    if (titulo) titulo.textContent = c.nome;
    const recarregar = () => telaLead(id);

    // Cabeçalho: quem é, valor e os botões de contato.
    const numero = numeroWhats(c);
    const cabecalho = el('div', { class: 'cartao ficha__topo' },
      el('div', { class: 'linha' },
        el('span', { class: `avatar avatar--grande ${(ETAPA[c.etapa] || ETAPA.novo).tom}`, 'aria-hidden': 'true', text: iniciais(c.nome) }),
        el('span', { class: 'linha__texto' },
          el('span', { class: 'ficha__nome', text: c.nome }),
          el('span', { class: 'linha__sub', text: [c.tipo === 'empresa' ? `Empresa${c.empresa ? `: ${c.empresa}` : ''}` : 'Aluno', ORIGENS[c.origem], c.indicado_por ? `indicado por ${c.indicado_por}` : '', c.cidade].filter(Boolean).join(' · ') })),
        el('span', { class: 'ficha__valor', text: `${reais(c.valor)}/mês` })),
      el('div', { class: 'painel__acoes' },
        ABERTAS.includes(c.etapa) && ficha.fechando !== c.id ? el('button', { type: 'button', class: 'botao botao--principal', onclick: () => { ficha.fechando = c.id; recarregar(); } }, icone('carteira', 16), 'Fechou!') : null,
        numero ? el('a', { class: 'botao botao--whats', href: linkWhats(c, ''), target: '_blank', rel: 'noopener' }, icone('chat', 16), 'WhatsApp') : null,
        numero ? el('a', { class: 'botao', href: `tel:+${numero}` }, icone('telefone', 16), 'Ligar') : null,
        c.email ? el('a', { class: 'botao', href: `mailto:${c.email}` }, icone('enviar', 16), 'E-mail') : null,
        el('a', { class: 'botao', href: '#leads' }, icone('voltar', 16), 'Leads')),
      c.objetivo || c.interesses ? el('p', { class: 'ficha__perfil' },
        c.objetivo ? el('span', null, el('strong', { text: 'Objetivo: ' }), c.objetivo) : null,
        c.interesses ? el('span', null, el('strong', { text: 'Interesses: ' }), c.interesses) : null) : null,
      c.etapa === 'perdido' && c.motivo_perda ? el('p', { class: 'aviso', text: `Perdido: ${c.motivo_perda}` }) : null);

    // Trilha de etapas: toque para mover.
    const trilha = el('div', { class: 'trilha', role: 'group', 'aria-label': 'Etapa do lead' }, ETAPAS.map(([v, nome]) =>
      el('button', { type: 'button', class: `trilha__passo trilha__passo--${v}`, 'aria-pressed': c.etapa === v ? 'true' : 'false', text: nome,
        onclick: async () => { if (await mudarEtapa(c, v)) recarregar(); } })));

    // Tarefas do lead.
    const tarefas = f.tarefas || [];
    const novaTarefa = el('input', { type: 'text', maxlength: '200', placeholder: 'Nova tarefa', 'aria-label': 'Nova tarefa' });
    const venceTarefa = el('input', { type: 'date', 'aria-label': 'Vence em' }); venceTarefa.value = hojeISO();
    const blocoTarefas = bloco('Tarefas', null,
      tarefas.length ? el('ul', { class: 'tarefas' }, tarefas.map(t => linhaTarefaCrm(t, recarregar))) : el('p', { class: 'vazio', text: 'Nenhuma tarefa.' }),
      el('form', { class: 'linha-form', onsubmit: async ev => {
        ev.preventDefault();
        if (!novaTarefa.value.trim()) return;
        try { await postar('/api/admin/crm/tarefa', { contato_id: c.id, titulo: novaTarefa.value.trim(), vence: venceTarefa.value }); esquecer('crm'); recarregar(); }
        catch (e) { erroAoSalvar(e); }
      } }, novaTarefa, venceTarefa, el('button', { type: 'submit', class: 'botao' }, icone('mais', 16), 'Adicionar')));

    // Registrar conversa.
    const tipoAt = el('select', { 'aria-label': 'Como foi a conversa' }, ['whatsapp', 'ligacao', 'email', 'reuniao', 'nota'].map(k => el('option', { value: k, text: TIPOS_ATIVIDADE[k] })));
    const direcao = el('select', { 'aria-label': 'Quem falou' }, el('option', { value: 'saida', text: 'Eu mandei' }), el('option', { value: 'entrada', text: 'Ele(a) respondeu' }));
    const textoAt = el('textarea', { rows: '2', maxlength: '2000', placeholder: 'O que foi conversado', 'aria-label': 'O que foi conversado' });
    const blocoConversa = bloco('Registrar conversa', null,
      el('form', { class: 'form-conversa', onsubmit: async ev => {
        ev.preventDefault();
        if (!textoAt.value.trim()) { toast('Escreva o que foi conversado.', 'erro'); return; }
        try {
          await postar('/api/admin/crm/atividade', { contato_id: c.id, tipo: tipoAt.value, direcao: direcao.value, texto: textoAt.value.trim() });
          esquecer('crm');
          toast(direcao.value === 'entrada' ? 'Registrado. Os follow-ups automáticos saíram.' : 'Registrado.');
          recarregar();
        } catch (e) { erroAoSalvar(e); }
      } }, el('div', { class: 'linha-campos' }, tipoAt, direcao), textoAt, el('div', { class: 'painel__acoes' }, el('button', { type: 'submit', class: 'botao botao--principal' }, 'Registrar'))));

    // Reuniões do lead e marcar nova.
    const blocoReunioes = bloco('Aulas e reuniões', { href: '#agenda', texto: 'Agenda' },
      (f.reunioes || []).length ? el('ul', { class: 'lista' }, f.reunioes.map(r => linhaReuniao(r, c, recarregar))) : el('p', { class: 'vazio', text: 'Nada marcado ainda.' }),
      formReuniao(c, recarregar));

    // Mensagens prontas.
    const blocoModelos = bloco('Mensagens prontas', { href: '#plano-pagina/scripts', texto: 'Scripts' },
      el('ul', { class: 'lista' }, modelos(c).map(([nome, texto]) => el('li', null, el('div', { class: 'modelo' },
        el('span', { class: 'linha__titulo', text: nome }),
        el('span', { class: 'modelo__texto', text: texto }),
        el('div', { class: 'painel__acoes' },
          el('button', { type: 'button', class: 'botao botao--pequeno', onclick: async () => toast(await copiar(texto) ? 'Copiado.' : 'Não consegui copiar.') }, 'Copiar'),
          botaoWhats(c, texto, 'Enviar')))))));

    // Linha do tempo.
    const atividades = f.atividades || [];
    const blocoTempo = bloco('Linha do tempo', null,
      atividades.length ? el('ol', { class: 'tempo' }, atividades.map(a => el('li', { class: `tempo__item tempo__item--${a.direcao === 'entrada' ? 'entrada' : 'saida'}` },
        el('span', { class: 'tempo__quando', text: `${TIPOS_ATIVIDADE[a.tipo] || a.tipo} · ${quandoFoi(a.em)}${a.direcao === 'entrada' ? ' · respondeu' : ''}` }),
        el('span', { class: 'tempo__texto', text: a.texto })))) : el('p', { class: 'vazio', text: 'Sem registros ainda.' }));

    // Dados (editar) e apagar.
    const blocoDados = ficha.editando
      ? formLead(c, () => { ficha.editando = false; recarregar(); })
      : el('div', { class: 'cartao' },
        el('h2', { text: 'Dados' }),
        el('dl', { class: 'dl' },
          [['WhatsApp', c.whatsapp], ['E-mail', c.email], ['Cidade', c.cidade], ['Empresa', c.empresa], ['Notas', c.notas], ['Criado', dataCurta(c.criado_em)], ['Último contato', c.ultimo_contato ? quandoFoi(c.ultimo_contato) : 'nenhum registrado']]
            .filter(([, v]) => v).map(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])),
        el('div', { class: 'painel__acoes' },
          el('button', { type: 'button', class: 'botao', onclick: () => { ficha.editando = true; recarregar(); } }, icone('lapis', 16), 'Editar'),
          el('button', { type: 'button', class: 'botao botao--perigo', onclick: async () => {
            if (!window.confirm(`Apagar ${c.nome} e todo o histórico? Não dá para desfazer.`)) return;
            try { await postar('/api/admin/crm/contato/apagar', { id: c.id }); esquecer('crm'); toast('Lead apagado.'); location.hash = '#leads'; }
            catch (e) { erroAoSalvar(e); }
          } }, 'Apagar lead')));

    const fechou = ficha.resultado && ficha.resultado.id === c.id ? cartaoFechou(c, ficha.resultado) : null;
    const fechando = ficha.fechando === c.id && ABERTAS.includes(c.etapa) ? formFechou(c, recarregar) : null;

    montar(S,
      cabecalho,
      fechou,
      trilha,
      fechando,
      el('div', { class: 'duas-colunas' },
        el('div', { class: 'coluna' }, blocoConversa, blocoReunioes, blocoTarefas),
        el('div', { class: 'coluna' }, blocoModelos, blocoTempo, blocoDados)));
  }

  // ── "Fechou!" ──────────────────────────────────────────────────────────
  // O lead vira aluno: plano e valor, dia do pagamento, 1ª aula, receita do mês
  // e o acesso ao site (Super/Pro) pelo e-mail dele. Quem faz tudo é o servidor
  // (/api/admin/crm/fechou); aqui é só o formulário e o resumo depois.
  function formFechou(c, recarregar) {
    const campo = (rotulo, no, id) => el('label', { class: 'campo', for: id }, el('span', { class: 'campo__rotulo', text: rotulo }), no);
    const planoInicial = c.tipo === 'empresa' ? 'empresa' : 'ind2';
    const plano = el('select', { id: 'fechou-plano' }, PLANOS_AULA.map(([v, nome, preco]) => el('option', { value: v, text: preco ? `${nome} · ${reais(preco)}` : nome })));
    plano.value = planoInicial;
    const valor = el('input', { id: 'fechou-valor', type: 'number', min: '1', step: '0.01', inputmode: 'decimal' });
    const precoDe = v => (PLANOS_AULA.find(p => p[0] === v) || [])[2] || 0;
    valor.value = String(precoDe(planoInicial) || Number(c.valor) || VALOR_PADRAO);
    plano.addEventListener('change', () => { const p = precoDe(plano.value); if (p) valor.value = String(p); else valor.focus(); });
    const dia = el('input', { id: 'fechou-dia', type: 'number', min: '1', max: '28', step: '1' }); dia.value = '5';
    const aulaDia = el('input', { id: 'fechou-aula-dia', type: 'date', 'aria-label': 'Dia da 1ª aula' });
    const aulaHora = el('input', { id: 'fechou-aula-hora', type: 'time', step: '900', 'aria-label': 'Hora da 1ª aula' }); aulaHora.value = '19:00';
    const receita = el('input', { id: 'fechou-receita', type: 'checkbox' }); receita.checked = true;
    const acesso = el('select', { id: 'fechou-acesso' },
      el('option', { value: 'super', text: 'Dar o Super (ligação com a Yara e tudo do site)' }),
      el('option', { value: 'pro', text: 'Dar o Pro' }),
      el('option', { value: 'nenhum', text: 'Sem acesso ao site' }));
    const email = el('input', { id: 'fechou-email', type: 'email', maxlength: '120', autocomplete: 'off', placeholder: 'email@do-aluno.com' });
    email.value = c.email || '';
    const caixaEmail = campo('E-mail da conta no site', email, 'fechou-email');
    acesso.addEventListener('change', () => { caixaEmail.hidden = acesso.value === 'nenhum'; });
    const mes = new Date().toLocaleDateString('pt-BR', { month: 'long', timeZone: FUSO });
    const enviar = el('button', { type: 'submit', class: 'botao botao--principal' }, icone('carteira', 16), 'Fechar negócio');

    return el('form', { class: 'cartao fechou', 'aria-labelledby': 'fechou-titulo', onsubmit: async ev => {
      ev.preventDefault();
      const v = Number(valor.value);
      if (!(v > 0)) { toast('Diga o valor por mês.', 'erro'); valor.focus(); return; }
      if (acesso.value !== 'nenhum' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { toast('Para dar acesso ao site, preciso do e-mail.', 'erro'); email.focus(); return; }
      const nomePlano = (PLANOS_AULA.find(p => p[0] === plano.value) || [])[1] || 'Aulas particulares';
      const corpo = {
        id: c.id, plano: nomePlano.split(' · ').slice(0, 2).join(' · '), valor: v,
        dia_pagamento: Number(dia.value) || 5, lancar_receita: receita.checked,
        acesso: acesso.value, email: email.value.trim(),
        primeira_aula: aulaDia.value ? `${aulaDia.value}T${aulaHora.value || '19:00'}:00-03:00` : '',
      };
      enviar.disabled = true;
      try {
        const r = await postar('/api/admin/crm/fechou', corpo);
        ficha.fechando = null;
        ficha.resultado = { id: c.id, r, corpo };
        esquecer('crm', 'metas', 'alunos', 'visao', 'cortesias');
        toast(`Fechou com ${primeiroNome(c.nome)}! 🎉`);
        recarregar();
      } catch (e) {
        enviar.disabled = false;
        if (e && e.message === 'ja_fechado') { toast('Este lead já está como ganho.', 'erro'); ficha.fechando = null; recarregar(); return; }
        if (e && e.message === 'email_invalido') { toast('Confira o e-mail.', 'erro'); return; }
        erroAoSalvar(e);
      }
    } },
      el('h2', { id: 'fechou-titulo', text: `Fechou com ${primeiroNome(c.nome) || c.nome}! 🎉` }),
      el('p', { class: 'secao__sub', text: 'O lead vira aluno: fica como ganho, as tarefas pendentes saem, a cobrança do mês que vem vira tarefa e a 1ª aula entra na agenda.' }),
      el('div', { class: 'linha-campos' }, campo('Plano', plano, 'fechou-plano'), campo('Valor por mês (R$)', valor, 'fechou-valor')),
      el('div', { class: 'linha-campos' },
        campo('Pagamento todo dia', dia, 'fechou-dia'),
        el('div', { class: 'campo' }, el('span', { class: 'campo__rotulo', text: '1ª aula (opcional)' }), el('div', { class: 'linha-campos' }, aulaDia, aulaHora))),
      el('div', { class: 'linha-campos' }, campo('Acesso ao site', acesso, 'fechou-acesso'), caixaEmail),
      el('label', { class: 'fechou__marcar', for: 'fechou-receita' }, receita, `Lançar a 1ª mensalidade na receita de ${mes}`),
      el('div', { class: 'painel__acoes' },
        enviar,
        el('button', { type: 'button', class: 'botao', onclick: () => { ficha.fechando = null; recarregar(); } }, 'Cancelar')));
  }

  // Resumo depois do "Fechou!": o que foi feito e a mensagem de boas-vindas.
  function cartaoFechou(c, res) {
    const { r, corpo } = res;
    const hash = r.acesso && (String(r.acesso.loginUrl || '').match(/token_hash=([A-Za-z0-9_-]+)/) || [])[1];
    const link = hash ? `${location.origin}/entrar.html?t=${hash}` : '';
    const aula = corpo.primeira_aula ? new Date(corpo.primeira_aula) : null;
    const aulaTxt = aula ? `${aula.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: FUSO })}, às ${horaDe(corpo.primeira_aula)}` : '';
    const boasVindas = [
      `Oi, ${primeiroNome(c.nome)}! Que bom ter você nas aulas da Capy English! 🎉`,
      `Ficou combinado: ${corpo.plano}, ${reais(corpo.valor)} por mês, pagamento todo dia ${corpo.dia_pagamento} por Pix.`,
      aulaTxt ? `Nossa 1ª aula é ${aulaTxt}.` : '',
      link ? `Seu acesso ao site e à Yara, para praticar entre as aulas: ${link}` : '',
    ].filter(Boolean).join('\n');
    const feitos = [
      `Ganho com ${reais(corpo.valor)} por mês (${corpo.plano}).`,
      `Cobrança do mês que vem: tarefa para ${dataCurta(r.proximoPagamento)}.`,
      aulaTxt && !r.avisos.includes('primeira_aula') ? `1ª aula na agenda: ${aulaTxt}.` : '',
      corpo.lancar_receita && !r.avisos.includes('receita') ? 'A 1ª mensalidade entrou na receita do mês (Dinheiro).' : '',
      r.acesso ? `${r.acesso.plano === 'super' ? 'Super' : 'Pro'} liberado para ${r.acesso.email}${r.acesso.contaCriada ? ' (conta criada agora)' : ''}.` : '',
    ].filter(Boolean);
    const falhas = { primeira_aula: 'a 1ª aula não entrou na agenda (marque em "Aulas e reuniões")', cobranca: 'o lembrete de cobrança não foi criado', receita: 'a receita não foi lançada (lance à mão no Dinheiro)', acesso: 'o acesso ao site não foi liberado (use "Dar cortesia" no Dinheiro)' };
    return el('div', { class: 'cartao fechou fechou--feito', role: 'status' },
      el('h2', { text: 'Negócio fechado 🎉' }),
      el('ul', { class: 'fechou__feitos' }, feitos.map(t => el('li', { text: t }))),
      r.avisos && r.avisos.length ? el('p', { class: 'aviso', text: `Atenção: ${r.avisos.map(a => falhas[a] || a).join('; ')}.` }) : null,
      el('p', { class: 'campo__rotulo', text: 'Mensagem de boas-vindas' }),
      el('p', { class: 'modelo__texto', text: boasVindas }),
      el('div', { class: 'painel__acoes' },
        botaoWhats(c, boasVindas, 'Mandar no WhatsApp'),
        el('button', { type: 'button', class: 'botao', onclick: async () => toast(await copiar(boasVindas) ? 'Copiado.' : 'Não consegui copiar.') }, 'Copiar'),
        link ? el('button', { type: 'button', class: 'botao', onclick: async () => toast(await copiar(link) ? 'Link copiado.' : 'Não consegui copiar.') }, icone('link', 16), 'Copiar o link de acesso') : null,
        el('button', { type: 'button', class: 'botao', onclick: () => { ficha.resultado = null; telaLead(c.id); } }, 'Fechar resumo')));
  }

  function linhaTarefaCrm(t, depois) {
    const hoje = hojeISO();
    const caixa = el('input', { type: 'checkbox', class: 'tarefa__caixa', 'aria-label': `Feita: ${t.titulo}` });
    caixa.checked = Boolean(t.feita);
    caixa.addEventListener('change', async () => {
      try { await postar('/api/admin/crm/tarefa', { id: t.id, feita: caixa.checked }); t.feita = caixa.checked; esquecer('crm'); if (depois) depois(); }
      catch (e) { caixa.checked = !caixa.checked; erroAoSalvar(e); }
    });
    const c = t.contato_id ? contatoPorId(t.contato_id) : null;
    const atrasada = !t.feita && t.vence < hoje;
    return el('li', { class: 'tarefa' + (t.feita ? ' tarefa--feita' : '') },
      el('label', { class: 'tarefa__rotulo' }, caixa, el('span', { class: 'tarefa__texto' },
        el('span', { class: 'tarefa__acao', text: t.titulo }),
        el('span', { class: 'tarefa__sub' },
          el('span', { class: `tag ${atrasada ? 'tag--atrasada' : t.origem === 'followup' ? 'tag--capy' : 'tag--vendas'}`, text: atrasada ? 'atrasada' : t.origem === 'followup' ? 'follow-up' : 'tarefa' }),
          el('span', { text: t.vence === hoje ? 'hoje' : dataCurta(t.vence) }),
          c ? el('a', { href: `#lead/${c.id}`, text: c.nome }) : null))));
  }

  // ── Reuniões ─────────────────────────────────────────────────────────────
  function linkGoogleAgenda(r, c) {
    const fmt = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const fim = new Date(new Date(r.inicio).getTime() + (Number(r.duracao_min) || 60) * 60000);
    const p = new URLSearchParams({ action: 'TEMPLATE', text: `${r.titulo}${c ? ` · ${c.nome}` : ''}`, dates: `${fmt(r.inicio)}/${fmt(fim)}`, details: r.notas || '', location: r.local || '' });
    return `https://calendar.google.com/calendar/render?${p.toString()}`;
  }
  function msgConfirmar(r, c) {
    const dia = new Date(r.inicio).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: FUSO });
    return `Oi, ${primeiroNome(c && c.nome)}! Confirmando: ${TIPOS_REUNIAO[r.tipo] ? TIPOS_REUNIAO[r.tipo].toLowerCase() : 'nossa aula'} ${dia}, às ${horaDe(r.inicio)}.${r.local ? ` Link: ${r.local}` : ''} Combinado?`;
  }
  async function mudarReuniao(r, status, depois) {
    try { await postar('/api/admin/crm/reuniao', { ...r, status }); esquecer('crm'); toast(status === 'feita' ? 'Marcada como feita.' : status === 'faltou' ? 'Registrado: faltou.' : 'Cancelada.'); depois(); }
    catch (e) { erroAoSalvar(e); }
  }
  function linhaReuniao(r, c, depois, comNome) {
    const passou = new Date(r.inicio).getTime() < Date.now();
    const STATUS = { marcada: ['marcada', 'tom-novo'], feita: ['feita', 'tom-ok'], faltou: ['faltou', 'tom-erro'], cancelada: ['cancelada', 'tom-neutro'] };
    const [selo, tom] = STATUS[r.status] || STATUS.marcada;
    return el('li', null, el('div', { class: 'reuniao' + (r.status === 'cancelada' ? ' reuniao--cancelada' : '') },
      el('span', { class: 'reuniao__hora' }, el('strong', { text: horaDe(r.inicio) }), el('span', { text: dataCurta(r.inicio) })),
      el('span', { class: 'linha__texto' },
        el('span', { class: 'linha__titulo', text: r.titulo }),
        el('span', { class: 'linha__sub' }, `${TIPOS_REUNIAO[r.tipo] || r.tipo} · ${r.duracao_min} min`,
          comNome && c ? [' · ', el('a', { href: `#lead/${c.id}`, text: c.nome })] : null)),
      el('span', { class: `selo ${tom}`, text: selo }),
      el('div', { class: 'reuniao__acoes' },
        r.status === 'marcada' && !passou && c ? botaoWhats(c, msgConfirmar(r, c), 'Confirmar') : null,
        r.status === 'marcada' && !passou ? el('a', { class: 'botao botao--pequeno', href: linkGoogleAgenda(r, c), target: '_blank', rel: 'noopener' }, icone('calendario', 16), 'Google Agenda') : null,
        r.status === 'marcada' && passou ? el('button', { type: 'button', class: 'botao botao--pequeno botao--principal', onclick: () => mudarReuniao(r, 'feita', depois) }, 'Feita') : null,
        r.status === 'marcada' && passou ? el('button', { type: 'button', class: 'botao botao--pequeno', onclick: () => mudarReuniao(r, 'faltou', depois) }, 'Faltou') : null,
        r.status === 'marcada' && !passou ? el('button', { type: 'button', class: 'botao botao--pequeno', onclick: () => { if (window.confirm('Cancelar este horário?')) mudarReuniao(r, 'cancelada', depois); } }, 'Cancelar') : null)));
  }

  // Formulário de marcar. Sem `c`, escolhe o lead numa lista (tela Agenda).
  function formReuniao(c, depois) {
    const leads = c ? null : el('select', { 'aria-label': 'Lead' },
      el('option', { value: '', text: 'Escolha o lead' }),
      (estado ? estado.contatos : []).filter(x => ABERTAS.includes(x.etapa)).map(x => el('option', { value: x.id, text: x.nome })));
    const tipo = el('select', { 'aria-label': 'Tipo' }, Object.entries(TIPOS_REUNIAO).map(([k, t]) => el('option', { value: k, text: t })));
    const dia = el('input', { type: 'date', 'aria-label': 'Dia', required: true }); dia.value = somaDias(hojeISO(), 1);
    const hora = el('input', { type: 'time', 'aria-label': 'Hora', required: true, step: '900' }); hora.value = '19:00';
    const duracao = el('select', { 'aria-label': 'Duração' }, [30, 45, 60, 90].map(m => el('option', { value: String(m), text: `${m} min` }))); duracao.value = '60';
    const local = el('input', { type: 'text', maxlength: '300', placeholder: 'Link do Meet/Zoom ou endereço', 'aria-label': 'Local' });
    const enviar = el('button', { type: 'submit', class: 'botao botao--principal' }, icone('calendario', 16), 'Marcar');
    return el('form', { class: 'form-reuniao', onsubmit: async ev => {
      ev.preventDefault();
      const contatoId = c ? c.id : leads.value;
      if (!contatoId) { toast('Escolha o lead.', 'erro'); return; }
      if (!dia.value || !hora.value) { toast('Escolha o dia e a hora.', 'erro'); return; }
      enviar.disabled = true;
      try {
        await postar('/api/admin/crm/reuniao', {
          contato_id: contatoId, tipo: tipo.value, titulo: TIPOS_REUNIAO[tipo.value],
          inicio: `${dia.value}T${hora.value}:00-03:00`,   // horário de Brasília (sem horário de verão desde 2019)
          duracao_min: Number(duracao.value), local: local.value.trim(),
        });
        esquecer('crm');
        toast('Marcado.');
        depois();
      } catch (e) { erroAoSalvar(e); enviar.disabled = false; }
    } },
      el('p', { class: 'campo__rotulo', text: 'Marcar aula experimental, reunião ou ligação' }),
      leads ? leads : null,
      el('div', { class: 'linha-campos' }, tipo, duracao),
      el('div', { class: 'linha-campos' }, dia, hora),
      local,
      el('div', { class: 'painel__acoes' }, enviar));
  }

  // ══ FUNIL (kanban) ═════════════════════════════════════════════════════
  let arrastando = null;

  async function telaFunil() {
    const S = 'secao-funil';
    if (!$(S).childElementCount) carregando(S);
    try { await dados(); } catch (e) { return mostrarErro(S, e, telaFunil); }
    if (!aindaEm('funil')) return;

    const contatos = estado.contatos;
    const ganhos = contatos.filter(c => c.etapa === 'ganho').length;
    const perdidos = contatos.filter(c => c.etapa === 'perdido').length;
    const taxa = ganhos + perdidos ? Math.round((ganhos / (ganhos + perdidos)) * 100) : null;
    const hoje = hojeISO();
    const proxima = c => estado.tarefas.filter(t => t.contato_id === c.id).sort((a, b) => (a.vence < b.vence ? -1 : 1))[0];

    const mover = async (c, etapa) => { if (await mudarEtapa(c, etapa)) { await dados(true); telaFunil(); } };

    const colunas = ETAPAS.map(([v, nome, tom]) => {
      const daqui = contatos.filter(c => c.etapa === v);
      const soma = daqui.reduce((s, c) => s + (Number(c.valor) || 0), 0);
      const col = el('section', { class: `kanban__coluna kanban__coluna--${v}`, 'aria-label': nome, 'data-etapa': v },
        el('header', { class: 'kanban__topo' },
          el('span', { class: `kanban__nome ${tom}`, text: nome }),
          el('span', { class: 'kanban__conta', text: `${daqui.length} · ${reais(soma)}` })),
        el('ul', { class: 'kanban__cartoes' }, daqui.length ? daqui.map(c => {
          const t = proxima(c);
          const mudar = el('select', { class: 'kanban__mover', 'aria-label': `Mover ${c.nome} para` },
            ETAPAS.map(([ev, en]) => el('option', { value: ev, text: ev === v ? `Etapa: ${en}` : `→ ${en}` })));
          mudar.value = v;
          mudar.addEventListener('change', () => mover(c, mudar.value).then(() => { mudar.value = c.etapa; }));
          const d = parado(c);
          return el('li', { class: 'kanban__cartao', draggable: 'true', 'data-id': c.id,
            ondragstart: ev => { arrastando = c; ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', c.id); ev.currentTarget.classList.add('kanban__cartao--arrastando'); },
            ondragend: ev => { arrastando = null; ev.currentTarget.classList.remove('kanban__cartao--arrastando'); } },
            el('a', { class: 'kanban__titulo', href: `#lead/${c.id}`, text: c.nome }),
            el('span', { class: 'kanban__sub', text: [c.tipo === 'empresa' ? (c.empresa || 'Empresa') : null, reais(c.valor), ORIGENS[c.origem]].filter(Boolean).join(' · ') }),
            t ? el('span', { class: 'kanban__tarefa' + (t.vence < hoje ? ' kanban__tarefa--atrasada' : ''), text: `${t.vence < hoje ? 'Atrasada: ' : t.vence === hoje ? 'Hoje: ' : `${dataCurta(t.vence)}: `}${t.titulo}` }) : null,
            ABERTAS.includes(v) && d != null && d > 0 ? el('span', { class: 'kanban__parado' + (d > DIAS_ESQUECIDO ? ' kanban__parado--alerta' : ''), text: `${d} dia${d === 1 ? '' : 's'} parado` }) : null,
            v === 'perdido' && c.motivo_perda ? el('span', { class: 'kanban__sub', text: `Motivo: ${c.motivo_perda}` }) : null,
            mudar);
        }) : el('li', { class: 'kanban__vazio', text: 'Arraste um lead para cá' })));
      col.addEventListener('dragover', ev => { if (arrastando) { ev.preventDefault(); col.classList.add('kanban__coluna--alvo'); } });
      col.addEventListener('dragleave', () => col.classList.remove('kanban__coluna--alvo'));
      col.addEventListener('drop', ev => { ev.preventDefault(); col.classList.remove('kanban__coluna--alvo'); if (arrastando && arrastando.etapa !== v) mover(arrastando, v); });
      return col;
    });

    const abertos = contatos.filter(c => ABERTAS.includes(c.etapa));
    const motivos = {};
    for (const c of contatos.filter(x => x.etapa === 'perdido' && x.motivo_perda)) motivos[c.motivo_perda] = (motivos[c.motivo_perda] || 0) + 1;
    const topMotivos = Object.entries(motivos).sort((a, b) => b[1] - a[1]).slice(0, 3);

    montar(S,
      avisoMigracao(),
      el('div', { class: 'kpis' },
        kpi(String(abertos.length), 'No funil', reais(abertos.reduce((s, c) => s + (Number(c.valor) || 0), 0)) + ' por mês'),
        kpi(taxa == null ? '—' : `${taxa}%`, 'Conversão', `${ganhos} ganho(s) de ${ganhos + perdidos} fechado(s)`),
        kpi(String(contatos.filter(c => c.etapa === 'marcado').length), 'Aulas marcadas', 'esperando a aula experimental'),
        kpi(topMotivos.length ? topMotivos[0][0] : '—', 'Motivo de perda nº 1', topMotivos.length ? `${topMotivos[0][1]} vez(es)` : 'nenhuma perda ainda')),
      el('p', { class: 'secao__sub', text: 'Arraste os cartões entre as colunas (no celular, use "Mover para"). Perder pede o motivo.' }),
      el('div', { class: 'kanban' }, colunas));
  }

  // ══ AGENDA ═════════════════════════════════════════════════════════════
  const agenda = { dias: 14 };

  async function telaAgenda() {
    const S = 'secao-agenda';
    if (!$(S).childElementCount) carregando(S);
    try { await dados(); } catch (e) { return mostrarErro(S, e, telaAgenda); }
    if (!aindaEm('agenda')) return;

    const hoje = hojeISO();
    const ate = somaDias(hoje, agenda.dias - 1);
    const depois = async () => { await dados(true); telaAgenda(); };
    const reunioes = estado.reunioes.filter(r => r.status !== 'cancelada');
    // "Como foi?": já passou e ninguém marcou feita ou faltou.
    const pendentes = reunioes.filter(r => r.status === 'marcada' && new Date(r.inicio).getTime() < Date.now());
    const futuras = reunioes.filter(r => new Date(r.inicio).getTime() >= Date.now() && diaDe(r.inicio) <= ate);
    const porDia = {};
    for (const r of futuras) (porDia[diaDe(r.inicio)] = porDia[diaDe(r.inicio)] || []).push(r);

    const tarefas = estado.tarefas.filter(t => t.vence <= hoje);
    const dias = Object.keys(porDia).sort();

    montar(S,
      avisoMigracao(),
      pendentes.length ? bloco('Como foi?', null, el('p', { class: 'secao__sub', text: 'Estes horários já passaram. Marque se aconteceu.' }),
        el('ul', { class: 'lista' }, pendentes.map(r => linhaReuniao(r, contatoPorId(r.contato_id), depois, true)))) : null,
      el('div', { class: 'duas-colunas' },
        el('div', { class: 'coluna' },
          el('div', { class: 'filtros' }, [[7, 'Próximos 7 dias'], [14, '14 dias'], [30, '30 dias']].map(([n, t]) =>
            el('button', { type: 'button', class: 'filtro', 'aria-pressed': agenda.dias === n ? 'true' : 'false', text: t, onclick: () => { agenda.dias = n; telaAgenda(); } }))),
          dias.length ? dias.map(d => bloco(d === hoje ? `Hoje · ${diaLongo(d)}` : d === somaDias(hoje, 1) ? `Amanhã · ${diaLongo(d)}` : diaLongo(d), null,
            el('ul', { class: 'lista' }, porDia[d].map(r => linhaReuniao(r, contatoPorId(r.contato_id), depois, true)))))
            : el('p', { class: 'vazio', text: 'Nada marcado nesse período. Que tal chamar quem está em conversa para uma aula experimental?' })),
        el('div', { class: 'coluna' },
          bloco('Marcar', null, formReuniao(null, depois)),
          bloco('Tarefas de hoje e atrasadas', { href: '#leads', texto: 'Leads' },
            tarefas.length ? el('ul', { class: 'tarefas' }, tarefas.map(t => linhaTarefaCrm(t, depois))) : el('p', { class: 'vazio', text: 'Nenhuma tarefa para hoje.' })))));
  }

  // ── Bloco "Vendas de hoje" (tela Hoje) ──────────────────────────────────
  async function blocoHoje() {
    await dados();
    if (!estado.tabelas) return null;
    const hoje = hojeISO();
    const amanha = somaDias(hoje, 1);
    const tarefas = estado.tarefas.filter(t => t.vence <= hoje);
    const reunioes = estado.reunioes.filter(r => r.status === 'marcada' && [hoje, amanha].includes(diaDe(r.inicio)));
    const doSite = estado.contatos.filter(c => c.origem === 'site' && c.etapa === 'novo');
    const esquecidos = estado.contatos.filter(esquecido).slice(0, 5);
    if (!tarefas.length && !reunioes.length && !doSite.length && !esquecidos.length) return null;
    const recarregar = () => { if (aindaEm('hoje')) window.dispatchEvent(new Event('hashchange')); };
    return bloco('Vendas de hoje', { href: '#funil', texto: 'Funil' },
      reunioes.length ? el('ul', { class: 'lista' }, reunioes.map(r => linhaReuniao(r, contatoPorId(r.contato_id), recarregar, true))) : null,
      tarefas.length ? el('ul', { class: 'tarefas' }, tarefas.map(t => linhaTarefaCrm(t, recarregar))) : null,
      doSite.length ? el('p', { class: 'aviso aviso--ok' }, `${doSite.length} lead(s) novo(s) pelo site esperando resposta. `, el('a', { href: '#leads', text: 'Ver' })) : null,
      esquecidos.length ? el('p', { class: 'secao__sub' }, `Esquecidos (mais de ${DIAS_ESQUECIDO} dias sem contato): `,
        esquecidos.map((c, i) => [i ? ', ' : '', el('a', { href: `#lead/${c.id}`, text: c.nome })])) : null);
  }

  // ── Bloco "Vendas do mês" (tela Dinheiro) ───────────────────────────────
  // Fechados e perdidos no mês (pela data de fechamento), conversão, quanto
  // entra por mês com os novos alunos e os motivos de perda.
  async function blocoDinheiro() {
    await dados();
    if (!estado.tabelas) return null;
    const mes = hojeISO().slice(0, 7);
    const doMes = c => c.fechado_em && diaDe(c.fechado_em).slice(0, 7) === mes;
    const ganhos = estado.contatos.filter(c => c.etapa === 'ganho' && doMes(c));
    const perdidos = estado.contatos.filter(c => c.etapa === 'perdido' && doMes(c));
    const novos = estado.contatos.filter(c => c.criado_em && diaDe(c.criado_em).slice(0, 7) === mes);
    const taxa = ganhos.length + perdidos.length ? Math.round((ganhos.length / (ganhos.length + perdidos.length)) * 100) : null;
    const motivos = {};
    for (const c of perdidos) if (c.motivo_perda) motivos[c.motivo_perda] = (motivos[c.motivo_perda] || 0) + 1;
    const top = Object.entries(motivos).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return bloco('Vendas do mês', { href: '#funil', texto: 'Funil' },
      el('div', { class: 'kpis' },
        kpi(String(ganhos.length), 'Fechados', `${reais(ganhos.reduce((s, c) => s + (Number(c.valor) || 0), 0))} por mês`),
        kpi(taxa == null ? '—' : `${taxa}%`, 'Conversão', `${ganhos.length} de ${ganhos.length + perdidos.length} decidido(s)`),
        kpi(String(novos.length), 'Leads novos', `${novos.filter(c => c.origem === 'site').length} pelo site`),
        kpi(top.length ? top[0][0] : '—', 'Motivo de perda nº 1', top.length ? `${top[0][1]} vez(es)` : 'nenhuma perda no mês')),
      ganhos.length ? el('ul', { class: 'lista' }, ganhos.map(c => el('li', null, el('a', { href: `#lead/${c.id}`, class: 'linha linha--link' },
        el('span', { class: 'avatar tom-ok', 'aria-hidden': 'true', text: iniciais(c.nome) }),
        el('span', { class: 'linha__texto' },
          el('span', { class: 'linha__titulo', text: c.nome }),
          el('span', { class: 'linha__sub', text: `${reais(c.valor)} por mês · fechou ${dataCurta(c.fechado_em)}` })))))) : el('p', { class: 'vazio', text: 'Nenhum fechamento neste mês ainda.' }),
      top.length > 1 ? el('p', { class: 'secao__sub', text: `Motivos de perda: ${top.map(([m, n]) => `${m} (${n})`).join(', ')}.` }) : null,
      el('div', { class: 'painel__acoes' }, el('a', { class: 'botao botao--pequeno', href: '/api/admin/crm/csv', download: '' }, icone('seta', 16), 'Baixar a planilha dos leads')));
  }

  return {
    titulos: { leads: 'Leads', lead: 'Lead', funil: 'Funil', agenda: 'Agenda' },
    telas: { leads: telaLeads, lead: telaLead, funil: telaFunil, agenda: telaAgenda },
    blocoHoje,
    blocoDinheiro,
  };
};
