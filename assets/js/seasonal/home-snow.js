(() => {
  'use strict';
  const start = Date.UTC(2026,11,18,4);
  const end = Date.UTC(2026,11,26,4); // Dec 25 inclusive, Campo Grande.
  const background = document.querySelector('.lg-home .lg-fundo');
  const greeting = document.querySelector('.lg-home [data-snow-greeting]');
  if (!background || !greeting || background.querySelector('.capysnow-backdrop')) return;
  if (Date.now() < start || Date.now() >= end) return;
  const card = document.getElementById('home-curso');
  const svgNS = 'http://www.w3.org/2000/svg';
  function svg(tag,attrs) {
    const node=document.createElementNS(svgNS,tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    return node;
  }
  let lights;
  if (card && !card.querySelector('.capysnow-card-lights')) {
    lights=svg('svg',{class:'capysnow-card-lights',viewBox:'0 0 170 20','aria-hidden':'true',focusable:'false'});
    lights.append(svg('path',{class:'capysnow-wire',d:'M3 4 Q38 16 75 8 T168 4'}));
    [[13,7],[31,11],[49,12],[67,10],[85,7],[103,5],[121,4],[139,4],[157,5]].forEach(([x,y],i)=>{
      const bulb=svg('ellipse',{class:'capysnow-bulb',cx:x,cy:y+2,rx:2.3,ry:3.1});
      bulb.style.setProperty('--bulb',String(i));
      lights.append(bulb);
    });
    card.classList.add('capysnow-lit-card');card.append(lights);
    const removeLights=()=>{
      if(Date.now()<end)return;
      lights.remove();card.classList.remove('capysnow-lit-card');
      window.removeEventListener('pageshow',removeLights);
      document.removeEventListener('visibilitychange',removeLights);
    };
    window.addEventListener('pageshow',removeLights);
    document.addEventListener('visibilitychange',removeLights);
    window.setTimeout(removeLights,Math.max(0,end-Date.now()));
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'capysnow-backdrop';
  layer.setAttribute('aria-hidden','true');
  for (let i=0;i<4;i++) { const star=document.createElement('span');star.textContent='✦';layer.append(star); }
  const row = document.createElement('div');
  row.className = 'capysnow-control-row';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'capysnow-toggle';
  const preference = 'capy-home-snow-off-2026';
  let off = false;
  try { off = localStorage.getItem(preference) === '1'; } catch {}
  function render() {
    // Remova a camada inteira; não dependa de pausar pseudoelementos no compositor.
    if (off) layer.remove();
    else if (!layer.parentNode) background.append(layer);
    toggle.textContent = off ? '❄ Ligar neve' : '❄ Desligar neve';
  }
  row.append(toggle);
  greeting.after(row);
  render();
  toggle.addEventListener('click', () => {
    if (Date.now() >= end) { expire(); return; }
    off = !off;
    render();
    try {
      if (off) localStorage.setItem(preference, '1');
      else localStorage.removeItem(preference);
    } catch {}
  });
  function expire() {
    if (Date.now() < end) return;
    layer.remove();row.remove();
    document.removeEventListener('visibilitychange', expire);
    window.removeEventListener('pageshow', expire);
  }
  document.addEventListener('visibilitychange', expire);
  window.addEventListener('pageshow', expire);
  window.setTimeout(expire, Math.max(0,end-Date.now()));
})();
