/**
 * Efeito natalino leve na Home Page (landing.html e 6_Home_Forest_Expedition.html):
 * 1) Neve suave caindo ao abrir o site, que desacelera, desaparece e se remove (~9.5s).
 * 2) Capy Noel passando num trenó com estrelas douradas no cantinho superior e saindo de cena.
 * Respeita prefers-reduced-motion e não cria rolagem horizontal nem consome CPU após encerrar.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__capyNatalHomeIntroInit) return;
  window.__capyNatalHomeIntroInit = true;

  const SEASON_END_MS = Date.parse('2027-01-08T03:00:00Z');
  const params = new URLSearchParams(window.location.search || '');
  const force = params.get('natal_intro') === '1';

  if (!force && Date.now() > SEASON_END_MS) return;

  // Só roda na Home pública (/, /landing.html) ou na Home do aluno (6_Home_Forest_Expedition.html).
  const p = (window.location.pathname || '/').toLowerCase();
  const isHome = p === '/' || p === '/index.html' || /\/(landing|6_home_forest_expedition)\.html$/i.test(p);
  if (!force && !isHome) return;

  // Respeita acessibilidade de movimento reduzido.
  if (!force && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function injectStyles() {
    if (document.getElementById('capy-natal-home-css')) return;
    const style = document.createElement('style');
    style.id = 'capy-natal-home-css';
    style.textContent = `
      .cnh-stage {
        position: fixed;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
        z-index: 99940;
        transition: opacity 1.8s ease;
      }
      .cnh-stage.is-fading { opacity: 0; }
      .cnh-flake {
        position: absolute;
        top: -16px;
        border-radius: 999px;
        background: radial-gradient(circle at 35% 35%, #ffffff 0%, rgba(186, 230, 253, 0.92) 55%, rgba(125, 211, 252, 0.25) 100%);
        box-shadow: 0 0 8px rgba(56, 189, 248, 0.45);
        will-change: transform, opacity;
        animation: cnhFall var(--dur, 6s) linear var(--del, 0s) forwards;
      }
      @keyframes cnhFall {
        0%   { transform: translate3d(0, -10px, 0); opacity: 0; }
        12%  { opacity: var(--op, 0.85); }
        50%  { transform: translate3d(var(--sway, 18px), 52vh, 0); opacity: var(--op, 0.85); }
        88%  { opacity: var(--op, 0.65); }
        100% { transform: translate3d(calc(var(--sway, 18px) * -0.6), 104vh, 0); opacity: 0; }
      }

      /* Trenó da Capy Noel deslizando no cantinho superior */
      .cnh-sleigh-track {
        position: fixed;
        top: 56px;
        left: 0;
        right: 0;
        height: 150px;
        pointer-events: none;
        overflow: hidden;
        z-index: 99945;
      }
      @media (min-width: 768px) {
        .cnh-sleigh-track { top: 64px; height: 156px; }
      }
      .cnh-sleigh-link {
        position: absolute;
        top: 30px;
        left: 0;
        display: inline-flex;
        align-items: flex-end;
        gap: 0;
        text-decoration: none;
        pointer-events: auto;
        cursor: pointer;
        will-change: transform, opacity;
        transform: translate3d(-280px, 0, 0);
        animation: cnhGlide 8.4s cubic-bezier(.28, .08, .25, 1) 0.45s forwards;
        filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.48));
      }
      .cnh-sleigh-link:hover .cnh-sleigh-bob { transform: scale(1.06); }
      .cnh-sleigh-bob {
        position: relative;
        display: inline-flex;
        align-items: center;
        transition: transform .18s ease;
        animation: cnhBob 1.7s ease-in-out infinite;
      }
      .cnh-capy-head {
        position: absolute;
        left: 60px;
        top: 4px;
        width: 44px;
        height: 44px;
        border-radius: 999px;
        object-fit: cover;
        border: 2px solid #fde047;
        background: #ffd8dc;
        box-shadow: 0 4px 12px rgba(225, 29, 72, 0.55);
      }
      .cnh-bubble {
        position: absolute;
        left: 34px;
        top: -16px;
        padding: 2px 8px;
        border-radius: 999px;
        background: rgba(15, 23, 52, 0.92);
        border: 1px solid rgba(253, 224, 71, 0.65);
        color: #fef08a;
        font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        font-size: 10px;
        font-weight: 900;
        white-space: nowrap;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
      }
      .cnh-spark {
        position: absolute;
        left: -6px;
        top: 38px;
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: #fde047;
        box-shadow: 0 0 10px #fde047, -14px 6px 0 -1px rgba(253, 224, 71, 0.7), -28px -3px 0 -1.5px rgba(125, 211, 252, 0.75), -42px 8px 0 -2px rgba(251, 113, 133, 0.65);
        animation: cnhTwinkle 0.65s ease-in-out infinite alternate;
      }
      @keyframes cnhGlide {
        0%   { transform: translate3d(-260px, 16px, 0) rotate(-3deg); opacity: 0; }
        8%   { opacity: 1; }
        32%  { transform: translate3d(26vw, -2px, 0) rotate(2deg); opacity: 1; }
        65%  { transform: translate3d(64vw, 12px, 0) rotate(-2deg); opacity: 1; }
        92%  { opacity: 1; }
        100% { transform: translate3d(calc(100vw + 260px), -10px, 0) rotate(3deg); opacity: 0; }
      }
      @keyframes cnhBob {
        0%, 100% { transform: translateY(0px); }
        50%      { transform: translateY(-5px); }
      }
      @keyframes cnhTwinkle {
        from { opacity: 0.45; transform: scale(0.85); }
        to   { opacity: 1; transform: scale(1.15); }
      }
    `;
    document.head.appendChild(style);
  }

  function createSleighSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 215 86');
    svg.setAttribute('width', '196');
    svg.setAttribute('height', '78');
    svg.setAttribute('aria-hidden', 'true');

    // Presentinhos empilhados atrás do trenó
    const gift1 = document.createElementNS(ns, 'rect');
    gift1.setAttribute('x', '28'); gift1.setAttribute('y', '28'); gift1.setAttribute('width', '20'); gift1.setAttribute('height', '18'); gift1.setAttribute('rx', '4'); gift1.setAttribute('fill', '#10b981');
    const gift1Rib = document.createElementNS(ns, 'rect');
    gift1Rib.setAttribute('x', '36'); gift1Rib.setAttribute('y', '28'); gift1Rib.setAttribute('width', '4'); gift1Rib.setAttribute('height', '18'); gift1Rib.setAttribute('fill', '#fde047');
    const gift2 = document.createElementNS(ns, 'rect');
    gift2.setAttribute('x', '44'); gift2.setAttribute('y', '22'); gift2.setAttribute('width', '18'); gift2.setAttribute('height', '22'); gift2.setAttribute('rx', '4'); gift2.setAttribute('fill', '#38bdf8');
    const gift2Rib = document.createElementNS(ns, 'rect');
    gift2Rib.setAttribute('x', '51'); gift2Rib.setAttribute('y', '22'); gift2Rib.setAttribute('width', '4'); gift2Rib.setAttribute('height', '22'); gift2Rib.setAttribute('fill', '#ffffff');

    // Corpo vermelho brilhante do trenó
    const body = document.createElementNS(ns, 'path');
    body.setAttribute('d', 'M22 40 C22 57 38 64 62 64 L112 64 C126 64 134 55 137 42 C131 44 123 44 116 39 C110 47 98 48 84 48 L52 48 C40 48 34 38 22 40 Z');
    body.setAttribute('fill', '#e11d48');
    body.setAttribute('stroke', '#fde047');
    body.setAttribute('stroke-width', '2.4');

    // Friso dourado do trenó
    const trim = document.createElementNS(ns, 'path');
    trim.setAttribute('d', 'M32 54 L120 54');
    trim.setAttribute('stroke', '#fef08a');
    trim.setAttribute('stroke-width', '2.5');
    trim.setAttribute('stroke-linecap', 'round');

    // Patins dourados (runners)
    const runner = document.createElementNS(ns, 'path');
    runner.setAttribute('d', 'M16 74 L128 74 C140 74 146 66 142 58');
    runner.setAttribute('fill', 'none');
    runner.setAttribute('stroke', '#fbbf24');
    runner.setAttribute('stroke-width', '4');
    runner.setAttribute('stroke-linecap', 'round');

    const strut1 = document.createElementNS(ns, 'line');
    strut1.setAttribute('x1', '42'); strut1.setAttribute('y1', '64'); strut1.setAttribute('x2', '42'); strut1.setAttribute('y2', '74');
    strut1.setAttribute('stroke', '#fbbf24'); strut1.setAttribute('stroke-width', '3');
    const strut2 = document.createElementNS(ns, 'line');
    strut2.setAttribute('x1', '104'); strut2.setAttribute('y1', '64'); strut2.setAttribute('x2', '104'); strut2.setAttribute('y2', '74');
    strut2.setAttribute('stroke', '#fbbf24'); strut2.setAttribute('stroke-width', '3');

    // Rédeas douradas até a rena
    const reins = document.createElementNS(ns, 'path');
    reins.setAttribute('d', 'M126 48 Q148 44 168 42');
    reins.setAttribute('fill', 'none');
    reins.setAttribute('stroke', '#fde047');
    reins.setAttribute('stroke-width', '1.8');
    reins.setAttribute('stroke-dasharray', '3 2');

    // Rena fofa puxando o trenó
    const deerBody = document.createElementNS(ns, 'ellipse');
    deerBody.setAttribute('cx', '179'); deerBody.setAttribute('cy', '47'); deerBody.setAttribute('rx', '14'); deerBody.setAttribute('ry', '8.5'); deerBody.setAttribute('fill', '#b45309');
    const deerHead = document.createElementNS(ns, 'circle');
    deerHead.setAttribute('cx', '194'); deerHead.setAttribute('cy', '37'); deerHead.setAttribute('r', '7.5'); deerHead.setAttribute('fill', '#b45309');
    const deerNose = document.createElementNS(ns, 'circle');
    deerNose.setAttribute('cx', '202'); deerNose.setAttribute('cy', '37'); deerNose.setAttribute('r', '3.2'); deerNose.setAttribute('fill', '#ef4444');
    const deerAntler = document.createElementNS(ns, 'path');
    deerAntler.setAttribute('d', 'M192 30 L189 21 M192 26 L196 22 M196 30 L200 22');
    deerAntler.setAttribute('stroke', '#fde68a'); deerAntler.setAttribute('stroke-width', '2'); deerAntler.setAttribute('stroke-linecap', 'round');
    const deerLegs = document.createElementNS(ns, 'path');
    deerLegs.setAttribute('d', 'M170 53 L163 64 M176 54 L173 65 M186 53 L194 63 M190 52 L200 59');
    deerLegs.setAttribute('stroke', '#92400e'); deerLegs.setAttribute('stroke-width', '2.8'); deerLegs.setAttribute('stroke-linecap', 'round');
    const deerCollar = document.createElementNS(ns, 'path');
    deerCollar.setAttribute('d', 'M186 42 L192 46');
    deerCollar.setAttribute('stroke', '#10b981'); deerCollar.setAttribute('stroke-width', '3.5'); deerCollar.setAttribute('stroke-linecap', 'round');

    [gift1, gift1Rib, gift2, gift2Rib, body, trim, strut1, strut2, runner, reins, deerLegs, deerBody, deerCollar, deerHead, deerAntler, deerNose]
      .forEach(node => svg.appendChild(node));
    return svg;
  }

  function startSnow() {
    const stage = document.createElement('div');
    stage.className = 'cnh-stage';
    stage.id = 'capy-natal-snow';
    stage.setAttribute('aria-hidden', 'true');

    const count = window.innerWidth < 640 ? 26 : 42;
    for (let i = 0; i < count; i++) {
      const f = document.createElement('span');
      f.className = 'cnh-flake';
      const size = (4 + Math.random() * 6.5).toFixed(1);
      f.style.width = size + 'px';
      f.style.height = size + 'px';
      f.style.left = (Math.random() * 100).toFixed(2) + '%';
      f.style.setProperty('--dur', (4.4 + Math.random() * 4.2).toFixed(2) + 's');
      f.style.setProperty('--del', (Math.random() * 2.4).toFixed(2) + 's');
      f.style.setProperty('--sway', ((Math.random() * 42) - 21).toFixed(0) + 'px');
      f.style.setProperty('--op', (0.45 + Math.random() * 0.45).toFixed(2));
      stage.appendChild(f);
    }

    document.body.appendChild(stage);

    // Após ~7.6s a neve vai sumindo suavemente e para por completo em 9.6s.
    setTimeout(() => stage.classList.add('is-fading'), 7600);
    setTimeout(() => stage.remove(), 9600);
  }

  function startSleigh() {
    const track = document.createElement('div');
    track.className = 'cnh-sleigh-track';
    track.id = 'capy-natal-sleigh';

    const link = document.createElement('a');
    link.className = 'cnh-sleigh-link';
    link.href = 'classes_holidays.html';
    link.setAttribute('aria-label', 'Capy Noel no trenó — ver atividades de Natal');
    link.title = '🎄 Ver Especial de Natal';
    link.addEventListener('click', ev => {
      if (window.CapyNatalPopup && typeof window.CapyNatalPopup.open === 'function') {
        ev.preventDefault();
        window.CapyNatalPopup.open();
      }
    });

    const bob = document.createElement('span');
    bob.className = 'cnh-sleigh-bob';

    const spark = document.createElement('span');
    spark.className = 'cnh-spark';
    spark.setAttribute('aria-hidden', 'true');
    bob.appendChild(spark);

    const bubble = document.createElement('span');
    bubble.className = 'cnh-bubble';
    bubble.textContent = 'Ho ho ho! 🎄';
    bob.appendChild(bubble);

    const img = document.createElement('img');
    img.className = 'cnh-capy-head';
    img.src = 'assets/skins/santa.png';
    img.alt = 'Capy Noel no trenó';
    bob.appendChild(img);

    bob.appendChild(createSleighSvg());
    link.appendChild(bob);
    track.appendChild(link);
    document.body.appendChild(track);

    // Remove o trenó do DOM assim que termina a passagem.
    setTimeout(() => track.remove(), 9300);
  }

  function run() {
    if (!document.body) return;
    injectStyles();
    startSnow();
    startSleigh();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true });
  } else {
    run();
  }
})();
