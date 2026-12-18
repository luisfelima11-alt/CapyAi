/**
 * Pop-up sazonal de Natal — Capy English
 * Aparece automaticamente a cada nova visita (1x por sessão, com opção "Não mostrar hoje")
 * chamando o aluno para o Jogo de Natal, Mini-Trilha de Festas, Mini-Curso Holidays e Skins 3D.
 * Forçar visualização em qualquer página: adicione ?natal_popup=1 na URL.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__capyNatalPopupInit) return;
  window.__capyNatalPopupInit = true;

  const SEASON_END_MS = Date.parse('2027-01-08T03:00:00Z');
  const SESSION_KEY = 'capyNatalPopupSeen';
  const MUTE_DAY_KEY = 'capyNatalPopupMuteDay';

  const params = new URLSearchParams(window.location.search || '');
  const forceShow = params.get('natal_popup') === '1';

  if (!forceShow && Date.now() > SEASON_END_MS) return;

  const pathname = (window.location.pathname || '/').toLowerCase();
  const file = pathname.split('/').pop() || '';

  // Nunca atrapalhar login, admin, área do professor, exercícios ativos nem páginas já natalinas.
  const BLOCKED_RE = /^(admin|4_login|set-password|account|professor|turma|teacher_homework|lessons\.html|placement_test|ai_chat|board|classes_holidays|holidays_aula_|learn_holidays|santa_gift_rush_game|natal\.html)/i;
  if (!forceShow && BLOCKED_RE.test(file)) return;

  // Em classes.html usa notificação flutuante não-bloqueante para nunca cobrir busca/filtros.
  const FLOATING_ONLY = !forceShow && file === 'classes.html';

  // O pop-up que cobre a tela e o botão "Especial de Natal" ficam só na vitrine
  // (Início e Explorar). Na trilha, nas aulas e nas ferramentas eles cobriam o
  // conteúdo e os botões de estudo; a trilha já tem o próprio cartão de Natal.
  const VITRINE = /^(|6_home_forest_expedition\.html|explorar\.html)$/.test(file);
  if (!forceShow && !VITRINE && !FLOATING_ONLY) return;

  // Altura que a barra de baixo do celular ocupa (a cápsula do Liquid Glass
  // flutua 12px acima da borda). Medida, não chutada.
  function alturaDaBarra() {
    let maior = 0;
    document.querySelectorAll('nav, [class*="bottom-0"]').forEach(el => {
      const st = getComputedStyle(el);
      if (st.position !== 'fixed' || st.display === 'none' || st.visibility === 'hidden') return;
      const r = el.getBoundingClientRect();
      if (r.height < 30 || r.width < innerWidth * 0.7 || r.height > innerHeight * 0.4) return;
      if (innerHeight - r.bottom > 48 || r.top >= innerHeight) return;
      maior = Math.max(maior, innerHeight - r.top);
    });
    return maior;
  }
  function acimaDaBarra(node) {
    if (!node || innerWidth >= 768) { if (node) node.style.bottom = ''; return; }
    const barra = alturaDaBarra();
    node.style.bottom = barra ? (barra + 12) + 'px' : '';
  }
  window.addEventListener('resize', () => { acimaDaBarra(fabEl); acimaDaBarra(toastEl); });

  function todayBR() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function isMutedToday() {
    try { return localStorage.getItem(MUTE_DAY_KEY) === todayBR(); } catch (e) { return false; }
  }
  function isSeenThisSession() {
    try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) { return false; }
  }
  function markSeen() {
    try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (e) {}
  }
  function muteToday() {
    markSeen();
    try { localStorage.setItem(MUTE_DAY_KEY, todayBR()); } catch (e) {}
  }

  const ITEMS = [
    {
      emoji: '🎁',
      badge: '2x 🫐 + Medalha',
      title: 'Jogo: Capy Noel — Entrega de Presentes',
      sub: 'Pegue os presentes certos em inglês caindo do trenó!',
      href: 'santa_gift_rush_game.html',
      accent: 'linear-gradient(135deg, rgba(225,29,72,.35), rgba(245,158,11,.24))',
      border: 'rgba(251,113,133,.5)'
    },
    {
      emoji: '❄️',
      badge: '5 episódios',
      title: 'Mini-Trilha Especial de Festas',
      sub: '20 mini-desafios de Thanksgiving, Natal e Ano Novo',
      href: 'learn_holidays.html',
      accent: 'linear-gradient(135deg, rgba(16,185,129,.3), rgba(14,165,233,.22))',
      border: 'rgba(52,211,153,.45)'
    },
    {
      emoji: '🎄',
      badge: '3 aulas grátis',
      title: 'Mini-Curso English for the Holidays',
      sub: 'Aulas completas com áudio, flashcards, padrões e quiz',
      href: 'classes_holidays.html',
      accent: 'linear-gradient(135deg, rgba(185,28,28,.32), rgba(6,78,59,.34))',
      border: 'rgba(248,113,113,.42)'
    },
    {
      emoji: '🎅',
      badge: '6 Skins 3D',
      title: 'Skins de Natal da Capy Yara',
      sub: 'Vista Capy Noel, Rena, Duende, Boneco de Neve e mais',
      href: 'shop.html',
      accent: 'linear-gradient(135deg, rgba(139,92,246,.28), rgba(236,72,153,.24))',
      border: 'rgba(196,181,253,.42)'
    }
  ];

  function injectStyles() {
    if (document.getElementById('capy-natal-popup-css')) return;
    const style = document.createElement('style');
    style.id = 'capy-natal-popup-css';
    style.textContent = `
      .cnp-backdrop {
        position: fixed; inset: 0; z-index: 99990;
        background: rgba(2, 8, 23, 0.74);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        display: flex; align-items: center; justify-content: center;
        padding: 16px;
        animation: cnpFade .24s ease both;
      }
      .cnp-card {
        position: relative; width: 100%; max-width: 470px; max-height: 92vh; overflow-y: auto;
        border-radius: 28px;
        background:
          radial-gradient(circle at 12% 0%, rgba(244,63,94,.34), transparent 52%),
          radial-gradient(circle at 92% 100%, rgba(16,185,129,.3), transparent 52%),
          linear-gradient(160deg, #0b1636 0%, #170d2b 58%, #071e24 100%);
        border: 1.5px solid rgba(253, 164, 175, 0.36);
        box-shadow: 0 28px 70px -16px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.25);
        color: #fff;
        padding: 22px 20px 18px;
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        animation: cnpPop .3s cubic-bezier(.22,1,.36,1) both;
      }
      .cnp-close {
        position: absolute; top: 14px; right: 14px;
        width: 36px; height: 36px; border-radius: 999px;
        border: 1px solid rgba(255,255,255,.22);
        background: rgba(255,255,255,.1);
        color: #fff; font-weight: 900; font-size: 16px;
        cursor: pointer; display: grid; place-items: center;
        transition: background .15s, transform .15s;
      }
      .cnp-close:hover { background: rgba(255,255,255,.22); transform: scale(1.06); }
      .cnp-head { display: flex; align-items: center; gap: 14px; padding-right: 36px; margin-bottom: 14px; }
      .cnp-avatar {
        width: 66px; height: 66px; border-radius: 20px; object-fit: cover; flex-shrink: 0;
        border: 2px solid rgba(253,224,71,.7); background: #ffd8dc;
        box-shadow: 0 10px 24px -6px rgba(225,29,72,.55);
      }
      .cnp-kicker {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 3px 10px; border-radius: 999px;
        background: rgba(225,29,72,.28); border: 1px solid rgba(253,164,175,.45);
        color: #fecdd3; font-size: 10px; font-weight: 900;
        text-transform: uppercase; letter-spacing: .1em;
      }
      .cnp-title { margin: 5px 0 3px; font-size: 21px; line-height: 1.15; font-weight: 900; color: #fff; }
      .cnp-sub { margin: 0; font-size: 12.5px; line-height: 1.4; color: #cbd5e1; font-weight: 600; }
      .cnp-list { display: grid; gap: 9px; margin: 14px 0 14px; }
      .cnp-item {
        display: flex; align-items: center; gap: 12px;
        padding: 11px 13px; border-radius: 18px;
        text-decoration: none; color: #fff;
        border: 1px solid rgba(255,255,255,.16);
        transition: transform .16s ease, filter .16s ease;
      }
      .cnp-item:hover { transform: translateY(-2px); filter: brightness(1.1); }
      .cnp-item:focus-visible, .cnp-close:focus-visible, .cnp-btn:focus-visible, .cnp-fab:focus-visible {
        outline: 3px solid #fde047; outline-offset: 2px;
      }
      .cnp-ico {
        width: 42px; height: 42px; border-radius: 14px;
        background: rgba(255,255,255,.12);
        display: grid; place-items: center; font-size: 22px; flex-shrink: 0;
      }
      .cnp-meta { flex: 1; min-width: 0; }
      .cnp-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .cnp-item-title { font-size: 13.5px; font-weight: 900; line-height: 1.25; color: #fff; }
      .cnp-pill {
        font-size: 9.5px; font-weight: 900; padding: 2px 7px; border-radius: 999px;
        background: rgba(253,224,71,.22); color: #fef08a; border: 1px solid rgba(253,224,71,.38);
      }
      .cnp-item-sub { display: block; font-size: 11.5px; color: #e2e8f0; opacity: .88; margin-top: 2px; line-height: 1.3; }
      .cnp-arrow { font-weight: 900; color: rgba(255,255,255,.75); font-size: 15px; flex-shrink: 0; }
      .cnp-foot {
        display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
        padding-top: 8px; border-top: 1px solid rgba(255,255,255,.1);
      }
      .cnp-btn {
        background: transparent; border: 0; color: #cbd5e1;
        font-size: 12px; font-weight: 700; cursor: pointer; padding: 6px 10px; border-radius: 10px;
      }
      .cnp-btn:hover { color: #fff; background: rgba(255,255,255,.08); }
      .cnp-btn-primary {
        background: linear-gradient(135deg, #e11d48, #10b981);
        color: #fff; font-weight: 900; padding: 9px 16px; border-radius: 14px;
        text-decoration: none; font-size: 12.5px;
      }
      /* Toast flutuante não-bloqueante (usado em classes.html) */
      .cnp-toast {
        position: fixed; left: 16px; bottom: 86px; z-index: 99980;
        width: calc(100vw - 32px); max-width: 340px;
        border-radius: 22px; padding: 14px 14px 12px;
        background: linear-gradient(145deg, rgba(136,19,55,.96), rgba(6,78,59,.96));
        border: 1.5px solid rgba(253,224,71,.48);
        box-shadow: 0 18px 42px -12px rgba(0,0,0,.75);
        color: #fff; font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        animation: cnpPop .28s cubic-bezier(.22,1,.36,1) both;
      }
      @media (min-width: 768px) { .cnp-toast { left: 104px; bottom: 22px; } }
      /* Botão discreto para reabrir o especial de Natal */
      .cnp-fab {
        position: fixed; left: 14px; bottom: 82px; z-index: 99970;
        display: inline-flex; align-items: center; gap: 7px;
        padding: 9px 14px; border-radius: 999px;
        background: linear-gradient(135deg, #be123c, #047857);
        border: 1.5px solid rgba(253,224,71,.58);
        box-shadow: 0 10px 26px -6px rgba(190,18,60,.65);
        color: #fff; font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        font-size: 12px; font-weight: 900; cursor: pointer;
        transition: transform .16s ease, filter .16s ease;
      }
      .cnp-fab:hover { transform: translateY(-2px) scale(1.03); filter: brightness(1.08); }
      @media (min-width: 768px) { .cnp-fab { left: 104px; bottom: 20px; } }
      @keyframes cnpFade { from { opacity: 0; } to { opacity: 1; } }
      @keyframes cnpPop { from { opacity: 0; transform: translateY(14px) scale(.96); } to { opacity: 1; transform: none; } }
      @media (prefers-reduced-motion: reduce) {
        .cnp-backdrop, .cnp-card, .cnp-toast { animation: none !important; }
        .cnp-item, .cnp-close, .cnp-fab { transition: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  let backdropEl = null;
  let toastEl = null;
  let fabEl = null;

  function removeFab() {
    if (fabEl) { fabEl.remove(); fabEl = null; }
  }

  function mountFab() {
    if (fabEl || isMutedToday()) return;
    if (FLOATING_ONLY) return;
    injectStyles();
    const btn = el('button', 'cnp-fab');
    btn.type = 'button';
    btn.id = 'capy-natal-fab';
    btn.setAttribute('aria-label', 'Abrir Especial de Natal do Capy English');
    btn.textContent = '🎄 Especial de Natal';
    btn.addEventListener('click', () => openModal());
    document.body.appendChild(btn);
    fabEl = btn;
    acimaDaBarra(btn);
  }

  function closeModal(silent) {
    if (backdropEl) { backdropEl.remove(); backdropEl = null; }
    if (!silent) {
      markSeen();
      mountFab();
    }
  }

  function openModal() {
    if (toastEl) { toastEl.remove(); toastEl = null; }
    removeFab();
    if (backdropEl) return;
    injectStyles();

    const backdrop = el('div', 'cnp-backdrop');
    backdrop.id = 'capy-natal-popup';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'cnp-modal-title');

    const card = el('div', 'cnp-card');

    const closeBtn = el('button', 'cnp-close', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Fechar notificação de Natal');
    closeBtn.addEventListener('click', () => closeModal(false));
    card.appendChild(closeBtn);

    const head = el('div', 'cnp-head');
    const img = el('img', 'cnp-avatar');
    img.src = 'assets/skins/santa.png';
    img.alt = 'Capy Noel';
    head.appendChild(img);

    const headCopy = el('div');
    headCopy.appendChild(el('span', 'cnp-kicker', '🎄 Especial de Natal no ar'));
    const h2 = el('h2', 'cnp-title', 'O Natal chegou no Capy English!');
    h2.id = 'cnp-modal-title';
    headCopy.appendChild(h2);
    headCopy.appendChild(el('p', 'cnp-sub', 'Pratique inglês no clima das festas e ganhe 2x Star Berries + medalhas 3D exclusivas!'));
    head.appendChild(headCopy);
    card.appendChild(head);

    const list = el('div', 'cnp-list');
    ITEMS.forEach(item => {
      const a = el('a', 'cnp-item');
      a.href = item.href;
      a.style.background = item.accent;
      a.style.borderColor = item.border;
      a.addEventListener('click', () => markSeen());

      const ico = el('span', 'cnp-ico', item.emoji);
      ico.setAttribute('aria-hidden', 'true');
      a.appendChild(ico);

      const meta = el('span', 'cnp-meta');
      const row = el('span', 'cnp-row');
      row.appendChild(el('span', 'cnp-item-title', item.title));
      row.appendChild(el('span', 'cnp-pill', item.badge));
      meta.appendChild(row);
      meta.appendChild(el('span', 'cnp-item-sub', item.sub));
      a.appendChild(meta);

      const arr = el('span', 'cnp-arrow', '→');
      arr.setAttribute('aria-hidden', 'true');
      a.appendChild(arr);

      list.appendChild(a);
    });
    card.appendChild(list);

    const foot = el('div', 'cnp-foot');
    const muteBtn = el('button', 'cnp-btn', 'Não mostrar hoje');
    muteBtn.type = 'button';
    muteBtn.addEventListener('click', () => {
      muteToday();
      closeModal(true);
    });
    const laterBtn = el('button', 'cnp-btn', 'Agora não');
    laterBtn.type = 'button';
    laterBtn.addEventListener('click', () => closeModal(false));

    const leftBtns = el('div');
    leftBtns.style.display = 'flex';
    leftBtns.style.gap = '4px';
    leftBtns.appendChild(muteBtn);
    leftBtns.appendChild(laterBtn);
    foot.appendChild(leftBtns);

    const goBtn = el('a', 'cnp-btn-primary', '🎁 Jogar Natal →');
    goBtn.href = 'santa_gift_rush_game.html';
    goBtn.addEventListener('click', () => markSeen());
    foot.appendChild(goBtn);

    card.appendChild(foot);
    backdrop.appendChild(card);

    backdrop.addEventListener('click', ev => {
      if (ev.target === backdrop) closeModal(false);
    });

    document.body.appendChild(backdrop);
    backdropEl = backdrop;
  }

  function openFloatingToast() {
    if (toastEl || backdropEl) return;
    injectStyles();
    const box = el('aside', 'cnp-toast');
    box.id = 'capy-natal-toast';
    box.setAttribute('aria-label', 'Especial de Natal do Capy English');

    const top = el('div');
    top.style.display = 'flex';
    top.style.alignItems = 'center';
    top.style.gap = '10px';

    const img = el('img');
    img.src = 'assets/skins/santa.png';
    img.alt = 'Capy Noel';
    img.style.width = '44px';
    img.style.height = '44px';
    img.style.borderRadius = '14px';
    img.style.objectFit = 'cover';
    img.style.background = '#ffd8dc';
    img.style.flexShrink = '0';
    top.appendChild(img);

    const copy = el('div');
    copy.style.flex = '1';
    copy.style.minWidth = '0';
    const t = el('strong', null, '🎄 Especial de Natal no ar!');
    t.style.display = 'block';
    t.style.fontSize = '13px';
    t.style.fontWeight = '900';
    const s = el('span', null, 'Mini-Curso, Mini-Trilha, Jogo 2x 🫐 e 6 Skins 3D.');
    s.style.display = 'block';
    s.style.fontSize = '11.5px';
    s.style.color = '#e2e8f0';
    s.style.marginTop = '2px';
    copy.appendChild(t);
    copy.appendChild(s);
    top.appendChild(copy);

    const x = el('button', 'cnp-btn', '✕');
    x.type = 'button';
    x.setAttribute('aria-label', 'Fechar notificação de Natal');
    x.style.color = '#fff';
    x.style.padding = '4px 8px';
    x.addEventListener('click', () => { markSeen(); box.remove(); toastEl = null; });
    top.appendChild(x);
    box.appendChild(top);

    const actions = el('div');
    actions.style.display = 'flex';
    actions.style.gap = '8px';
    actions.style.marginTop = '10px';
    const openAll = el('button', 'cnp-btn-primary', 'Ver atividades de Natal →');
    openAll.type = 'button';
    openAll.style.border = '0';
    openAll.style.cursor = 'pointer';
    openAll.style.flex = '1';
    openAll.addEventListener('click', () => openModal());
    actions.appendChild(openAll);
    box.appendChild(actions);

    document.body.appendChild(box);
    toastEl = box;
    acimaDaBarra(box);
  }

  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && backdropEl) closeModal(false);
  });

  window.CapyNatalPopup = { open: openModal, close: () => closeModal(false) };

  function boot() {
    if (forceShow) {
      openModal();
      return;
    }
    if (isMutedToday()) return;
    if (isSeenThisSession()) {
      mountFab();
      return;
    }
    setTimeout(() => {
      if (document.visibilityState === 'hidden') return;
      if (FLOATING_ONLY) openFloatingToast();
      else openModal();
    }, 700);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
