// Trilha diária: uma lição tem 4 dias (minilições). Ela só conta como concluída
// quando os 4 dias foram feitos, em qualquer ordem, e a retomada leva o aluno ao
// próximo dia pendente. Estes testes fazem o caminho do aluno de verdade: abrem
// o dia no modo guiado (lessons.html), terminam e voltam para a trilha.
const { test, expect } = require('playwright/test');

const ALUNA = { id: 'aluna-trilha', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };

// Abre a página com a API dublê: sessão de aluna, perfil com onboarding feito,
// servidor sem progresso salvo e o quiz de IA fora do ar (cai no quiz da lição).
async function preparar(page, { sessao = ALUNA, local = {} } = {}) {
  await page.addInitScript(({ sessao, local }) => {
    if (sessionStorage.getItem('__preparado')) return;   // só na 1ª carga da aba
    sessionStorage.setItem('__preparado', '1');
    localStorage.setItem('capyPlacementDone', '1');
    if (sessao) localStorage.setItem('capySession', JSON.stringify(sessao));
    for (const [k, v] of Object.entries(local)) localStorage.setItem(k, v);
  }, { sessao, local });
  await page.route('**/api/**', route => {
    const caminho = new URL(route.request().url()).pathname;
    if (caminho === '/api/auth/session') {
      return sessao && sessao.role === 'student'
        ? route.fulfill({ status: 200, json: { ok: true, user: sessao, csrfToken: 'csrf-teste' } })
        : route.fulfill({ status: 401, json: { error: 'unauthorized' } });
    }
    if (caminho === '/api/profile') return route.fulfill({ status: 200, json: { onboarding_complete: true } });
    if (caminho === '/api/lesson-quiz') return route.fulfill({ status: 503, json: { error: 'fora do ar' } });
    return route.fulfill({ status: 200, json: {} });
  });
}

// Responde o quiz inteiro certo, clicando no botão da resposta.
async function responderQuizCerto(page) {
  await expect(page.locator('#quiz-opts')).toBeVisible();
  for (;;) {
    const fim = await page.evaluate(() => quizDone);
    if (fim) break;
    const idx = await page.evaluate(() => quizIdx);
    const certa = await page.evaluate(() => {
      const qs = (GUIDED_MODE && aiQuizQuestions.length > 0) ? aiQuizQuestions
        : (shuffledQuiz.length ? shuffledQuiz : currentLesson.quiz);
      return qs[quizIdx].a || qs[quizIdx].ans;
    });
    await page.locator('#quiz-opts .choice-btn', { hasText: certa }).first().click();
    await page.waitForFunction(i => quizDone || quizIdx > i, idx, { timeout: 8000 });
  }
}

const estado = page => page.evaluate(() => JSON.parse(localStorage.getItem('capyYaraState') || '{}'));

test('fazer só o Dia 1 não fecha a lição: os Dias 2 a 4 continuam pendentes', async ({ page }) => {
  // Começa no passo 2 do Dia 1 (o quiz), como quem já ouviu o Listen.
  await preparar(page, { local: { capyGuidedStep_1_en_m1: '1', capyGuidedVer_1_en_m1: 'v2' } });
  await page.goto('/lessons.html?lesson=1&mini=1&guided=1');
  await responderQuizCerto(page);
  await page.locator('#guided-continue-banner button').click();
  await expect(page.locator('#guided-complete-overlay')).toBeVisible();
  await expect(page.locator('#guided-complete-overlay h2')).toHaveText(/Day 1 Complete/);

  const s = await estado(page);
  expect(s.completedMinis).toEqual(['1_1']);
  expect(s.completedLessons || []).not.toContain(1);

  // De volta à trilha: só o Dia 1 está feito e a retomada aponta o Dia 2.
  await page.goto('/learn.html?lang=en');
  await expect(page.locator('#mini-node-1-1')).toContainText('Done');
  for (const dia of [2, 3, 4]) await expect(page.locator(`#mini-node-1-${dia}`)).not.toContainText('Done');
  await expect(page.locator('#continue-step')).toHaveText(/Day 2/);
  await expect(page.locator('#trail-progress-label')).toHaveText(/^0 \/ /);
});

