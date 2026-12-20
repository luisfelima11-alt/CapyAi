// Bugs de código da trilha achados na auditoria das lições 20 a 50 (dez/2026).
// Cada teste repete o caminho do aluno que mostrava o defeito.
const { test, expect } = require('playwright/test');
const fs = require('fs');
const path = require('path');

const ALUNA = { id: 'aluna-codigo', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };

// Sessão de aluna, onboarding feito, servidor sem progresso salvo e IA fora do ar.
async function preparar(page, { local = {}, rotas = {} } = {}) {
  await page.addInitScript(({ aluna, local }) => {
    if (sessionStorage.getItem('__preparado')) return;   // só na 1ª carga da aba
    sessionStorage.setItem('__preparado', '1');
    localStorage.setItem('capyPlacementDone', '1');
    localStorage.setItem('capySession', JSON.stringify(aluna));
    for (const [k, v] of Object.entries(local)) localStorage.setItem(k, v);
  }, { aluna: ALUNA, local });
  await page.route('**/api/**', route => {
    const caminho = new URL(route.request().url()).pathname;
    if (rotas[caminho]) return rotas[caminho](route);
    if (caminho === '/api/auth/session') return route.fulfill({ status: 200, json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } });
    if (caminho === '/api/profile') return route.fulfill({ status: 200, json: { onboarding_complete: true } });
    if (caminho === '/api/lesson-quiz' || caminho === '/api/lesson-chat') return route.fulfill({ status: 503, json: { error: 'fora do ar' } });
    return route.fulfill({ status: 200, json: {} });
  });
}

async function abrirFerramenta(page, licao, ferramenta) {
  await preparar(page);
  await page.goto('/lessons.html?lesson=' + licao);
  await page.waitForFunction(id => typeof currentLesson !== 'undefined' && currentLesson && currentLesson.id === id
    && window.Store, licao);
  await page.evaluate(f => switchTool(f), ferramenta);
}

const xp = page => page.evaluate(() => Store.state.xp);

test('Build (Dia 3): tocar "Verificar" 3 vezes depois do acerto paga uma vez e não pula frase', async ({ page }) => {
  await abrirFerramenta(page, 25, 'build');
  await page.evaluate(() => {
    const sents = shuffledSentences.length ? shuffledSentences : currentLesson.sentences;
    buildBuilt = sents[buildSentIdx].split(' ').map((w, i) => ({ w, i: String(i) }));
  });
  const antes = await xp(page);
  const verificar = page.locator('#panel-build button', { hasText: 'Verificar' });
  await verificar.click();
  await verificar.click();
  await verificar.click();
  await expect(page.locator('#build-feedback')).toContainText('Correto');
  await page.waitForFunction(() => buildSentIdx >= 1);
  await page.waitForTimeout(1500);   // os avanços repetidos sairiam nesse intervalo
  expect(await page.evaluate(() => buildSentIdx)).toBe(1);
  expect(await xp(page)).toBe(antes + 5);
});

test('Typing (Dia 2): o acerto e o erro aparecem em texto, não só na cor das letras', async ({ page }) => {
  await abrirFerramenta(page, 20, 'typing');
  await page.evaluate(() => { typeMode = 'pt-to-en'; typeIdx = 0; typeChecked = false; renderTyping(); });
  const resposta = await page.evaluate(() => typingVocab()[0].en);
  await page.fill('#type-input', 'zzzzzz');
  await page.press('#type-input', 'Enter');
  const aviso = page.locator('#type-feedback');
  await expect(aviso).toHaveText('💡 Quase — a resposta é ' + resposta);
  await expect(aviso).toHaveAttribute('role', 'status');
  await expect(page.locator('#type-input')).toBeEnabled({ timeout: 4000 });   // a mesma palavra volta
  await page.fill('#type-input', resposta);
  await page.press('#type-input', 'Enter');
  await expect(page.locator('#type-feedback')).toHaveText('✅ Isso!');
});

