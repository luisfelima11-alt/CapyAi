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
  const packs = window.CapyRevisaoTresDias || {};
  const packFor = number => packs[key + ':' + number];
  const dayStorageKey = 'capy-course-review-days-v1:' + key;
  function dayProgress(number) {
    try {
      const days = JSON.parse(localStorage.getItem(dayStorageKey + ':' + number) || '[]');
      return Array.isArray(days) ? [...new Set(days.filter(d => Number.isInteger(d) && d >= 1 && d <= 3))] : [];
    } catch { return []; }
  }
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
      const count = dayProgress(lesson.n).length;
      const label = packFor(lesson.n)
        ? (count ? count + ' de 3 dias concluídos' : '3 dias · 6–10 min por dia')
        : (completed.includes(lesson.n) ? 'Revisada ✓' : 'Abrir revisão →');
      element(a, 'span', label, 'cr-tile-action');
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

  const pack = packFor(lesson.n);
  if (pack) {
    renderThreeDays(pack);
    return;
  }

  function renderThreeDays(pack) {
    const completedDays = dayProgress(lesson.n);
    const requestedDay = params.get('day');
    const day = /^[123]$/.test(requestedDay || '') ? Number(requestedDay) : ([1, 2, 3].find(d => !completedDays.includes(d)) || 3);
    const names = ['Reconheça na conversa', 'Complete de memória', 'Use numa conversa'];
    const href = d => lessonHref(lesson.n) + '&day=' + d;
    const countLabel = () => completedDays.length + ' de 3 dias concluídos';
    const progress = element(sheet, 'p', countLabel(), 'cr-day-progress');
    element(sheet, 'p', 'Faça uma atividade por dia. Reserve de 6 a 10 minutos e volte amanhã para a próxima. A marcação fica neste navegador.', 'cr-day-intro');
    const dayNav = element(sheet, 'nav', '', 'cr-day-nav');
    dayNav.setAttribute('aria-label', 'Dias desta revisão');
    const states = [1, 2, 3].map(d => {
      const a = link(dayNav, '', href(d), 'cr-day-card');
      if (d === day) a.setAttribute('aria-current', 'step');
      element(a, 'span', 'DIA ' + d, 'cr-kicker');
      element(a, 'strong', names[d - 1]);
      return element(a, 'span', completedDays.includes(d) ? 'Concluído ✓' : '6–10 min', 'cr-day-state');
    });
    const stage = element(sheet, 'section', '', 'cr-block cr-day-stage');
    element(stage, 'h3', 'Dia ' + day + ' · ' + names[day - 1]);
    const note = element(stage, 'div', '', 'cr-day-note');
    element(note, 'strong', 'Dica rápida');
    element(note, 'p', pack.tip);
    const vocab = element(stage, 'details', '', 'cr-reveal');
    element(vocab, 'summary', 'Ver vocabulário da aula com exemplos');
    const vocabulary = element(vocab, 'dl', '', 'cr-vocab');
    for (const [chunk, meaning, example] of pack.vocab) {
      element(vocabulary, 'dt', chunk).lang = course.lang;
      const def = element(vocabulary, 'dd', meaning);
      element(def, 'p', example, 'cr-example').lang = course.lang;
      addAudio(def, example);
    }

    element(stage, 'p', day === 1
      ? '1–2 min: leia a dica e tente lembrar as expressões. 4–5 min: escolha a resposta para cada situação. 1–2 min: diga as quatro frases sem olhar.'
      : day === 2
        ? '1–2 min: lembre duas expressões de ontem. 4–5 min: complete as frases sem consultar a lista. 1–2 min: leia cada frase inteira e invente uma parecida.'
        : '1–2 min: pense no que diria em cada cena. 4–5 min: fale, compare com os modelos e repita. 1–2 min: faça o desafio final sem ler.', 'cr-day-timing');
    const form = element(stage, 'form', '', 'cr-day-form');
    const graders = [];
    const rows = day === 1 ? pack.choose : day === 2 ? pack.fill : pack.speak;
    const clean = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
      .replace(/['’‘]/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().replace(/\s+/g, ' ');
    rows.forEach((row, ix) => {
      const group = element(form, 'fieldset', '', 'cr-question');
      element(group, 'legend', (ix + 1) + '. ' + row[0]);
      const response = document.createElement('p');
      response.className = 'cr-feedback';
      response.hidden = true;
      const show = (message, good) => {
        response.textContent = message;
        response.dataset.result = good ? 'ok' : 'retry';
        response.hidden = false;
        return good;
      };
      if (day === 1) {
        const options = [row[1], row[2], row[3]];
        const rotation = (2 - ix % 3 + 3) % 3;
        for (const choice of options.slice(rotation).concat(options.slice(0, rotation))) {
          const label = element(group, 'label', '', 'cr-option');
          const radio = element(label, 'input');
          radio.type = 'radio';
          radio.name = 'cr-choice-' + ix;
          radio.value = choice;
          element(label, 'span', choice).lang = course.lang;
        }
        graders.push(() => {
          const choice = group.querySelector('input:checked');
          if (!choice) return show('Escolha uma resposta para esta situação.', false);
          return choice.value === row[1]
            ? show('Isso! ' + row[1], true)
            : show('Ainda não. Releia a situação e compare as frases.', false);
        });
      } else if (day === 2) {
        const label = element(group, 'label', '', 'cr-entry-label');
        element(label, 'span', row[1], 'cr-example').lang = course.lang;
        const input = element(label, 'input', '', 'cr-entry');
        input.type = 'text';
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.maxLength = 100;
        input.lang = course.lang;
        input.setAttribute('aria-label', 'Complete a frase: ' + row[1]);
        const model = element(group, 'details', '', 'cr-reveal');
        element(model, 'summary', 'Ver modelo depois de tentar');
        element(model, 'p', row[1].replace('___', row[2][0]), 'cr-example').lang = course.lang;
        graders.push(() => {
          const answer = clean(input.value);
          if (!answer) return show('Preencha a lacuna antes de conferir.', false);
          return row[2].some(expected => clean(expected) === answer)
            ? show('Isso! ' + row[1].replace('___', row[2][0]), true)
            : show('Ainda não. Tente de novo ou compare com o modelo.', false);
        });
      } else {
        const model = element(group, 'details', '', 'cr-reveal');
        element(model, 'summary', 'Compare com uma resposta possível');
        element(model, 'p', row[1], 'cr-example').lang = course.lang;
        addAudio(model, row[1]);
        const label = element(group, 'label', '', 'cr-option');
        const check = element(label, 'input');
        check.type = 'checkbox';
        element(label, 'span', 'Falei, comparei e repeti com minhas palavras.');
        graders.push(() => check.checked ? true : show('Pratique a cena e marque quando terminar.', false));
        check.addEventListener('change', () => { if (check.checked) response.hidden = true; });
      }
      group.append(response);
    });
    if (day === 3) {
      const task = element(form, 'fieldset', '', 'cr-question');
      element(task, 'legend', 'Desafio final');
      element(task, 'p', pack.transfer);
      const label = element(task, 'label', '', 'cr-option');
      const check = element(label, 'input');
      check.type = 'checkbox';
      element(label, 'span', 'Fiz o desafio sem ler o modelo.');
      graders.push(() => check.checked);
    }

    const summary = element(form, 'p', '', 'cr-day-result');
    summary.setAttribute('role', 'status');
    const already = completedDays.includes(day);
    if (already) summary.textContent = 'Este dia já está marcado. Você pode praticar de novo.';
    const button = element(form, 'button', day === 3 ? 'Concluir prática' : 'Conferir e concluir o dia', 'cr-button');
    button.type = 'submit';
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (graders.map(check => check()).some(ok => !ok)) {
        summary.textContent = day === 3
          ? 'Marque as três cenas e o desafio final depois de praticar.'
          : 'Confira os itens indicados e tente mais uma vez.';
        return;
      }
      if (!completedDays.includes(day)) completedDays.push(day);
      progress.textContent = countLabel();
      states[day - 1].textContent = 'Concluído ✓';
      const message = completedDays.length === 3
        ? 'Você concluiu os três dias!'
        : 'Dia ' + day + ' concluído! Volte amanhã para a próxima atividade.';
      try {
        localStorage.setItem(dayStorageKey + ':' + lesson.n, JSON.stringify(completedDays));
        summary.textContent = message;
      } catch { summary.textContent = message + ' Não foi possível salvar a marcação neste navegador.'; }
    });

    const nav = element(sheet, 'nav', '', 'cr-actions');
    nav.setAttribute('aria-label', 'Navegação da revisão');
    link(nav, 'Todas as revisões', indexHref, 'cr-button cr-button-quiet');
    if (index > 0) link(nav, '← Revisão anterior', lessonHref(course.lessons[index - 1].n), 'cr-button cr-button-quiet');
    if (index + 1 < course.lessons.length) link(nav, 'Próxima revisão →', lessonHref(course.lessons[index + 1].n), 'cr-button cr-button-quiet');
  }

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
