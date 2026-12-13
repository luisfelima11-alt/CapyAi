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
  const guided = number => key === 'intermediate' && number === 20 && window.CapyReview20;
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
      if (guided(lesson.n)) element(a, 'span', 'Podcast · Exercícios de 10 min', 'cr-guided-label');
      element(a, 'span', completed.includes(lesson.n) ? 'Revisada ✓' : 'Abrir revisão →', 'cr-tile-action');
    }
    return;
  }

  const lesson = course.lessons[index];
  const sheet = element(content, 'article', '', 'cr-sheet');
  function completeReview() {
    if (!completed.includes(lesson.n)) completed.push(lesson.n);
    try {
      localStorage.setItem(storageKey, JSON.stringify(completed));
      status.textContent = 'Revisão marcada neste navegador. Sua Trilha diária não mudou.';
    } catch { status.textContent = 'Revisão concluída, mas o navegador não salvou a marcação.'; }
  }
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

  if (guided(lesson.n)) {
    window.CapyReview20({ sheet, element, link, addAudio, completeReview, reviewed: completed.includes(lesson.n) });
    navigation(content);
    return;
  }
  element(sheet, 'p', 'AULA ' + String(lesson.n).padStart(2, '0') + ' / REVISÃO', 'cr-kicker');
  element(sheet, 'h2', lesson.title, 'cr-section-title');
  const recall = element(sheet, 'section', '', 'cr-block');
  element(recall, 'h3', '1. Relembre de cabeça');
  element(recall, 'p', 'Antes de revelar, tente lembrar duas expressões dessa aula. Depois compare com estas.');
  const recallBox = element(recall, 'details', '', 'cr-reveal');
  element(recallBox, 'summary', 'Ver expressões da aula');
  const chunks = element(recallBox, 'ul', '', 'cr-chunks');
  for (const chunk of lesson.chunks) element(chunks, 'li', chunk).lang = course.lang;

  const apply = element(sheet, 'section', '', 'cr-block');
  element(apply, 'h3', '2. Responda em voz alta');
  element(apply, 'p', lesson.prompt);
  const model = element(apply, 'details', '', 'cr-reveal');
  element(model, 'summary', 'Ver uma resposta de exemplo');
  element(model, 'p', lesson.model, 'cr-example').lang = course.lang;
  addAudio(model, lesson.model);

  const repeat = element(sheet, 'section', '', 'cr-block');
  element(repeat, 'h3', '3. Faça do seu jeito');
  element(repeat, 'p', 'Diga a resposta de novo trocando um detalhe por algo seu. Tente falar sem olhar.');
  const toggle = element(repeat, 'button', completed.includes(lesson.n) ? 'Revisão concluída ✓' : 'Marcar como revisada', 'cr-button');
  toggle.type = 'button';
  toggle.disabled = completed.includes(lesson.n);
  toggle.addEventListener('click', () => {
    completeReview();
    toggle.textContent = 'Revisão concluída ✓';
    toggle.disabled = true;
  });

  navigation(sheet);
  function navigation(parent) {
    const nav = element(parent, 'nav', '', 'cr-actions');
    nav.setAttribute('aria-label', 'Navegação da revisão');
    link(nav, 'Todas as revisões', indexHref, 'cr-button cr-button-quiet');
    if (index > 0) link(nav, '← Revisão anterior', lessonHref(course.lessons[index - 1].n), 'cr-button cr-button-quiet');
    if (index + 1 < course.lessons.length) link(nav, 'Próxima revisão →', lessonHref(course.lessons[index + 1].n), 'cr-button');
  }
})();