test('Typing EN → PT: aceita a tradução sem o "(…)" e cada alternativa do "/"; mostra a resposta inteira', async ({ page }) => {
  await abrirFerramenta(page, 46, 'typing');
  await page.evaluate(() => {
    shuffledVocab = [
      { en: 'Feedback', pt: 'Retorno (opinião sobre o trabalho)' },
      { en: 'Schedule', pt: 'Cronograma/horários' },
      { en: 'Regards', pt: 'Att. (fecho neutro)' },
      { en: 'Gift', pt: 'Presente (que se dá)' },
    ];
    typeMode = 'en-to-pt'; typeIdx = 0; typeScore = 0; typeHints = 0; typeChecked = false; typeDone = false;
    renderTyping();
  });
  const campo = page.locator('#type-input');
  for (const [i, digitado] of [[0, 'retorno'], [1, 'horarios'], [2, 'att'], [3, 'presente']]) {
    await expect(campo).toBeEnabled({ timeout: 4000 });
    expect(await page.evaluate(() => typeIdx)).toBe(i);
    await campo.fill(digitado);
    await campo.press('Enter');
    await expect(page.locator('#type-feedback')).toHaveText('✅ Isso!');
    await page.waitForFunction(n => typeIdx === n + 1 || typeDone, i);
  }
  expect(await page.evaluate(() => typeScore)).toBe(4);

  // No erro, a tradução aparece inteira, com a explicação.
  await page.evaluate(() => { typeIdx = 0; typeScore = 0; typeChecked = false; typeDone = false; renderTyping(); });
  await campo.fill('cadeira');
  await campo.press('Enter');
  await expect(page.locator('#type-feedback')).toHaveText('💡 Quase — a resposta é Retorno (opinião sobre o trabalho)');
  // O modo PT → EN não mudou: "Retorno" pede "feedback".
  await page.evaluate(() => { typeMode = 'pt-to-en'; typeIdx = 0; typeChecked = false; renderTyping(); });
  await campo.fill('retorno');
  await campo.press('Enter');
  await expect(page.locator('#type-feedback')).toHaveText('💡 Quase — a resposta é Feedback');
});

test('Scramble (Dia 2): na 3ª tentativa errada a palavra aparece escrita', async ({ page }) => {
  await abrirFerramenta(page, 37, 'scramble');
  const palavra = await page.evaluate(() => getScrambleWords()[scrambleIdx].en);
  const verificar = page.locator('#panel-scramble button', { hasText: 'Verificar' });
  await verificar.click();
  await verificar.click();
  await expect(page.locator('#scramble-revela')).toHaveCount(0);
  await verificar.click();
  const revela = page.locator('#scramble-revela');
  await expect(revela).toHaveText('💡 A palavra é: ' + palavra);
  // Continua na tela enquanto o aluno monta a palavra.
  await page.locator('#panel-scramble .scramble-tile').first().click();
  await expect(revela).toBeVisible();
});

test('Speed (Dia 2): 5 acertos seguidos pagam 8 XP cada, como o Typing e o Scramble', async ({ page }) => {
  await abrirFerramenta(page, 36, 'speed');
  const antes = await page.evaluate(() => getLessonProgress(currentLesson.id).xpEarned);
  for (let i = 0; i < 5; i++) {
    await page.waitForFunction(n => speedIdx === n && !speedAnswered, i);
    await page.locator('#speed-opts button[data-correct="true"]').click();
  }
  await page.waitForFunction(() => speedIdx === 5);
  expect(await page.evaluate(() => getLessonProgress(currentLesson.id).xpEarned)).toBe(antes + 5 * 8);
});

