/* Christmas skin: 17 to 25 December 2026, America/Campo_Grande. */
(() => {
  'use strict';
  const start = Date.parse('2026-12-17T00:00:00-04:00');
  const end = Date.parse('2026-12-26T00:00:00-04:00');
  const root = document.documentElement;
  let timer;
  function refresh() {
    window.clearTimeout(timer);
    const now = Date.now();
    root.toggleAttribute('data-capy-natal', now >= start && now < end);
    if (now < end) timer = window.setTimeout(refresh, Math.min(3600000, (now < start ? start : end) - now));
  }
  window.addEventListener('pageshow', refresh);
  refresh();
})();
