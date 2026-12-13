'use strict';
// Looking Ahead — a prática fica separada da aula, do Homework e da Trilha.
window.CapyReview20 = function ({ sheet, element: el, link, addAudio, completeReview, reviewed }) {
  // Cada item tem uma segunda situação: depois do intervalo, recuperar o padrão,
  // não decorar a posição da resposta. As lacunas delimitam o que se corrige.
  const questions = [
    {
      title: 'O que Sofia fazia antes?',
      clue: 'Sem consultar o diálogo, escreva em inglês a profissão anterior de Sofia.',
      line: 'Five years ago, I was a ___.', answers: ['translator'],
      why: 'Translator é a pessoa. Translation é o trabalho de tradução.',
      retry: ['Meu irmão é tradutor. Complete com a profissão.', 'My brother works as a ___.', ['translator']]
    },
    {
      title: 'Como ela se sentia?',
      clue: 'Complete com a expressão de duas palavras que indica “costumava”.',
      line: 'I ___ feel invisible at work.', answers: ['used to'],
      why: 'Use used to + verbo na forma base para um hábito ou uma situação que mudou: used to feel, used to take.',
      retry: ['Hoje trabalho em casa. Antes, costumava pegar o ônibus. Use duas palavras.', 'I ___ take the bus to work.', ['used to']]
    },
    {
      title: 'O que apareceu quando as turmas lotaram?',
      clue: 'Use a expressão em inglês para “lista de espera”.',
      line: 'Soon there was a ___.', answers: ['waiting list', 'waitlist', 'wait list'],
      why: 'Quem ainda não conseguiu vaga está on the waiting list. É um sinal de que a procura cresceu.',
      retry: ['Não há mais vagas. Peça para entrar na lista de espera.', 'Could you put me on the ___?', ['waiting list', 'waitlist', 'wait list']]
    },
    {
      title: 'O desejo é de hoje',
      clue: 'Sofia quer ser mais paciente consigo mesma agora. Qual frase transmite isso?',
      options: ['I wish I had been more patient with myself.', 'I wish I were more patient with myself.', 'I hope I was patient with myself.'],
      correct: 1,
      why: 'I wish I were fala de uma mudança desejada agora. I wish I had been olha para uma ocasião que já passou.',
      retry: ['Você queria ter mais confiança hoje. Use a forma de be que Sofia usou.', 'I wish I ___ more confident now.', ['were', 'was']]
    },
    {
      title: 'O curso que ela não fez',
      clue: 'Sofia não estudou administração antes de abrir a escola. Complete com study para expressar arrependimento.',
      line: 'I wish I ___ business before I opened the school.', answers: ['had studied', "'d studied"],
      why: 'A chance já passou. Use I wish I + had + particípio para imaginar uma escolha diferente: had studied ou had asked.',
      retry: ['Você se arrepende de não ter pedido ajuda. Use ask.', 'I wish I ___ for help sooner.', ['had asked', "'d asked"]]
    },
    {
      title: 'Uma possibilidade imaginada',
      clue: 'Sofia ainda tem só uma escola. Qual resposta imagina o que ela faria hoje se não pudesse falhar?',
      options: ['If I knew I couldn’t fail, I would open a second school.', 'If I had known I couldn’t fail, I would have opened a second school.', 'If I knew I couldn’t fail, I will open a second school.'],
      correct: 0,
      why: 'If I knew apresenta a hipótese de agora. I would open diz o que ela faria. Would have opened imagina um resultado no passado.',
      retry: ['Você não tem tempo agora. Imagine o que faria se tivesse. Use teach com would.', 'If I had more time, I ___ an evening class.', ['would teach', "'d teach"]]
    },
    {
      title: 'E se alguém tivesse contado?',
      clue: 'Há cinco anos, Sofia não acreditaria que teria uma escola. Complete “eu teria rido” com would e laugh.',
      line: 'If you had told me back then, I ___.', answers: ['would have laughed', "'d have laughed", "would've laughed", "'d've laughed"],
      why: 'As duas partes olham para trás: had told é o que não aconteceu; would have laughed é a reação que não chegou a acontecer.',
      retry: ['Imagine o resultado de uma decisão que não tomou. Escreva “teria começado” com would.', 'If I had saved more money, I ___ earlier.', ['would have started', "'d have started", "would've started", "'d've started"]]
    },
    {
      title: 'Corrija a fala de um colega',
      clue: 'Ele disse “I used to working late”. Reescreva a frase inteira para dizer que ele costumava trabalhar até tarde.',
      line: '___', answers: ['I used to work late.'],
      why: 'Para um hábito antigo, diga used to work. Já I am used to working late quer dizer que estou acostumado a trabalhar até tarde.',
      retry: ['Corrija “We used to teaching at night”. Escreva a frase inteira.', '___', ['We used to teach at night.']]
    },
    {
      title: 'Dê continuidade à história',
      clue: 'Os primeiros meses foram difíceis, mas ela persistiu. Complete “continuei em frente” com a expressão da aula que começa com keep no passado.',
      line: 'It wasn’t easy, but I ___.', answers: ['kept going', 'kept on going'],
      why: 'Keep vira kept no passado. Depois dele, going expressa a ideia de continuar, apesar da dificuldade.',
      retry: ['Mesmo cansados, continuamos em frente. Use keep no passado e go.', 'We were tired, but we ___.', ['kept going', 'kept on going']]
    },
    {
      title: 'Mude o ponto de vista',
      clue: 'Em vez de “I wish I were braver now”, fale da entrevista de ontem. Complete “queria ter sido” com be.',
      line: 'I wish I ___ braver in yesterday’s interview.', answers: ['had been', "'d been"],
      why: 'O evento já terminou. I wish I had been expressa arrependimento; I wish I were descreve o que você gostaria de ser agora.',
      retry: ['A reunião já terminou. Você gostaria de ter sido mais claro. Use be.', 'I wish I ___ clearer in that meeting.', ['had been', "'d been"]]
    }
  ];
  const hero = document.querySelector('.cr-hero');
  document.body.classList.add('cr-podcast');
  document.title = 'Looking Ahead · Revisão da aula 20 | Capy English';
  document.getElementById('cr-course-name').textContent = 'INTERMEDIATE  /  AULA 20  ·  ≈ 10 MIN';
  hero.querySelector('h1').textContent = 'Looking Ahead';
  hero.querySelector('p:last-child').textContent = 'Volte ao podcast de Sofia e Daniel. Primeiro, tente lembrar sem olhar a aula. No fim, o microfone é seu.';
  const cover = el(hero, 'img', '', 'cr-cover');
  cover.alt = '';
  cover.src = 'assets/img/intermediate20-dialogue.jpg';
  const track = el(sheet, 'div', '', 'cr-track');
  const stage = el(sheet, 'section', '', 'cr-stage');
  const clean = value => value.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/[.!?]+$/, '').replace(/\s+/g, ' ').trim();
  const missed = [];
  const pending = [];
  let position = 0;
  let roundTwo = false;

  function button(parent, text, fn, quiet = false) {
    const b = el(parent, 'button', text, 'cr-button' + (quiet ? ' cr-button-quiet' : ''));
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }

  function screen(label, title, step, total) {
    const first = !stage.childElementCount;
    if (window.speechSynthesis?.speaking) window.speechSynthesis.cancel();
    stage.querySelector('audio')?.pause();
    track.replaceChildren();
    el(track, 'span', label, 'cr-kicker');
    el(track, 'span', step + ' / ' + total, 'cr-count');
    const meter = el(track, 'progress');
    meter.max = total;
    meter.value = step;
    meter.setAttribute('aria-label', label);
    stage.replaceChildren();
    const heading = el(stage, 'h2', title, 'cr-section-title');
    heading.tabIndex = -1;
    if (!first) {
      heading.focus({ preventScroll: true });
      sheet.scrollIntoView({block: 'start'});
    }
  }

  function exercise() {
    const q = roundTwo ? missed[position] : questions[position];
    const [clue, line, answers] = roundTwo ? q.retry : [q.clue, q.line, q.answers];
    const phase = position < 3 ? 'De memória · 2 min' : position < 7 ? 'Qual é o sentido? · 3 min' : 'Reconstrua · 3 min';
    screen(roundTwo ? 'Segunda tentativa' : phase, roundTwo ? 'Agora, em outra situação' : q.title,
      position + 1, roundTwo ? missed.length : questions.length);
    const prompt = el(stage, 'p', clue);
    prompt.id = 'cr-prompt';
    const form = el(stage, 'form', '', 'cr-task');
    const actions = el(stage, 'div', '', 'cr-actions');
    const feedback = el(stage, 'div');
    feedback.setAttribute('role', 'status');
    let locked = false;
    let input;
    if (answers) {
      if (line !== '___') el(form, 'p', line, 'cr-sentence').lang = 'en';
      input = el(form, 'input', '', 'cr-answer');
      input.placeholder = line === '___' ? 'Escreva a frase em inglês' : 'Só o trecho que falta';
      input.setAttribute('aria-label', input.placeholder);
      input.setAttribute('aria-describedby', 'cr-prompt');
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.autocapitalize = 'off';
      input.maxLength = 130;
      input.lang = 'en';
      form.addEventListener('submit', e => {
        e.preventDefault();
        const typed = clean(input.value);
        if (!typed) { input.focus(); return; }
        check(answers.some(a => {
          const sentence = line.replace('___', a).replace(/ (['’]d\b)/g, '$1');
          return typed === clean(a) || typed === clean(sentence);
        }));
      });
      button(actions, 'Conferir', () => form.requestSubmit());
    } else {
      q.options.forEach((answer, i) => {
        const b = button(form, answer, () => {
          b.classList.add('cr-chosen');
          check(i === q.correct);
        }, true);
        b.lang = 'en';
      });
    }
    button(actions, 'Não lembro', () => check(false, true), true);

    function check(ok, skipped = false) {
      if (locked || !stage.contains(form)) return;
      locked = true;
      for (const field of form.elements) field.disabled = true;
      if (!ok) (roundTwo ? pending : missed).push(q);
      actions.remove();
      const full = answers ? line.replace('___', answers[0]) : q.options[q.correct];
      feedback.className = 'cr-feedback' + (ok ? ' cr-right' : '');
      el(feedback, 'strong', ok ? 'Isso mesmo!' : skipped ? 'Era assim:' : 'Compare com a resposta:');
      el(feedback, 'p', full, 'cr-model').lang = 'en';
      el(feedback, 'p', q.why);
      const row = el(stage, 'div', '', 'cr-actions');
      const last = position + 1 === (roundTwo ? missed.length : questions.length);
      const next = button(row, last ? (roundTwo ? 'Ver resultado' : 'Ir para o podcast') : 'Continuar →', () => {
        if (!stage.contains(row)) return;
        if (!last) { position++; exercise(); }
        else if (roundTwo) finish();
        else interview();
      });
      addAudio(row, full);
      next.focus({preventScroll:true});
      if (row.getBoundingClientRect().bottom > window.innerHeight) feedback.scrollIntoView({block:'center'});
    }
  }

  function interview() {
    screen('Sua entrevista · 2 min', 'Agora é a sua vez', 1, 2);
    el(stage, 'p', 'Ouça a pergunta da Sofia. Responda em inglês por cerca de 45 segundos. Você também pode escrever. Não é preciso gravar.');
    const audio = el(stage, 'audio');
    audio.controls = true;
    audio.preload = 'none';
    audio.src = 'assets/audio/intermediate20/s18.mp3';
    audio.setAttribute('aria-label', 'Pergunta da Sofia em inglês');
    const transcript = el(stage, 'details', '', 'cr-reveal');
    el(transcript, 'summary', 'Ler a pergunta');
    el(transcript, 'p', 'What would you do if you knew you couldn’t fail?', 'cr-model').lang = 'en';
    el(stage, 'p', 'Conte o que costumava fazer, diga o que faria sem medo de falhar e termine com um passo que vai dar esta semana.');
    const notes = el(stage, 'textarea', '', 'cr-answer');
    notes.rows = 3;
    notes.lang = 'en';
    notes.placeholder = 'Rascunho opcional em inglês';
    notes.setAttribute('aria-label', 'Sua resposta em inglês, opcional');
    const row = el(stage, 'div', '', 'cr-actions');
    button(row, 'Já respondi · comparar', () => {
      const own = notes.value.trim();
      screen('Sua entrevista · 2 min', 'O que entrou na sua resposta?', 2, 2);
      if (own) {
        el(stage, 'h3', 'Sua versão');
        el(stage, 'p', own, 'cr-own').lang = 'en';
      }
      const sample = 'I used to avoid speaking in meetings. If I knew I couldn’t fail, I’d lead a meeting in English. This week I’m going to ask one question in English.';
      el(stage, 'h3', 'Uma resposta possível');
      el(stage, 'p', sample, 'cr-sentence').lang = 'en';
      addAudio(stage, sample);
      el(stage, 'p', 'Não precisa repetir o exemplo. Confira sua fala e marque o que usou. Se faltou algo, fale de novo e inclua essa parte.');
      const checks = ['Um hábito antigo: I used to…', 'Uma hipótese e um resultado: If I knew…, I’d…', 'Um próximo passo: This week I’m going to…'].map(text => {
        const label = el(stage, 'label', '', 'cr-check');
        const box = el(label, 'input');
        box.type = 'checkbox';
        el(label, 'span', text);
        return box;
      });
      const done = button(el(stage, 'div', '', 'cr-actions'), missed.length ? 'Retomar pontos difíceis →' : 'Concluir revisão', () => {
        if (missed.length) { roundTwo = true; position = 0; exercise(); }
        else finish();
      });
      done.disabled = true;
      checks.forEach(box => box.addEventListener('change', () => { done.disabled = !checks.every(c => c.checked); }));
    });
  }

  function finish() {
    completeReview();
    screen('Looking Ahead', 'Revisão concluída', questions.length, questions.length);
    el(stage, 'p', 'Acertos de primeira: ' + (questions.length - missed.length) + ' de ' + questions.length + '.');
    if (missed.length) el(stage, 'p', 'Na segunda tentativa, você acertou ' + (missed.length - pending.length) + ' de ' + missed.length + ' em novas situações.');
    if (pending.length) {
      el(stage, 'h3', 'Para retomar amanhã');
      const list = el(stage, 'ul');
      for (const q of pending) el(list, 'li', q.why);
    } else {
      el(stage, 'p', 'Amanhã, sem olhar o modelo, conte de novo a história da Sofia e responda à pergunta dela com outro exemplo seu.');
    }
    const row = el(stage, 'div', '', 'cr-actions');
    link(row, 'Voltar à aula 20', 'intermediate_aula_20.html', 'cr-button cr-button-quiet');
    link(row, 'Refazer revisão', 'course_review.html?course=intermediate&lesson=20', 'cr-button cr-button-quiet');
    link(row, 'Ir para a aula 21 →', 'intermediate_aula_21.html', 'cr-button');
  }

  if (reviewed) el(hero, 'span', 'Já revisada neste navegador · pratique de novo', 'cr-again');
  exercise();
};
