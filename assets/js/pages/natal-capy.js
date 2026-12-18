(() => {
  'use strict';
  const button = document.querySelector('[data-cn-snow]');
  const hero = button?.closest('.cn-hero');
  if (!hero) return;
  button.hidden = false;
  button.addEventListener('click', () => {
    const paused = hero.toggleAttribute('data-cn-snow-paused');
    button.setAttribute('aria-pressed', String(paused));
    button.textContent = paused ? 'Retomar neve' : 'Pausar neve';
  });
})();
