// As 4 páginas de IA (refeito do PR #6, 5/dez/2026) no navegador, com o
// servidor dublado: cada uma chama a rota própria e nunca manda prompt.
const { test, expect } = require('playwright/test');

const ALUNA = { id: 'aluna-teste', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };
const HISTORIA = {
  title: 'First Day at Work', emoji: '💼',
  sentences: ['Ana starts a <b>new</b> job.', 'She meets her team.', 'They have coffee.', 'Her boss is kind.', 'She goes home happy.'],
  moral: 'New places get easier.',
  questions: [
    { q: 'Who starts a job?', options: ['Ana', 'Yara', 'Bob', 'Lia'], correct: 'Ana', explanation: 'A primeira frase diz.' },
    { q: 'What do they drink?', options: ['Tea', 'Coffee', 'Juice', 'Water'], correct: 'Coffee', explanation: 'Eles tomam café.' },
    { q: 'How is the boss?', options: ['Kind', 'Angry', 'Late', 'Tired'], correct: 'Kind', explanation: 'O chefe é gentil.' },
  ],
};
const envelope = obj => ({ candidates: [{ content: { parts: [{ text: typeof obj === 'string' ? obj : JSON.stringify(obj) }] } }] });

async function preparar(page, rotas) {
  const pedidos = [];
  await page.addInitScript(a => {
    localStorage.setItem('capySession', JSON.stringify(a));
    localStorage.setItem('capyCookieConsent', 'no');
  }, ALUNA);
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.hostname === 'cdn.tailwindcss.com') return route.fulfill({ contentType: 'application/javascript', body: '' });
    if (!/^127\.0\.0\.1$|^localhost$/.test(url.hostname)) return route.abort();
    if (url.pathname.startsWith('/api/')) {
      let body = {};
      try { body = JSON.parse(req.postData() || '{}'); } catch (e) {}
      pedidos.push({ url: url.pathname, metodo: req.method(), body });
      if (rotas[url.pathname]) return route.fulfill({ json: rotas[url.pathname](body) });
      if (url.pathname === '/api/auth/session') return route.fulfill({ json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } });
      if (url.pathname === '/api/profile') return route.fulfill({ json: { onboarding_complete: true } });
      return route.fulfill({ json: {} });
    }
    return route.continue();
  });
  return pedidos;
}

test('Reading Room: tema livre vai pela rota própria, a leitura entra como texto, e quem erra vê a certa', async ({ page }) => {
  const LEITURA = {
    title: 'First Day at Work', subtitle: 'O primeiro dia da Ana', emoji: '💼',
    sentences: [
      { en: 'Ana starts a <b>new</b> job.', pt: 'Ana começa um emprego novo.' },
      { en: 'She meets her team.', pt: 'Ela conhece a equipe.' },
    ],
    vocab: [{ word: 'team', pt: 'equipe', note: 'grupo de trabalho' }],
    takeaway: 'Repita cada frase.',
    questions: [{ q: 'Who starts a job?', options: ['Ana', 'Yara', 'Bob', 'Lia'], correct: 'Ana', explanation: 'A primeira frase diz.' }],
  };
  const pedidos = await preparar(page, { '/api/reading-custom': () => envelope(LEITURA) });
  await page.goto('/reading_room.html');
  await page.locator('#view-tabs button[data-tab="ai"]').click();
  await page.fill('#ai-topic-input', 'Primeiro dia no trabalho');
  await page.locator('#ai-level-btns button[data-level="B2"]').click();
  await page.locator('#btn-generate-ai').click();
  await expect(page.locator('#reader-title')).toHaveText('First Day at Work');
  await expect(page.locator('#reader-sentences')).toContainText('Ana starts a <b>new</b> job.');   // texto, não HTML
  await expect(page.locator('#reader-sentences b')).toHaveCount(0);
  expect(pedidos.find(p => p.url === '/api/reading-custom').body).toEqual({ topic: 'Primeiro dia no trabalho', level: 'B2', lang: 'en' });
  expect(pedidos.some(p => p.url === '/api/chat')).toBe(false);
  await page.locator('#btn-start-quiz').click();
  await page.locator('#quiz-options button', { hasText: 'Yara' }).click();
  await expect(page.locator('#quiz-feedback')).toContainText('A resposta correta é "Ana"');
  await expect(page.locator('#quiz-feedback')).toContainText('A primeira frase diz.');
});