test('fim do dia paga o XP que a trilha promete, e só na 1ª vez', async ({ page }) => {
  await preparar(page);
  await page.goto('/learn.html?lang=en');
  await page.waitForFunction(() => typeof TRAIL !== 'undefined' && TRAIL.length > 50);
  const promessa = await page.evaluate(() => { openPopup(36, 1); return document.getElementById('popup-xp').textContent; });
  expect(promessa).toContain('Earn 23 XP');   // TRAIL xp 90 → Math.ceil(90 / 4)

  await page.goto('/lessons.html?lesson=36&mini=1&guided=1');
  await page.waitForFunction(() => typeof currentLesson !== 'undefined' && currentLesson && currentLesson.id === 36
    && window.Store && XP_DA_TRILHA[36]);
  const antes = await xp(page);
  // O último passo marca o dia (markToolDone) e o "Continue" fecha o dia.
  await page.evaluate(() => { completeGuidedMini(36, 1, 'en'); guidedLessonComplete(); });
  await expect(page.locator('#gco-xp')).toHaveText('+23 XP');
  expect(await xp(page)).toBe(antes + 23);

  // Refazer o mesmo dia não paga de novo.
  await page.reload();
  await page.waitForFunction(() => typeof currentLesson !== 'undefined' && currentLesson && currentLesson.id === 36
    && window.Store && XP_DA_TRILHA[36]);
  const depois = await xp(page);
  await page.evaluate(() => { completeGuidedMini(36, 1, 'en'); guidedLessonComplete(); });
  await expect(page.locator('#gco-xp')).toHaveText('✓ XP deste dia já ganho');
  expect(await xp(page)).toBe(depois);
});

test('data/trilha-xp.json é a cópia exata do xp do TRAIL do learn.html', async ({ page }) => {
  await preparar(page);
  await page.goto('/learn.html?lang=en');
  await page.waitForFunction(() => typeof TRAIL !== 'undefined' && TRAIL.length > 50);
  const doTrail = await page.evaluate(() => Object.fromEntries(TRAIL.map(l => [String(l.id), l.xp])));
  const arquivo = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'trilha-xp.json'), 'utf8'));
  expect(arquivo).toEqual(doTrail);   // diferente? rode node scripts/build-trilha-xp.js
});

test('quiz de IA da trilha pede o nível do capítulo da lição', async ({ page }) => {
  const pedidos = [];
  await preparar(page, { rotas: { '/api/lesson-quiz': route => {
    pedidos.push(route.request().postDataJSON());
    return route.fulfill({ status: 503, json: { error: 'fora do ar' } });
  } } });
  // As lições 20-50 têm quiz revisado (sem IA); a 17 é do capítulo "Intermediate" e ainda usa a IA.
  await page.goto('/lessons.html?lesson=17&mini=1&guided=1');
  await expect.poll(() => pedidos.length).toBeGreaterThan(0);
  expect(pedidos[0].level).toBe('B1');
  const niveis = await page.evaluate(() => [1, 10, 20, 24, 30, 39, 44, 50, 105, 201, 401]
    .map(id => nivelDaLicao({ id })));
  expect(niveis).toEqual(['A1', 'A2', 'B1', 'B1', 'A2', 'A2', 'B1', 'B1', 'B2', 'A1', 'B1']);
});

test('Desafio da Yara: com a IA fora do ar o selo e a barra voltam para o turno que vale', async ({ page }) => {
  await preparar(page);
  await page.goto('/lessons.html?boss=4&lessons=17,18,19,20');
  const campo = page.locator('#boss-input');
  await expect(campo).toBeEnabled();
  await campo.fill('I like my home.');
  await campo.press('Enter');
  await expect(page.locator('#boss-messages')).toContainText('Try again?');
  await expect(page.locator('#boss-turn-pill')).toHaveText('Turno 0 / 6');
  expect(await page.evaluate(() => document.getElementById('boss-prog-bar').style.width)).toBe('0%');
});

test('Matching Pairs: o fim da partida comemora (game-celebra instalado)', async ({ page }) => {
  await preparar(page);
  await page.goto('/matching_pairs_game.html');
  await page.waitForFunction(() => window.__capyGameCelebra && (window.__capyGameCelebra.instalado || window.__capyGameCelebra.motivo));
  expect(await page.evaluate(() => window.__capyGameCelebra)).toMatchObject({ fn: 'finishGame', instalado: true });
});

for (const largura of [390, 320]) {
  test.describe(`celular de ${largura}px`, () => {
    test.use({ viewport: { width: largura, height: 800 }, isMobile: true, hasTouch: true });
    for (const jogo of ['hangman_game.html', 'spelling_bee_game.html']) {
      test(`${jogo} não rola para o lado`, async ({ page }) => {
        await preparar(page);
        await page.goto('/' + jogo);
        await expect(page.locator('#keyboard .key-btn').first()).toBeVisible();
        const medida = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth }));
        expect(medida).toEqual({ sw: largura, w: largura });
      });
    }
  });
}
