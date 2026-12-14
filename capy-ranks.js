// Indicadores da jornada. Nunca autoriza equipar, concede XP ou altera a coleção.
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
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { journey, ranks };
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
    const signature = JSON.stringify([xp, milestones, avatar]);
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
        <nav aria-label="Expedição"><a class="lg-chip" href="#marcos">Conquistas</a><a class="lg-chip" href="settings.html#capy-expedition">Personagens</a><a class="lg-chip" href="leaderboard.html">Ranking</a></nav>
      </div>
      <h2 id="marcos">Marcos da jornada</h2>
      <p>Acompanhe a Trilha e sua sequência atual. Suas medalhas ficam na coleção abaixo.</p>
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
    if (!owner || opening !== owner) {
      switched = true;
      host.textContent = 'Confirme sua sessão e atualize a página para ver sua jornada.';
      return;
    }
    render();
  });
})();
