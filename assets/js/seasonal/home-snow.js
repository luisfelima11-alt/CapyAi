(() => {
  'use strict';
  const start = Date.UTC(2026,11,18,4);
  const end = Date.UTC(2026,11,26,4); // Dec 25 inclusive, Campo Grande.
  const body = document.body;
  const background = document.querySelector('.lg-home .lg-fundo');
  const greeting = document.querySelector('.lg-home [data-snow-greeting]');
  if (!background || !greeting || background.querySelector('.capysnow-backdrop')) return;
  if (Date.now() < start || Date.now() >= end || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'capysnow-backdrop';
  layer.setAttribute('aria-hidden','true');
  for (let i=0;i<4;i++) { const star=document.createElement('span');star.textContent='✦';layer.append(star); }
  const row = document.createElement('div');
  row.className = 'capysnow-control-row';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'capysnow-toggle';
  toggle.textContent = '❄ Neve animada';
  toggle.setAttribute('aria-pressed','true');
  row.append(toggle);
  background.append(layer);
  greeting.after(row);
  toggle.addEventListener('click', () => {
    const paused = body.toggleAttribute('data-capy-snow-paused');
    toggle.setAttribute('aria-pressed', String(!paused));
  });
  function expire() {
    if (Date.now() < end) return;
    layer.remove();row.remove();body.removeAttribute('data-capy-snow-paused');
    document.removeEventListener('visibilitychange', expire);
    window.removeEventListener('pageshow', expire);
  }
  document.addEventListener('visibilitychange', expire);
  window.addEventListener('pageshow', expire);
  window.setTimeout(expire, Math.max(0,end-Date.now()));
})();
