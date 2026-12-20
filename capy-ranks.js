// Indicadores da jornada. Nunca autoriza equipar, concede XP ou escreve no histórico.
(function () {
  'use strict';
  const ranks = [
    { xp: 0, title: 'Explorador', name: 'Yara' },
    { xp: 100, title: 'Desbravador', name: 'Nina', role: 'a Cartógrafa', image: 'assets/skins/nina-cartografa.png' },
    { xp: 500, title: 'Rastreador', name: 'Bento', role: 'o Repórter', image: 'assets/skins/bento-reporter.png' },
    { xp: 1200, title: 'Guia da Trilha', name: 'Luna' },
    { xp: 2500, title: 'Guardião do Bosque', name: 'Téo' },
    { xp: 5000, title: 'Mestre da Expedição', name: 'Íris' },
    { xp: 10000, title: 'Lenda da Capy', name: 'Atlas' }
  ];
  const count = n => Number.isSafeInteger(n) && n > 0 ? n : 0;
  const fmt = n => n.toLocaleString('pt-BR');

  function journey(state) {
    const xp = count(state.xp);
    const next = ranks.find(rank => rank.xp > xp);
    const rank = next ? ranks[ranks.indexOf(next) - 1] : ranks[ranks.length - 1];
    const remaining = next ? next.xp - xp : 0;
    const streak = count(state.streakDays);
    // Os IDs week_warrior e legend têm duas origens. Não usar como prova de sequência.
    const mini = Array.isArray(state.completedMinis) && state.completedMinis.some(
      item => typeof item === 'string' && /^(?:[a-z]{2}:)?[1-9]\d*_[1-4]$/.test(item));
    const milestones = [
      ['Primeiros Passos', 'Etapa da Trilha', Number(mini), 1],
      ['Faísca', 'Dias em sequência', streak, 3],
      ['Semana Firme', 'Dias em sequência', streak, 7],
      ['Um Mês de Jornada', 'Dias em sequência', streak, 30]
    ];
    return { rank, next, xp, remaining, milestones };
  }
  // Medalhas iniciais são derivadas do histórico já sincronizado da própria conta.
  const badgeIcons = {
    footprint:'M4 16c0-2 1-3 3-3h2l3 2h4a4 4 0 0 1 4 4H4zM9 13V8m5 7v-3M4 16h16',
    calendar_today:'M5 5h14v15H5zM8 3v4m8-4v4M5 10h14m-10 5 2 2 4-4',
    bolt:'M13 2 5 13h6l-1 9 9-12h-6z',
    emoji_events:'M8 4h8v5a4 4 0 0 1-8 0zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 1v6m-4 1h8'
  };
  function starterBadges(state = {}) {
    const byLesson = new Map();
    let distinctSteps = 0;
    for (const key of Array.isArray(state.completedMinis) ? state.completedMinis : []) {
      const match = typeof key === 'string' && /^(?:([a-z]{2}):)?([1-9]\d*)_([1-4])$/.exec(key);
      if (!match) continue;
      // Store.isMiniDone aceita chaves francesas antigas sem prefixo.
      // A faixa 201–242 é reservada ao francês no catálogo legado da Trilha.
      const lessonNumber = Number(match[2]);
      const language = match[1] || (lessonNumber >= 201 && lessonNumber <= 242 ? 'fr' : 'en');
      const id = language + ':' + match[2];
      if (!byLesson.has(id)) byLesson.set(id, new Set());
      const steps = byLesson.get(id);
      if (!steps.has(match[3])) { steps.add(match[3]); distinctSteps++; }
    }
    const days = new Set();
    for (const key of Array.isArray(state.diasPraticados) ? state.diasPraticados : []) {
      if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      const day = new Date(key + 'T00:00:00.000Z');
      if (Number.isFinite(+day) && day.toISOString().slice(0,10) === key) days.add(key);
    }
    let mostSteps = 0;
    for (const steps of byLesson.values()) mostSteps = Math.max(mostSteps, steps.size);
    return [
      ['first-step', 'Primeiro Passo', 'Conclua uma etapa da Trilha.', 'footprint', distinctSteps, 1],
      ['return', 'De Volta!', 'Pratique em dois dias diferentes. Não precisa ser seguido.', 'calendar_today', days.size, 2],
      ['momentum', 'Em Movimento', 'Conclua três etapas diferentes da Trilha.', 'bolt', distinctSteps, 3],
      ['first-lesson', 'Primeira Aula', 'Conclua as quatro etapas de uma mesma lição.', 'emoji_events', mostSteps, 4]
    ].map(([id, title, hint, icon, n, goal]) => ({id, title, hint, icon, current:Math.min(n,goal), goal, earned:n>=goal}));
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { journey, ranks, starterBadges };
    return;
  }
  const host = document.getElementById('capy-expedition');
  if (!host) return;
  const settings = host.dataset.view === 'wardrobe';
  const identity = session => session?.id ? JSON.stringify([String(session.id), session.role === 'guest']) : '';
  const cached = () => {
    try { return identity(JSON.parse(localStorage.getItem('capySession'))); }
    catch { return ''; }
  };
  const opening = cached();
  let owner = '';
  let switched = false;
  let lastView = '';

  function validate() {
    if (owner && (cached() !== owner || identity(Auth.getSession()) !== owner)) {
      switched = true;
      host.textContent = 'A conta mudou. Atualize a página para ver sua jornada.';
    }
    return owner && !switched;
  }

  function render() {
    if (!validate()) return;
    const { rank, next, xp, remaining, milestones } = journey(Store.state);
    const avatar = Auth.getSession().avatar;
    const badges = settings ? [] : starterBadges(Store.state);
    const signature = JSON.stringify([xp, milestones, avatar, badges]);
    if (lastView === signature) return;
    lastView = signature;
    const characters = ranks.filter(r => r.image);
    if (settings) {
      host.innerHTML = `
        <h2>Personagens da expedição</h2>
        <p>Prévia · Atinja a meta para revelar o retrato. Ainda não é possível usar estes personagens no perfil.</p>
        <div class="ce-portraits">${characters.map(r => {
          const locked = xp < r.xp;
          return `<article class="lg-cartao" data-locked="${locked}">
            <div class="ce-portrait-art"><img src="${r.image}" alt="" width="108" height="108" class="${locked ? 'ce-silhouette' : ''}"></div>
            <h3>${r.name}</h3><p>${r.role}</p>
            <small>${r.title} · ${fmt(r.xp)} XP</small>
            <strong>${locked ? 'Falta' + (r.xp - xp === 1 ? '' : 'm') + ' ' + fmt(r.xp - xp) + ' XP' : 'Retrato revelado'}</strong>
          </article>`;
        }).join('')}</div>
        <a href="progress.html">Ver minhas patentes →</a>`;
      return;
    }

    const target = next?.image ? 'revelar ' + next.name : 'chegar a ' + next?.title;
    const goal = next ? `Falta${remaining === 1 ? '' : 'm'} ${fmt(remaining)} XP para ${target}.` : 'Você chegou à última patente!';
    const expanded = host.querySelector('details')?.open;
    host.innerHTML = `
      <div class="ce-hero lg-cartao">
        <div class="ce-top"><div class="ce-avatar">${CapySkins.image(avatar, 84)}</div>
          <div><small>Minha patente · ${fmt(xp)} XP</small><h2>${rank.title}</h2></div>
        </div>
        <div class="ce-line">
          <div><strong>${goal}</strong>
            ${next ? `<progress value="${xp - rank.xp}" max="${next.xp - rank.xp}" aria-label="Progresso até a patente ${next.title}"></progress>` : ''}
          </div>
          ${next?.image ? `<img class="ce-silhouette" src="${next.image}" width="52" height="52" alt="">` : ''}
        </div>
        <details ${expanded ? 'open' : ''}><summary>As 7 patentes</summary>
          <p>Seu XP total define a patente. Ela não mede seu nível de inglês nem depende da sua posição no ranking.</p>
          <ol>${ranks.map(r => `<li ${r === rank ? 'aria-current="step"' : ''}><b>${r.title}</b><span>${fmt(r.xp)} XP</span></li>`).join('')}</ol>
        </details>
        <nav aria-label="Expedição"><a class="lg-chip" href="#medalhas">Medalhas</a><a class="lg-chip" href="settings.html#capy-expedition">Personagens</a><a class="lg-chip" href="leaderboard.html">Ranking</a></nav>
      </div>
      <section class="lg-cartao ce-badges" id="medalhas" aria-labelledby="ce-badges-title">
        <div class="ce-badge-header"><h2 id="ce-badges-title">Primeiras medalhas</h2>
          <span class="lg-chip" aria-live="polite">${badges.filter(b => b.earned).length}/${badges.length} conquistadas</span></div>
        <p>Ganhe medalhas praticando. A primeira vem ao concluir uma etapa, sem meta de XP.</p>
        <ul class="ce-badge-grid">${badges.map(b => `
          <li class="ce-badge" data-badge="${b.id}" data-earned="${b.earned}">
            <span class="ce-badge-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${badgeIcons[b.icon]}"/></svg></span>
            <div><h3>${b.title}</h3><p>${b.hint}</p></div>
            <strong>${b.earned ? '✓ Conquistada' : b.current + ' / ' + b.goal}</strong>
          </li>`).join('')}</ul>
        <a class="lg-botao lg-rosa ce-badge-action" href="learn.html?lang=en">Praticar na Trilha de inglês →</a>
      </section>
      <h2 id="marcos">Marcos da jornada</h2>
      <p>Acompanhe a Trilha e sua sequência atual. As medalhas clássicas continuam na coleção abaixo.</p>
      <div class="ce-marks">${milestones.map(([title, label, n, max]) => `
        <div class="lg-cartao"><strong>${title}</strong><span>${label}</span>
          <b>${n >= max ? '✓ ' : ''}${Math.min(n, max)}/${max}</b>
        </div>`).join('')}</div>`;
  }
  window.addEventListener('storage', event => {
    if (event.key !== 'capySession' && event.key !== null) return;
    validate();
  });
  window.addEventListener('capy:session', validate);
  window.addEventListener('pageshow', validate);
  document.addEventListener('stateChanged', render);
  document.addEventListener('DOMContentLoaded', async () => {
    const session = await Auth.ready();
    owner = identity(session);
    if (!owner || (opening && opening !== owner)) {
      switched = true;
      // Sem sessão (ela expirou, 18/dez/2026) o caminho é entrar de novo, não
      // "confirmar a sessão". Outra conta aberta em outra aba continua pedindo
      // para atualizar a página.
      if (!owner) {
        const texto = document.createElement('p');
        texto.textContent = Auth.sessaoExpirou
          ? 'Sua sessão expirou. Entre de novo para ver sua jornada.'
          : 'Entre na sua conta para ver sua jornada.';
        const entrar = document.createElement('a');
        entrar.className = 'lg-botao lg-rosa';
        entrar.href = (window.CapyAvisoSessao && CapyAvisoSessao.linkEntrar()) || '4_Login_Capy_Yara_Welcomes_You.html';
        entrar.textContent = 'Entrar';
        host.replaceChildren(texto, entrar);
      } else {
        host.textContent = 'A conta mudou. Atualize a página para ver sua jornada.';
      }
      return;
    }
    render();
  });
})();
