// Aspas, barra invertida e "<b>" no conteúdo da trilha (22/dez/2026).
//
// lessons.html montava onclick="speakWord('${frase}')", buildCheck('${sent}'),
// answerReview(this,'${o}',…), scramblePressLetter(i,'${l}')… escapando só o
// apóstrofo. Uma aspa reta fechava o atributo (pageerror "Invalid or unexpected
// token") e o botão não respondia; a lição 109 tem aspas retas nas frases e o
// "Verificar" do Build não funcionava. Agora o texto vai por listener, com índice
// ou data-*, e o que aparece na tela passa pelo exEsc/textContent.
//
// Os testes põem na lição itens com ", ', \ e <b>, fazem os 4 dias da trilha, as
// abas fora da trilha e a Revisão, e tocam nos botões de verdade.
const { test, expect } = require('playwright/test');

const ALUNA = { id: 'aluna-aspas-trilha', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };
const VOC = { en: 'Say "cheese", it\'s \\o/ <b>now</b>', pt: 'Diga "xis" \\ <b>já</b>' };
const SCR = { en: 'it\'s"\\<b>', pt: 'isso é "x" \\ <b>' };   // uma palavra só: entra no Scramble
const SENT = 'She said "it\'s \\o/ <b>fine</b>" today';
const EXPR = { expr: 'Don\'t say "never" \\ <b>', meaning: 'Nunca diga "nunca" \\ <i>', example: 'I\'d "never" do it' };
const SPEAK = 'Say "it\'s \\ <b>ok</b>"';
const QUIZ = { q: 'Which one is "cheese" \\ <b>?', a: 'It\'s "cheese" \\ <b>', opts: ['It\'s "cheese" \\ <b>', 'none', 'nope', 'no'] };

async function abrir(page, url, { local = {}, licao = 4 } = {}) {
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.addInitScript(({ aluna, local }) => {
    if (sessionStorage.getItem('__preparado')) return;
    sessionStorage.setItem('__preparado', '1');
    localStorage.setItem('capyPlacementDone', '1');
    localStorage.setItem('capySession', JSON.stringify(aluna));
    for (const [k, v] of Object.entries(local)) localStorage.setItem(k, v);
  }, { aluna: ALUNA, local });
  await page.route('**/api/**', route => {
    const caminho = new URL(route.request().url()).pathname;
    if (caminho === '/api/auth/session') return route.fulfill({ status: 200, json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } });
    if (caminho === '/api/profile') return route.fulfill({ status: 200, json: { onboarding_complete: true } });
    if (caminho === '/api/lesson-quiz' || caminho === '/api/lesson-chat') return route.fulfill({ status: 503, json: { error: 'fora do ar' } });
    return route.fulfill({ status: 200, json: {} });
  });
  await page.route(`**/data/lessons/${licao}.json*`, async route => {
    const resp = await route.fetch();
    const l = await resp.json();
    l.vocab[0] = VOC;
    l.vocab[1] = SCR;
    l.sentences[0] = SENT;
    l.expressions[0] = EXPR;
    l.speak[0] = SPEAK;
    l.quiz[0] = QUIZ;
    return route.fulfill({ response: resp, json: l });
  });
  await page.goto(url);
  // a fala vira registro, para conferir o texto exato que cada botão manda falar
  await page.evaluate(() => {
    window.__falado = [];
    window.__mic = [];
    window.speakWord = (t, lang) => window.__falado.push([t, lang]);
    window.CapyVoz = { falar: (t, o) => window.__falado.push([t, o.lang, 'devagar']) };
    window.toggleMic = t => window.__mic.push(t);
    // os exercícios sorteiam a ordem (e o vocabulário, 15 das 30): o item vai para a 1ª posição
    window.paraFrente = (v, x) => {
      const i = v.findIndex(y => y === x || (y && x && y.en !== undefined && y.en === x.en));
      if (i > 0) [v[0], v[i]] = [v[i], v[0]];
      else if (i < 0) v[0] = x;
    };
  });
  return erros;
}
const falado = page => page.evaluate(() => window.__falado);
const limparFala = page => page.evaluate(() => { window.__falado = []; });
const esperarLicao = (page, id = 4) =>
  page.waitForFunction(i => typeof currentLesson !== 'undefined' && currentLesson && currentLesson.id === i, id);

