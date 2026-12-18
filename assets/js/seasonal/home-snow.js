(() => {
  'use strict';
  const start = Date.UTC(2026,11,18,4);
  const end = Date.UTC(2026,11,26,4); // Dec 25 inclusive, Campo Grande.
  const body = document.body;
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