test('último passo do dia: o dia já fica marcado e o fim da atividade segue a trilha', async ({ page }) => {
  // Dia 1 no último passo (o quiz). Terminar o quiz marca o dia na hora, mesmo
  // sem tocar em "Continue", e o botão do fim leva adiante na trilha.
  await preparar(page, { local: { capyGuidedStep_1_en_m1: '1', capyGuidedVer_1_en_m1: 'v2' } });
  await page.goto('/lessons.html?lesson=1&mini=1&guided=1');
  await responderQuizCerto(page);
  await expect.poll(async () => (await estado(page)).completedMinis).toEqual(['1_1']);
  const seguir = page.getByRole('button', { name: 'Continuar na trilha →' });
  await expect(seguir).toBeVisible();
  await expect(page.getByRole('button', { name: '🏗️ Build →' })).toHaveCount(0);
  await seguir.click();
  await expect(page.locator('#guided-complete-overlay h2')).toHaveText(/Day 1 Complete/);
  expect((await estado(page)).completedMinis).toEqual(['1_1']);
});

test('fora da trilha, o fim do quiz continua levando para a próxima aba', async ({ page }) => {
  await preparar(page);
  await page.goto('/lessons.html?lesson=1');
  await page.evaluate(() => switchTool('quiz'));
  await responderQuizCerto(page);
  await expect(page.getByRole('button', { name: '🏗️ Build →' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continuar na trilha →' })).toHaveCount(0);
});

// Trilhas de curso (Agro, GPS Tronic, Intermediário, Entrevista, Medicina): a
// regra dos 4 dias é a mesma. Até 12/nov o Dia 4 sozinho gravava a lição como
// concluída; esse registro antigo não pode fazer os 4 dias aparecerem feitos.
for (const [pagina, prefixo, id] of [
  ['learn_agro.html', 'agro', 701],
  ['learn_gpstronic.html', 'gps', 501],
  ['learn_intermediate.html', 'int', 401],
  ['learn_interview.html', 'iv', 601],
  ['learn_med.html', 'med', 801],
]) {
  test(`${pagina}: só o Dia 4 feito (registro antigo) não conta a lição inteira`, async ({ page }) => {
    const antigo = { completedMinis: [`${id}_4`], completedLessons: [id] };
    await preparar(page, { local: { capyYaraState: JSON.stringify(antigo) } });
    await page.goto('/' + pagina);
    await expect(page.locator('#yw-fab, #yw-board')).toHaveCount(0);
    await expect(page.locator(`#${prefixo}-progress-label`)).toHaveText(/^1 \/ /);
    await expect(page.locator(`#${prefixo}-cont-sub`)).toHaveText(/^Day 1/);
  });
}

// Dia 2 (Game) em inglês nas aulas sem typingCloze: jogo de vocabulário (speed,
// scramble ou typing, pelo id). Ao terminar o jogo, o aluno precisa conseguir
// seguir e fechar o dia.
test('Dia 2 em inglês: terminar o jogo da lição fecha o dia', async ({ page }) => {
  await preparar(page);
  await page.goto('/lessons.html?lesson=6&mini=2&guided=1');   // 6 % 3 = 0 → speed
  await expect(page.locator('#speed-opts')).toBeVisible();
  while (!(await page.evaluate(() => speedDone))) {
    const i = await page.evaluate(() => speedIdx);
    await page.locator('#speed-opts .choice-btn[data-correct="true"]').click();
    await page.waitForFunction(n => speedDone || speedIdx > n, i, { timeout: 8000 });
  }
  await expect(page.locator('#panel-speed')).toContainText('Speed Round!');
  await page.locator('#guided-continue-banner button').click({ timeout: 5000 });
  await expect(page.locator('#guided-complete-overlay h2')).toHaveText(/Day 2 Complete/);
  expect((await estado(page)).completedMinis).toEqual(['6_2']);
});

// Desafio da Yara (o chefe no fim de cada capítulo da trilha): o que o aluno
// digita e o que a IA responde é texto, nunca HTML.
test('Desafio da Yara mostra a fala do aluno e a da IA como texto', async ({ page }) => {
  await preparar(page);
  const ataque = '<img src=x onerror="window.__xss=(window.__xss||0)+1">';
  // Desde dez/2026 a conversa vai pelo /api/lesson-chat e a nota pelo
  // /api/boss-chat/avaliar (o prompt mora no servidor).
  await page.route('**/api/lesson-chat', route => route.fulfill({
    status: 200, json: { candidates: [{ content: { parts: [{ text: 'Nice! ' + ataque }] } }] } }));
  await page.route('**/api/boss-chat/avaliar', route => route.fulfill({
    status: 200, json: { passed: false, feedback: 'Quase! ' + ataque, palavrasUsadas: 0, totalPalavras: 10 } }));
  await page.goto('/lessons.html?boss=1&lessons=1,2');
  await expect(page.locator('#boss-input')).toBeVisible();
  await page.fill('#boss-input', ataque);
  await page.locator('#boss-input').press('Enter');
  await expect(page.locator('#boss-messages')).toContainText('Nice! <img');
  await expect(page.locator('#boss-messages')).toContainText(ataque);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  expect(await page.locator('#boss-messages img').count()).toBe(0);

  // Até a 6ª fala; a avaliação final (da IA) também é texto.
  for (let i = 2; i <= 6; i++) {
    await expect(page.locator('#boss-input')).toBeEnabled();
    await page.fill('#boss-input', 'I like to have a dog ' + i);
    await page.locator('#boss-input').press('Enter');
  }
  await expect(page.locator('#boss-feedback')).toHaveText('Quase! ' + ataque + ' (Você usou 0 palavras do capítulo.)');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
});

// Conclui o Dia 4 (conversa com a Yara) pela prática escrita, que é o caminho
// quando a IA não responde.
async function fazerDia4PelaPraticaEscrita(page) {
  await expect(page.locator('#aichat-input')).toBeVisible();
  await page.fill('#aichat-input', 'Merhaba!');
  await page.locator('#aichat-input').press('Enter');
  await page.getByRole('button', { name: 'Fazer prática escrita' }).click();
  for (const campo of await page.locator('#aichat-writing-form textarea').all()) await campo.fill('Merhaba, ben Ana.');
  await page.getByRole('button', { name: 'Concluir prática escrita' }).click();
  await expect(page.locator('#guided-complete-overlay')).toBeVisible();
}

test('Dia 4 antes, em turco: a trilha turca retoma no Dia 1 e não mistura com o inglês', async ({ page }) => {
  await preparar(page);
  await page.goto('/lessons.html?lesson=301&mini=4&guided=1');
  await fazerDia4PelaPraticaEscrita(page);
  await expect(page.locator('#guided-complete-overlay h2')).toHaveText(/Day 4 Complete/);
  await expect(page.locator('#gco-next-btn')).toHaveText(/Day 1/);

  const s = await estado(page);
  expect(s.completedMinis).toEqual(['tr:301_4']);
  expect(s.completedLessons || []).toEqual([]);

  await page.goto('/learn.html?lang=tr');
  await expect(page.locator('#mini-node-301-4')).toContainText('Done');
  for (const dia of [1, 2, 3]) await expect(page.locator(`#mini-node-301-${dia}`)).not.toContainText('Done');
  await expect(page.locator('#continue-step')).toHaveText(/Day 1/);

  // Troca para o inglês: nada feito, começa do Dia 1 da lição 1.
  await page.locator('#trail-lang-toggle [data-lang="en"]').click();
  await expect(page).toHaveURL(/lang=en/);
  await expect(page.locator('#mini-node-1-4')).not.toContainText('Done');
  await expect(page.locator('#continue-step')).toHaveText(/Day 1/);
  await expect(page.locator('#trail-progress-label')).toHaveText(/^0 \/ /);
});


test('a trilha diária de francês mantém o idioma ao avançar, voltar e retomar', async ({ page }) => {
  await preparar(page, { local: { capyTrailLang: 'en' } });
  await page.goto('/learn.html?lang=fr');
  await expect(page.locator('#continue-step')).toHaveText(/Day 1/);
  await page.locator('#continue-btn').click();
  await expect(page).toHaveURL(/lessons\.html\?lesson=201&mini=1&guided=1$/);
  await expect(page.locator('#guided-header')).toBeVisible();

  // O progresso de uma revisão do curso não deverá ser usado pela trilha.
  const inicial = await estado(page);
  await page.locator('#guided-header').getByRole('button', { name: /Learning Path/ }).click();
  await expect(page).toHaveURL(/learn\.html\?lang=fr$/);
  expect((await estado(page)).completedMinis || []).toEqual(inicial.completedMinis || []);

  // Dia 4 feito primeiro: Próximo mantém a unidade francesa no Dia 1.
  await page.goto('/lessons.html?lesson=201&mini=4&guided=1');
  await fazerDia4PelaPraticaEscrita(page);
  await expect(page.locator('#gco-next-btn')).toHaveText(/Day 1/);
  expect((await estado(page)).completedMinis).toEqual(['fr:201_4']);
  await page.locator('#gco-next-btn').click();
  await expect(page).toHaveURL(/lessons\.html\?lesson=201&mini=1&guided=1$/);
  await page.locator('#guided-header').getByRole('button', { name: /Learning Path/ }).click();
  await expect(page).toHaveURL(/learn\.html\?lang=fr$/);
  await expect(page.locator('#mini-node-201-4')).toContainText('Done');
  await expect(page.locator('#continue-step')).toHaveText(/Day 1/);
  await page.locator('#trail-lang-toggle [data-lang="en"]').click();
  await expect(page.locator('#mini-node-1-4')).not.toContainText('Done');
});

test('o endereço antigo da trilha de francês também não manda para o curso', async ({ page }) => {
  await preparar(page);
  await page.goto('/learn_fr.html');
  await expect(page.locator('#fr-trail button').first()).toBeVisible();
  await expect(page.locator('main a[href="classes_fr.html"], main a[href^="fr_aula_"]')).toHaveCount(0);
  await page.locator('#fr-cont-btn').click();
  await expect(page).toHaveURL(/lessons\.html\?lesson=201&mini=1&guided=1$/);
  await page.locator('#guided-header').getByRole('button', { name: /Learning Path/ }).click();
  await expect(page).toHaveURL(/learn\.html\?lang=fr$/);
});

test('a revisão do curso de francês e sua trilha diária mantêm avanço e progresso separados', async ({ page }) => {
  const revisionKey = 'capy-course-review-v1:fr';
  const initial = { completedMinis: ['1_1'], completedLessons: [], xp: 50, streakDays: 0 };
  await preparar(page, { local: { capyYaraState: JSON.stringify(initial) } });
  const revisions = () => page.evaluate(key => JSON.parse(localStorage.getItem(key) || '[]'), revisionKey);
  const daily = async () => {
    const s = await estado(page);
    return { completedMinis: s.completedMinis, completedLessons: s.completedLessons, xp: s.xp, streakDays: s.streakDays };
  };
  await page.goto('/classes_fr.html');
  await page.getByRole('link', { name: 'Escolher aula para revisar' }).click();
  await expect(page).toHaveURL(/course_review\.html\?course=fr$/);
  await page.locator('.cr-tile').first().click();
  await expect(page).toHaveURL(/course_review\.html\?course=fr&lesson=1$/);
  await page.getByRole('button', { name: 'Marcar como revisada' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Revisão concluída' })).toBeDisabled();
  await page.getByRole('link', { name: 'Próxima revisão' }).click();
  await expect(page).toHaveURL(/course_review\.html\?course=fr&lesson=2$/);
  await page.getByRole('link', { name: 'Voltar ao curso' }).click();
  await expect(page).toHaveURL(/classes_fr\.html$/);
  expect(await revisions()).toEqual([1]);
  expect(await daily()).toEqual(initial);

  await page.goto('/learn.html?lang=fr');
  await page.locator('#mini-node-201-4').click();
  await page.locator('#popup-start-btn').click();
  await expect(page).toHaveURL(/lessons\.html\?lesson=201&mini=4&guided=1$/);
  await fazerDia4PelaPraticaEscrita(page);
  await page.locator('#gco-next-btn').click();
  await expect(page).toHaveURL(/lessons\.html\?lesson=201&mini=1&guided=1$/);
  await page.locator('#guided-header').getByRole('button', { name: /Learning Path/ }).click();
  await expect(page).toHaveURL(/learn\.html\?lang=fr$/);
  await page.reload();
  await expect(page.locator('#mini-node-201-4')).toContainText('Done');
  expect((await daily()).completedMinis).toEqual(expect.arrayContaining(['1_1', 'fr:201_4']));
  expect(await revisions()).toEqual([1]);
  await page.locator('#trail-lang-toggle [data-lang="en"]').click();
  await expect(page.locator('#mini-node-1-1')).toContainText('Done');
  await expect(page.locator('#mini-node-1-4')).not.toContainText('Done');
});

test('mapas da Trilha não mostram atalhos flutuantes; a lição mantém chat e lousa', async ({ page }) => {
  await preparar(page);
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto('/learn_fr.html');
  await expect(page.locator('#fr-trail button').first()).toBeVisible();
  await expect(page.locator('#yw-fab, #yw-board')).toHaveCount(0);

  await page.goto('/learn.html?lang=en');
  await expect(page.locator('#mini-node-1-1')).toBeVisible();
  await expect(page.locator('#yw-fab, #yw-board')).toHaveCount(0);

  await page.locator('#trail-lang-toggle [data-lang="fr"]').click();
  const dia4 = page.locator('#mini-node-201-4');
  await expect(dia4).toBeVisible();
  await expect(page.locator('#yw-fab, #yw-board')).toHaveCount(0);

  await dia4.click();
  await page.locator('#popup-start-btn').click();
  await expect(page).toHaveURL(/lessons\.html\?lesson=201&mini=4&guided=1$/);
  await expect(page.locator('#panel-aichat')).toBeVisible();
  await expect(page.locator('#yw-fab')).toHaveCount(1);
  await expect(page.locator('#yw-board')).toHaveCount(1);
});

for (const id of [1, 2, 3]) {
  test('Dia 2 da Aula ' + id + ': 20 frases por toque, sem teclado', async ({ page }) => {
    const { typingCloze: frases, vocab } = require('../data/lessons/' + id + '.json');
    expect(frases).toHaveLength(20);
    expect(new Set(frases.map(f => f.answer.toLowerCase())).size).toBe(20);
    for (const frase of frases) {
      expect(frase.prompt.split('___')).toHaveLength(2);
      expect(frase.cue.trim()).not.toBe('');
      expect(frase.choices).toHaveLength(3);
      expect(new Set(frase.choices).size).toBe(3);
      expect(frase.choices).toContain(frase.answer);
      expect(vocab.some(v => v.en.toLowerCase() === frase.answer.toLowerCase())).toBe(true);
    }
    const primeira = frases[0];
    if (id === 1) expect(primeira).toMatchObject({
      prompt: 'I need ___ water.', cue: 'Preciso de mais água.', answer: 'more',
    });
    await preparar(page);
    await page.goto('/lessons.html?lesson=' + id + '&mini=2&guided=1');
    const painel = page.locator('#panel-typing');
    const opcoes = painel.getByRole('group', { name: 'Opções de resposta' });
    await expect(painel.getByText(primeira.prompt, { exact: true })).toBeVisible();
    await expect(painel.getByText(primeira.cue, { exact: true })).toBeVisible();
    await expect(opcoes.getByRole('button')).toHaveCount(3);
    await expect(painel.getByRole('textbox')).toHaveCount(0);
    const errada = primeira.choices.find(c => c !== primeira.answer);
    await opcoes.getByRole('button', { name: errada, exact: true }).click();
    await expect(painel.locator('#type-cloze-feedback')).toHaveText('Tente outra opção.');
    expect(await page.evaluate(n => getLessonProgress(n).xpEarned, id)).toBe(0);
    await opcoes.getByRole('button', { name: primeira.answer, exact: true }).click();
    await expect(painel.locator('#type-cloze-feedback')).toHaveText(primeira.prompt.replace('___', primeira.answer));
    await expect(painel.getByText('2 / 20', { exact: true })).toBeVisible();
    expect(await page.evaluate(n => getLessonProgress(n).xpEarned, id)).toBe(8);
  });
}

test('Dia 2: o erro no Scramble não some antes da tentativa seguinte', async ({ page }) => {
  await preparar(page);
  await page.goto('/lessons.html?lesson=4&mini=2&guided=1');
  const painel = page.locator('#panel-scramble');
  const dica = painel.getByRole('button', { name: /Hint/ });
  await dica.click();
  await painel.getByRole('button', { name: /Verificar/ }).click();
  const aviso = painel.locator('#scramble-feedback');
  await expect(aviso).toBeVisible();
  await expect(aviso).toContainText('Tente novamente');
  await expect(painel.locator('.scramble-tile.used')).toHaveCount(0);
  await dica.click();
  await expect(aviso).toBeHidden();
  await expect(painel.locator('#scramble-hint-count')).toHaveText('2 dicas usadas');
});

test('Dia 2: o Typing conta cada dica sem remontar o campo de resposta', async ({ page }) => {
  await preparar(page);
  await page.goto('/lessons.html?lesson=5&mini=2&guided=1');
  const campo = page.locator('#type-input');
  const dica = page.locator('#panel-typing').getByRole('button', { name: /Hint/ });
  const contador = page.locator('#type-hint-count');
  await expect(campo).toBeVisible();
  // Seleciona um cartão de pelo menos três letras, sem depender do embaralhamento.
  const palavra = await page.evaluate(() => {
    typeIdx = typingVocab().findIndex(c => c.en.length >= 3);
    renderTyping();
    return typingVocab()[typeIdx].en;
  });
  await campo.fill(palavra.slice(0, 1));
  await dica.click();
  await expect(contador).toHaveText('1 dica usada');
  await expect(campo).toHaveValue(palavra.slice(0, 2));
  await expect(campo).toBeFocused();
  await dica.press('Enter');
  await expect(contador).toHaveText('2 dicas usadas');
  await expect(campo).toHaveValue(palavra.slice(0, 3));
  await expect(campo).toBeFocused();
  await campo.fill(palavra);
  await campo.press('Enter');
  expect(await page.evaluate(() => getLessonProgress(5).xpEarned)).toBe(4);
});

test('Dia 3: depois do Builder, pular com o microfone recusado conclui só o dia, sem pontuar fala', async ({ page }) => {
  await preparar(page, { local: {
    capyGuidedStep_1_en_m3: '1', capyGuidedVer_1_en_m3: 'v2',
    lessonProgress_j1: JSON.stringify({ tools: { build:true, speak:false }, xpEarned:0, stars:{}, weakWords:[] })
  } });
  await page.goto('/lessons.html?lesson=1&mini=3&guided=1');
  await expect(page.locator('#mic-btn')).toBeVisible();
  const total = await page.evaluate(() => {
    CapyMic.start = async ({ onError }) => { onError('denied'); return false; };
    window.__falas = [];
    const original = Store.questProgress.bind(Store);
    Store.questProgress = (key, n) => { window.__falas.push(key); return original(key, n); };
    window.__pontos = [];
    const xp = Store.addXP.bind(Store);
    Store.addXP = n => { window.__pontos.push(n); return xp(n); };
    return shuffledSpeak.length;
  });
  for (let i = 1; i < total; i++) {
    await page.getByRole('button', { name:'Pular →', exact:true }).click();
  }
  await page.locator('#mic-btn').click();
  await expect(page.locator('#speak-feedback')).toContainText('Não deu para ouvir');
  await page.getByRole('button', { name:'Pular esta última frase' }).click();
  await expect(page.locator('#guided-complete-overlay h2')).toHaveText(/Day 3 Complete/);
  const dados = await page.evaluate(() => ({
    fala: getLessonProgress(1).tools.speak, missoes: window.__falas,
    pontos: window.__pontos, dia: Math.ceil((currentLesson.xp || 50) / 4)
  }));
  expect(dados.fala).toBe(false);
  expect(dados.missoes).not.toContain('speak_ok');
  expect(dados.pontos).toEqual([dados.dia]);
  expect((await estado(page)).completedMinis).toEqual(['1_3']);
  await page.reload();
  await expect(page.locator('#panel-build')).toBeVisible();
  expect((await estado(page)).completedMinis).toEqual(['1_3']);
});