test('Dia 1: Listen e Quiz com aspas mostram o texto literal e respondem', async ({ page }) => {
  const erros = await abrir(page, '/lessons.html?lesson=4&mini=1&guided=1');
  await esperarLicao(page);
  await expect(page.locator('#listen-opts')).toBeVisible();
  await page.evaluate(voc => {
    const v = shuffledVocab.length ? shuffledVocab : currentLesson.vocab;
    paraFrente(v, voc);
    listenMode = 'en-to-pt'; listenIdx = 0; listenDone = false; renderListen();
  }, VOC);
  await limparFala(page);
  await page.locator('#listen-card .exc-play').click();
  expect(await falado(page)).toContainEqual([VOC.en, 'en-US']);
  await expect(page.locator('#listen-opts .choice-btn[data-certa="1"]')).toHaveText(VOC.pt);
  await page.locator('#listen-opts .choice-btn[data-certa="1"]').click();
  await expect(page.locator('#listen-reveal')).toContainText(VOC.en);

  // Quiz (passo 2 do Dia 1), com a pergunta e a resposta cheias de aspas
  await page.evaluate(q => {
    quizFonte = null; shuffledQuiz = [];
    currentLesson.quiz = [q, ...currentLesson.quiz.slice(1)];
    quizIdx = 0; quizDone = false; quizScore = 0;
    document.querySelectorAll('.tool-panel').forEach(p => { p.style.display = 'none'; });
    document.getElementById('panel-quiz').style.display = 'block';
    renderQuiz();
  }, QUIZ);
  await expect(page.locator('#quiz-question')).toHaveText(QUIZ.q);
  await page.locator('#quiz-opts .choice-btn[data-certa="1"]').click();
  expect(await page.evaluate(() => quizScore)).toBe(1);
  expect(erros).toEqual([]);
});

test('Dia 2: Speed responde à carta com aspas e barra invertida', async ({ page }) => {
  // Speed (lição 3: 3 % 3 = 0)
  const erros = await abrir(page, '/lessons.html?lesson=3&mini=2&guided=1', { licao: 3 });
  await esperarLicao(page, 3);
  await expect(page.locator('#speed-opts')).toBeVisible();
  await page.evaluate(voc => {
    const v = shuffledVocab.length ? shuffledVocab : currentLesson.vocab;
    paraFrente(v, voc); speedIdx = 0; speedDone = false; renderSpeed();
  }, VOC);
  await expect(page.locator('#speed-card p.font-headline')).toHaveText(VOC.en);
  await limparFala(page);
  await page.locator('#speed-card [aria-label="Ouvir palavra"]').click();
  expect(await falado(page)).toEqual([[VOC.en, 'en-US']]);
  await page.locator('#speed-opts .choice-btn[data-correct="true"]').click();
  expect(await page.evaluate(() => speedAnswered)).toBe(true);
  expect(erros).toEqual([]);
});

test('Dia 2: Scramble monta a palavra com aspas e barra invertida', async ({ page }) => {
  const erros = await abrir(page, '/lessons.html?lesson=4&mini=2&guided=1');
  await esperarLicao(page);
  await expect(page.locator('#scramble-tiles')).toBeVisible();
  await page.evaluate(scr => {
    if (shuffledVocab.length) paraFrente(shuffledVocab, scr);
    const w = getScrambleWords();
    scrambleIdx = w.findIndex(x => x.en === scr.en); scrambleDone = false; renderScramble();
  }, SCR);
  await expect(page.locator('#scramble-card p.font-headline')).toHaveText(SCR.pt);
  await limparFala(page);
  await page.locator('#scramble-card button', { hasText: 'Ouvir pronúncia' }).click();
  expect(await falado(page)).toEqual([[SCR.en, 'en-US']]);
  // toca as letras na ordem certa
  for (const letra of SCR.en.split('')) {
    const id = await page.evaluate(l => [...document.querySelectorAll('#scramble-tiles .scramble-tile:not(.used)')]
      .find(t => t.dataset.letter === l).id, letra);
    await page.locator('#' + id).click();
  }
  await expect(page.locator('#scramble-feedback')).toContainText('Correto');
  expect(erros).toEqual([]);
});

