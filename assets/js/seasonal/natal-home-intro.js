/**
 * Efeito natalino leve na Home Page (landing.html e 6_Home_Forest_Expedition.html):
 * neve suave caindo ao abrir o site, que desacelera, desaparece e se remove (~9.5s).
 * O trenó da Capy Noel que passava no topo saiu a pedido do Luis (23/dez/2026).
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
    `;
    document.head.appendChild(style);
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

  function run() {
    if (!document.body) return;
    injectStyles();
    startSnow();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true });
  } else {
    run();
  }
})();
