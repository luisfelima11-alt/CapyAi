(() => {
  'use strict';
  const KEY = 'capyTrailPaws2026';
  const START = Date.UTC(2026, 11, 18, 4);
  const END = Date.UTC(2026, 11, 26, 4); // Midnight after Christmas in Campo Grande
  const TTL = 15 * 60 * 1000;
  const active = now => now >= START && now < END;
  const nodeId = (lesson, mini) => 'mini-node-' + lesson + '-' + mini;

  function mark(lesson, mini) {
    const now = Date.now();
    if (!active(now)) return;
    try { sessionStorage.setItem(KEY, JSON.stringify({ lesson, mini, now })); } catch {}
  }

  function show(lang, target, isDone) {
    if (lang !== 'en') return;
    let entry;
    const now = Date.now();
    try {
      entry = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (!entry) return;
      if (!active(now) || now < entry.now || !(now - entry.now < TTL)) {
        sessionStorage.removeItem(KEY);
        return;
      }
      if (!isDone(entry.lesson, entry.mini)) return;
      // Consume on the first confirmed English map render, even at the end of the Trail.
      sessionStorage.removeItem(KEY);
    } catch { return; }
    if (!target || isDone(target.lessonId, target.miniNum)) return;
    const id = nodeId(target.lessonId, target.miniNum);
    if (id === nodeId(entry.lesson, entry.mini)) return;

    const node = document.getElementById(id);
    if (!node || node.disabled) return;
    const paint = () => {
      const button = document.getElementById(id);
      if (!active(Date.now()) || !button || button.disabled || isDone(target.lessonId, target.miniNum)) return;
      const group = document.createElement('span');
      group.className = 'capy-trail-paws';
      group.setAttribute('aria-hidden', 'true');
      const ns = 'http://www.w3.org/2000/svg';
      for (let i = 0; i < 3; i++) {
        const paw = document.createElementNS(ns, 'svg');
        paw.setAttribute('viewBox', '0 0 20 20');
        paw.setAttribute('focusable', 'false');
        const shape = document.createElementNS(ns, 'path');
        shape.setAttribute('d', 'M5 13c0-2 3.1-4.5 5-4.5s5 2.5 5 4.5c0 2-2.2 3.4-5 2.4C7.2 16.4 5 15 5 13ZM3 8a2 2 0 1 1 4 0 2 2 0 0 1-4 0Zm5-3a2 2 0 1 1 4 0 2 2 0 0 1-4 0Zm5 3a2 2 0 1 1 4 0 2 2 0 0 1-4 0Z');
        paw.append(shape);
        group.append(paw);
      }
      button.append(group);
      setTimeout(() => group.remove(), 2200);
    };
    // Let the map's existing scroll-to-next settle. Never scroll or navigate ourselves.
    setTimeout(paint, 650);
  }

  window.CapyTrailPaws = { mark, show };
})();
