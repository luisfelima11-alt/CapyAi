(() => {
  'use strict';
  const data = window.CapyRevisaoCatalog;
  const back = document.getElementById('cr-back');
  const status = document.getElementById('cr-status');
  const content = document.getElementById('cr-content');
  const params = new URLSearchParams(location.search);
  const key = params.get('course');
  if (!data || !Object.hasOwn(data, key)) {
    status.textContent = 'Volte a Cursos e escolha a revisão do curso que você quer praticar.';
    return;
  }
  const course = data[key];
  const storageKey = 'capy-course-review-v1:' + key;
  const lessonHref = n => 'course_review.html?course=' + encodeURIComponent(key) + '&lesson=' + n;
  const indexHref = 'course_review.html?course=' + encodeURIComponent(key);
  let completed;
  try { completed = JSON.parse(localStorage.getItem(storageKey) || '[]'); }
  catch { completed = []; }
  if (!Array.isArray(completed)) completed = [];

  const element = (parent, tag, value, css) => {
    const node = document.createElement(tag);
    if (value) node.textContent = value;
    if (css) node.className = css;
    parent.append(node);
    return node;
  };
  const link = (parent, title, href, css) => {
    const a = element(parent, 'a', title, css);
    a.href = href;
    return a;
  };

  back.href = course.hub;
  back.textContent = '← Voltar ao curso';
  document.getElementById('cr-course-name').textContent = course.title.toUpperCase();
  document.title = 'Revisão das aulas · ' + course.title + ' | Capy English';
  const n = params.get('lesson');
  const index = n && /^\d+$/.test(n) ? course.lessons.findIndex(l => l.n === Number(n)) : -1;
  if (index < 0) {
    if (n) status.textContent = 'Essa aula não está disponível para revisão. Escolha uma das aulas abaixo.';
    element(content, 'h2', 'Escolha uma aula', 'cr-section-title');
    const list = element(content, 'ol', '', 'cr-grid');
    for (const lesson of course.lessons) {
      const item = element(list, 'li');
      const a = link(item, '', lessonHref(lesson.n), 'cr-tile');
      element(a, 'span', 'AULA ' + String(lesson.n).padStart(2, '0'), 'cr-kicker');
      element(a, 'strong', lesson.title);
      element(a, 'span', completed.includes(lesson.n) ? 'Revisada ✓' : 'Abrir revisão →', 'cr-tile-action');
    }
    return;
  }

  const lesson = course.lessons[index];
  const sheet = element(content, 'article', '', 'cr-sheet');
  element(sheet, 'p', 'AULA ' + String(lesson.n).padStart(2, '0') + ' / REVISÃO', 'cr-kicker');
  element(sheet, 'h2', lesson.title, 'cr-section-title');
  const lang = {en:'en-US',fr:'fr-FR',tr:'tr-TR',es:'es-ES',it:'it-IT'}[course.lang] || 'en-US';

  function addAudio(parent, value) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    const b = element(parent, 'button', 'Ouvir exemplo', 'cr-button cr-button-quiet');
    b.type = 'button';
    b.addEventListener('click', () => {
      try {
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(value);
        utterance.lang = lang;
        utterance.rate = .90;
        const voices = speechSynthesis.getVoices();
        const voice = voices.find(x => x.lang.toLowerCase() === lang.toLowerCase())
          || voices.find(x => x.lang.toLowerCase().split('-')[0] === course.lang);
        if (voice) utterance.voice = voice;
        utterance.onerror = e => {
          if (!['interrupted','canceled'].includes(e.error)) status.textContent = 'O áudio não está disponível neste aparelho. Você ainda pode ler o exemplo.';
        };
        speechSynthesis.speak(utterance);
      } catch { status.textContent = 'O áudio não está disponível neste aparelho.'; }
    });
  }

  const recall = element(sheet, 'section', '', 'cr-block');
  element(recall, 'h3', '1. Relembre de cabeça');
  element(recall, 'p', 'Antes de revelar, tente lembrar duas expressões dessa aula. Depois compare com estas.');
  const recallBox = element(recall, 'details', '', 'cr-reveal');
  element(recallBox, 'summary', 'Ver expressões da aula');
  const chunks = element(recallBox, 'ul', '', 'cr-chunks');
  for (const chunk of lesson.chunks) element(chunks, 'li', chunk).lang = course.lang;

  // Atividades novas de revisão (regra do Luis, 12/dez/2026): ouvir e escolher, montar a frase.
  let passo = 2;
  const shuffle = list => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  // A voz da Yara vem do /api/tts (ElevenLabs no servidor). O <audio> nasce dentro do toque,
  // sem await antes do play(), para tocar no iPhone; se falhar, cai na voz do navegador.
  function falarTexto(value) {
    const fallback = () => {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
        status.textContent = 'O áudio não está disponível neste aparelho.';
        return;
      }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(value);
      u.lang = lang; u.rate = .9;
      speechSynthesis.speak(u);
    };
    try {
      const audio = new Audio('/api/tts?text=' + encodeURIComponent(value) + '&voice=nova&lang=' + encodeURIComponent(course.lang));
      audio.onerror = fallback;
      const p = audio.play();
      if (p && p.catch) p.catch(fallback);
    } catch { fallback(); }
  }

  const atividades = lesson.atividades;
  if (atividades && atividades.ouvir && atividades.ouvir.length) {
    const box = element(sheet, 'section', '', 'cr-block');
    element(box, 'h3', passo++ + '. Ouça e escolha');
    element(box, 'p', 'Toque em ouvir, sem ler, e escolha o que você ouviu. Depois a frase aparece escrita.');
    const list = element(box, 'ol', '', 'cra-list');
    let certas = 0, feitas = 0;
    const placar = element(box, 'p', '', 'cra-score');
    atividades.ouvir.forEach(item => {
      const li = element(list, 'li', '', 'cra-item');
      const ouvir = element(li, 'button', '🔊 Ouvir', 'cr-button cr-button-quiet');
      ouvir.type = 'button';
      ouvir.addEventListener('click', () => falarTexto(item.en));
      const opts = element(li, 'div', '', 'cra-opts');
      const fb = element(li, 'p', '', 'cra-fb');
      fb.setAttribute('aria-live', 'polite');
      const certa = item.opts[0];
      const botoes = shuffle(item.opts).map(op => {
        const b = element(opts, 'button', op, 'cra-opt');
        b.type = 'button';
        b.addEventListener('click', () => {
          botoes.forEach(x => { x.disabled = true; if (x.textContent === certa) x.classList.add('cra-ok'); });
          const ok = op === certa;
          if (!ok) b.classList.add('cra-err');
          fb.textContent = (ok ? '✅ Isso! Você ouviu: ' : '💡 Quase. Você ouviu: ') + item.en + ' (' + certa + ')';
          fb.lang = course.lang;
          feitas++; if (ok) certas++;
          if (feitas === atividades.ouvir.length) placar.textContent = 'Você acertou ' + certas + ' de ' + feitas + '.';
        });
        return b;
      });
    });
  }

  if (atividades && atividades.montar && atividades.montar.length) {
    const box = element(sheet, 'section', '', 'cr-block');
    element(box, 'h3', passo++ + '. Monte a frase');
    element(box, 'p', 'Toque nas palavras na ordem certa. Tocou errado? Toque de novo na palavra para devolver.');
    atividades.montar.forEach(frase => {
      const palavras = frase.split(' ');
      const item = element(box, 'div', '', 'cra-build');
      const resposta = element(item, 'div', '', 'cra-ans');
      resposta.lang = course.lang;
      const banco = element(item, 'div', '', 'cra-bank');
      banco.lang = course.lang;
      const fb = element(item, 'p', '', 'cra-fb');
      fb.setAttribute('aria-live', 'polite');
      let tentativas = 0;
      const mover = b => {
        (b.parentNode === banco ? resposta : banco).append(b);
        fb.textContent = '';
      };
      shuffle(palavras.map((w, i) => ({ w, i }))).forEach(({ w }) => {
        const b = element(banco, 'button', w, 'cra-tile');
        b.type = 'button';
        b.addEventListener('click', () => mover(b));
      });
      const acoes = element(item, 'div', '', 'cr-actions');
      const conferir = element(acoes, 'button', 'Conferir', 'cr-button');
      conferir.type = 'button';
      conferir.addEventListener('click', () => {
        const montada = [...resposta.children].map(b => b.textContent).join(' ');
        if (montada === frase) {
          fb.textContent = '✨ Correto! ' + frase;
          item.querySelectorAll('.cra-tile').forEach(b => { b.disabled = true; });
          conferir.disabled = true;
          return;
        }
        tentativas++;
        fb.textContent = tentativas >= 3 ? '💡 A frase é: ' + frase : '🔄 Tente novamente!';
      });
      const ouvir = element(acoes, 'button', '🔊 Ouvir', 'cr-button cr-button-quiet');
      ouvir.type = 'button';
      ouvir.addEventListener('click', () => falarTexto(frase));
    });
  }

  const apply = element(sheet, 'section', '', 'cr-block');
  element(apply, 'h3', passo++ + '. Responda em voz alta');
  element(apply, 'p', lesson.prompt);
  const model = element(apply, 'details', '', 'cr-reveal');
  element(model, 'summary', 'Ver uma resposta de exemplo');
  element(model, 'p', lesson.model, 'cr-example').lang = course.lang;
  addAudio(model, lesson.model);

  const repeat = element(sheet, 'section', '', 'cr-block');
  element(repeat, 'h3', passo++ + '. Faça do seu jeito');
  element(repeat, 'p', 'Diga a resposta de novo trocando um detalhe por algo seu. Tente falar sem olhar.');
  const toggle = element(repeat, 'button', completed.includes(lesson.n) ? 'Revisão concluída ✓' : 'Marcar como revisada', 'cr-button');
  toggle.type = 'button';
  toggle.disabled = completed.includes(lesson.n);
  toggle.addEventListener('click', () => {
    if (!completed.includes(lesson.n)) completed.push(lesson.n);
    try {
      localStorage.setItem(storageKey, JSON.stringify(completed));
      status.textContent = 'Revisão marcada neste navegador. Sua Trilha diária não mudou.';
    } catch { status.textContent = 'Revisão concluída, mas o navegador não salvou a marcação.'; }
    toggle.textContent = 'Revisão concluída ✓';
    toggle.disabled = true;
  });

  const nav = element(sheet, 'nav', '', 'cr-actions');
  nav.setAttribute('aria-label', 'Navegação da revisão');
  link(nav, 'Todas as revisões', indexHref, 'cr-button cr-button-quiet');
  if (index > 0) link(nav, '← Revisão anterior', lessonHref(course.lessons[index - 1].n), 'cr-button cr-button-quiet');
  if (index + 1 < course.lessons.length) link(nav, 'Próxima revisão →', lessonHref(course.lessons[index + 1].n), 'cr-button');
})();