test('Dia 2: Typing fala o enunciado com aspas', async ({ page }) => {
  const erros = await abrir(page, '/lessons.html?lesson=5&mini=2&guided=1', { licao: 5 });
  await esperarLicao(page, 5);
  await expect(page.locator('#typing-card')).toBeVisible();
  await page.evaluate(voc => {
    const v = typingVocab();
    paraFrente(v, voc);
    if (v[0].en !== voc.en) v[0] = currentLesson.vocab.find(x => x.en === voc.en);
    typeMode = 'pt-to-en'; typeIdx = 0; typeChecked = false; typeDone = false; renderTyping();
  }, VOC);
  await expect(page.locator('#typing-card p.font-headline')).toHaveText(VOC.pt);
  await limparFala(page);
  await page.locator('#typing-card button', { hasText: 'Ouvir' }).click();
  await page.locator('#typing-card button', { hasText: 'Devagar' }).click();
  expect(await falado(page)).toEqual([[VOC.pt, 'pt-BR'], [VOC.pt, 'pt-BR']]);
  expect(erros).toEqual([]);
});

test('Dia 3: o "Verificar" do Build funciona com uma frase cheia de aspas', async ({ page }) => {
  const erros = await abrir(page, '/lessons.html?lesson=4&mini=3&guided=1');
  await esperarLicao(page);
  await expect(page.locator('#build-tiles')).toBeVisible();
  await page.evaluate(sent => {
    const s = shuffledSentences.length ? shuffledSentences : currentLesson.sentences;
    paraFrente(s, sent); buildSentIdx = 0; renderBuild();
  }, SENT);
  // vazio: "Quase"
  await page.locator('#build-card button', { hasText: 'Verificar' }).click();
  await expect(page.locator('#build-feedback')).toContainText('Quase');
  for (const w of SENT.split(' ')) {
    const id = await page.evaluate(p => [...document.querySelectorAll('#build-tiles .word-tile:not(.used)')]
      .find(t => t.dataset.word === p).id, w);
    await page.locator('#' + id).click();
  }
  await expect(page.locator('#build-answer')).toHaveText(SENT.split(' ').join(''));
  await page.locator('#build-card button', { hasText: 'Verificar' }).click();
  await expect(page.locator('#build-feedback')).toHaveText(/Correto/);
  await page.waitForFunction(() => buildSentIdx === 1);
  expect(erros).toEqual([]);
});

test('Dia 3: Speak mostra a frase literal; Ouvir, Devagar e o microfone recebem a frase certa', async ({ page }) => {
  const erros = await abrir(page, '/lessons.html?lesson=4&mini=3&guided=1',
    { local: { capyGuidedStep_4_en_m3: '1', capyGuidedVer_4_en_m3: 'v2' } });
  await esperarLicao(page);
  await expect(page.locator('#speak-card')).toBeVisible();
  await page.evaluate(f => {
    const s = shuffledSpeak.length ? shuffledSpeak : currentLesson.speak;
    paraFrente(s, f); speakIdx = 0; renderSpeak();
  }, SPEAK);
  await expect(page.locator('#speak-card p.font-headline')).toHaveText(`"${SPEAK}"`);
  await limparFala(page);
  await page.locator('#speak-card button', { hasText: 'Ouvir exemplo' }).click();
  await page.locator('#speak-card button', { hasText: 'Devagar' }).click();
  expect(await falado(page)).toEqual([[SPEAK, 'en-US'], [SPEAK, 'en-US', 'devagar']]);
  await page.locator('#mic-btn').click();
  expect(await page.evaluate(() => window.__mic)).toEqual([SPEAK]);
  expect(erros).toEqual([]);
});

test('Dia 4: o atalho de palavra do chat põe a palavra com aspas no campo', async ({ page }) => {
  const erros = await abrir(page, '/lessons.html?lesson=4&mini=4&guided=1');
  await esperarLicao(page);
  const chip = page.locator('#aichat-vocab-chips button').first();
  await expect(chip).toHaveText(VOC.en);
  await page.evaluate(() => { document.getElementById('aichat-input').disabled = false; });
  await chip.click();
  await expect(page.locator('#aichat-input')).toHaveValue(VOC.en);
  expect(erros).toEqual([]);
});

