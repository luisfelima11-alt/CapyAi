// Aspas no vocabulário da trilha (21/dez/2026). O Speed e o "Ouvir" do Typing
// montavam onclick="answerSpeed(this,true,'${en}','${pt}')" escapando só o
// apóstrofo. Na lição 96, "Piada de "toc-toc"" fechava o atributo: pageerror
// "Invalid or unexpected token", nenhum dos 4 botões respondia e a palavra
// contava como perdida. Agora o texto vai pelo listener, nunca dentro do onclick.
// Os testes põem na lição um item com aspas duplas, aspas simples e barra
// invertida e tocam nos botões de verdade.
const { test, expect } = require('playwright/test');

const ALUNA = { id: 'aluna-aspas', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };
const ITEM = { en: 'Say "cheese", it\'s a \\o/ moment', pt: 'Diga "xis" (é um momento \'\\o/\')' };

// Sessão de aluna, servidor sem progresso, IA fora do ar e a lição com o ITEM no vocabulário.
async function abrirDia2(page, licao) {
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.addInitScript(aluna => {
    if (sessionStorage.getItem('__preparado')) return;
    sessionStorage.setItem('__preparado', '1');
    localStorage.setItem('capyPlacementDone', '1');
    localStorage.setItem('capySession', JSON.stringify(aluna));
  }, ALUNA);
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
    l.vocab[0] = ITEM;
    return route.fulfill({ response: resp, json: l });
  });
  await page.goto(`/lessons.html?lesson=${licao}&mini=2&guided=1`);
  await page.waitForFunction(id => typeof currentLesson !== 'undefined' && currentLesson && currentLesson.id === id, licao);
  // a fala vira registro, para conferir o texto exato que o botão manda falar
  await page.evaluate(() => {
    window.__falado = [];
    window.speakWord = (t, lang) => window.__falado.push([t, lang]);
    // o jogo sorteia 15 das 30 palavras: o ITEM vai para a 1ª posição (troca, ou entra no lugar da 1ª)
    window.paraFrente = (v, en) => {
      const i = v.findIndex(x => x.en === en);
      if (i >= 0) [v[0], v[i]] = [v[i], v[0]];
      else v[0] = currentLesson.vocab.find(x => x.en === en);
    };
  });
  return erros;
}

test('Speed (lição 96, Dia 2): carta com aspas e barra invertida responde e fala o texto certo', async ({ page }) => {
  const erros = await abrirDia2(page, 96);
  await expect(page.locator('#speed-opts')).toBeVisible();
  // a carta com aspas vira a da vez
  await page.evaluate(en => {
    const v = shuffledVocab.length ? shuffledVocab : currentLesson.vocab;
    paraFrente(v, en);
    speedIdx = 0; speedDone = false; renderSpeed();
  }, ITEM.en);
  await expect(page.locator('#speed-card p.font-headline')).toHaveText(ITEM.en);
  await expect(page.locator('#speed-opts .choice-btn[data-correct="true"]')).toHaveText(ITEM.pt);

  await page.locator('#speed-card [aria-label="Ouvir palavra"]').click();
  expect(await page.evaluate(() => window.__falado)).toEqual([[ITEM.en, 'en-US']]);

  const antes = await page.evaluate(() => speedScore);
  await page.locator('#speed-opts .choice-btn[data-correct="true"]').click();
  expect(await page.evaluate(() => speedAnswered)).toBe(true);
  expect(await page.evaluate(() => speedScore)).toBe(antes + 1);
  await expect(page.locator('#speed-fb')).toContainText('Mandou bem');
  expect(erros).toEqual([]);
});

test('Speed: errar a carta com aspas mostra a resposta escrita inteira', async ({ page }) => {
  const erros = await abrirDia2(page, 96);
  await expect(page.locator('#speed-opts')).toBeVisible();
  await page.evaluate(en => {
    const v = shuffledVocab.length ? shuffledVocab : currentLesson.vocab;
    paraFrente(v, en);
    speedIdx = 0; speedDone = false; renderSpeed();
  }, ITEM.en);
  await page.locator('#speed-opts .choice-btn[data-correct="false"]').first().click();
  expect(await page.evaluate(() => speedAnswered)).toBe(true);
  await expect(page.locator('#speed-fb')).toContainText(`${ITEM.en} = ${ITEM.pt}`);
  expect(erros).toEqual([]);
});

test('Typing (lição 98, Dia 2): "Ouvir" e "Devagar" falam o enunciado com aspas', async ({ page }) => {
  const erros = await abrirDia2(page, 98);
  await expect(page.locator('#typing-card')).toBeVisible();
  await page.evaluate(en => {
    const v = typingVocab();
    paraFrente(v, en);
    typeMode = 'pt-to-en'; typeIdx = 0; typeChecked = false; typeDone = false; renderTyping();
  }, ITEM.en);
  await expect(page.locator('#typing-card p.font-headline')).toHaveText(ITEM.pt);
  await page.locator('#typing-card button', { hasText: 'Ouvir' }).click();
  await page.locator('#typing-card button', { hasText: 'Devagar' }).click();
  expect(await page.evaluate(() => window.__falado)).toEqual([[ITEM.pt, 'pt-BR'], [ITEM.pt, 'pt-BR']]);

  // no sentido EN → PT o enunciado é o inglês, com as aspas dele
  await page.evaluate(() => { typeMode = 'en-to-pt'; renderTyping(); window.__falado = []; });
  await expect(page.locator('#typing-card p.font-headline')).toHaveText(ITEM.en);
  await page.locator('#typing-card button', { hasText: 'Ouvir' }).click();
  expect(await page.evaluate(() => window.__falado)).toEqual([[ITEM.en, 'en-US']]);
  expect(erros).toEqual([]);
});
