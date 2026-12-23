/**
 * Motor interativo das aulas do Mini-Curso "English for the Holidays"
 * (Thanksgiving, Christmas & New Year's Eve) — Capy English.
 */
(function () {
  'use strict';

  const cfg = window.HOLIDAY_LESSON;
  if (!cfg) return;

  const CURSO_KEY = 'capyHolidaysCompleted';
  const DONE_KEY = 'capyHolidaysAula' + cfg.n + 'Done';
  const PASSO_KEY = 'capyHolidaysAula' + cfg.n + 'Passo';

  const ROTA = [
    { id: 'dialogue',    rotulo: '🎭 Diálogo' },
    { id: 'vocab',       rotulo: '🃏 Vocabulário' },
    { id: 'expressions', rotulo: '✨ Expressões' },
    { id: 'patterns',    rotulo: '🧩 Padrões' },
    { id: 'practice',    rotulo: '🎯 Quiz Rápido' },
    { id: 'speak',       rotulo: '🗣️ Prática de Fala' },
  ];

  const creditadas = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(DONE_KEY) || '[]');
    if (Array.isArray(saved)) saved.forEach(s => creditadas.add(s));
  } catch (e) {}

  let passo = 0;
  let dlgComPt = false;
  let dlgRate = 0.92;
  let dlgTocando = false;
  let dlgTurno = 0;
  let patIdx = 0;
  let vocabDone = new Set();
  let exprDone = new Set();
  let speakDone = new Set();

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // A voz da Capy (voz-capy.js: /api/tts pelo CapyAudio, que toca no iPhone), como nas
  // outras aulas; a do navegador só se o voz-capy.js não carregou.
  function speak(text, rate) {
    if (window.CapyVoz) return window.CapyVoz.falar(text, { rate: rate || dlgRate || 0.92 });
    return new Promise(resolve => {
      if (!window.speechSynthesis) { resolve(); return; }
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US';
        u.rate = rate || dlgRate || 0.92;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        window.speechSynthesis.speak(u);
      } catch (e) { resolve(); }
    });
  }

  function stopSpeech() {
    dlgTurno++;
    dlgTocando = false;
    try { if (window.CapyVoz) window.CapyVoz.parar(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    document.querySelectorAll('.dlg-linha').forEach(el => el.classList.remove('tocando'));
    const txt = document.getElementById('dlg-play-txt');
    if (txt) txt.textContent = 'Ouvir o diálogo';
  }

  function getCompletedList() {
    try {
      const arr = JSON.parse(localStorage.getItem(CURSO_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveCourseCompletion() {
    try {
      const arr = getCompletedList();
      if (!arr.includes(cfg.n)) {
        arr.push(cfg.n);
        localStorage.setItem(CURSO_KEY, JSON.stringify(arr));
      }
      if (window.Store) {
        if (typeof Store.addXP === 'function') Store.addXP(60);
        if (arr.includes(1) && arr.includes(2) && arr.includes(3) && typeof Store.unlockBadge === 'function') {
          Store.unlockBadge('holiday_spirit');
        }
      }
    } catch (e) {}
  }

  function paintProgress() {
    const total = ROTA.length;
    const done = creditadas.size;
    const pct = Math.round(((passo + 1) / total) * 100);
    const bar = document.getElementById('rota-preenche');
    if (bar) bar.style.width = pct + '%';
    const tit = document.getElementById('rota-titulo');
    if (tit) tit.textContent = ROTA[passo].rotulo;
    const stepLbl = document.getElementById('rota-passo');
    if (stepLbl) stepLbl.textContent = 'Passo ' + (passo + 1) + ' de ' + total;
    const btnPrev = document.getElementById('rota-voltar');
    if (btnPrev) btnPrev.disabled = passo === 0;
    const btnNext = document.getElementById('rota-avancar');
    if (btnNext) btnNext.disabled = passo === total - 1;

    const heroBar = document.getElementById('section-bar-fill');
    if (heroBar) heroBar.style.width = Math.round((done / total) * 100) + '%';
    const heroLbl = document.getElementById('section-label');
    if (heroLbl) heroLbl.textContent = done + ' / ' + total + ' etapas concluídas';

    const list = document.getElementById('rota-indice-lista');
    if (list) {
      list.innerHTML = ROTA.map((s, i) => {
        const feita = creditadas.has(s.id);
        const atual = i === passo;
        return '<button type="button" class="rota-item" aria-current="' + atual + '" data-ir-passo="' + i + '">'
          + '<span class="rota-num ' + (feita ? 'bg-emerald-600 text-white' : atual ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500') + '">' + (feita ? '✓' : (i + 1)) + '</span>'
          + '<span class="text-sm font-bold ' + (atual ? 'text-rose-700' : 'text-navy') + '">' + esc(s.rotulo) + '</span>'
          + '</button>';
      }).join('');
    }
  }

  function markSection(id) {
    if (creditadas.has(id)) return;
    creditadas.add(id);
    try { localStorage.setItem(DONE_KEY, JSON.stringify([...creditadas])); } catch (e) {}
    if (window.Store && typeof Store.addXP === 'function') Store.addXP(20);
    if (creditadas.size >= 4) saveCourseCompletion();
    paintProgress();
  }

  function irParaPasso(i, opts) {
    if (i < 0 || i >= ROTA.length) return;
    stopSpeech();
    passo = i;
    document.querySelectorAll('[id^="tab-"]').forEach(el => el.classList.add('hidden'));
    const alvo = document.getElementById('tab-' + ROTA[i].id);
    if (alvo) alvo.classList.remove('hidden');
    try { localStorage.setItem(PASSO_KEY, String(i)); } catch (e) {}
    paintProgress();
    const ind = document.getElementById('rota-indice');
    if (ind) ind.classList.add('hidden');
    const indBtn = document.getElementById('rota-indice-btn');
    if (indBtn) indBtn.setAttribute('aria-expanded', 'false');
    if (!opts || opts.rolar !== false) {
      window.scrollTo({ top: Math.max(0, (alvo ? alvo.offsetTop : 0) - 90), behavior: 'smooth' });
    }
  }

  // ── 1. Diálogo ─────────────────────────────────────────────────────────────
  function renderDialogue() {
    const wrap = document.getElementById('dialogue-lines');
    if (!wrap) return;
    wrap.innerHTML = cfg.dialogue.map((l, i) => {
      const left = l.side === 'left';
      return '<div class="dlg-linha flex ' + (left ? 'justify-start' : 'justify-end') + '" data-i="' + i + '">'
        + '<div class="dlg-bolha text-sm leading-relaxed ' + (left ? 'bg-rose-50 border-2 border-rose-200 text-navy' : 'bg-navy text-white') + '">'
        + '<div class="text-[11px] font-black opacity-70 mb-0.5">' + esc(l.speaker) + '</div>'
        + '<p class="font-semibold">' + esc(l.en) + '</p>'
        + '<div class="dlg-pt hidden text-xs italic opacity-75 mt-1">' + esc(l.pt) + '</div>'
        + '<button type="button" class="dlg-acao mt-1.5" data-say-line="' + i + '">🔊 ouvir</button>'
        + '</div></div>';
    }).join('');
  }

  async function playFullDialogue() {
    if (dlgTocando) { stopSpeech(); return; }
    stopSpeech();
    dlgTocando = true;
    const meu = dlgTurno;
    const txt = document.getElementById('dlg-play-txt');
    if (txt) txt.textContent = 'Parar áudio';
    for (let i = 0; i < cfg.dialogue.length; i++) {
      if (meu !== dlgTurno) return;
      document.querySelectorAll('.dlg-linha').forEach(el => el.classList.remove('tocando'));
      const row = document.querySelector('.dlg-linha[data-i="' + i + '"]');
      if (row) row.classList.add('tocando');
      await speak(cfg.dialogue[i].en, dlgRate);
    }
    if (meu === dlgTurno) stopSpeech();
  }

  // ── 2. Vocabulário ─────────────────────────────────────────────────────────
  function renderVocab() {
    const grid = document.getElementById('vocab-grid');
    if (!grid) return;
    grid.innerHTML = cfg.vocab.map((v, i) =>
      '<button type="button" class="flip-card h-32 text-left w-full" data-vocab-idx="' + i + '" aria-label="Virar carta ' + esc(v.en) + '">'
      + '<div class="flip-card-inner h-full">'
      + '<div class="flip-front h-full border-2 border-rose-200 bg-white rounded-2xl flex flex-col items-center justify-center p-2.5 gap-1 shadow-sm">'
      + '<span class="text-2xl" aria-hidden="true">' + esc(v.emoji) + '</span>'
      + '<span class="font-black text-navy text-xs sm:text-sm text-center leading-tight">' + esc(v.en) + '</span>'
      + '<span class="text-[10px] font-bold text-rose-500">Toque para virar</span>'
      + '</div>'
      + '<div class="flip-back h-full bg-gradient-to-br from-rose-600 to-red-700 text-white rounded-2xl flex flex-col items-center justify-center p-2.5 text-center gap-1">'
      + '<span class="font-black text-xs sm:text-sm leading-tight">' + esc(v.pt) + '</span>'
      + '<span class="text-[10px] italic opacity-90 leading-snug">"' + esc(v.ex) + '"</span>'
      + '</div></div></button>'
    ).join('');
  }

  // ── 3. Expressões ──────────────────────────────────────────────────────────
  function renderExpressions() {
    const grid = document.getElementById('expr-grid');
    if (!grid) return;
    grid.innerHTML = cfg.expressions.map((e, i) =>
      '<div class="border-2 border-emerald-200 bg-white rounded-2xl overflow-hidden shadow-sm">'
      + '<div class="p-4 flex items-center gap-3.5 cursor-pointer" data-expr-toggle="' + i + '">'
      + '<span class="text-3xl shrink-0" aria-hidden="true">' + esc(e.emoji) + '</span>'
      + '<div class="flex-1 min-w-0">'
      + '<div class="font-black text-navy text-sm sm:text-base">"' + esc(e.expr) + '"</div>'
      + '<div class="text-emerald-700 text-xs sm:text-sm font-bold">' + esc(e.pt) + '</div>'
      + '</div>'
      + '<button type="button" class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-black shrink-0" data-say-text="' + esc(e.expr) + '">🔊</button>'
      + '</div>'
      + '<div id="expr-body-' + i + '" class="hidden px-4 pb-4">'
      + '<div class="bg-emerald-50 rounded-xl p-3 text-xs sm:text-sm space-y-1.5 text-slate-700">'
      + '<p><strong class="text-navy">Quando usar:</strong> ' + esc(e.usage) + '</p>'
      + '<p><strong class="text-navy">Exemplo:</strong> <em>"' + esc(e.example) + '"</em></p>'
      + '</div></div></div>'
    ).join('');
  }

  // ── 4. Padrões (Slides) ────────────────────────────────────────────────────
  function renderPatternSlide() {
    const p = cfg.patterns[patIdx];
    const box = document.getElementById('pattern-slide');
    const pos = document.getElementById('pattern-pos');
    if (!box || !p) return;
    if (pos) pos.textContent = 'Card ' + (patIdx + 1) + ' de ' + cfg.patterns.length;
    box.innerHTML = '<div class="rounded-3xl bg-white border-2 border-rose-200 p-5 sm:p-7 shadow-sm space-y-4">'
      + '<div class="flex items-center justify-between gap-2 flex-wrap">'
      + '<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-black">' + esc(p.badge) + '</span>'
      + '<span class="text-xs font-bold text-slate-400">Padrão ' + (patIdx + 1) + '/' + cfg.patterns.length + '</span>'
      + '</div>'
      + '<h3 class="text-xl sm:text-2xl font-black text-navy">' + esc(p.title) + '</h3>'
      + '<p class="text-sm text-slate-600 leading-relaxed">' + esc(p.explain) + '</p>'
      + '<div class="rounded-2xl bg-slate-900 text-white p-4 font-bold text-sm sm:text-base">' + esc(p.formula) + '</div>'
      + '<div class="grid gap-2.5">'
      + p.examples.map(ex =>
        '<div class="flex items-center justify-between gap-3 rounded-2xl bg-rose-50/70 border border-rose-200 p-3">'
        + '<div class="min-w-0"><p class="font-black text-navy text-sm">' + esc(ex.en) + '</p>'
        + '<p class="text-xs text-slate-600 mt-0.5">' + esc(ex.pt) + '</p></div>'
        + '<button type="button" class="shrink-0 w-9 h-9 rounded-full bg-rose-600 text-white font-black text-xs hover:opacity-90" data-say-text="' + esc(ex.en) + '" aria-label="Ouvir frase">🔊</button>'
        + '</div>'
      ).join('')
      + '</div></div>';
    if (patIdx === cfg.patterns.length - 1) markSection('patterns');
  }

  // ── 5. Quiz Rápido (opções embaralhadas!) ──────────────────────────────────
  let quizIdx = 0, quizScore = 0, quizStreak = 0, quizLocked = false;
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function renderQuiz() {
    const area = document.getElementById('practice-area');
    const bar = document.getElementById('prac-bar');
    if (!area) return;
    if (quizIdx >= cfg.quiz.length) {
      if (bar) bar.style.width = '100%';
      markSection('practice');
      const pct = Math.round((quizScore / cfg.quiz.length) * 100);
      area.innerHTML = '<div class="rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-7 text-center space-y-3">'
        + '<div class="text-5xl">' + (pct >= 75 ? '🎄🏆' : '⭐') + '</div>'
        + '<h3 class="text-2xl font-black">Quiz Concluído!</h3>'
        + '<p class="text-emerald-100 text-sm">Você acertou <strong>' + quizScore + ' de ' + cfg.quiz.length + '</strong> (' + pct + '%). +20 XP garantidos!</p>'
        + '<button type="button" id="quiz-retry-btn" class="mt-2 bg-white text-emerald-800 font-black px-5 py-2.5 rounded-2xl text-sm hover:opacity-95">↻ Fazer de novo</button>'
        + '</div>';
      const retry = document.getElementById('quiz-retry-btn');
      if (retry) retry.addEventListener('click', () => { quizIdx = 0; quizScore = 0; quizStreak = 0; updateQuizHud(); renderQuiz(); });
      return;
    }
    if (bar) bar.style.width = Math.round((quizIdx / cfg.quiz.length) * 100) + '%';
    const q = cfg.quiz[quizIdx];
    const opts = shuffle(q.opts);
    quizLocked = false;
    area.innerHTML = '<div class="bg-white border-2 border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">'
      + '<div class="text-xs font-black uppercase tracking-wider text-rose-600">Pergunta ' + (quizIdx + 1) + ' de ' + cfg.quiz.length + '</div>'
      + '<p class="font-black text-navy text-base sm:text-lg leading-snug">' + esc(q.q) + '</p>'
      + '<div class="grid gap-2.5" id="quiz-opts">'
      + opts.map((o, idx) =>
        '<button type="button" class="quiz-opt w-full text-left border-2 border-slate-200 bg-white hover:border-rose-400 hover:bg-rose-50 rounded-2xl px-4 py-3 text-sm font-bold text-navy transition-all" data-opt-val="' + esc(o) + '">'
        + '<span class="inline-grid place-items-center w-6 h-6 rounded-lg bg-slate-100 text-xs font-black mr-2">' + String.fromCharCode(65 + idx) + '</span>'
        + esc(o) + '</button>'
      ).join('')
      + '</div><div id="quiz-fb" class="hidden rounded-2xl p-3 text-xs sm:text-sm font-bold"></div></div>';
  }

  function updateQuizHud() {
    const s = document.getElementById('prac-score');
    const st = document.getElementById('prac-streak');
    if (s) s.textContent = quizScore + '/' + cfg.quiz.length;
    if (st) st.textContent = '🔥 ' + quizStreak;
  }

  // ── 6. Prática de Fala ─────────────────────────────────────────────────────
  function renderSpeak() {
    const grid = document.getElementById('speak-grid');
    if (!grid) return;
    grid.innerHTML = cfg.speak.map((s, i) =>
      '<div class="bg-white border-2 border-slate-200 rounded-2xl p-4 flex items-center gap-3.5">'
      + '<button type="button" class="shrink-0 w-11 h-11 rounded-full bg-rose-100 hover:bg-rose-200 text-rose-700 font-black flex items-center justify-center" data-say-text="' + esc(s.en) + '" aria-label="Ouvir frase">🔊</button>'
      + '<div class="flex-1 min-w-0">'
      + '<p class="font-black text-navy text-sm sm:text-base leading-snug">' + esc(s.en) + '</p>'
      + '<p class="text-xs text-slate-500 mt-0.5">' + esc(s.pt) + '</p>'
      + '</div>'
      + '<label class="shrink-0 flex flex-col items-center gap-1 cursor-pointer">'
      + '<input type="checkbox" class="w-5 h-5 accent-emerald-600" data-speak-check="' + i + '"/>'
      + '<span class="text-[10px] font-bold text-slate-400">Falei!</span>'
      + '</label></div>'
    ).join('');
  }

  // ── Delegated events ───────────────────────────────────────────────────────
  document.addEventListener('click', ev => {
    const sayText = ev.target.closest('[data-say-text]');
    if (sayText) { ev.stopPropagation(); speak(sayText.dataset.sayText, dlgRate); return; }

    const sayLine = ev.target.closest('[data-say-line]');
    if (sayLine) {
      const idx = Number(sayLine.dataset.sayLine);
      stopSpeech();
      const row = document.querySelector('.dlg-linha[data-i="' + idx + '"]');
      if (row) row.classList.add('tocando');
      speak(cfg.dialogue[idx].en, dlgRate).then(() => { if (row) row.classList.remove('tocando'); });
      return;
    }

    const vCard = ev.target.closest('[data-vocab-idx]');
    if (vCard) {
      const idx = Number(vCard.dataset.vocabIdx);
      vCard.classList.toggle('flipped');
      speak(cfg.vocab[idx].en, 0.9);
      vocabDone.add(idx);
      const cnt = document.getElementById('vocab-count');
      const bar = document.getElementById('vocab-bar');
      if (cnt) cnt.textContent = String(vocabDone.size);
      if (bar) bar.style.width = Math.round((vocabDone.size / cfg.vocab.length) * 100) + '%';
      if (vocabDone.size >= Math.min(6, cfg.vocab.length)) markSection('vocab');
      return;
    }

    const exprT = ev.target.closest('[data-expr-toggle]');
    if (exprT) {
      const idx = Number(exprT.dataset.exprToggle);
      const body = document.getElementById('expr-body-' + idx);
      if (body) body.classList.toggle('hidden');
      exprDone.add(idx);
      if (exprDone.size >= Math.min(4, cfg.expressions.length)) markSection('expressions');
      return;
    }

    const optBtn = ev.target.closest('.quiz-opt');
    if (optBtn && !quizLocked) {
      quizLocked = true;
      const q = cfg.quiz[quizIdx];
      const chosen = optBtn.dataset.optVal;
      const ok = chosen === q.a;
      document.querySelectorAll('#quiz-opts .quiz-opt').forEach(b => {
        b.disabled = true;
        if (b.dataset.optVal === q.a) b.className = 'quiz-opt w-full text-left border-2 border-emerald-500 bg-emerald-50 rounded-2xl px-4 py-3 text-sm font-black text-emerald-800';
      });
      if (!ok) optBtn.className = 'quiz-opt w-full text-left border-2 border-red-400 bg-red-50 rounded-2xl px-4 py-3 text-sm font-black text-red-700';
      if (ok) { quizScore++; quizStreak++; } else { quizStreak = 0; }
      updateQuizHud();
      const fb = document.getElementById('quiz-fb');
      if (fb) {
        fb.classList.remove('hidden');
        fb.className = 'rounded-2xl p-3 text-xs sm:text-sm font-bold ' + (ok ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200');
        fb.textContent = (ok ? '✅ Mandou bem! ' : '❌ Quase! ') + q.tip;
      }
      quizIdx++;
      setTimeout(renderQuiz, 1450);
      return;
    }

    const irP = ev.target.closest('[data-ir-passo]');
    if (irP) { irParaPasso(Number(irP.dataset.irPasso)); return; }
  });

  document.addEventListener('change', ev => {
    const sp = ev.target.closest('[data-speak-check]');
    if (sp) {
      const idx = Number(sp.dataset.speakCheck);
      if (sp.checked) speakDone.add(idx); else speakDone.delete(idx);
      if (speakDone.size >= 4) markSection('speak');
    }
  });

  // Wire fixed controls
  const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  bind('rota-voltar', () => irParaPasso(passo - 1));
  bind('rota-avancar', () => irParaPasso(passo + 1));
  bind('rota-indice-btn', () => {
    const ind = document.getElementById('rota-indice');
    const btn = document.getElementById('rota-indice-btn');
    if (!ind) return;
    const open = ind.classList.contains('hidden');
    ind.classList.toggle('hidden', !open);
    if (btn) btn.setAttribute('aria-expanded', String(open));
  });
  bind('dlg-play', playFullDialogue);
  bind('dlg-pt', () => {
    dlgComPt = !dlgComPt;
    document.querySelectorAll('.dlg-pt').forEach(el => el.classList.toggle('hidden', !dlgComPt));
    const b = document.getElementById('dlg-pt');
    if (b) b.textContent = dlgComPt ? '🇧🇷 Esconder tradução' : '🇧🇷 Mostrar tradução';
  });
  bind('dlg-speed', () => {
    dlgRate = dlgRate < 0.85 ? 0.92 : 0.72;
    const b = document.getElementById('dlg-speed');
    if (b) b.textContent = dlgRate < 0.85 ? '🐢 Velocidade: Lenta' : '⚡ Velocidade: Normal';
  });
  bind('dlg-done-btn', () => {
    markSection('dialogue');
    const b = document.getElementById('dlg-done-btn');
    if (b) { b.disabled = true; b.textContent = '✓ Diálogo concluído! +20 XP'; }
  });
  bind('pat-prev', () => { if (patIdx > 0) { patIdx--; renderPatternSlide(); } });
  bind('pat-next', () => { if (patIdx < cfg.patterns.length - 1) { patIdx++; renderPatternSlide(); } });
  bind('finish-lesson-btn', () => {
    markSection('speak');
    saveCourseCompletion();
    const b = document.getElementById('finish-lesson-btn');
    if (b) {
      b.disabled = true;
      b.textContent = '🎉 Aula concluída! +60 XP salvos!';
    }
    const nextBox = document.getElementById('next-lesson-cta');
    if (nextBox) nextBox.classList.remove('hidden');
  });

  document.querySelectorAll('[data-next-step]').forEach(btn => {
    btn.addEventListener('click', () => irParaPasso(passo + 1));
  });

  // Mount shared navigation
  if (window.Components) {
    Components.mount('top-nav-placeholder', Components.renderTopNav('classes'));
    Components.mount('side-nav-placeholder', Components.renderSideNav('classes'));
    Components.mount('mobile-nav-placeholder', Components.renderMobileNav('classes'));
    Components.mount('footer-placeholder', Components.renderFooter());
  }

  // Initial render
  renderDialogue();
  renderVocab();
  renderExpressions();
  renderPatternSlide();
  updateQuizHud();
  renderQuiz();
  renderSpeak();

  let startStep = 0;
  try {
    const saved = Number(localStorage.getItem(PASSO_KEY));
    if (Number.isInteger(saved) && saved >= 0 && saved < ROTA.length) startStep = saved;
  } catch (e) {}
  irParaPasso(startStep, { rolar: false });
})();