test('Fora da trilha: Vocab, Expressions e Patterns falam o texto com aspas', async ({ page }) => {
  const erros = await abrir(page, '/lessons.html?lesson=4');
  await esperarLicao(page);
  // Vocab: o item com aspas é a última carta, para testar também o "Concluir"
  await page.evaluate(voc => {
    switchTool('vocab');
    const v = shuffledVocab.length ? shuffledVocab : currentLesson.vocab;
    const i = v.findIndex(x => x.en === voc.en);
    if (i < 0) v[v.length - 1] = voc;
    else [v[v.length - 1], v[i]] = [v[i], v[v.length - 1]];
    vocabGoTo(v.length - 1);
  }, VOC);
  await expect(page.locator('#flip-card .flip-front p')).toHaveText(VOC.en);
  await page.waitForTimeout(400);   // a carta nova se fala sozinha em 150 ms
  await limparFala(page);
  await page.locator('#panel-vocab button.exa-audio-pill').nth(0).click();
  await page.locator('#panel-vocab button.exa-audio-pill').nth(1).click();
  await page.locator('#panel-vocab button.exa-audio-pill').nth(2).click();
  expect(await falado(page)).toEqual([[VOC.en, 'en-US'], [VOC.en, 'en-US', 'devagar'], [VOC.pt, 'pt-BR']]);
  await page.locator('#panel-vocab button', { hasText: 'Concluir' }).click();
  expect(await page.evaluate(en => vocabKnown.has(en), VOC.en)).toBe(true);

  // Expressions: o 🔊 da 1ª expressão e o jogo de pares
  await page.evaluate(() => switchTool('expr'));
  await limparFala(page);
  await page.locator('#expr-study-view button[data-i="0"]').click();
  expect(await falado(page)).toEqual([[EXPR.expr, 'en-US']]);
  await page.evaluate(() => setExprViewMode('game'));
  await page.locator('#match-left .match-item', { hasText: EXPR.expr }).click();
  await page.locator('#match-right .match-item', { hasText: EXPR.meaning }).click();
  await expect(page.locator('#match-left .match-item.matched')).toHaveText(EXPR.expr);

  // Patterns: o 🔊 da 1ª frase
  await page.evaluate(() => switchTool('gram'));
  await limparFala(page);
  await page.locator('#panel-gram button[aria-label="Ouvir frase"]').first().click();
  expect(await falado(page)).toEqual([[SENT, 'en-US']]);
  expect(erros).toEqual([]);
});

test('Revisão: palavras com aspas aparecem literais e as opções respondem', async ({ page }) => {
  const fracas = [VOC, SCR, { en: 'apple', pt: 'maçã' }, { en: 'house', pt: 'casa' }];
  const erros = await abrir(page, '/lessons.html?review=1',
    { local: { lessonProgress_j4: JSON.stringify({ weakWords: fracas }) } });
  await expect(page.locator('#review-card')).toBeVisible({ timeout: 8000 });
  // 1ª: "Qual é a tradução?" com a palavra escrita
  await expect(page.locator('#review-card p.font-headline')).toHaveText(VOC.en);
  await limparFala(page);
  await page.locator('#review-card button', { hasText: 'Ouvir pronúncia' }).click();
  expect(await falado(page)).toEqual([[VOC.en, 'en-US']]);
  await page.locator('#review-opts .choice-btn', { hasText: VOC.pt }).click();
  await expect(page.locator('#review-fb')).toContainText('Mandou bem');

  // 2ª: só o som; errar mostra a resposta escrita inteira
  await page.waitForFunction(() => reviewIdx === 1, null, { timeout: 5000 });
  await limparFala(page);
  await page.locator('#review-card .exc-play').click();
  expect(await falado(page)).toContainEqual([SCR.en, 'en-US']);
  await page.locator('#review-opts .choice-btn').filter({ hasNotText: SCR.pt }).first().click();
  await expect(page.locator('#review-fb')).toContainText(`${SCR.en} = ${SCR.pt}`);
  await expect(page.locator('#review-reveal')).toContainText(SCR.en);
  expect(erros).toEqual([]);
});
