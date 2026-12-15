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
  const dayStorageKey = 'capy-course-review-days-v2:' + key;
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
        ? (count ? count + ' de 3 dias concluídos' : '3 dias · 25 exercícios por dia')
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

  function addAudio(parent, value, label = 'Ouvir exemplo') {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    const b = element(parent, 'button', label, 'cr-button cr-button-quiet');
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
    const names = ['Reconheça na conversa', 'Complete a frase', 'Use numa conversa'];
    const href = d => lessonHref(lesson.n) + '&day=' + d;
    const countLabel = () => completedDays.length + ' de 3 dias concluídos';
    const progress = element(sheet, 'p', countLabel(), 'cr-day-progress');
    element(sheet, 'p', 'Faça uma atividade por dia. Reserve cerca de 10 minutos e volte amanhã para a próxima. A marcação fica neste navegador.', 'cr-day-intro');
    const dayNav = element(sheet, 'nav', '', 'cr-day-nav');
    dayNav.setAttribute('aria-label', 'Dias desta revisão');
    const states = [1, 2, 3].map(d => {
      const a = link(dayNav, '', href(d), 'cr-day-card');
      if (d === day) a.setAttribute('aria-current', 'step');
      element(a, 'span', 'DIA ' + d, 'cr-kicker');
      element(a, 'strong', names[d - 1]);
      return element(a, 'span', completedDays.includes(d) ? 'Concluído ✓' : '25 exercícios · ~10 min', 'cr-day-state');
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

    element(stage, 'p', '25 exercícios · cerca de 10 min. Faça cinco blocos de cinco. A gravação final é curta e você decide se quer compartilhar.', 'cr-day-timing');
    const form = element(stage, 'form', '', 'cr-day-form');
    const blockStatus = element(form, 'h4', '', 'cr-block-status');
    blockStatus.tabIndex = -1;
    const blocks = [];
    const groups = [];
    const kinds = {
      choose: 'Escolha a frase', fill: 'Complete a frase', order: 'Monte a frase',
      listen: 'Ouça e repita', speak: 'Responda em voz alta', record: 'Grave sua resposta',
    };
    const clean = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
      .replace(/['’‘]/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().replace(/\s+/g, ' ');
    const typeButton = (parent, label, css = 'cr-button cr-button-quiet') => {
      const b = element(parent, 'button', label, css);
      b.type = 'button';
      return b;
    };
    const solved = (body, text) => {
      const label = element(body, 'label', '', 'cr-option');
      const check = element(label, 'input');
      check.type = 'checkbox';
      element(label, 'span', text);
      return check;
    };

    function addRecorder(body, card, number) {
      let recorder, stream, timer, blob, url, busy = false;
      element(body, 'p', 'Fale por 20 a 40 segundos. Ouça sua resposta antes de compartilhar.');
      const rec = typeButton(body, 'Gravar áudio');
      const stop = typeButton(body, 'Parar gravação');
      const playback = element(body, 'audio', '', 'cr-audio');
      playback.controls = true;
      playback.hidden = true;
      stop.hidden = true;
      const share = typeButton(body, 'Compartilhar áudio');
      share.hidden = true;
      const download = link(body, 'Baixar áudio', '#', 'cr-button cr-button-quiet');
      download.hidden = true;
      const notice = element(body, 'p', 'O áudio fica só nesta aba. Para mandar ao professor, escolha o contato ao compartilhar ou anexe o arquivo baixado. A Capy não envia automaticamente.', 'cr-record-status');
      notice.setAttribute('role', 'status');
      const fallback = solved(body, 'Pratiquei em voz alta sem gravar.');
      const stopTracks = () => {
        clearTimeout(timer);
        if (stream) stream.getTracks().forEach(track => track.stop());
        stream = null;
      };
      const reset = () => {
        if (url) URL.revokeObjectURL(url);
        blob = null;
        url = null;
        playback.pause();
        playback.removeAttribute('src');
        playback.hidden = share.hidden = download.hidden = true;
      };
      if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) {
        rec.disabled = true;
        notice.textContent = 'O microfone não está disponível neste navegador. Você pode praticar em voz alta sem gravar.';
      }
      rec.addEventListener('click', async () => {
        if (busy) return;
        busy = true;
        rec.disabled = true;
        notice.textContent = 'Aguardando acesso ao microfone…';
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const chunks = [];
          recorder = new MediaRecorder(stream);
          recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
          recorder.onerror = () => {
            stopTracks();
            rec.disabled = false;
            stop.hidden = true;
            busy = false;
            notice.textContent = 'Não consegui gravar. Tente de novo ou pratique sem gravação.';
          };
          recorder.onstop = () => {
            stopTracks();
            busy = false;
            rec.disabled = false;
            stop.hidden = true;
            if (!chunks.length) {
              notice.textContent = 'Nenhum áudio foi capturado. Tente de novo.';
              return;
            }
            reset();
            blob = new Blob(chunks, { type: chunks[0].type || recorder.mimeType || 'audio/webm' });
            const ext = /mp4|m4a/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
            url = URL.createObjectURL(blob);
            playback.src = url;
            download.href = url;
            download.download = 'capy-revisao-dia-' + day + '-exercicio-' + number + '.' + ext;
            playback.hidden = download.hidden = false;
            try { share.hidden = !(navigator.share && navigator.canShare?.({ files: [new File([blob], download.download, { type: blob.type })] })); }
            catch { share.hidden = true; }
            rec.textContent = 'Gravar novamente';
            notice.textContent = 'Gravação pronta nesta aba. Ouça e, se quiser, compartilhe ou baixe para anexar.';
          };
          recorder.start();
          stop.hidden = false;
          notice.textContent = 'Gravando…';
          timer = setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 40000);
        } catch {
          stopTracks();
          busy = false;
          rec.disabled = false;
          notice.textContent = 'Não foi possível acessar o microfone. Confira a permissão ou pratique sem gravar.';
        }
      });
      stop.addEventListener('click', () => { if (recorder?.state === 'recording') recorder.stop(); });
      share.addEventListener('click', async () => {
        if (!blob) return;
        try {
          const file = new File([blob], download.download, { type: blob.type });
          await navigator.share({ files: [file], title: 'Revisão Capy English' });
          notice.textContent = 'Confira o app escolhido para confirmar o envio. A Capy não acompanha a entrega.';
        } catch (e) {
          if (e.name !== 'AbortError') notice.textContent = 'Não consegui abrir o compartilhamento. Baixe o áudio para anexá-lo.';
        }
      });
      window.addEventListener('pagehide', () => {
        stopTracks();
        if (url) URL.revokeObjectURL(url);
      });
      return () => !busy && (Boolean(blob) || fallback.checked);
    }

    pack.days[day - 1].forEach((card, ix) => {
      const block = Math.floor(ix / 5);
      if (!blocks[block]) {
        blocks[block] = element(form, 'div', '', 'cr-exercise-block');
        groups[block] = [];
      }
      const group = element(blocks[block], 'fieldset', '', 'cr-question');
      element(group, 'legend', (ix + 1) + '. ' + kinds[card.type]);
      element(group, 'p', card.prompt, 'cr-card-prompt');
      const response = document.createElement('p');
      response.className = 'cr-feedback';
      response.hidden = true;
      const show = (message, good) => {
        response.textContent = message;
        response.dataset.result = good ? 'ok' : 'retry';
        response.hidden = false;
        return good;
      };
      let grade;
      if (card.type === 'choose') {
        const at = (ix + day) % card.options.length;
        for (const choice of card.options.slice(at).concat(card.options.slice(0, at))) {
          const label = element(group, 'label', '', 'cr-option');
          const radio = element(label, 'input');
          radio.type = 'radio';
          radio.name = 'cr-choice-' + ix;
          radio.value = choice;
          element(label, 'span', choice).lang = course.lang;
        }
        grade = () => group.querySelector('input:checked')?.value === card.model;
      } else if (card.type === 'fill') {
        const phrase = element(group, 'p', card.sentence, 'cr-example');
        phrase.lang = course.lang;
        response.setAttribute('role', 'status');
        const pool = element(group, 'div', '', 'cr-token-pool');
        let correct = false;
        const at = (ix * 2 + day + card.model.length) % 3;
        for (const choice of card.options.slice(at).concat(card.options.slice(0, at))) {
          const pick = typeButton(pool, choice, 'cr-button cr-button-quiet cr-token');
          pick.lang = course.lang;
          pick.addEventListener('click', () => {
            pick.disabled = true;
            pick.dataset.result = choice === card.answer ? 'ok' : 'retry';
            if (choice !== card.answer) {
              show('Tente outra opção. Confira a dica em português.', false);
              return;
            }
            correct = true;
            phrase.textContent = card.model;
            for (const btn of pool.children) btn.disabled = true;
            show('Muito bem! ' + card.model, true);
          });
        }
        grade = () => correct;
      } else if (card.type === 'order') {
        const tokens = card.model.split(/\s+/);
        const pool = element(group, 'div', '', 'cr-token-pool');
        const output = element(group, 'p', 'Sua frase aparece aqui', 'cr-sentence');
        output.lang = course.lang;
        output.setAttribute('aria-live', 'polite');
        const chosen = [];
        const buttons = [];
        const update = () => { output.textContent = chosen.map(i => tokens[i]).join(' ') || 'Sua frase aparece aqui'; };
        const order = tokens.map((_, i) => i).reverse();
        for (const i of order) {
          buttons[i] = typeButton(pool, tokens[i], 'cr-button cr-button-quiet cr-token');
          buttons[i].lang = course.lang;
          buttons[i].addEventListener('click', () => { chosen.push(i); buttons[i].disabled = true; update(); });
        }
        const undo = typeButton(group, 'Desfazer última palavra');
        undo.addEventListener('click', () => {
          const i = chosen.pop();
          if (i !== undefined) { buttons[i].disabled = false; buttons[i].focus(); }
          update();
        });
        grade = () => clean(chosen.map(i => tokens[i]).join(' ')) === clean(card.model);
      } else if (card.type === 'record') {
        grade = addRecorder(group, card, ix + 1);
      } else {
        const listening = card.type === 'listen';
        if (listening) {
          element(group, 'p', 'Ouça uma vez sem ler. Depois ouça de novo, repita e confira o texto.');
          addAudio(group, card.model, 'Ouvir frase');
        }
        const check = solved(group, listening ? 'Ouvi e repeti (ou li em voz alta se não havia som).' : 'Falei e comparei com o modelo.');
        grade = () => check.checked;
      }
      if (card.type !== 'record' && card.type !== 'fill') {
        const hint = element(group, 'details', '', 'cr-reveal');
        element(hint, 'summary', card.type === 'listen' ? 'Ver transcrição' : 'Comparar com o modelo');
        element(hint, 'p', card.model, 'cr-example').lang = course.lang;
      }
      groups[block].push(() => {
        const ok = grade();
        return show(ok ? (card.type === 'fill' ? 'Muito bem! ' + card.model : 'Feito ✓') : (card.type === 'record' ? 'Grave uma resposta ou confirme que praticou em voz alta.' : 'Confira este item antes de avançar.'), ok);
      });
      group.append(response);
    });

    let active = 0;
    const summary = element(form, 'p', '', 'cr-day-result');
    summary.setAttribute('role', 'status');
    if (completedDays.includes(day)) summary.textContent = 'Este dia já está marcado. Você pode praticar de novo.';
    const controls = element(form, 'div', '', 'cr-block-controls');
    const prev = typeButton(controls, 'Bloco anterior');
    const button = element(controls, 'button', '', 'cr-button');
    button.type = 'submit';
    function showBlock(index, focus) {
      active = index;
      blocks.forEach((block, n) => { block.hidden = n !== index; });
      blockStatus.textContent = 'Bloco ' + (index + 1) + ' de ' + blocks.length + ' · Exercícios ' + (index * 5 + 1) + '–' + (index * 5 + 5);
      prev.hidden = index === 0;
      button.textContent = index === blocks.length - 1 ? 'Conferir e concluir o dia' : 'Conferir e avançar';
      if (focus) blockStatus.focus();
    }
    showBlock(0, false);
    prev.addEventListener('click', () => {
      summary.textContent = '';
      if (active > 0) showBlock(active - 1, true);
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (groups[active].map(check => check()).some(ok => !ok)) {
        summary.textContent = 'Confira os itens indicados para continuar.';
        return;
      }
      if (active < blocks.length - 1) {
        summary.textContent = 'Bloco concluído ✓';
        showBlock(active + 1, true);
        return;
      }
      if (!completedDays.includes(day)) completedDays.push(day);
      progress.textContent = countLabel();
      states[day - 1].textContent = 'Concluído ✓';
      const message = completedDays.length === 3 ? 'Você concluiu os três dias!' : 'Dia ' + day + ' concluído! Volte amanhã para a próxima atividade.';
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