test('Desafio do dia: a correção vem da rota nova, com estrelas de verdade e a frase corrigida', async ({ page }) => {
  const pedidos = await preparar(page, {
    '/api/daily-challenge': () => envelope({ type: 'sentence', emoji: '✍️', title: 'Your weekend', instruction: 'Write one sentence about your weekend.', hint: 'Past.', example: 'I visited my parents.', xp: 20 }),
    '/api/daily-challenge/corrigir': () => ({ estrelas: 1, feedback: 'Faltou o passado.', correcao: 'I visited my parents.' }),
  });
  await page.goto('/daily_challenge.html');
  await expect(page.locator('#challenge-instruction')).toHaveText('Write one sentence about your weekend.');
  await page.locator('#answer-input').fill('I visit my parents');
  await page.locator('#submit-btn').click();
  await expect(page.locator('#yara-feedback-text')).toContainText('Faltou o passado.');
  await expect(page.locator('#yara-feedback-text')).toContainText('I visited my parents.');
  const preenchidas = await page.evaluate(() => ['star-1', 'star-2', 'star-3'].filter(id => /FILL["']? 1/.test(document.getElementById(id).style.fontVariationSettings)).length);
  expect(preenchidas).toBe(1);
  const corr = pedidos.find(p => p.url === '/api/daily-challenge/corrigir');
  expect(corr.body.resposta).toBe('I visit my parents');
  expect(pedidos.some(p => p.url === '/api/chat')).toBe(false);
});

test('Desafio do dia: se a correção falhar, não inventa nota nem dá XP', async ({ page }) => {
  await preparar(page, {
    '/api/daily-challenge': () => envelope({ type: 'sentence', title: 'T', instruction: 'Write one sentence.', xp: 20 }),
    '/api/daily-challenge/corrigir': () => ({ error: 'ia_falhou' }),
  });
  await page.goto('/daily_challenge.html');
  await page.waitForFunction(() => window.Store && Store.addXP);
  await page.evaluate(() => { window.__xp = 0; const o = Store.addXP.bind(Store); Store.addXP = n => { window.__xp += n; return o(n); }; });
  await page.locator('#answer-input').fill('I go to the beach');
  await page.locator('#submit-btn').click();
  await expect(page.locator('#yara-feedback-text')).toContainText('não conseguiu corrigir');
  await expect(page.locator('#retry-grade-btn')).toBeVisible();
  expect(await page.evaluate(() => window.__xp)).toBe(0);
});

test('YouTube Lab: o chat manda o resumo e as palavras do vídeo ao lesson-chat', async ({ page }) => {
  const pedidos = await preparar(page, { '/api/lesson-chat': () => envelope('That video was about harvest! What did you learn?') });
  await page.goto('/youtube_lab.html');
  await page.waitForFunction(() => typeof sendChat === 'function');
  await page.evaluate(() => {
    labData = { title: 'Soy harvest', summary: 'Farmers harvest soybeans in Brazil.', vocabulary: [{ word: 'harvest' }, { word: 'soybean' }] };
    document.getElementById('chat-input').value = 'What was it about?';
    sendChat();
  });
  await expect.poll(() => pedidos.filter(p => p.url === '/api/lesson-chat').length).toBe(1);
  const b = pedidos.find(p => p.url === '/api/lesson-chat').body;
  expect(b.message).toBe('What was it about?');
  expect(b.contexto).toContain('Farmers harvest soybeans in Brazil.');
  expect(b.vocab).toEqual(['harvest', 'soybean']);
  expect(b.systemOverride).toBeUndefined();
});

test('Desafio da Yara: conversa pelo lesson-chat com o capítulo e mostra a nota com as palavras usadas', async ({ page }) => {
  const pedidos = await preparar(page, {
    '/api/lesson-chat': () => envelope('Nice! Tell me more.'),
    '/api/boss-chat/avaliar': () => ({ passed: true, feedback: 'Great job!', palavrasUsadas: 2, totalPalavras: 10 }),
  });
  await page.goto('/lessons.html?boss=1&lessons=1,2');
  await expect(page.locator('#boss-input')).toBeVisible({ timeout: 15000 });
  for (let i = 1; i <= 6; i++) {
    await page.locator('#boss-input').fill('My answer number ' + i);
    await page.locator('#boss-input').press('Enter');
    if (i < 6) await expect(page.locator('#boss-input')).toBeEnabled();
  }
  await expect(page.locator('#boss-feedback')).toContainText('Great job!');
  await expect(page.locator('#boss-feedback')).toContainText('Você usou 2 palavras do capítulo.');
  const conversas = pedidos.filter(p => p.url === '/api/lesson-chat');
  expect(conversas).toHaveLength(5);
  expect(conversas[0].body.contexto).toMatch(/Chapter challenge/);
  const nota = pedidos.find(p => p.url === '/api/boss-chat/avaliar').body;
  expect(nota.respostas).toHaveLength(6);
  expect(nota.vocab.length).toBeGreaterThan(0);
  expect(pedidos.some(p => p.url === '/api/chat')).toBe(false);
});
