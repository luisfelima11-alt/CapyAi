// ══════════════════════════════════════════════════════════════════════════
// TikTok Radar no admin (17/dez/2026) — powered by Monid API (/api/admin/tiktok/*).
//
// Tela: #tiktok (3 sub-abas: Vídeos virais · Leads nos comentários · Influenciadores).
// Regras do admin: CSP estrita (zero inline JS/HTML), texto só por textContent,
// integração em 1 clique com o CRM existente (/api/admin/tiktok/save-lead).
// ══════════════════════════════════════════════════════════════════════════
window.CapyAdminTikTok = function (A) {
  'use strict';
  const { el, icone, api, postar, toast, montar, carregando, aindaEm, bloco, esquecer, copiar, numero, dolares } = A;
  const $ = id => document.getElementById(id);

  const PRESETS_VIDEOS = [
    'aprender ingles',
    'quero aprender ingles',
    'dicas de ingles',
    'ingles para iniciantes',
    'falar ingles rapido',
    'entrevista em ingles',
  ];
  const PRESETS_INFLUENCERS = [
    'professor de ingles',
    'dicas de ingles',
    'intercambio estados unidos',
    'estudar fora',
    'ingles no trabalho',
  ];

  const st = {
    aba: 'videos',
    status: null,
    statusCarregado: false,
    // Vídeos
    qVideos: 'aprender ingles',
    postedWithin: 'this-month',
    sortBy: 'most-liked',
    videos: [],
    videosMeta: null,
    buscandoVideos: false,
    // Comentários / Leads
    videoUrl: '',
    comments: [],
    commentsResumo: null,
    commentsMeta: null,
    soLeads: true,
    buscandoComments: false,
    // Influenciadores
    qInfluencers: 'dicas de ingles',
    faixaSeguidores: 'todos',
    influencers: [],
    influencersMeta: null,
    buscandoInfluencers: false,
    // Salvos na sessão
    salvos: new Set(),
  };

  function numCurto(n) {
    const v = Number(n || 0);
    if (v >= 1000000) return (v / 1000000).toFixed(1).replace('.', ',') + 'M';
    if (v >= 1000) return (v / 1000).toFixed(1).replace('.', ',') + 'k';
    return numero(v);
  }

  function custoTexto(meta) {
    if (!meta) return '';
    const partes = [];
    if (meta.provider) partes.push(`${meta.provider}${meta.endpoint ? ' · ' + meta.endpoint : ''}`);
    if (typeof meta.costUsd === 'number') {
      partes.push(meta.costUsd === 0 ? 'US$ 0,00 (grátis)' : `US$ ${meta.costUsd.toFixed(5)}`);
    }
    return partes.join(' · ');
  }

  async function carregarStatus(forcar) {
    if (st.statusCarregado && !forcar) return st.status;
    try {
      st.status = await api('/api/admin/tiktok/status');
    } catch (e) {
      if (e && e.message === 'unauthorized') throw e;
      st.status = { configured: false, error: 'status_erro' };
    }
    st.statusCarregado = true;
    return st.status;
  }

  function renderCartaoStatus() {
    const s = st.status;
    if (!s || !s.configured) {
      return el('div', { class: 'cartao cartao--destaque' },
        el('p', { class: 'cartao__rotulo', text: '🔑 Falta só a chave da Monid na Vercel' }),
        el('p', { class: 'cartao__nota', text: 'O código do TikTok Radar já está pronto! Para ligar as buscas reais:' }),
        el('ol', { class: 'acoes-yara' },
          el('li', null, 'Crie uma chave em ', el('a', { href: 'https://app.monid.ai/access/api-keys', target: '_blank', rel: 'noopener', text: 'app.monid.ai/access/api-keys' }), '.'),
          el('li', null, 'Na Vercel → Settings → Environment Variables, adicione ', el('code', { text: 'MONID_API_KEY' }), ' (Production + Preview).'),
          el('li', null, 'Faça o redeploy (ou clique em "Verificar conexão" depois de publicar).')),
        el('div', { class: 'selos' },
          el('button', { type: 'button', class: 'botao botao--pequeno botao--principal', text: 'Verificar conexão', onclick: async () => {
            await carregarStatus(true);
            renderTela();
          } })));
    }
    if (s.valid === false) {
      return el('p', { class: 'aviso' },
        'MONID_API_KEY encontrada, mas a Monid recusou a chave (401). Confira em ',
        el('a', { href: 'https://app.monid.ai/access/api-keys', target: '_blank', rel: 'noopener', text: 'app.monid.ai/access/api-keys' }), '.');
    }
    return el('div', { class: 'cartao' },
      el('div', { class: 'bloco__topo' },
        el('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap' },
          el('span', { class: 'selo tom-ok', text: 'Monid conectada' }),
          s.workspace ? el('span', { class: 'linha__sub', text: `Workspace: ${s.workspace}` }) : null),
        el('button', { type: 'button', class: 'botao botao--pequeno', text: 'Atualizar saldo', onclick: async () => {
          await carregarStatus(true);
          renderTela();
        } })),
      el('div', { class: 'numeros numeros--caixas' },
        el('div', null, el('strong', { text: s.balance != null ? dolares(s.balance) : '—' }), el('span', { text: 'Saldo Monid' })),
        el('div', null, el('strong', { text: '50/h · 200/dia' }), el('span', { text: 'Cota grátis (sft)' })),
        el('div', null, el('strong', { text: 'US$ 0,05' }), el('span', { text: 'Teto por busca' }))));
  }

  function renderSubAbas() {
    const abas = [
      ['videos', `Vídeos virais${st.videos.length ? ` (${st.videos.length})` : ''}`],
      ['comments', `Leads nos comentários${st.commentsResumo ? ` (${st.commentsResumo.quentes + st.commentsResumo.mornos})` : ''}`],
      ['influencers', `Influenciadores${st.influencers.length ? ` (${st.influencers.length})` : ''}`],
    ];
    return el('div', { class: 'tt-abas', role: 'tablist', 'aria-label': 'Modo do TikTok Radar' },
      abas.map(([id, label]) => el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': st.aba === id ? 'true' : 'false',
        class: 'tt-aba' + (st.aba === id ? ' tt-aba--ativa' : ''),
        text: label,
        onclick: () => { st.aba = id; renderTela(); },
      })));
  }

  async function salvarNoCrm(payload, chaveUnica, botaoEl) {
    if (botaoEl) botaoEl.disabled = true;
    try {
      const r = await postar('/api/admin/tiktok/save-lead', payload);
      if (r && r.ok) {
        st.salvos.add(chaveUnica);
        esquecer('crm');
        toast('Salvo no CRM em Leads (etapa Novo)!');
        renderTela();
      } else {
        toast((r && r.message) || 'Não consegui salvar no CRM.', 'erro');
        if (botaoEl) botaoEl.disabled = false;
      }
    } catch (e) {
      if (e && e.message !== 'unauthorized') toast('Não consegui salvar no CRM.', 'erro');
      if (botaoEl) botaoEl.disabled = false;
    }
  }

  // ── ABA 1: VÍDEOS VIRAIS ─────────────────────────────────────────────────
  async function buscarVideos(queryOverride) {
    const q = (queryOverride !== undefined ? queryOverride : st.qVideos).trim();
    if (!q) { toast('Digite um tema para buscar no TikTok.', 'erro'); return; }
    st.qVideos = q;
    st.buscandoVideos = true;
    renderTela();
    try {
      const r = await postar('/api/admin/tiktok/videos', {
        query: q,
        postedWithin: st.postedWithin,
        sortBy: st.sortBy,
        limit: 15,
      });
      if (!r || !r.ok) {
        toast((r && (r.message || r.reason)) || 'Não consegui buscar vídeos agora.', 'erro');
      } else {
        st.videos = Array.isArray(r.videos) ? r.videos : [];
        st.videosMeta = r.meta || null;
        if (!st.videos.length) toast('Nenhum vídeo encontrado para essa busca.');
      }
    } catch (e) {
      if (e && e.message !== 'unauthorized') toast('Erro ao consultar a Monid.', 'erro');
    } finally {
      st.buscandoVideos = false;
      renderTela();
    }
  }

  function abrirComentariosDoVideo(url) {
    st.videoUrl = url;
    st.aba = 'comments';
    renderTela();
    buscarComentarios(url);
  }

  function renderAbaVideos() {
    const inp = el('input', {
      id: 'tt-q-videos', type: 'search', value: st.qVideos, maxlength: '120',
      placeholder: 'Ex.: aprender ingles, quero falar ingles, intercambio...',
      oninput: ev => { st.qVideos = ev.target.value; },
      onkeydown: ev => { if (ev.key === 'Enter') { ev.preventDefault(); buscarVideos(); } },
    });
    const selPeriodo = el('select', { onchange: ev => { st.postedWithin = ev.target.value; } }, [
      ['this-week', 'Esta semana'],
      ['this-month', 'Este mês'],
      ['today', 'Hoje'],
      ['all', 'Qualquer data'],
    ].map(([v, t]) => el('option', { value: v, text: t, selected: st.postedWithin === v })));
    const selOrdem = el('select', { onchange: ev => { st.sortBy = ev.target.value; } }, [
      ['most-liked', 'Mais curtidos'],
      ['relevance', 'Relevância'],
      ['recent', 'Mais recentes'],
    ].map(([v, t]) => el('option', { value: v, text: t, selected: st.sortBy === v })));

    const form = el('div', { class: 'cartao' },
      el('h2', { text: 'Procurar vídeos bombando no nicho' }),
      el('p', { class: 'cartao__nota', text: 'Ache vídeos com muitos comentários sobre inglês e clique em "Caçar leads nos comentários" para extrair quem pediu ajuda ou curso.' }),
      el('div', { class: 'campo' }, el('label', { for: 'tt-q-videos', text: 'Palavra-chave ou hashtag' }), inp),
      el('div', { class: 'tt-chips' }, PRESETS_VIDEOS.map(p => el('button', {
        type: 'button', class: 'tt-chip', text: p,
        onclick: () => { st.qVideos = p; buscarVideos(p); },
      }))),
      el('div', { class: 'linha-campos' },
        el('div', { class: 'campo' }, el('label', { text: 'Período' }), selPeriodo),
        el('div', { class: 'campo' }, el('label', { text: 'Ordenar por' }), selOrdem)),
      el('button', {
        type: 'button', class: 'botao botao--principal botao--largo',
        disabled: st.buscandoVideos,
        onclick: () => buscarVideos(),
      }, icone('busca', 16), st.buscandoVideos ? 'Buscando vídeos na Monid...' : 'Buscar vídeos no TikTok'));

    const res = [];
    if (st.videosMeta) {
      res.push(el('p', { class: 'linha__sub', text: `${st.videos.length} vídeo(s) · ${custoTexto(st.videosMeta)}` }));
    }
    if (st.videos.length) {
      res.push(el('ul', { class: 'lista' }, st.videos.map(v => el('li', { class: 'tt-item' },
        el('div', { class: 'tt-item__topo' },
          el('div', { class: 'linha__texto' },
            el('strong', { class: 'tt-item__titulo', text: v.authorHandle ? `@${v.authorHandle}` : v.authorName }),
            el('span', { class: 'linha__sub', text: `${numCurto(v.views)} views · ${numCurto(v.likes)} likes · ${numCurto(v.commentsCount)} comentários${v.engagementRate ? ` · ${v.engagementRate}% eng.` : ''}` })),
          v.isViral ? el('span', { class: 'selo tom-novo', text: 'Viral' }) : null),
        v.desc ? el('p', { class: 'tt-item__desc', text: v.desc }) : null,
        el('div', { class: 'selos' },
          el('button', { type: 'button', class: 'botao botao--pequeno botao--principal', onclick: () => abrirComentariosDoVideo(v.url || v.id) },
            icone('chat', 15), 'Caçar leads nos comentários'),
          v.url ? el('a', { class: 'botao botao--pequeno', href: v.url, target: '_blank', rel: 'noopener' }, icone('link', 15), 'Abrir vídeo') : null)))));
    }
    return el('div', { class: 'bloco' }, form, ...res);
  }

  // ── ABA 2: LEADS NOS COMENTÁRIOS ─────────────────────────────────────────
  async function buscarComentarios(urlOverride) {
    const target = (urlOverride !== undefined ? urlOverride : st.videoUrl).trim();
    if (!target) { toast('Cole o link ou ID de um vídeo do TikTok.', 'erro'); return; }
    st.videoUrl = target;
    st.buscandoComments = true;
    renderTela();
    try {
      const r = await postar('/api/admin/tiktok/comments', { videoUrl: target, limit: 30 });
      if (!r || !r.ok) {
        toast((r && (r.message || r.reason)) || 'Não consegui ler os comentários desse vídeo.', 'erro');
      } else {
        st.comments = Array.isArray(r.comments) ? r.comments : [];
        st.commentsResumo = r.resumo || { total: st.comments.length, quentes: 0, mornos: 0 };
        st.commentsMeta = r.meta || null;
        if (!st.comments.length) toast('Nenhum comentário retornado para esse vídeo.');
      }
    } catch (e) {
      if (e && e.message !== 'unauthorized') toast('Erro ao ler comentários pela Monid.', 'erro');
    } finally {
      st.buscandoComments = false;
      renderTela();
    }
  }

  function renderAbaComments() {
    const inp = el('input', {
      id: 'tt-video-url', type: 'url', value: st.videoUrl, maxlength: '350',
      placeholder: 'https://www.tiktok.com/@perfil/video/7412345678901234567',
      oninput: ev => { st.videoUrl = ev.target.value; },
      onkeydown: ev => { if (ev.key === 'Enter') { ev.preventDefault(); buscarComentarios(); } },
    });

    const form = el('div', { class: 'cartao' },
      el('h2', { text: 'Extrair leads dos comentários' }),
      el('p', { class: 'cartao__nota', text: 'O radar lê os comentários e destaca automaticamente quem disse "quero aprender inglês", "travo pra falar", "quanto custa" ou pediu ajuda — já com DM pronta para copiar.' }),
      el('div', { class: 'campo' }, el('label', { for: 'tt-video-url', text: 'Link ou ID do vídeo do TikTok' }), inp),
      el('button', {
        type: 'button', class: 'botao botao--principal botao--largo',
        disabled: st.buscandoComments,
        onclick: () => buscarComentarios(),
      }, icone('busca', 16), st.buscandoComments ? 'Lendo comentários e pontuando leads...' : 'Ler comentários e filtrar leads'));

    const blocos = [form];
    if (st.commentsResumo) {
      const filtrados = st.soLeads ? st.comments.filter(c => c.intentLevel !== 'comum') : st.comments;
      blocos.push(el('div', { class: 'numeros numeros--caixas' },
        el('div', null, el('strong', { text: numero(st.commentsResumo.quentes) }), el('span', { text: 'Leads quentes' })),
        el('div', null, el('strong', { text: numero(st.commentsResumo.mornos) }), el('span', { text: 'Leads mornos' })),
        el('div', null, el('strong', { text: numero(st.commentsResumo.total) }), el('span', { text: 'Total lidos' }))));

      blocos.push(el('div', { class: 'bloco__topo' },
        el('p', { class: 'linha__sub', text: `Mostrando ${filtrados.length} de ${st.comments.length}${st.commentsMeta ? ' · ' + custoTexto(st.commentsMeta) : ''}` }),
        el('button', {
          type: 'button', class: 'botao botao--pequeno',
          text: st.soLeads ? 'Mostrar todos os comentários' : 'Filtrar só leads quentes/mornos',
          onclick: () => { st.soLeads = !st.soLeads; renderTela(); },
        })));

      if (!filtrados.length) {
        blocos.push(el('div', { class: 'cartao' },
          el('p', { class: 'cartao__nota', text: 'Nenhum comentário com sinal de intenção forte neste vídeo. Clique em "Mostrar todos os comentários" para revisar manualmente ou teste outro vídeo viral.' })));
      } else {
        blocos.push(el('ul', { class: 'lista' }, filtrados.map(c => {
          const chave = `lead:${c.handle || c.commentId}`;
          const jaSalvo = st.salvos.has(chave);
          const tom = c.intentLevel === 'quente' ? 'tom-ok' : c.intentLevel === 'morno' ? 'tom-atencao' : 'tom-neutro';
          const rotulo = c.intentLevel === 'quente' ? `Quente · ${c.intentScore}` : c.intentLevel === 'morno' ? `Morno · ${c.intentScore}` : 'Comentário';
          const btnSalvar = el('button', {
            type: 'button', class: 'botao botao--pequeno' + (jaSalvo ? '' : ' botao--principal'),
            disabled: jaSalvo,
            text: jaSalvo ? 'Salvo no CRM' : '+ Salvar no CRM',
          });
          btnSalvar.addEventListener('click', () => salvarNoCrm({
            categoria: 'lead',
            handle: c.handle,
            displayName: c.displayName,
            videoUrl: c.videoUrl || st.videoUrl,
            comentario: c.text,
            dm: c.suggestedDm,
            intentLevel: c.intentLevel,
          }, chave, btnSalvar));

          return el('li', { class: 'tt-item' },
            el('div', { class: 'tt-item__topo' },
              el('div', { class: 'linha__texto' },
                el('strong', { class: 'tt-item__titulo', text: c.handle ? `@${c.handle} · ${c.displayName}` : c.displayName }),
                c.matchedSignals && c.matchedSignals.length
                  ? el('span', { class: 'linha__sub', text: c.matchedSignals.join(' · ') })
                  : null),
              el('span', { class: `selo ${tom}`, text: rotulo })),
            el('p', { class: 'tt-item__quote', text: `"${c.text}"` }),
            el('div', { class: 'tt-dm' },
              el('span', { class: 'tt-dm__rotulo', text: 'DM sugerida (pronta para enviar)' }),
              el('p', { class: 'tt-dm__texto', text: c.suggestedDm })),
            el('div', { class: 'selos' },
              el('button', { type: 'button', class: 'botao botao--pequeno', text: 'Copiar DM', onclick: () => copiar(c.suggestedDm, 'DM copiada! Agora é só colar no TikTok.') }),
              c.profileUrl ? el('a', { class: 'botao botao--pequeno', href: c.profileUrl, target: '_blank', rel: 'noopener' }, icone('link', 15), 'Abrir perfil TikTok') : null,
              btnSalvar));
        })));
      }
    }
    return el('div', { class: 'bloco' }, ...blocos);
  }

  // ── ABA 3: INFLUENCIADORES ───────────────────────────────────────────────
  async function buscarInfluencers(queryOverride) {
    const q = (queryOverride !== undefined ? queryOverride : st.qInfluencers).trim();
    if (!q) { toast('Digite um nicho ou @perfil para buscar.', 'erro'); return; }
    st.qInfluencers = q;
    st.buscandoInfluencers = true;
    renderTela();
    const faixas = {
      todos: { minFollowers: 0, maxFollowers: 0 },
      nano: { minFollowers: 1000, maxFollowers: 15000 },
      micro: { minFollowers: 15000, maxFollowers: 100000 },
      medio: { minFollowers: 100000, maxFollowers: 500000 },
    };
    const f = faixas[st.faixaSeguidores] || faixas.todos;
    try {
      const r = await postar('/api/admin/tiktok/influencers', { query: q, limit: 15, ...f });
      if (!r || !r.ok) {
        toast((r && (r.message || r.reason)) || 'Não consegui buscar influenciadores agora.', 'erro');
      } else {
        st.influencers = Array.isArray(r.influencers) ? r.influencers : [];
        st.influencersMeta = r.meta || null;
        if (!st.influencers.length) toast('Nenhum criador encontrado nessa faixa.');
      }
    } catch (e) {
      if (e && e.message !== 'unauthorized') toast('Erro ao consultar a Monid.', 'erro');
    } finally {
      st.buscandoInfluencers = false;
      renderTela();
    }
  }

  function renderAbaInfluencers() {
    const inp = el('input', {
      id: 'tt-q-inf', type: 'search', value: st.qInfluencers, maxlength: '120',
      placeholder: 'Ex.: professor de ingles, intercambio ou @perfil',
      oninput: ev => { st.qInfluencers = ev.target.value; },
      onkeydown: ev => { if (ev.key === 'Enter') { ev.preventDefault(); buscarInfluencers(); } },
    });
    const selFaixa = el('select', { onchange: ev => { st.faixaSeguidores = ev.target.value; } }, [
      ['todos', 'Qualquer tamanho'],
      ['nano', 'Nano (1k–15k · alto engajamento)'],
      ['micro', 'Micro (15k–100k · ideal parceria)'],
      ['medio', 'Médio (100k–500k)'],
    ].map(([v, t]) => el('option', { value: v, text: t, selected: st.faixaSeguidores === v })));

    const form = el('div', { class: 'cartao' },
      el('h2', { text: 'Radar de influenciadores para parceria' }),
      el('p', { class: 'cartao__nota', text: 'Procure criadores do nicho de inglês, intercâmbio ou estudos — ou digite @usuario para inspecionar um perfil específico.' }),
      el('div', { class: 'campo' }, el('label', { for: 'tt-q-inf', text: 'Nicho ou @perfil' }), inp),
      el('div', { class: 'tt-chips' }, PRESETS_INFLUENCERS.map(p => el('button', {
        type: 'button', class: 'tt-chip', text: p,
        onclick: () => { st.qInfluencers = p; buscarInfluencers(p); },
      }))),
      el('div', { class: 'campo' }, el('label', { text: 'Porte do influenciador' }), selFaixa),
      el('button', {
        type: 'button', class: 'botao botao--principal botao--largo',
        disabled: st.buscandoInfluencers,
        onclick: () => buscarInfluencers(),
      }, icone('busca', 16), st.buscandoInfluencers ? 'Procurando criadores na Monid...' : 'Buscar influenciadores'));

    const res = [];
    if (st.influencersMeta) {
      res.push(el('p', { class: 'linha__sub', text: `${st.influencers.length} criador(es) · ${custoTexto(st.influencersMeta)}` }));
    }
    if (st.influencers.length) {
      res.push(el('ul', { class: 'lista' }, st.influencers.map(c => {
        const chave = `inf:${c.handle}`;
        const jaSalvo = st.salvos.has(chave);
        const btnSalvar = el('button', {
          type: 'button', class: 'botao botao--pequeno' + (jaSalvo ? '' : ' botao--principal'),
          disabled: jaSalvo,
          text: jaSalvo ? 'Salvo no CRM' : '+ Salvar no CRM',
        });
        btnSalvar.addEventListener('click', () => salvarNoCrm({
          categoria: 'influenciador',
          handle: c.handle,
          displayName: c.displayName,
          videoUrl: c.topVideoUrl,
          bio: c.bio,
          followers: c.followers,
          tier: c.tier,
          dm: c.suggestedDm,
        }, chave, btnSalvar));

        const metricas = [
          c.followers ? `${numCurto(c.followers)} seguidores` : null,
          c.avgViews ? `média ${numCurto(c.avgViews)} views` : null,
          c.totalLikes ? `${numCurto(c.totalLikes)} likes` : null,
          c.fit,
        ].filter(Boolean).join(' · ');

        return el('li', { class: 'tt-item' },
          el('div', { class: 'tt-item__topo' },
            el('div', { class: 'linha__texto' },
              el('strong', { class: 'tt-item__titulo', text: `@${c.handle} · ${c.displayName}` }),
              el('span', { class: 'linha__sub', text: metricas })),
            el('span', { class: 'selo tom-novo', text: c.tier })),
          c.bio ? el('p', { class: 'tt-item__desc', text: c.bio }) : null,
          el('div', { class: 'tt-dm' },
            el('span', { class: 'tt-dm__rotulo', text: 'Convite de parceria sugerido' }),
            el('p', { class: 'tt-dm__texto', text: c.suggestedDm })),
          el('div', { class: 'selos' },
            el('button', { type: 'button', class: 'botao botao--pequeno', text: 'Copiar convite', onclick: () => copiar(c.suggestedDm, 'Convite de parceria copiado!') }),
            el('a', { class: 'botao botao--pequeno', href: c.profileUrl, target: '_blank', rel: 'noopener' }, icone('link', 15), 'Abrir perfil'),
            c.topVideoUrl ? el('button', { type: 'button', class: 'botao botao--pequeno', text: 'Ver comentários', onclick: () => abrirComentariosDoVideo(c.topVideoUrl) }) : null,
            btnSalvar));
      })));
    }
    return el('div', { class: 'bloco' }, form, ...res);
  }

  function renderTela() {
    if (!aindaEm('tiktok')) return;
    const conteudo = st.aba === 'comments' ? renderAbaComments()
      : st.aba === 'influencers' ? renderAbaInfluencers()
      : renderAbaVideos();
    montar('secao-tiktok',
      el('p', { class: 'secao__sub', text: 'Caça de leads, vídeos virais e influenciadores via Monid API' }),
      renderCartaoStatus(),
      renderSubAbas(),
      conteudo);
  }

  async function telaTikTok() {
    const S = 'secao-tiktok';
    if (!$(S).childElementCount) carregando(S);
    try {
      await carregarStatus(false);
    } catch (e) {
      if (e && e.message === 'unauthorized') return;
    }
    renderTela();
  }

  return {
    titulos: { tiktok: 'TikTok Radar' },
    telas: { tiktok: telaTikTok },
  };
};
