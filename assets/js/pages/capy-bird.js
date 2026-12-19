(() => {
  'use strict';

  const W = 420, H = 480, FLOOR = 456, X = 98, R = 14, GATE_W = 51;
  const STEP = 1 / 120;
  const XP = new Map([[5,10],[10,20],[20,30],[30,40],[50,60]]);
  const REGIONS = [
    { label:'Bosque', sky:'#102743', haze:'#80c4b3', ridge:'#356b70', near:'#133e47', stone:'#244c51', rim:'#a0e2b9', glow:'#c4f4d8' },
    { label:'Cachoeira', sky:'#10284c', haze:'#83c9e3', ridge:'#315e7f', near:'#1c4365', stone:'#214e64', rim:'#a4e6fc', glow:'#c4f4ff' },
    { label:'Voo noturno', sky:'#0d173a', haze:'#625f99', ridge:'#2d426a', near:'#142d4a', stone:'#213b5c', rim:'#f1a5cc', glow:'#fbcce3' }
  ];
  const QUESTIONS = [
    ['I can ___ over the trees.', 'voar', 'fly', 'fall', 'swim', 'read'],
    ['The bird is ___ the river.', 'sobre', 'above', 'under', 'behind', 'inside'],
    ['Look out! There is a ___ ahead.', 'árvore', 'tree', 'cloud', 'stone', 'bridge'],
    ['Let’s try ___!', 'de novo', 'again', 'never', 'today', 'outside'],
    ['The sky is ___ tonight.', 'limpo', 'clear', 'heavy', 'slow', 'short'],
    ['Can you see the ___?', 'cachoeira', 'waterfall', 'forest', 'mountain', 'trail'],
    ['Go a little ___!', 'mais alto', 'higher', 'slower', 'closer', 'lower'],
    ['Turn ___ at the next tree.', 'à esquerda', 'left', 'right', 'up', 'down'],
    ['The river is very ___ here.', 'largo', 'wide', 'quiet', 'cold', 'deep'],
    ['It is getting ___.', 'escuro', 'dark', 'hot', 'bright', 'early'],
    ['Wait for the ___ to pass.', 'vento', 'wind', 'rain', 'snow', 'fog'],
    ['Can we ___ near the river?', 'pousar', 'land', 'climb', 'start', 'leave']
  ];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const regionOf = score => score >= 12 ? 2 : score >= 5 ? 1 : 0;

  function createFlight(practice = false, random = Math.random) {
    return { practice, random, y:221, vy:0, distance:0, score:0, gates:[], gapCenter:218, dead:false,
      first:true, untilGate:155, awarded:new Set() };
  }
  function flap(f) { if (!f.dead) f.vy = f.practice ? -298 : -329; }
  function hit(f, gate) {
    // Collision follows the rounded gate mouth; the capybara's feathers are decorative.
    const nearX = clamp(X, gate.x, gate.x + GATE_W);
    const nearY = f.y < gate.top ? f.y : gate.top;
    const lowerY = f.y > gate.bottom ? f.y : gate.bottom;
    return (X-nearX)**2 + (f.y-nearY)**2 < R**2 || (X-nearX)**2 + (f.y-lowerY)**2 < R**2;
  }
  function step(f, dt) {
    if (f.dead) return [];
    const events = [];
    const speed = f.practice ? 111 : Math.min(224, 124 + f.score * 3);
    f.vy = Math.min(570, f.vy + (f.practice ? 660 : 827) * dt);
    f.y += f.vy * dt;
    f.distance += speed * dt;
    f.untilGate -= speed * dt;
    if (f.untilGate <= 0) {
      const gap = f.practice ? 219 : Math.max(123, 173 - f.score * 2);
      // Limit adjacent vertical jumps as pace rises; first portal is intentionally centered.
      const change = f.first ? 0 : (f.random() * 2 - 1) * (f.practice ? 58 : 74);
      f.gapCenter = clamp(f.gapCenter + change, 124 + gap * .1, FLOOR - 115 - gap * .15);
      f.gates.push({x:f.first ? 302 : W + 10,top:f.gapCenter-gap/2,bottom:f.gapCenter+gap/2,passed:false});
      f.untilGate += (f.first ? 234 : 195) + (f.practice ? 18 : 0);
      f.first = false;
    }
    for (const g of f.gates) g.x -= speed * dt;
    if (f.y - R < 0 || f.y + R > FLOOR || f.gates.some(g => hit(f,g))) {
      f.dead = true; events.push({type:'end'}); return events;
    }
    for (const g of f.gates) if (!g.passed && g.x + GATE_W < X - R) {
      g.passed = true;
      f.score++;
      events.push({type:'point', score:f.score});
      if (!f.practice && XP.has(f.score) && !f.awarded.has(f.score)) {
        f.awarded.add(f.score); events.push({type:'xp', amount:XP.get(f.score)});
      }
    }
    f.gates = f.gates.filter(g => g.x > -GATE_W - 10);
    return events;
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { createFlight, flap, step, regionOf, hit, XP, R, X, FLOOR, GATE_W, STEP };
    return;
  }

  const $ = id => document.getElementById('cb-' + id);
  const stage = $('stage'), canvas = $('canvas');
  if (!stage || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    $('start').disabled = true;
    $('controls').textContent = 'Este navegador não conseguiu abrir o jogo.';
    return;
  }
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key,val) => { try { localStorage.setItem(key,String(val)); } catch {} };
  const count = (key,max) => clamp(Math.floor(Number(read(key)) || 0),0,max);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let best = count('flappyYaraBest', Number.MAX_SAFE_INTEGER);
  let streak = count('flappyQuizStreak', 7);
  let sound = read('capy-bird-sound') === 'on', ac, toastTimer, lastQuestion = -1;
  let mode = 'classic', f = createFlight(), phase = 'ready', region = -1, raf = null, last = null, acc = 0;
  const modeButtons = Array.from(document.querySelectorAll('[data-mode]'));
  const sprite = new Image();
  sprite.onload = () => { if (phase !== 'flying') draw(); };
  sprite.onerror = () => { if (!sprite.src.endsWith('/yara-avatar.png?v=4')) sprite.src = 'yara-avatar.png?v=4'; };
  sprite.src = 'yara.png?v=3';

  function soundLabel() {
    $('sound').setAttribute('aria-pressed', String(sound));
    $('sound').querySelector('span').textContent = sound ? 'on' : 'off';
  }
  function unlockAudio() {
    if (!sound) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!ac && AudioCtx) ac = new AudioCtx();
      if (ac?.state === 'suspended') ac.resume().catch(() => {});
    } catch {}
  }
  function beep(hz, duration = .095, end = hz * .76) {
    if (!sound || ac?.state !== 'running') return;
    try {
      const osc = ac.createOscillator(), gain = ac.createGain(), now = ac.currentTime;
      osc.type = 'sine'; osc.frequency.setValueAtTime(hz, now);
      osc.frequency.exponentialRampToValueAtTime(end, now + duration);
      gain.gain.setValueAtTime(.045, now); gain.gain.exponentialRampToValueAtTime(.001, now + duration);
      osc.connect(gain); gain.connect(ac.destination); osc.start(now); osc.stop(now + duration);
    } catch {}
  }
  function notify(message) {
    clearTimeout(toastTimer); $('toast').hidden = false; $('toast').textContent = message;
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2100);
  }
  function award(xp) {
    try {
      if (typeof Store !== 'undefined' && typeof Store.addXP === 'function') {
        Store.addXP(xp); return true;
      }
    } catch {}
    return false;
  }
  function refreshHUD() {
    $('score').textContent = String(f.score);
    $('best').textContent = String(best);
    const next = regionOf(f.score);
    if (region !== next) {
      region = next;
      $('sector').textContent = REGIONS[next].label;
      document.querySelectorAll('[data-region]').forEach((li, i) => {
        if (i === region) li.setAttribute('aria-current','step'); else li.removeAttribute('aria-current');
      });
    }
  }
  function changePhase(next, focus) {
    phase = next; stage.dataset.state = phase;
    $('ready').hidden = next !== 'ready'; $('paused').hidden = next !== 'paused'; $('ended').hidden = next !== 'ended';
    $('pause').disabled = next !== 'flying';
    modeButtons.forEach(b => { b.disabled = next !== 'ready'; });
    if (focus) focus.focus({preventScroll:true});
    if (next !== 'flying' && raf !== null) { cancelAnimationFrame(raf); raf = null; }
    if (next !== 'flying') draw();
  }
  function lift() { flap(f); beep(405,.07,610); }
  function begin() {
    unlockAudio();
    clearTimeout(toastTimer); $('toast').hidden = true;
    f = createFlight(mode === 'practice'); refreshHUD(); last = null; acc = 0;
    changePhase('flying', canvas); lift(); draw(); raf = requestAnimationFrame(frame);
  }
  function pause() { if (phase === 'flying') changePhase('paused', $('resume')); }
  function resume() {
    if (phase !== 'paused') return;
    unlockAudio(); last = null; acc = 0; changePhase('flying',canvas); raf = requestAnimationFrame(frame);
  }
  function menu() {
    clearTimeout(toastTimer); $('toast').hidden = true;
    f = createFlight(mode === 'practice'); refreshHUD(); changePhase('ready',$('start'));
  }
  function shuffled(values) {
    const a = [...values];
    for (let i=a.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  }
  function quiz() {
    const next = (lastQuestion + 1 + Math.floor(Math.random() * (QUESTIONS.length - 1))) % QUESTIONS.length;
    lastQuestion = next;
    const [sentence, hint, correct, ...others] = QUESTIONS[next];
    $('question').textContent = sentence + ' (' + hint + ')';
    $('feedback').textContent = ''; $('choices').replaceChildren();
    let answered = false;
    for (const word of shuffled([correct,...others])) {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = word;
      $('choices').append(button);
      button.addEventListener('click', () => {
        if (answered || phase !== 'ended') return;
        answered = true;
        for (const el of $('choices').children) {
          el.disabled = true;
          if (el.textContent === correct) el.dataset.result = 'right';
          else if (el === button) el.dataset.result = 'wrong';
        }
        const whole = sentence.replace('___',correct);
        if (word === correct) {
          streak = Math.min(7,streak+1); save('flappyQuizStreak',streak);
          const bonus = streak >= 5 ? 10 : streak >= 3 ? 7 : 5;
          $('feedback').textContent = 'Certo! ' + whole + (award(bonus) ? ' +' + bonus + ' XP' : '');
          beep(820,.15,1050);
        } else {
          streak=0; save('flappyQuizStreak',0); $('feedback').textContent = 'A frase fica: ' + whole;
        }
        $('restart').focus({preventScroll:true});
      });
    }
  }
  function finish() {
    if (phase !== 'flying') return;
    const record = !f.practice && f.score > best;
    if (record) { best = f.score; save('flappyYaraBest',best); }
    if (!f.practice) {
      try { if (typeof Store !== 'undefined') Store.completeActivity('games'); } catch {}
    }
    $('result-tag').textContent = record ? 'NOVO RECORDE' : f.practice ? 'FIM DO TREINO' : 'FIM DO VOO';
    $('result').textContent = f.score + (f.score === 1 ? ' ponto' : ' pontos');
    $('quiz').hidden = f.practice;
    if (!f.practice) quiz();
    refreshHUD(); beep(193,.16,93);
    changePhase('ended', f.practice ? $('restart') : $('choices').firstElementChild);
  }
  function frame(now) {
    raf = null; if (phase !== 'flying') return;
    if (last !== null) acc += clamp((now-last)/1000,0,.05);
    last = now;
    while (acc >= STEP && phase === 'flying') {
      acc -= STEP;
      for (const event of step(f,STEP)) {
        if (event.type === 'point') { refreshHUD(); beep(650,.12,930); }
        if (event.type === 'xp' && award(event.amount)) notify('+' + event.amount + ' XP');
        if (event.type === 'end') finish();
      }
    }
    if (phase === 'flying') { draw(); raf = requestAnimationFrame(frame); }
  }

  const disc = (x,y,r,color) => {ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();};
  function mountain(color, base, height, shift, freq) {
    ctx.beginPath(); ctx.moveTo(0,H);
    for (let x=0;x<=W+8;x+=8) {
      const t = (x+shift) * freq;
      ctx.lineTo(x, base + height*(Math.sin(t)*.61 + Math.sin(t*1.8+2)*.39));
    }
    ctx.lineTo(W,H); ctx.closePath(); ctx.fillStyle=color; ctx.fill();
  }
  function scenery(p, advance) {
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,p.sky); sky.addColorStop(.81,p.haze); sky.addColorStop(1,p.near);
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const moon = ctx.createRadialGradient(315,92,7,315,92,92);
    moon.addColorStop(0,p.glow);moon.addColorStop(.45,'#eafaed4c');moon.addColorStop(1,'#effbff00');
    ctx.fillStyle=moon;ctx.fillRect(213,0,207,190);
    disc(315,92,24,region===2?'#f3dae7':'#e1f6e4');
    for(let i=0;i<39;i++){
      const x=((i*197 + 31-advance*.044)%430+430)%430, y=16+(i*73)%240;
      disc(x,y,i%7===0?1.8:.85,i%3===0?p.glow:'#effff889');
    }
    mountain(p.ridge,229,63,advance*.14,.014);
    if(region===1){
      ctx.fillStyle='#c3f9ff64';ctx.beginPath();ctx.moveTo(272,197);ctx.lineTo(286,196);ctx.lineTo(310,389);ctx.lineTo(253,389);ctx.fill();
      ctx.fillStyle='#d6faff82';ctx.fillRect(274,198,4,154);
    }
    mountain(p.near,323,55,advance*.27,.021);
    ctx.fillStyle='#102b3b';ctx.fillRect(0,FLOOR,W,H-FLOOR);
    ctx.fillStyle=p.rim;ctx.globalAlpha=.56;ctx.fillRect(0,FLOOR,W,1.5);ctx.globalAlpha=1;
    for(let i=0;i<11;i++){
      const x=((i*53-advance*.46)%506+506)%506-45, y=FLOOR-30-i%3*17;
      ctx.fillStyle='#163743';ctx.beginPath();ctx.moveTo(x-13,FLOOR);ctx.lineTo(x,y);ctx.lineTo(x+14,FLOOR);ctx.fill();
    }
  }
  function gatePaint(g,p) {
    const color = ctx.createLinearGradient(g.x,0,g.x+GATE_W,0);
    color.addColorStop(0,p.stone); color.addColorStop(.62,p.near); color.addColorStop(1,p.stone);
    for (const [top,bottom,lip] of [[0,g.top,g.top-8],[g.bottom,FLOOR,g.bottom]]) {
      ctx.fillStyle=color;ctx.fillRect(g.x,top,GATE_W,bottom-top);
      ctx.fillStyle='#ffffff19';ctx.fillRect(g.x+6,top,3,bottom-top);
      ctx.fillStyle='#0b23344d';ctx.fillRect(g.x+GATE_W-5,top,5,bottom-top);
      for(let y=top+20;y<bottom-13;y+=27) { ctx.fillRect(g.x+4,y,GATE_W-8,1); }
      ctx.fillStyle=p.rim;ctx.fillRect(g.x,lip,GATE_W,8);
      ctx.fillStyle='#ffffffa8';ctx.fillRect(g.x+5,lip+1,GATE_W-10,1);
    }
    const middle=(g.top+g.bottom)/2;
    ctx.fillStyle=g.passed?'#ffffff32':p.glow;ctx.beginPath();
    ctx.moveTo(g.x+GATE_W/2,middle-7);ctx.lineTo(g.x+GATE_W/2+5,middle);ctx.lineTo(g.x+GATE_W/2,middle+7);ctx.lineTo(g.x+GATE_W/2-5,middle);ctx.fill();
  }
  function capy(x,y,angle,size,glow) {
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size,size);
    ctx.fillStyle='#ec4899';ctx.beginPath();ctx.moveTo(-13,-2);ctx.quadraticCurveTo(-37,-18,-35,-4);ctx.quadraticCurveTo(-32,10,-10,9);ctx.fill();
    ctx.fillStyle='#f9a8d4';ctx.beginPath();ctx.moveTo(-14,1);ctx.quadraticCurveTo(-31,-9,-29,0);ctx.quadraticCurveTo(-26,8,-13,5);ctx.fill();
    disc(0,0,21,'#092035'); disc(0,0,20,glow);
    ctx.save();ctx.beginPath();ctx.arc(0,0,17.4,0,Math.PI*2);ctx.clip();
    if (sprite.complete && sprite.naturalWidth) ctx.drawImage(sprite,-18,-18,36,36);
    else {
      ctx.fillStyle='#a96342';ctx.fillRect(-18,-18,36,36);disc(-8,-12,4,'#633923');disc(8,-12,4,'#633923');
      disc(0,2,14,'#bd8057');disc(5,7,9,'#946247');disc(3,-4,2.5,'#251d28');disc(11,-2,2,'#251d28');
    }
    ctx.restore();ctx.restore();
  }
  function draw() {
    const p=REGIONS[Math.max(region,0)], at=f.distance;
    scenery(p,at);
    const ready=phase === 'ready';
    for (const g of ready ? [{x:332,top:142,bottom:298,passed:false}] : f.gates) gatePaint(g,p);
    const x=ready?178:X, y=ready?132:f.y;
    if (!reduce.matches) for(let i=0;i<5;i++)
      disc(x-24-i*6,y+(i%2?5:-4)+i*.3,Math.max(.6,2-i*.28),i%2?p.glow:'#f9a8d4bb');
    capy(x,y,ready?-.13:clamp(f.vy/750,-.29,.48),ready?2.28:.92,p.rim);
  }
  function fit() {
    // A stable logical arena keeps collision and scoring identical at all sizes.
    const rect=canvas.getBoundingClientRect(), dpr=Math.min(2,window.devicePixelRatio||1);
    if (!rect.width) return;
    const px=Math.max(1,Math.round(rect.width*dpr)), py=Math.max(1,Math.round(rect.height*dpr));
    if (canvas.width!==px || canvas.height!==py) { canvas.width=px;canvas.height=py; }
    ctx.setTransform(px/W,0,0,py/H,0,0);draw();
  }
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(canvas);
  window.addEventListener('resize',fit);

  $('start').addEventListener('click',begin);
  $('restart').addEventListener('click',begin);
  $('pause').addEventListener('click',pause);
  $('resume').addEventListener('click',resume);
  $('exit').addEventListener('click',menu);
  $('menu').addEventListener('click',() => { menu(); modeButtons.find(b => b.dataset.mode === mode)?.focus(); });
  $('sound').addEventListener('click',() => {sound=!sound; save('capy-bird-sound',sound?'on':'off');soundLabel();unlockAudio();});
  modeButtons.forEach(b => b.addEventListener('click',() => {
    if (phase !== 'ready') return;
    mode=b.dataset.mode;
    for (const btn of modeButtons) btn.setAttribute('aria-pressed',String(btn===b));
    $('ready-tag').textContent = mode==='practice' ? 'TREINO · BOSQUE' : 'ROTA LIVRE · BOSQUE';
    $('mode-note').textContent = mode==='practice'
      ? 'Voe mais devagar em portais largos. Sem XP ou recorde: é só treino.'
      : 'A pista acelera aos poucos. No fim você pode resolver uma frase em inglês.';
  }));
  canvas.addEventListener('pointerdown',e => {
    if (!e.isPrimary || e.button !== 0 || phase !== 'flying') return;
    e.preventDefault();canvas.focus({preventScroll:true});lift();
  });
  document.addEventListener('keydown',e => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (phase==='flying' && (e.key==='Escape' || e.key.toLowerCase()==='p')) {e.preventDefault();pause();return;}
    if (phase==='paused' && e.key.toLowerCase()==='p') {e.preventDefault();resume();return;}
    if (e.code!=='Space' && e.code!=='ArrowUp') return;
    if (e.target.closest?.('button,a,input,textarea,select,[contenteditable]')) return;
    if (phase==='ready' || phase==='flying') {e.preventDefault(); if(phase==='ready')begin();else lift();}
  });
  document.addEventListener('visibilitychange',() => { if(document.hidden)pause(); });
  window.addEventListener('pagehide',pause);
  try {
    const ref = new URL(document.referrer);
    if (ref.origin===location.origin && ref.pathname!==location.pathname) $('back').href=ref.href;
  } catch {}
  soundLabel();refreshHUD();fit();
})();
