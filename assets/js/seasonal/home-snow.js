(() => {
  'use strict';
  const start = Date.UTC(2026, 11, 18, 4);
  const end = Date.UTC(2026, 11, 26, 4); // Dec 25 inclusive, Campo Grande.
  const hero = document.querySelector('.landing-hero');
  const art = hero && hero.querySelector('.hero-art');
  if (!hero || !art || hero.hasAttribute('data-capy-home-snow')) return;
  if (Date.now() < start || Date.now() >= end || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const make = (kind, className) => { const node = document.createElement(kind); node.className = className; return node; };
  const layer = make('div', 'capysnow-layer');
  const glints = make('div', 'capysnow-glints');
  layer.setAttribute('aria-hidden', 'true');
  glints.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 5; i++) { const star = make('i',''); star.textContent = '✦'; glints.append(star); }
  const controls = make('div', 'landing-wrap capysnow-controls');
  const toggle = make('button','');
  toggle.type = 'button';
  toggle.textContent = 'Neve animada';
  toggle.setAttribute('aria-pressed', 'true');
  controls.append(toggle);
  hero.prepend(layer);
  art.append(glints);
  hero.append(controls);
  hero.setAttribute('data-capy-home-snow', '');
  let active = true;
  toggle.addEventListener('click', () => {
    active = !active;
    hero.toggleAttribute('data-capy-snow-paused', !active);
    toggle.setAttribute('aria-pressed', String(active));
  });
  function expire() {
    if (Date.now() < end) return;
    for (const node of [layer, glints, controls]) node.remove();
    hero.removeAttribute('data-capy-home-snow');
    hero.removeAttribute('data-capy-snow-paused');
    document.removeEventListener('visibilitychange', expire);
    window.removeEventListener('pageshow', expire);
  }
  document.addEventListener('visibilitychange', expire);
  window.addEventListener('pageshow', expire);
  window.setTimeout(expire, Math.max(0, end - Date.now()));
})();
