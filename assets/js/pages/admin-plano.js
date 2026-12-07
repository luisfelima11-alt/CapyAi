// ══════════════════════════════════════════════════════════════════════════
// Seção Plano do admin (02/dez/2026): o plano de vendas do Luis.
// Protótipo aprovado: https://claude.ai/artifact/8uNhKzekBMMxqrkfjM6fbH
//
// Telas: #plano (o hub, onde tudo se junta) · #plano-mapa (mapa mental) ·
// #plano-calendario · #plano-indicacao · #plano-pagina/<slug> (orgânico, anúncio,
// scripts, branding, pedagógico, preços, contratos).
//
// Este arquivo carrega ANTES do admin-v2.js e só define window.CapyAdminPlano; o
// admin-v2.js chama a função com as ferramentas dele (el, api, toast…) e registra
// as telas. Mesmas regras: CSP estrita, nenhum HTML montado de texto, texto só por textContent.
// Os dados vêm de /api/admin/plano; sem as tabelas plano_* o servidor manda o
// rascunho do plano e o admin avisa que salvar depende da migração.
// ══════════════════════════════════════════════════════════════════════════
window.CapyAdminPlano = function (A) {
  'use strict';
  const { el, icone, postar, toast, montar, carregando, mostrarErro, aindaEm, bloco, carregar, esquecer, copiar, linkWhatsApp, hojeISO } = A;
  const $ = id => document.getElementById(id);

  // Ordem dos temas no mapa mental e no menu. O centro é o posicionamento (Branding).
  const TEMAS = [
    ['indicacao', 'Indicação', '#plano-indicacao'],
    ['organico', 'Orgânico', '#plano-pagina/organico'],
    ['grupos', 'Grupos do Facebook', '#plano-pagina/grupos'],
    ['anuncio', 'Anúncio', '#plano-pagina/anuncio'],
    ['scripts', 'Scripts', '#plano-pagina/scripts'],
    ['branding', 'Branding', '#plano-pagina/branding'],
    ['pedagogico', 'Pedagógico', '#plano-pagina/pedagogico'],
    ['precos', 'Preços', '#plano-pagina/precos'],
    ['contratos', 'Contratos', '#plano-pagina/contratos'],
  ];
  const PERFIS = {
    pessoal: { nome: 'Pessoal', tom: 'tag--pessoal' },
    capy: { nome: 'Capy', tom: 'tag--capy' },
    vendas: { nome: 'Vendas', tom: 'tag--vendas' },
  };
  const STATUS_AMIGO = [['a_pedir', 'A pedir'], ['pedi', 'Pedi'], ['respondeu', 'Respondeu'], ['repostou', 'Repostou'], ['indicou', 'Indicou']];
  const META_AMIGOS = 10;
  const FIM_DO_PLANO = '2027-01-31';

  // ── Dados ────────────────────────────────────────────────────────────────
  let estado = null;
  async function dados(forcar) {
    if (forcar) esquecer('plano');
    estado = await carregar('plano', '/api/admin/plano');
    if (!Array.isArray(estado.calendario)) estado.calendario = [];
    if (!Array.isArray(estado.indicacoes)) estado.indicacoes = [];
    if (!estado.paginas) estado.paginas = {};
    return estado;
  }
  const pagina = slug => (estado && estado.paginas && estado.paginas[slug]) || { titulo: slug, blocos: [] };
  const secaoDe = (slug, titulo) => (pagina(slug).blocos || []).find(b => b && b.titulo === titulo);

  function avisoMigracao() {
    if (!estado || estado.tabelas) return null;
    return el('p', { class: 'aviso' }, 'Este é o rascunho do plano. Para salvar suas mudanças, falta rodar a migração ',
      el('code', { text: '202612020001_plano_de_vendas.sql' }), ' no Supabase.');
  }
  function erroAoSalvar(e) {
    if (e && e.message === 'unauthorized') return;
    toast(estado && !estado.tabelas ? 'Ainda não dá para salvar: falta rodar a migração do plano no Supabase.' : 'Não consegui salvar. Tente de novo.', 'erro');
  }

  // ── Datas ────────────────────────────────────────────────────────────────
  const dataUTC = iso => new Date(iso + 'T12:00:00Z');
  const isoDe = d => d.toISOString().slice(0, 10);
  const somaDias = (iso, n) => { const d = dataUTC(iso); d.setUTCDate(d.getUTCDate() + n); return isoDe(d); };
  const diaCurto = iso => dataUTC(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
  const diaLongo = iso => {
    const t = dataUTC(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  function semanaDe(iso) {   // segunda a domingo
    const d = dataUTC(iso);
    const desde = somaDias(iso, -((d.getUTCDay() + 6) % 7));
    return [desde, somaDias(desde, 6)];
  }

  // ── Calendário: marcar, criar, apagar ───────────────────────────────────
  // Enquanto o Luis não salvou nada, o calendário é o padrão do servidor (ids
  // "padrao-N"). Na primeira mudança ele é gravado inteiro, e a mudança vai na linha real.
  async function semearSePreciso() {
    if (!estado.calendarioPadrao) return;
    const r = await postar('/api/admin/plano/semear');
    if (r.semeado && Array.isArray(r.calendario) && r.calendario.length) estado.calendario = r.calendario;
    else await dados(true);
    estado.calendarioPadrao = false;
  }
  async function itemReal(item) {
    if (!String(item.id).startsWith('padrao-')) return item;
    await semearSePreciso();
    const real = estado.calendario.find(c => c.data === item.data && c.acao === item.acao && c.perfil === item.perfil && !String(c.id).startsWith('padrao-'));
    if (!real) throw new Error('item_nao_encontrado');
    return real;
  }
  async function marcar(item, caixa) {
    try {
      const real = await itemReal(item);
      const r = await postar('/api/admin/plano/calendario', { ...real, feito: caixa.checked });
      Object.assign(real, r.item || { feito: caixa.checked });
      if (real !== item) item.feito = caixa.checked;
    } catch (e) { caixa.checked = !caixa.checked; erroAoSalvar(e); }
  }

  function linhaTarefa(item, { comData, aoApagar } = {}) {
    const perfil = PERFIS[item.perfil] || PERFIS.capy;
    const caixa = el('input', { type: 'checkbox', class: 'tarefa__caixa', 'aria-label': `Feito: ${item.acao}` });
    caixa.checked = Boolean(item.feito);
    const texto = el('span', { class: 'tarefa__texto' },
      el('span', { class: 'tarefa__acao', text: item.acao }),
      el('span', { class: 'tarefa__sub' },
        el('span', { class: `tag ${perfil.tom}`, text: perfil.nome }),
        item.canal ? el('span', { text: item.canal }) : null,
        comData ? el('span', { text: diaCurto(item.data) }) : null,
        item.script_slug ? el('a', { href: `#plano-pagina/${item.script_slug}`, text: 'ver script' }) : null));
    caixa.addEventListener('change', async () => { await marcar(item, caixa); li.classList.toggle('tarefa--feita', caixa.checked); });
    const li = el('li', { class: 'tarefa' + (item.feito ? ' tarefa--feita' : '') },
      el('label', { class: 'tarefa__rotulo' }, caixa, texto),
      aoApagar ? el('button', { type: 'button', class: 'botao-icone', 'aria-label': `Apagar: ${item.acao}`, onclick: () => aoApagar(item) }, icone('fechar', 16)) : null);
    return li;
  }

  // ── Bloco "Plano de hoje" (também na tela Hoje) ─────────────────────────
  async function blocoHoje() {
    await dados();
    const hoje = hojeISO();
    const itens = estado.calendario.filter(c => c.data === hoje);
    if (!itens.length) return null;
    return bloco('Plano de hoje', { href: '#plano-calendario', texto: 'Calendário' },
      el('ul', { class: 'tarefas' }, itens.map(i => linhaTarefa(i))));
  }

  function kpi(numero, rotulo, nota, barra) {
    return el('div', { class: 'kpi' },
      el('span', { class: 'kpi__numero', text: numero }),
      el('span', { class: 'kpi__rotulo', text: rotulo }),
      nota ? el('span', { class: 'kpi__nota', text: nota }) : null,
      barra != null ? el('div', { class: 'barra' }, el('span', { style: `width:${Math.max(0, Math.min(100, Math.round(barra)))}%` })) : null);
  }

  // ══ HUB: Plano completo ════════════════════════════════════════════════
  async function telaPlano() {
    const S = 'secao-plano';
    if (!$(S).childElementCount) carregando(S);
    try { await dados(); } catch (e) { return mostrarErro(S, e, telaPlano); }
    if (!aindaEm('plano')) return;

    const hoje = hojeISO();
    const posicionamento = secaoDe('branding', 'Posicionamento');
    const meta = secaoDe('indicacao', 'Meta de dezembro');
    const pedidos = estado.indicacoes.filter(a => a.status !== 'a_pedir').length;
    const totalAmigos = Math.max(META_AMIGOS, estado.indicacoes.length);
    const deHoje = estado.calendario.filter(c => c.data === hoje);
    const [ini, fim] = semanaDe(hoje);
    const daSemana = estado.calendario.filter(c => c.data >= ini && c.data <= fim);
    const feitosSemana = daSemana.filter(c => c.feito).length;
    const diasRestantes = Math.max(0, Math.round((dataUTC(FIM_DO_PLANO) - dataUTC(hoje)) / 86400000));

    const destaque = el('div', { class: 'cartao cartao--destaque' },
      el('p', { class: 'cartao__rotulo', text: 'Posicionamento' }),
      el('p', { class: 'manchete', text: (posicionamento && posicionamento.texto) || 'Defina o posicionamento na página de Branding.' }),
      meta && meta.texto ? el('p', { class: 'cartao__nota', text: meta.texto }) : null,
      el('div', { class: 'painel__acoes' },
        el('a', { class: 'botao botao--principal', href: '#plano-calendario' }, icone('calendario', 16), 'Calendário'),
        el('a', { class: 'botao', href: '#plano-mapa' }, icone('mapa', 16), 'Mapa mental')));

    const kpis = el('div', { class: 'kpis' },
      kpi(`${pedidos} de ${totalAmigos}`, 'Indicações pedidas', 'amigos da lista', pedidos / totalAmigos * 100),
      kpi(`${deHoje.filter(c => c.feito).length} de ${deHoje.length}`, 'Feito hoje', deHoje.length ? 'tarefas do calendário' : 'nada marcado para hoje',
        deHoje.length ? deHoje.filter(c => c.feito).length / deHoje.length * 100 : null),
      kpi(`${feitosSemana} de ${daSemana.length}`, 'Feito na semana', `${diaCurto(ini)} a ${diaCurto(fim)}`, daSemana.length ? feitosSemana / daSemana.length * 100 : null),
      kpi(String(diasRestantes), 'Dias de plano', 'até 31 de janeiro'));

    const mapa = el('div', { class: 'mapa-grade', role: 'list' }, TEMAS.slice(0, 4).map(cartaoTema),
      el('a', { class: 'mapa-grade__centro', href: '#plano-mapa', role: 'listitem' },
        el('span', { class: 'mapa-grade__rotulo', text: 'Posicionamento' }),
        el('span', { class: 'mapa-grade__titulo', text: 'Curso 100% personalizado' }),
        el('span', { class: 'mapa-grade__sub', text: 'abrir o mapa mental' })),
      TEMAS.slice(4).map(cartaoTema));

    montar(S,
      avisoMigracao(),
      destaque,
      kpis,
      el('div', { class: 'duas-colunas' },
        bloco('Mapa do plano', { href: '#plano-mapa', texto: 'Mapa mental' }, mapa),
        bloco('Hoje no calendário', { href: '#plano-calendario', texto: 'Ver o mês' },
          deHoje.length ? el('ul', { class: 'tarefas' }, deHoje.map(i => linhaTarefa(i)))
            : el('p', { class: 'vazio', text: 'Nada no calendário hoje. Aproveite para gravar um vídeo extra.' }))));
  }

  function cartaoTema([slug, nome, href]) {
    const p = pagina(slug);
    const primeira = (p.blocos || [])[0];
    const resumo = primeira ? (primeira.texto || (primeira.itens || [])[0] || primeira.titulo) : '';
    return el('a', { class: 'mapa-grade__item', href, role: 'listitem' },
      el('span', { class: 'mapa-grade__titulo', text: nome }),
      el('span', { class: 'mapa-grade__sub', text: String(resumo || '').slice(0, 70) }));
  }

  // ══ MAPA MENTAL ════════════════════════════════════════════════════════
  // Desenhado a partir das próprias páginas: o centro é o posicionamento, cada tema
  // é um ramo e as seções da página são as folhas. Editar a página muda o mapa.
  const NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, ...filhos) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, String(v));
    for (const f of filhos) if (f) n.appendChild(typeof f === 'object' ? f : document.createTextNode(String(f)));
    return n;
  }
  function quebrar(texto, max) {
    const linhas = [];
    let atual = '';
    for (const p of String(texto || '').split(/\s+/).filter(Boolean)) {
      if ((atual + ' ' + p).trim().length > max && atual) { linhas.push(atual); atual = p; }
      else atual = (atual + ' ' + p).trim();
    }
    if (atual) linhas.push(atual);
    return linhas.slice(0, 4);
  }
  function textoSvg(x, y, linhas, classe, alturaLinha) {
    const t = svg('text', { x, y: y - ((linhas.length - 1) * alturaLinha) / 2, class: classe, 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
    linhas.forEach((l, i) => t.appendChild(svg('tspan', { x, dy: i ? alturaLinha : 0 }, l)));
    return t;
  }

  async function telaMapa() {
    const S = 'secao-plano-mapa';
    if (!$(S).childElementCount) carregando(S);
    try { await dados(); } catch (e) { return mostrarErro(S, e, telaMapa); }
    if (!aindaEm('plano-mapa')) return;

    const W = 1200, H = 820, cx = W / 2, cy = H / 2;
    const raiz = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'mapa', role: 'img', 'aria-label': 'Mapa mental do plano de vendas' });
    const linhas = svg('g', { class: 'mapa__linhas' });
    const nos = svg('g');
    raiz.appendChild(linhas);
    raiz.appendChild(nos);

    TEMAS.forEach(([slug, nome, href], i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / TEMAS.length;
      const bx = cx + Math.cos(ang) * 300, by = cy + Math.sin(ang) * 230;
      linhas.appendChild(svg('path', { d: `M${cx},${cy} Q${(cx + bx) / 2 + Math.sin(ang) * 30},${(cy + by) / 2 - Math.cos(ang) * 30} ${bx},${by}` }));
      // Folhas: as seções da página. Nos ramos de cima e de baixo, em fila horizontal
      // além do ramo; nos outros, empilhadas ao lado (para fora do centro).
      const folhas = (pagina(slug).blocos || []).slice(0, 4);
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const vertical = Math.abs(dy) > 0.9;
      folhas.forEach((b, j) => {
        const desloca = j - (folhas.length - 1) / 2;
        const fx = vertical ? bx + desloca * 150 : bx + Math.sign(dx) * 178;
        const fy = vertical ? by + Math.sign(dy) * 100 : by + dy * 30 + desloca * 46;
        linhas.appendChild(svg('path', { d: `M${bx},${by} L${fx},${fy}`, class: 'mapa__folha-linha' }));
        const g = svg('a', { href });
        g.appendChild(svg('rect', { x: fx - 70, y: fy - 20, width: 140, height: 40, rx: 10, class: 'mapa__folha' }));
        g.appendChild(textoSvg(fx, fy, quebrar(b.titulo || (b.itens || [])[0] || '', 20).slice(0, 2), 'mapa__folha-texto', 14));
        nos.appendChild(g);
      });
      const g = svg('a', { href });
      g.appendChild(svg('rect', { x: bx - 78, y: by - 26, width: 156, height: 52, rx: 14, class: 'mapa__ramo' }));
      g.appendChild(textoSvg(bx, by, quebrar(nome, 14).slice(0, 2), 'mapa__ramo-texto', 16));
      nos.appendChild(g);
    });
    const pos = secaoDe('branding', 'Posicionamento');
    const centro = svg('a', { href: '#plano-pagina/branding' });
    centro.appendChild(svg('rect', { x: cx - 130, y: cy - 62, width: 260, height: 124, rx: 22, class: 'mapa__centro' }));
    centro.appendChild(textoSvg(cx, cy, quebrar((pos && pos.texto) || 'Posicionamento', 24), 'mapa__centro-texto', 21));
    nos.appendChild(centro);

    const grupos = mapaDosGrupos();
    montar(S,
      avisoMigracao(),
      el('p', { class: 'secao__sub', text: 'Toque num tema para abrir a página. As folhas são as seções de cada página: edite a página e o mapa muda junto.' }),
      el('div', { class: 'mapa-caixa' }, raiz),
      el('div', { class: 'mapa-lista' }, TEMAS.map(([slug, nome, href]) => el('a', { class: 'filtro', href, text: nome }))),
      grupos ? el('h2', { class: 'secao__titulo', text: 'Ramos dos grupos do Facebook' }) : null,
      grupos ? el('p', { class: 'secao__sub', text: 'Cada tipo de grupo com as 2 primeiras ideias de post. As outras ideias e onde procurar cada grupo estão na página.' }) : null,
      grupos ? el('div', { class: 'mapa-caixa' }, grupos) : null);
  }

  // Árvore dos grupos do Facebook (06/dez): o nó à esquerda, os tipos numa coluna e
  // as 2 primeiras ideias de cada tipo como folhas. Vem da página "grupos": os blocos
  // com ideias (itens) e um "Procure por" no texto são os tipos.
  function mapaDosGrupos() {
    const tipos = (pagina('grupos').blocos || []).filter(b => b && b.titulo && /^Procure por/.test(b.texto || '') && (b.itens || []).length).slice(0, 12);
    if (!tipos.length) return null;
    const href = '#plano-pagina/grupos';
    const LINHA = 78, W = 1200, H = tipos.length * LINHA + 40;
    const raiz = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'mapa', role: 'img', 'aria-label': 'Mapa dos tipos de grupo do Facebook e das ideias de post' });
    const linhas = svg('g', { class: 'mapa__linhas' });
    const nos = svg('g');
    raiz.appendChild(linhas);
    raiz.appendChild(nos);
    const cx = 110, cy = H / 2, tx = 390, f1 = 720, f2 = 1020;
    tipos.forEach((b, i) => {
      const y = 20 + LINHA / 2 + i * LINHA;
      linhas.appendChild(svg('path', { d: `M${cx + 90},${cy} C${(cx + tx) / 2},${cy} ${(cx + tx) / 2},${y} ${tx - 105},${y}` }));
      (b.itens || []).slice(0, 2).forEach((ideia, j) => {
        const fx = j ? f2 : f1;
        linhas.appendChild(svg('path', { d: `M${j ? f1 + 140 : tx + 105},${y} L${fx - 140},${y}`, class: 'mapa__folha-linha' }));
        const g = svg('a', { href });
        g.appendChild(svg('rect', { x: fx - 140, y: y - 30, width: 280, height: 60, rx: 10, class: 'mapa__folha' }));
        g.appendChild(textoSvg(fx, y, quebrar(ideia, 38).slice(0, 2), 'mapa__folha-texto', 15));
        nos.appendChild(g);
      });
      const g = svg('a', { href });
      g.appendChild(svg('rect', { x: tx - 105, y: y - 26, width: 210, height: 52, rx: 14, class: 'mapa__ramo' }));
      g.appendChild(textoSvg(tx, y, quebrar(b.titulo, 22).slice(0, 2), 'mapa__ramo-texto', 16));
      nos.appendChild(g);
    });
    const centro = svg('a', { href });
    centro.appendChild(svg('rect', { x: cx - 90, y: cy - 50, width: 180, height: 100, rx: 22, class: 'mapa__centro' }));
    centro.appendChild(textoSvg(cx, cy, ['Grupos do', 'Facebook'], 'mapa__centro-texto', 21));
    nos.appendChild(centro);
    return raiz;
  }

  // ══ CALENDÁRIO ═════════════════════════════════════════════════════════
  const cal = { mes: null, dia: null, perfil: 'todos' };
  const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  async function telaCalendario() {
    const S = 'secao-plano-calendario';
    if (!$(S).childElementCount) carregando(S);
    try { await dados(); } catch (e) { return mostrarErro(S, e, telaCalendario); }
    if (!aindaEm('plano-calendario')) return;

    const hoje = hojeISO();
    if (!cal.mes) cal.mes = hoje.slice(0, 7);
    if (!cal.dia || cal.dia.slice(0, 7) !== cal.mes) cal.dia = hoje.slice(0, 7) === cal.mes ? hoje : `${cal.mes}-01`;
    const filtra = c => cal.perfil === 'todos' || c.perfil === cal.perfil;
    const [ano, mes] = cal.mes.split('-').map(Number);
    const mudarMes = delta => {
      const d = new Date(Date.UTC(ano, mes - 1 + delta, 1));
      cal.mes = isoDe(d).slice(0, 7);
      cal.dia = null;
      telaCalendario();
    };

    // Grade do mês: domingo a sábado, com um ponto por perfil e o quanto já foi feito.
    const primeiro = new Date(Date.UTC(ano, mes - 1, 1));
    const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    const celulas = [];
    for (let i = 0; i < primeiro.getUTCDay(); i++) celulas.push(el('span', { class: 'cal__vazio', 'aria-hidden': 'true' }));
    for (let d = 1; d <= diasNoMes; d++) {
      const iso = `${cal.mes}-${String(d).padStart(2, '0')}`;
      const itens = estado.calendario.filter(c => c.data === iso && filtra(c));
      const feitos = itens.filter(c => c.feito).length;
      const perfis = [...new Set(itens.map(c => c.perfil))];
      celulas.push(el('button', {
        type: 'button', class: 'cal__dia' + (iso === cal.dia ? ' cal__dia--ativo' : '') + (iso === hoje ? ' cal__dia--hoje' : '') + (itens.length && feitos === itens.length ? ' cal__dia--feito' : ''),
        'aria-pressed': iso === cal.dia ? 'true' : 'false', 'aria-label': `${diaLongo(iso)}: ${itens.length} tarefas, ${feitos} feitas`,
        onclick: () => { cal.dia = iso; telaCalendario(); },
      }, el('span', { class: 'cal__numero', text: String(d) }),
        el('span', { class: 'cal__pontos', 'aria-hidden': 'true' }, perfis.map(p => el('span', { class: `cal__ponto ${(PERFIS[p] || PERFIS.capy).tom}` }))),
        itens.length ? el('span', { class: 'cal__conta', text: `${feitos}/${itens.length}` }) : null));
    }

    const doDia = estado.calendario.filter(c => c.data === cal.dia && filtra(c));
    const apagar = async item => {
      if (!window.confirm(`Apagar "${item.acao}" do calendário?`)) return;
      try {
        const real = await itemReal(item);
        await postar('/api/admin/plano/calendario/apagar', { id: real.id });
        estado.calendario = estado.calendario.filter(c => c !== real && c !== item);
        telaCalendario();
      } catch (e) { erroAoSalvar(e); }
    };

    // Nova tarefa no dia escolhido.
    const perfil = el('select', { id: 'cal-perfil', 'aria-label': 'Perfil' }, Object.entries(PERFIS).map(([v, p]) => el('option', { value: v, text: p.nome })));
    const canal = el('input', { id: 'cal-canal', type: 'text', maxlength: '40', placeholder: 'Reels, Story, WhatsApp…', 'aria-label': 'Canal' });
    const acao = el('input', { id: 'cal-acao', type: 'text', maxlength: '300', placeholder: 'O que fazer', 'aria-label': 'O que fazer' });
    const form = el('form', { class: 'cal__novo', onsubmit: async ev => {
      ev.preventDefault();
      if (!acao.value.trim()) { toast('Escreva o que fazer.', 'erro'); return; }
      try {
        await semearSePreciso();
        const r = await postar('/api/admin/plano/calendario', { data: cal.dia, perfil: perfil.value, canal: canal.value.trim(), acao: acao.value.trim(), feito: false });
        if (r.item) estado.calendario.push(r.item);
        toast('Tarefa adicionada.');
        telaCalendario();
      } catch (e) { erroAoSalvar(e); }
    } }, perfil, canal, acao, el('button', { type: 'submit', class: 'botao botao--principal' }, icone('mais', 16), 'Adicionar'));

    montar(S,
      avisoMigracao(),
      el('div', { class: 'cal__topo' },
        el('button', { type: 'button', class: 'botao-icone', 'aria-label': 'Mês anterior', onclick: () => mudarMes(-1) }, icone('voltar')),
        el('h2', { class: 'cal__mes', text: `${NOMES_MES[mes - 1].charAt(0).toUpperCase()}${NOMES_MES[mes - 1].slice(1)} de ${ano}` }),
        el('button', { type: 'button', class: 'botao-icone', 'aria-label': 'Próximo mês', onclick: () => mudarMes(1) }, icone('seta'))),
      el('div', { class: 'filtros' }, [['todos', 'Todos'], ...Object.entries(PERFIS).map(([v, p]) => [v, p.nome])].map(([v, t]) =>
        el('button', { type: 'button', class: 'filtro', 'aria-pressed': cal.perfil === v ? 'true' : 'false', text: t, onclick: () => { cal.perfil = v; telaCalendario(); } }))),
      el('div', { class: 'duas-colunas duas-colunas--cal' },
        el('div', { class: 'cartao' },
          el('div', { class: 'cal__semana', 'aria-hidden': 'true' }, ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(l => el('span', { text: l }))),
          el('div', { class: 'cal__grade' }, celulas)),
        el('div', { class: 'cartao' },
          el('h2', { text: diaLongo(cal.dia) }),
          doDia.length ? el('ul', { class: 'tarefas' }, doDia.map(i => linhaTarefa(i, { aoApagar: apagar })))
            : el('p', { class: 'vazio', text: 'Nada neste dia.' }),
          form)));
  }

  // ══ INDICAÇÃO ══════════════════════════════════════════════════════════
  function mensagemIndicacao(nome) {
    const script = secaoDe('scripts', 'Pedir indicação');
    return String((script && script.texto) || 'Oi, {nome}! Você conhece alguém que quer aprender inglês?').replace(/\{nome\}/g, nome.split(/\s+/)[0] || nome);
  }
  function linkDoAmigo(a) {
    const numero = String(a.contato || '').replace(/\D/g, '');
    const texto = encodeURIComponent(mensagemIndicacao(a.amigo));
    if (numero.length >= 10) return `https://wa.me/${numero.length <= 11 ? '55' + numero : numero}?text=${texto}`;
    return linkWhatsApp(mensagemIndicacao(a.amigo));
  }

  async function telaIndicacao() {
    const S = 'secao-plano-indicacao';
    if (!$(S).childElementCount) carregando(S);
    try { await dados(); } catch (e) { return mostrarErro(S, e, telaIndicacao); }
    if (!aindaEm('plano-indicacao')) return;

    const lista = estado.indicacoes;
    const pedidos = lista.filter(a => a.status !== 'a_pedir').length;
    const indicaram = lista.filter(a => a.status === 'indicou').length;
    const total = Math.max(META_AMIGOS, lista.length);

    const salvar = async (a, mudancas) => {
      try {
        const r = await postar('/api/admin/plano/indicacao', { ...a, ...mudancas });
        Object.assign(a, r.item || mudancas);
        telaIndicacao();
      } catch (e) { erroAoSalvar(e); telaIndicacao(); }
    };
    const apagar = async a => {
      if (!window.confirm(`Tirar ${a.amigo} da lista?`)) return;
      try { await postar('/api/admin/plano/indicacao/apagar', { id: a.id }); estado.indicacoes = lista.filter(x => x !== a); telaIndicacao(); }
      catch (e) { erroAoSalvar(e); }
    };

    const linhas = lista.map(a => {
      const status = el('select', { class: 'seletor', 'aria-label': `Situação de ${a.amigo}` },
        STATUS_AMIGO.map(([v, t]) => el('option', { value: v, text: t })));
      status.value = a.status;
      status.addEventListener('change', () => salvar(a, { status: status.value }));
      return el('li', null, el('div', { class: 'linha' },
        el('span', { class: `avatar ${a.status === 'indicou' ? 'tom-ok' : a.status === 'a_pedir' ? 'tom-neutro' : 'tom-novo'}`, 'aria-hidden': 'true', text: (a.amigo || '?').slice(0, 1).toUpperCase() }),
        el('span', { class: 'linha__texto' },
          el('span', { class: 'linha__titulo', text: a.amigo }),
          el('span', { class: 'linha__sub', text: a.contato || 'sem WhatsApp' })),
        status,
        el('a', { class: 'botao botao--pequeno botao--whats', href: linkDoAmigo(a), target: '_blank', rel: 'noopener', 'aria-label': `Pedir indicação a ${a.amigo} no WhatsApp`,
          onclick: () => { if (a.status === 'a_pedir') salvar(a, { status: 'pedi' }); } }, icone('chat', 16), 'Pedir'),
        el('button', { type: 'button', class: 'botao-icone', 'aria-label': `Tirar ${a.amigo} da lista`, onclick: () => apagar(a) }, icone('fechar', 16))));
    });

    const nome = el('input', { id: 'amigo-nome', type: 'text', maxlength: '80', placeholder: 'Nome do amigo', 'aria-label': 'Nome do amigo' });
    const contato = el('input', { id: 'amigo-contato', type: 'tel', maxlength: '80', placeholder: 'WhatsApp (com DDD)', 'aria-label': 'WhatsApp' });
    const form = el('form', { class: 'linha-form', onsubmit: async ev => {
      ev.preventDefault();
      if (!nome.value.trim()) { toast('Escreva o nome.', 'erro'); return; }
      try {
        const r = await postar('/api/admin/plano/indicacao', { amigo: nome.value.trim(), contato: contato.value.trim(), status: 'a_pedir' });
        if (r.item) estado.indicacoes.push(r.item);
        telaIndicacao();
      } catch (e) { erroAoSalvar(e); }
    } }, nome, contato, el('button', { type: 'submit', class: 'botao botao--principal' }, icone('mais', 16), 'Adicionar'));

    montar(S,
      avisoMigracao(),
      el('div', { class: 'kpis' },
        kpi(`${pedidos} de ${total}`, 'Pedidos feitos', 'meta: 10 amigos', pedidos / total * 100),
        kpi(String(indicaram), 'Indicaram alguém', 'cada fechamento vale R$ 50 de desconto ao aluno que indicou')),
      paginaSomenteLeitura('indicacao'),
      bloco('Amigos', null,
        lista.length ? el('ul', { class: 'lista' }, linhas) : el('p', { class: 'vazio', text: 'A lista está vazia. Comece pelos 10 amigos mais próximos.' }),
        form));
  }

  // ══ PÁGINAS (orgânico, anúncio, scripts, branding, pedagógico, preços, contratos)
  const edicao = { slug: null, blocos: null };

  function paginaSomenteLeitura(slug) {
    const p = pagina(slug);
    const comAcoes = slug === 'scripts';
    return el('div', { class: 'pagina' },
      (p.blocos || []).map(b => el('div', { class: 'cartao' },
        b.titulo ? el('h2', { text: b.titulo }) : null,
        b.texto ? el('p', { class: 'pagina__texto', text: b.texto }) : null,
        (b.itens || []).length ? el('ul', { class: 'pagina__itens' }, b.itens.map(i => el('li', { text: i }))) : null,
        comAcoes && b.texto ? el('div', { class: 'painel__acoes' },
          el('button', { type: 'button', class: 'botao botao--pequeno', onclick: async () => toast(await copiar(b.texto) ? 'Copiado.' : 'Não consegui copiar.') }, 'Copiar'),
          el('a', { class: 'botao botao--pequeno botao--whats', href: linkWhatsApp(b.texto), target: '_blank', rel: 'noopener' }, icone('chat', 16), 'Abrir no WhatsApp')) : null)),
      el('a', { class: 'bloco__link', href: `#plano-pagina/${slug}`, text: 'Editar esta página' }));
  }

  async function telaPagina(slug) {
    const S = 'secao-plano-pagina';
    if (!$(S).childElementCount) carregando(S);
    try { await dados(); } catch (e) { return mostrarErro(S, e, () => telaPagina(slug)); }
    if (!aindaEm('plano-pagina')) return;
    if (!estado.paginas[slug]) { montar(S, el('p', { class: 'vazio', text: 'Página não encontrada.' }), el('a', { href: '#plano', text: 'Voltar ao plano' })); return; }

    const p = pagina(slug);
    const titulo = $('topo-titulo');
    if (titulo) titulo.textContent = p.titulo;
    const editando = edicao.slug === slug;

    if (!editando) {
      const leitura = paginaSomenteLeitura(slug);
      leitura.removeChild(leitura.lastChild);   // o link "Editar" vira o botão abaixo
      montar(S,
        avisoMigracao(),
        el('div', { class: 'pagina__topo' },
          el('a', { class: 'voltar', href: '#plano' }, icone('voltar', 16), 'Plano'),
          p.padrao ? el('span', { class: 'selo tom-atencao', text: 'rascunho' }) : null,
          el('button', { type: 'button', class: 'botao', onclick: () => { edicao.slug = slug; edicao.blocos = JSON.parse(JSON.stringify(p.blocos || [])); telaPagina(slug); } }, icone('lapis', 16), 'Editar')),
        leitura);
      return;
    }

    // Modo de edição: cada seção com título, texto e itens (um por linha).
    const campos = edicao.blocos.map((b, i) => {
      const t = el('input', { type: 'text', maxlength: '120', 'aria-label': `Título da seção ${i + 1}` }); t.value = b.titulo || '';
      const x = el('textarea', { rows: '3', maxlength: '2000', 'aria-label': `Texto da seção ${i + 1}` }); x.value = b.texto || '';
      const l = el('textarea', { rows: '4', 'aria-label': `Itens da seção ${i + 1}, um por linha` }); l.value = (b.itens || []).join('\n');
      const ler = () => ({ titulo: t.value.trim(), texto: x.value.trim(), itens: l.value.split('\n').map(s => s.trim()).filter(Boolean) });
      return { ler, no: el('div', { class: 'cartao' },
        el('div', { class: 'campo' }, el('span', { class: 'campo__rotulo', text: 'Título' }), t),
        el('div', { class: 'campo' }, el('span', { class: 'campo__rotulo', text: 'Texto' }), x),
        el('div', { class: 'campo' }, el('span', { class: 'campo__rotulo', text: 'Itens (um por linha)' }), l),
        el('button', { type: 'button', class: 'botao botao--pequeno botao--perigo', onclick: () => { guardar(); edicao.blocos.splice(i, 1); telaPagina(slug); } }, 'Tirar esta seção')) };
    });
    const guardar = () => { edicao.blocos = campos.map(c => c.ler()); };
    const salvar = async btn => {
      guardar();
      btn.disabled = true;
      try {
        const r = await postar('/api/admin/plano/pagina', { slug, titulo: p.titulo, blocos: edicao.blocos });
        estado.paginas[slug] = r.pagina || { ...p, blocos: edicao.blocos, padrao: false };
        edicao.slug = null;
        toast('Página salva.');
        telaPagina(slug);
      } catch (e) { erroAoSalvar(e); btn.disabled = false; }
    };
    const botaoSalvar = el('button', { type: 'button', class: 'botao botao--principal', onclick: () => salvar(botaoSalvar) }, 'Salvar');
    montar(S,
      avisoMigracao(),
      el('div', { class: 'pagina__topo' },
        el('button', { type: 'button', class: 'botao', onclick: () => { edicao.slug = null; telaPagina(slug); } }, 'Cancelar'),
        botaoSalvar),
      campos.map(c => c.no),
      el('button', { type: 'button', class: 'botao botao--largo', onclick: () => { guardar(); edicao.blocos.push({ titulo: '', texto: '', itens: [] }); telaPagina(slug); } }, icone('mais', 16), 'Nova seção'));
  }

  return {
    titulos: { plano: 'Plano', 'plano-mapa': 'Mapa mental', 'plano-calendario': 'Calendário', 'plano-indicacao': 'Indicação', 'plano-pagina': 'Plano' },
    telas: { plano: telaPlano, 'plano-mapa': telaMapa, 'plano-calendario': telaCalendario, 'plano-indicacao': telaIndicacao, 'plano-pagina': telaPagina },
    blocoHoje,
  };
};
