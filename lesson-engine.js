/**
 * lesson-engine.js — Shared interactive lesson engine for Capy Yara Adventures
 * Powers aula_20..aula_34 with .le-exa Midnight Liquid Glass flip cards,
 * expressions, dynamic practice quiz, speak cards, tabs, CapySound & OpenAI TTS.
 */

// ── STATE ────────────────────────────────────────────────────────────────────
let _pracIdx = 0, _pracScore = 0, _pracStreak = 0, _pracTotal = 0, _shuffledQs = [];
let _pracXpAwarded = false;
let _sectionsDone = 0, _totalSections = 5;
const _learnedSets = {};
const _speakDone = new Set();
const _exprShown = new Set();
const _markedKeys = new Set();
let _SPEAK_DATA = [];
window._SPEAK_DATA = _SPEAK_DATA;

// ── SCOPED .le-exa STYLES (injected once across all lesson pages) ───────────
function _ensureLessonEngineStyles() {
  if (document.getElementById('lesson-engine-exa-styles')) return;
  const style = document.createElement('style');
  style.id = 'lesson-engine-exa-styles';
  style.textContent = `
    .le-exa { position:relative; overflow:hidden; border-radius:26px; padding:20px 18px 18px; color:#fff;
      background:radial-gradient(120% 80% at 50% 0%,#0b2a55 0%,#03122b 65%,#010818 100%);
      box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 18px 40px -18px rgba(0,31,63,.7); }
    .le-topo { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; font-size:12px; font-weight:800; color:#a9bdd6; }
    .le-chip { display:inline-flex; align-items:center; gap:5px; padding:4px 11px; border-radius:9999px; background:rgba(255,255,255,.1); color:#fff; font-weight:800; font-size:12px; }
    .le-chip.fogo { background:linear-gradient(135deg,#f97316,#ec4899); }
    .le-barra { height:8px; border-radius:9999px; background:rgba(255,255,255,.14); overflow:hidden; margin:12px 0 16px; }
    .le-barra i { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,#f472b6,#ec4899); transition:width .35s ease; }
    .le-qbox { border-radius:20px; padding:18px 16px; margin-bottom:16px; background:rgba(255,255,255,.06);
      box-shadow:inset 0 1px 0 rgba(255,255,255,.14); font-size:18px; line-height:1.4; font-weight:800; color:#fff; }
    .le-opts { display:grid; grid-template-columns:1fr; gap:10px; counter-reset:lexa; }
    @media (min-width:640px) { .le-opts { grid-template-columns:1fr 1fr; } }
    .le-exa .opt-btn.le-op { counter-increment:lexa; display:flex; align-items:center; gap:12px; width:100%; min-height:58px; text-align:left;
      padding:11px 14px; border-radius:18px; border:0 !important; font-size:15px; font-weight:700; color:#fff; cursor:pointer;
      background:rgba(255,255,255,.1); box-shadow:inset 0 1px 0 rgba(255,255,255,.2); transition:all .15s ease; }
    .le-exa .opt-btn.le-op::before { content:counter(lexa,upper-alpha); flex-shrink:0; width:30px; height:30px; border-radius:10px; display:grid; place-items:center;
      background:rgba(255,255,255,.15); font-weight:900; font-size:13px; }
    .le-exa .opt-btn.le-op:hover:not([disabled]) { background:rgba(236,72,153,.24); box-shadow:inset 0 0 0 2px #f472b6; }
    .le-exa .opt-btn.le-op:active:not([disabled]) { transform:scale(.98); }
    .le-exa .opt-btn.le-op.correct { background:#d6f5e7 !important; color:#003d27 !important; box-shadow:inset 0 0 0 3px #10b981 !important; }
    .le-exa .opt-btn.le-op.correct::before { background:#10b981; color:#fff; content:'✓'; }
    .le-exa .opt-btn.le-op.wrong { background:#ffe4d1 !important; color:#5a2400 !important; box-shadow:inset 0 0 0 3px #ff8a3d !important; }
    .le-exa .opt-btn.le-op.wrong::before { background:#ff8a3d; color:#fff; }
    .le-exa .opt-btn.le-op[disabled] { cursor:default; }
    .le-fb { margin-top:14px; border-radius:18px; padding:12px 15px; font-size:14px; font-weight:800; line-height:1.4; }
    .le-fb.certo { background:#c9f2df; color:#003d27; }
    .le-fb.quase { background:#ffe4d1; color:#5a2400; }
    /* Flip cards */
    .le-flip { height:166px !important; min-height:166px; }
    .le-flip .flip-card-inner { height:100%; min-height:166px; }
    .le-flip .flip-front, .le-flip .flip-back {
      border:0 !important; border-radius:20px; color:#fff; padding:12px 10px;
      background:radial-gradient(120% 90% at 50% 0%,#0f3266 0%,#051738 72%,#020b1f 100%) !important;
      box-shadow:inset 0 1px 0 rgba(255,255,255,.22), 0 12px 24px -14px rgba(0,31,63,.65);
      transition:box-shadow .2s ease, transform .2s ease;
    }
    .le-flip:hover .flip-front { box-shadow:inset 0 0 0 1.5px rgba(244,114,182,.6), 0 14px 28px -12px rgba(236,72,153,.4); }
    .le-flip .flip-back {
      background:radial-gradient(120% 90% at 50% 0%,#261854 0%,#091638 72%,#020b1f 100%) !important;
      box-shadow:inset 0 0 0 1.5px rgba(244,114,182,.55), 0 12px 24px -14px rgba(139,92,246,.55);
    }
    .le-flip.is-learned .flip-front { box-shadow:inset 0 0 0 2px rgba(52,211,153,.65), 0 12px 24px -14px rgba(16,185,129,.45); }
    .le-flip.is-learned .flip-front::after { content:'✓'; position:absolute; top:8px; right:8px; width:20px; height:20px; border-radius:9999px; display:grid; place-items:center;
      background:#10b981; color:#fff; font-size:11px; font-weight:900; box-shadow:0 4px 10px -2px rgba(16,185,129,.7); }
    .le-audio-pill { display:inline-flex; align-items:center; justify-content:center; gap:5px; min-height:36px; padding:5px 12px; border-radius:9999px; border:0;
      background:rgba(255,255,255,.12); color:#fff; font-weight:800; font-size:12px; cursor:pointer; transition:all .15s ease;
      box-shadow:inset 0 1px 0 rgba(255,255,255,.22); }
    .le-audio-pill:hover { background:rgba(236,72,153,.3); box-shadow:inset 0 0 0 1.5px #f472b6; }
    .le-audio-pill:active { transform:scale(.95); }
    .le-mini-audio { width:32px; height:32px; border-radius:9999px; border:0; display:inline-grid; place-items:center;
      background:rgba(255,255,255,.12); color:#f9a8d4; cursor:pointer; transition:all .15s ease; }
    .le-mini-audio:hover { background:rgba(236,72,153,.32); color:#fff; }
    /* Expressions */
    .le-expr-card { border-radius:24px; padding:18px 20px; color:#fff;
      background:radial-gradient(120% 90% at 15% 0%,#0e2f60 0%,#04132e 68%,#010818 100%);
      box-shadow:inset 0 1px 0 rgba(255,255,255,.18), 0 14px 30px -16px rgba(0,31,63,.65);
      transition:transform .16s ease, box-shadow .16s ease; }
    .le-expr-card:hover { box-shadow:inset 0 0 0 1.5px rgba(244,114,182,.42), 0 16px 34px -14px rgba(0,31,63,.75); }
    .le-expr-trans { border-radius:16px; padding:10px 14px; margin-bottom:10px;
      background:rgba(16,185,129,.18); box-shadow:inset 0 0 0 1.5px rgba(52,211,153,.45); color:#a7f3d0; font-weight:900; font-size:14px; }
    /* Speak */
    .le-speak-prog { border-radius:20px; padding:12px 16px; margin-bottom:12px; color:#fff;
      background:linear-gradient(135deg,#092147,#04132b); box-shadow:inset 0 1px 0 rgba(255,255,255,.15); }
    .le-speak-card { border-radius:22px; padding:14px 16px; color:#fff; display:flex; align-items:center; gap:14px;
      background:radial-gradient(120% 90% at 10% 0%,#0d2c5a 0%,#04132d 70%,#010818 100%);
      box-shadow:inset 0 1px 0 rgba(255,255,255,.16), 0 12px 26px -14px rgba(0,31,63,.65); transition:all .16s ease; }
    .le-speak-card.done { box-shadow:inset 0 0 0 1.5px rgba(52,211,153,.55), 0 12px 26px -14px rgba(16,185,129,.45); }
    .le-speak-card p strong, .le-speak-card p b, .le-speak-card p em { color:#f9a8d4; }
    .le-play-orb { flex-shrink:0; width:48px; height:48px; border-radius:9999px; border:0; color:#fff; cursor:pointer; display:grid; place-items:center;
      background:linear-gradient(135deg,#ec4899,#8b5cf6); box-shadow:inset 0 1px 0 rgba(255,255,255,.4), 0 8px 20px -6px rgba(236,72,153,.65); transition:transform .15s ease; }
    .le-play-orb:hover { filter:brightness(1.08); transform:scale(1.05); }
    .le-play-orb:active { transform:scale(.94); }
    .le-done-pill { display:inline-flex; align-items:center; gap:6px; padding:7px 11px; border-radius:9999px; cursor:pointer; user-select:none;
      background:rgba(255,255,255,.08); color:#cbd5e1; font-size:12px; font-weight:800; transition:all .15s ease; }
    .le-speak-card.done .le-done-pill { background:rgba(16,185,129,.22); color:#6ee7b7; box-shadow:inset 0 0 0 1.5px rgba(52,211,153,.45); }
    /* Confetti */
    .le-confete { position:absolute; top:-16px; width:8px; height:12px; border-radius:2px; pointer-events:none; z-index:6; }
    @media (prefers-reduced-motion: no-preference) {
      .le-exa.treme { animation:leTreme .4s ease; }
      @keyframes leTreme { 0%,100%{transform:translateX(0)} 20%,60%{transform:translateX(-8px)} 40%,80%{transform:translateX(8px)} }
      .le-fb { animation:leSobe .28s ease both; }
      @keyframes leSobe { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
      .le-confete { animation:leCai 1.5s ease-in forwards; }
      @keyframes leCai { to{transform:translate(var(--dx,20px),480px) rotate(540deg);opacity:.15} }
    }
  `;
  document.head.appendChild(style);
}

function _leEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function _leConfete(host, count = 26) {
  if (!host) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cores = ['#ec4899', '#34d399', '#fbbf24', '#38bdf8', '#a78bfa'];
  for (let i = 0; i < count; i++) {
    const c = document.createElement('span');
    c.className = 'le-confete';
    c.style.left = (8 + Math.random() * 84) + '%';
    c.style.background = cores[i % cores.length];
    c.style.setProperty('--dx', ((Math.random() - .5) * 140).toFixed(0) + 'px');
    c.style.animationDelay = (Math.random() * .25).toFixed(2) + 's';
    host.appendChild(c);
    setTimeout(() => c.remove(), 1800);
  }
}

// ── TTS ──────────────────────────────────────────────────────────────────────
function speak(text, lang = 'en-US') {
  const clean = String(text || '').replace(/<[^>]+>/g, '').trim();
  if (!clean) return;
  if (window.CapyVoz && typeof window.CapyVoz.falar === 'function') {
    try { window.CapyVoz.falar(clean, lang); return; } catch (e) {}
  }
  if (!window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = lang; u.rate = 0.9;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
function speakSlow(text, lang = 'en-US') {
  const clean = String(text || '').replace(/<[^>]+>/g, '').trim();
  if (!clean) return;
  if (window.CapyAudio && typeof window.CapyAudio.stop === 'function') {
    try { window.CapyAudio.stop(); } catch (e) {}
  }
  if (!window.speechSynthesis) {
    if (window.speak) window.speak(clean, lang);
    return;
  }
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = lang; u.rate = 0.7;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
function speakRaw(i) {
  const list = window._SPEAK_DATA || _SPEAK_DATA;
  if (!list || !list[i]) return;
  const item = list[i];
  const plain = (typeof item === 'string' ? item : (item.text || '')).replace(/<[^>]+>/g, '').trim();
  if (plain && window.speak) window.speak(plain);
}
function speakRawSlow(i) {
  const list = window._SPEAK_DATA || _SPEAK_DATA;
  if (!list || !list[i]) return;
  const item = list[i];
  const plain = (typeof item === 'string' ? item : (item.text || '')).replace(/<[^>]+>/g, '').trim();
  if (plain) speakSlow(plain);
}
window.speak = speak;
window.speakSlow = speakSlow;
window.speakRaw = speakRaw;
window.speakRawSlow = speakRawSlow;

// ── SECTION PROGRESS ─────────────────────────────────────────────────────────
function markSection(key) {
  if (key) {
    if (_markedKeys.has(key)) return;
    _markedKeys.add(key);
  }
  _sectionsDone = Math.min(_totalSections, _sectionsDone + 1);
  buildSectionDots();
}
window.markSection = markSection;

function buildSectionDots() {
  const c = document.getElementById('section-dots');
  const lbl = document.getElementById('section-label');
  if (!c) return;
  c.innerHTML = '';
  for (let i = 0; i < _totalSections; i++) {
    const d = document.createElement('div');
    d.className = `prog-dot ${i < _sectionsDone ? 'bg-pink-400' : 'bg-white/20'}`;
    c.appendChild(d);
  }
  if (lbl) lbl.textContent = `${_sectionsDone} / ${_totalSections} sections done`;
}

// ── FLIP CARDS ────────────────────────────────────────────────────────────────
function buildFlipCards(data, gridId, countId, barId, setKey, sectionCb) {
  _ensureLessonEngineStyles();
  const grid = document.getElementById(gridId);
  if (!grid || !Array.isArray(data)) return;
  if (!_learnedSets[setKey]) _learnedSets[setKey] = new Set();
  const learnedSet = _learnedSets[setKey];
  grid.innerHTML = '';
  data.forEach((item, i) => {
    const dot = item.dot || 'bg-pink-400';
    const ex = item.ex || item.comp || '';
    const exLabel = item.comp ? 'Comparative' : 'Example';
    const card = document.createElement('div');
    card.className = 'flip-card le-flip' + (learnedSet.has(i) ? ' is-learned' : '');
    card.innerHTML = `
      <div class="flip-card-inner">
        <div class="flip-front flex flex-col items-center justify-center gap-1.5 text-center">
          <div class="text-3xl leading-none">${item.emoji || '📚'}</div>
          <div class="font-black text-white text-sm leading-tight px-1">${_leEsc(item.en)}</div>
          <div class="flex items-center gap-1.5 mt-1">
            <button type="button" class="le-mini-audio" aria-label="Ouvir ${_leEsc(item.en)}">
              <span class="material-symbols-outlined text-base" style="font-variation-settings:'FILL' 1">volume_up</span>
            </button>
            <button type="button" class="le-mini-audio le-mini-slow" aria-label="Ouvir devagar ${_leEsc(item.en)}" title="Devagar">🐢</button>
          </div>
        </div>
        <div class="flip-back flex flex-col items-center justify-center gap-1 text-center">
          <div class="font-black text-white text-sm leading-tight px-1">${_leEsc(item.pt)}</div>${ex ? `<br><div class="text-[10px] text-slate-300 leading-snug px-1.5 line-clamp-3">"${_leEsc(ex)}"</div>` : ''}
          <div class="w-6 h-1 rounded-full ${dot} mt-1"></div>
        </div>
      </div>`;
    const playBtn = card.querySelector('.le-mini-audio:not(.le-mini-slow)');
    if (playBtn) {
      playBtn.addEventListener('click', ev => {
        ev.stopPropagation();
        if (window.speak) window.speak(item.en);
      });
    }
    const slowBtn = card.querySelector('.le-mini-slow');
    if (slowBtn) {
      slowBtn.addEventListener('click', ev => {
        ev.stopPropagation();
        speakSlow(item.en);
      });
    }
    card.addEventListener('click', () => {
      card.classList.toggle('flipped');
      if (card.classList.contains('flipped') && !learnedSet.has(i)) {
        learnedSet.add(i);
        card.classList.add('is-learned');
        if (window.CapySound && typeof window.CapySound.correct === 'function' && learnedSet.size === data.length) {
          window.CapySound.correct();
        }
        updateFlipProgress(learnedSet, countId, barId, data.length, sectionCb);
      }
    });
    grid.appendChild(card);
  });
  updateFlipProgress(learnedSet, countId, barId, data.length, null);
}
window.buildFlipCards = buildFlipCards;

function updateFlipProgress(set, countId, barId, total, cb) {
  const n = set.size;
  const safeTotal = total || 1;
  const countEl = document.getElementById(countId);
  const barEl = document.getElementById(barId);
  if (countEl) countEl.innerHTML = `${n}<span class="text-sm text-slate-400">/${total}</span>`;
  if (barEl) barEl.style.width = `${Math.round((n / safeTotal) * 100)}%`;
  if (cb) cb(n === total);
}

// ── EXPRESSIONS ───────────────────────────────────────────────────────────────
function buildExpressions(data, gridId, accentColor) {
  _ensureLessonEngineStyles();
  const grid = document.getElementById(gridId);
  if (!grid || !Array.isArray(data)) return;
  grid.innerHTML = '';
  data.forEach((e, i) => {
    const card = document.createElement('div');
    card.className = 'le-expr-card';
    card.innerHTML = `
      <div class="flex items-start gap-4 sm:gap-5">
        <div class="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-3xl flex-shrink-0" style="box-shadow:inset 0 1px 0 rgba(255,255,255,.2)">${e.emoji || '💬'}</div>
        <div class="flex-1 min-w-0">
          <div class="flex items-start justify-between gap-2 mb-2">
            <h3 class="text-lg sm:text-xl font-black text-white leading-snug">"${_leEsc(e.expr)}"</h3>
            <div class="flex items-center gap-1.5 flex-shrink-0">
              <button type="button" class="le-audio-pill le-expr-play" aria-label="Ouvir expressão">
                <span class="material-symbols-outlined text-base" style="font-variation-settings:'FILL' 1">volume_up</span>
              </button>
              <button type="button" class="le-audio-pill le-expr-slow" aria-label="Ouvir devagar" title="Devagar">🐢</button>
            </div>
          </div>
          <button type="button" onclick="toggleExpr(${i})" class="le-audio-pill mb-3 !text-pink-200">
            <span class="material-symbols-outlined text-sm">translate</span>
            <span id="expr-btn-${i}">Ver tradução</span>
          </button>
          <div id="expr-trans-${i}" class="hidden">
            <div class="le-expr-trans">🇧🇷 ${_leEsc(e.pt)}</div>
          </div>
          ${e.example ? `<p class="text-slate-200 text-sm leading-relaxed"><span class="font-extrabold text-pink-300">Exemplo:</span> "${_leEsc(e.example)}"</p>` : ''}
          ${e.meaning ? `<p class="text-slate-400 text-xs mt-1.5 italic">${_leEsc(e.meaning)}</p>` : ''}
        </div>
      </div>`;
    const playBtn = card.querySelector('.le-expr-play');
    if (playBtn) playBtn.addEventListener('click', () => { if (window.speak) window.speak(e.expr); });
    const slowBtn = card.querySelector('.le-expr-slow');
    if (slowBtn) slowBtn.addEventListener('click', () => speakSlow(e.expr));
    grid.appendChild(card);
  });
}
window.buildExpressions = buildExpressions;

function toggleExpr(i) {
  const el = document.getElementById(`expr-trans-${i}`);
  const btn = document.getElementById(`expr-btn-${i}`);
  if (!el) return;
  const hidden = el.classList.toggle('hidden');
  if (btn) btn.textContent = hidden ? 'Ver tradução' : 'Ocultar tradução';
  if (!hidden && !_exprShown.has(i)) {
    _exprShown.add(i);
    if (_exprShown.size >= (window._EXPR_TOTAL || 4)) markSection('expressions');
  }
}
window.toggleExpr = toggleExpr;

// ── ACCORDION ─────────────────────────────────────────────────────────────────
function toggleAccordion(id) {
  const el = document.getElementById(id);
  const arrow = document.getElementById(id + '-arrow');
  if (!el) return;
  el.classList.toggle('hidden');
  if (arrow) arrow.style.transform = el.classList.contains('hidden') ? '' : 'rotate(180deg)';
}
window.toggleAccordion = toggleAccordion;

// ── PRACTICE ──────────────────────────────────────────────────────────────────
function shuffle(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

function buildPractice(data) {
  _ensureLessonEngineStyles();
  const list = Array.isArray(data) ? data : [];
  _shuffledQs = shuffle(list);
  _pracTotal = _shuffledQs.length;
  _pracIdx = 0; _pracScore = 0; _pracStreak = 0;
  updatePracStats();
  renderQuestion();
}
window.buildPractice = buildPractice;

function updatePracStats() {
  const total = _pracTotal || 1;
  const scoreEl = document.getElementById('prac-score');
  const streakEl = document.getElementById('prac-streak');
  const barEl = document.getElementById('prac-bar');
  if (scoreEl) scoreEl.innerHTML = `${_pracScore}<span class="text-sm text-slate-400">/${_pracTotal}</span>`;
  if (streakEl) streakEl.textContent = `🔥 ${_pracStreak}`;
  if (barEl) barEl.style.width = `${Math.round((_pracIdx / total) * 100)}%`;
}

function renderQuestion() {
  const area = document.getElementById('practice-area');
  if (!area) return;
  if (!_pracTotal) {
    area.innerHTML = `<div class="le-exa text-center py-8 text-slate-300 font-bold">Nenhuma questão disponível nesta seção.</div>`;
    return;
  }
  if (_pracIdx >= _pracTotal) { showResult(); return; }
  const q = _shuffledQs[_pracIdx];
  const opts = shuffle(q.opts || []);
  const pctBar = Math.round(((_pracIdx + 1) / _pracTotal) * 100);
  area.innerHTML = `
    <div id="le-prac-card" class="le-exa fade-in">
      <div class="le-topo">
        <span>✏️ Pergunta ${_pracIdx + 1} de ${_pracTotal}</span>
        <span class="flex items-center gap-1.5">
          <span class="le-chip ${_pracStreak >= 2 ? 'fogo' : ''}">🔥 ${_pracStreak}</span>
          <span class="le-chip">✓ ${_pracScore}/${_pracTotal}</span>
        </span>
      </div>
      <div class="le-barra"><i style="width:${pctBar}%"></i></div>
      <div class="le-qbox">${q.q}</div>
      <div class="le-opts" id="le-prac-opts"></div>
      <div id="prac-feedback" class="hidden"></div>
    </div>`;
  const optsWrap = document.getElementById('le-prac-opts');
  opts.forEach(o => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'opt-btn le-op';
    btn.textContent = o;
    btn.addEventListener('click', () => answerPrac(o, q.a, btn));
    optsWrap.appendChild(btn);
  });
}

function answerPrac(chosen, correct, btn) {
  document.querySelectorAll('#le-prac-opts .opt-btn, .opt-btn').forEach(b => b.disabled = true);
  const ok = chosen === correct;
  const fb = document.getElementById('prac-feedback');
  const card = document.getElementById('le-prac-card');
  const currentQ = _shuffledQs[_pracIdx] || {};
  if (ok) {
    btn.classList.add('correct');
    _pracScore++; _pracStreak++;
    if (window.CapySound && typeof window.CapySound.correct === 'function') window.CapySound.correct();
    _showXpPop();
    _leConfete(card, 18);
    if (fb) {
      fb.className = 'le-fb certo';
      fb.innerHTML = `✅ Mandou bem!${currentQ.rule ? ` <span class="font-semibold opacity-90">${_leEsc(currentQ.rule)}</span>` : ''}`;
    }
  } else {
    btn.classList.add('wrong');
    _pracStreak = 0;
    if (window.CapySound && typeof window.CapySound.wrong === 'function') window.CapySound.wrong();
    if (card) { card.classList.remove('treme'); void card.offsetWidth; card.classList.add('treme'); }
    document.querySelectorAll('#le-prac-opts .opt-btn').forEach(b => {
      if (b.textContent.trim() === String(correct).trim()) b.classList.add('correct');
    });
    if (fb) {
      fb.className = 'le-fb quase';
      fb.innerHTML = `Quase! Resposta certa: <strong>${_leEsc(correct)}</strong>${currentQ.rule ? ` · <span class="font-semibold opacity-90">${_leEsc(currentQ.rule)}</span>` : ''}`;
    }
  }
  if (fb) fb.classList.remove('hidden');
  _pracIdx++;
  updatePracStats();
  setTimeout(renderQuestion, 1300);
}
window.answerPrac = answerPrac;

function _showXpPop() {
  const pop = document.createElement('div');
  pop.className = 'xp-pop fixed text-sm font-black text-amber-200 rounded-full px-3.5 py-1.5 shadow-xl z-50';
  pop.style.cssText = 'left:50%;top:58%;transform:translateX(-50%);background:linear-gradient(135deg,#0b2a55,#1e1b4b);box-shadow:inset 0 0 0 1.5px rgba(251,191,36,.5),0 10px 24px -8px rgba(0,0,0,.6)';
  pop.textContent = '+5 XP ⚡';
  document.body.appendChild(pop);
  setTimeout(() => pop.remove(), 800);
}

function showResult() {
  const total = _pracTotal || 1;
  const pct = Math.round((_pracScore / total) * 100);
  const overlay = document.getElementById('result-overlay');
  if (window.CapySound && typeof window.CapySound.fanfare === 'function') window.CapySound.fanfare();
  if (overlay) {
    const emoji = document.getElementById('result-emoji');
    const title = document.getElementById('result-title');
    const msg = document.getElementById('result-msg');
    if (emoji) emoji.textContent = pct >= 80 ? '🏆' : pct >= 60 ? '🎉' : '💪';
    if (title) title.textContent = pct >= 80 ? 'Excelente!' : pct >= 60 ? 'Mandou bem!' : 'Continue praticando!';
    if (msg) msg.textContent = `Você acertou ${_pracScore} de ${_pracTotal} (${pct}%).${pct >= 80 ? ' Incrível! 🌟' : pct >= 60 ? ' Ótimo avanço!' : ' Tente mais uma vez para fixar!'}`;
    overlay.classList.remove('hidden');
  }
  markSection('practice');
  if (!_pracXpAwarded && typeof Store !== 'undefined') {
    _pracXpAwarded = true;
    Store.addXP(50);
  }
}

function restartPractice() {
  const overlay = document.getElementById('result-overlay');
  if (overlay) overlay.classList.add('hidden');
  buildPractice(window._PRACTICE_DATA || []);
}
window.restartPractice = restartPractice;

// ── SPEAK ─────────────────────────────────────────────────────────────────────
function _updateSpeakProgress() {
  const bar = document.getElementById('le-speak-bar');
  const lbl = document.getElementById('le-speak-count');
  const total = _SPEAK_DATA.length || 1;
  const done = _speakDone.size;
  if (lbl) lbl.textContent = `${done} / ${_SPEAK_DATA.length} frases praticadas`;
  if (bar) bar.style.width = `${Math.round((done / total) * 100)}%`;
}

function buildSpeak(data, gridId) {
  _ensureLessonEngineStyles();
  _SPEAK_DATA = Array.isArray(data) ? data : [];
  window._SPEAK_DATA = _SPEAK_DATA;
  const grid = document.getElementById(gridId || 'speak-grid');
  if (!grid) return;
  grid.innerHTML = '';

  if (_SPEAK_DATA.length) {
    const prog = document.createElement('div');
    prog.className = 'le-speak-prog';
    prog.innerHTML = `
      <div class="flex items-center justify-between text-xs font-extrabold text-slate-300 mb-2">
        <span>🗣️ Prática em voz alta</span>
        <span id="le-speak-count" class="text-pink-300">${_speakDone.size} / ${_SPEAK_DATA.length} frases praticadas</span>
      </div>
      <div class="le-barra !m-0"><i id="le-speak-bar" style="width:${Math.round((_speakDone.size / _SPEAK_DATA.length) * 100)}%"></i></div>`;
    grid.appendChild(prog);
  }

  _SPEAK_DATA.forEach((s, i) => {
    const isChecked = _speakDone.has(i);
    const div = document.createElement('div');
    div.className = 'le-speak-card' + (isChecked ? ' done' : '');
    div.id = `le-speak-card-${i}`;
    div.innerHTML = `
      <div class="flex items-center gap-2 flex-shrink-0">
        <button type="button" onclick="window.speakRaw(${i})" class="le-play-orb" aria-label="Ouvir frase ${i + 1}">
          <span class="material-symbols-outlined text-2xl" style="font-variation-settings:'FILL' 1">play_arrow</span>
        </button>
        <button type="button" onclick="window.speakRawSlow(${i})" class="le-mini-audio" aria-label="Ouvir devagar" title="Devagar">🐢</button>
      </div>
      <p class="flex-1 min-w-0 text-white font-semibold text-sm sm:text-base leading-relaxed">${typeof s === 'string' ? s : s.text}</p>
      <label class="le-done-pill flex-shrink-0">
        <input type="checkbox" class="speak-check w-4 h-4 accent-emerald-400" ${isChecked ? 'checked' : ''} onchange="markSpeak(${i},this)"/>
        <span>Feito</span>
      </label>`;
    grid.appendChild(div);
  });
}
window.buildSpeak = buildSpeak;

function markSpeak(i, chk) {
  const card = document.getElementById(`le-speak-card-${i}`);
  if (chk.checked) {
    _speakDone.add(i);
    if (card) card.classList.add('done');
    if (window.CapySound && typeof window.CapySound.correct === 'function') window.CapySound.correct();
  } else {
    _speakDone.delete(i);
    if (card) card.classList.remove('done');
  }
  _updateSpeakProgress();
  if (_speakDone.size >= Math.min(6, _SPEAK_DATA.length)) markSection('speak');
}
window.markSpeak = markSpeak;

// ── TABS ──────────────────────────────────────────────────────────────────────
function initTabs(tabNames) {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      tabNames.forEach(t => {
        const el = document.getElementById('tab-' + t);
        if (el) el.classList.toggle('hidden', t !== tab);
      });
    });
  });
}
window.initTabs = initTabs;

// ── INIT ──────────────────────────────────────────────────────────────────────
function initLesson(config) {
  _ensureLessonEngineStyles();
  _totalSections = config.totalSections || 5;
  _sectionsDone = 0;
  _pracXpAwarded = false;
  _markedKeys.clear();
  buildSectionDots();
  initTabs(config.tabs);

  if (config.vocab) {
    buildFlipCards(config.vocab, 'vocab-grid', 'vocab-count', 'vocab-bar', 'vocab', done => { if (done) markSection('vocab'); });
  }
  if (config.expressions) {
    window._EXPR_TOTAL = config.expressions.length;
    buildExpressions(config.expressions, 'expr-grid', config.accentColor || 'violet');
  }
  if (config.practice) {
    window._PRACTICE_DATA = config.practice;
    buildPractice(config.practice);
  }
  if (config.speak) {
    buildSpeak(config.speak, 'speak-grid');
  }
}
window.initLesson = initLesson;
