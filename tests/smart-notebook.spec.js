// Smart Notebook (1/dez/2026): o "＋" do balão de tradução, a página do caderno
// e a revisão do dia, com o servidor dublado (as regras do servidor estão em
// tests/smart-notebook.test.js).
const { test, expect } = require('playwright/test');
const fs = require('fs');
const path = require('path');

const ALUNA = { id: 'aluna-teste', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };
const vercel = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
const cspDe = trecho => vercel.headers.find(h => h.source.includes(trecho)).headers.find(h => /content-security-policy/i.test(h.key)).value;
const CSP_RIGIDA = cspDe('account.html');
const CSP_GERAL = cspDe('/((?!');
const DIA = 24 * 60 * 60 * 1000;

// words: o que o GET /api/memory devolve. Guarda cada POST em `pedidos`.
async function preparar(page, { logada = true, words = [], local = null } = {}) {
  const pedidos = [];
  await page.addInitScript(([a, logada, local]) => {
    if (window.top !== window) return;
    if (!sessionStorage.getItem('__nbIniciado')) {
      sessionStorage.setItem('__nbIniciado', '1');
      localStorage.clear();
      if (logada) localStorage.setItem('capySession', JSON.stringify(a));
      if (local) localStorage.setItem('capyNotebookLocal', JSON.stringify(local));
    }
    window.__violacoes = [];
    document.addEventListener('securitypolicyviolation', e => window.__violacoes.push(e.violatedDirective), true);
  }, [ALUNA, logada, local]);
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.hostname === 'cdn.tailwindcss.com') return route.fulfill({ contentType: 'application/javascript', body: '' });
    if (!/^127\.0\.0\.1$|^localhost$/.test(url.hostname)) return route.abort();
    const corpo = () => { try { return JSON.parse(req.postData() || '{}'); } catch (e) { return {}; } };
    if (url.pathname.startsWith('/api/') && req.method() === 'POST') pedidos.push({ url: url.pathname, body: corpo() });
    if (url.pathname === '/api/auth/session') {
      return logada ? route.fulfill({ json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } }) : route.fulfill({ status: 401, json: {} });
    }
    if (url.pathname === '/api/translate') {
      return route.fulfill({ json: { candidates: [{ content: { parts: [{ text: '{"translation":"colheita"}' }] } }] } });
    }
    if (url.pathname === '/api/memory' && req.method() === 'GET') return route.fulfill({ json: { words } });
    if (url.pathname === '/api/notebook') {
      const b = corpo();
      return route.fulfill({ json: { ok: true, words: [{ en: b.en, pt: b.pt, salvaEm: Date.now() }] } });
    }
    if (url.pathname === '/api/notebook/remover') {
      const b = corpo();
      return route.fulfill({ json: { ok: true, words: words.filter(w => w.en !== b.en && w.salvaEm > (w.removidaEm || 0)) } });
    }
    if (url.pathname === '/api/profile') return route.fulfill({ json: { onboarding_complete: true } });
    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: { ok: true } });
    if (req.resourceType() === 'document') {
      const r = await route.fetch();
      const rigida = /\/(account|4_Login_Capy_Yara_Welcomes_You|admin|professor|turma)\.html$/.test(url.pathname);
      return route.fulfill({ response: r, headers: { ...r.headers(), 'content-security-policy': rigida ? CSP_RIGIDA : CSP_GERAL } });
    }
    return route.continue();
  });
  return pedidos;
}

// Põe uma frase traduzível na página (o mesmo CapyTranslate das aulas).
async function fraseTraduzivel(page) {
  await page.waitForFunction(() => window.CapyTranslate && window.CapyNotebook);
  await page.evaluate(() => {
    // Sem o Tailwind (dublado), o painel do "Mais" fica à vista e cobre o balão.
    const menu = document.getElementById('mobile-nav-placeholder');
    if (menu) menu.style.display = 'none';
    const p = document.createElement('p');
    p.id = 'frase-teste';
    p.textContent = 'Yesterday we harvest the soybeans.';
    p.style.cssText = 'position:fixed;top:200px;left:20px;z-index:2000;background:#fff;padding:8px';
    document.body.appendChild(p);
    CapyTranslate.enable(p);
  });
}

const tip = page => page.locator('#capy-translate-tooltip');

test('aula: tocar na palavra e no "＋" salva com a frase, a aula e o idioma', async ({ page }) => {
  const pedidos = await preparar(page);
  await page.goto('/agro_aula_12.html');
  await fraseTraduzivel(page);
  await page.locator('#frase-teste .capy-t-word[data-word="harvest"]').click();
  await expect(tip(page)).toContainText('colheita');
  const botao = tip(page).getByRole('button', { name: /Smart Notebook/ });
  await expect(botao).toHaveText('＋ Smart Notebook');
  await botao.click();
  await expect(botao).toHaveText('✓ No seu Smart Notebook');
  await expect(tip(page)).toBeVisible();   // o toque no botão não fecha o balão

  const salvo = pedidos.find(p => p.url === '/api/notebook');
  expect(salvo.body).toMatchObject({ en: 'harvest', pt: 'colheita', lang: 'en' });
  expect(salvo.body.ctx).toContain('Yesterday we harvest');
  expect(salvo.body.origem).toEqual({ titulo: 'Yesterday We Harvested', url: 'agro_aula_12.html' });

  // Tocar de novo na palavra: o botão já nasce com ✓, sem salvar outra vez.
  await page.mouse.click(5, 5);
  await page.locator('#frase-teste .capy-t-word[data-word="harvest"]').click();
  await expect(tip(page).getByRole('button', { name: /Smart Notebook/ })).toHaveText('✓ No seu Smart Notebook');
  expect(pedidos.filter(p => p.url === '/api/notebook')).toHaveLength(1);
  // O botão é montado sem onclick: nenhuma violação de script.
  expect((await page.evaluate(() => window.__violacoes)).filter(v => /^script-src/.test(v))).toEqual([]);
});

test('visitante: a palavra fica no aparelho e aparece o convite para criar conta', async ({ page }) => {
  const pedidos = await preparar(page, { logada: false });
  await page.goto('/agro_aula_12.html');
  await fraseTraduzivel(page);
  await page.locator('#frase-teste .capy-t-word[data-word="soybeans"]').click();
  await tip(page).getByRole('button', { name: /Smart Notebook/ }).click();
  await expect(tip(page)).toContainText('Crie sua conta grátis');
  expect(pedidos.filter(p => p.url === '/api/notebook')).toHaveLength(0);
  const local = await page.evaluate(() => JSON.parse(localStorage.getItem('capyNotebookLocal')));
  expect(local).toHaveLength(1);
  expect(local[0]).toMatchObject({ en: 'soybeans', pt: 'colheita', lang: 'en' });

  // A página do caderno mostra a palavra do aparelho.
  await page.goto('/smart_notebook.html');
  await page.locator('#np-words').click();
  await expect(page.locator('.nb-palavra')).toHaveCount(1);
  await expect(page.locator('#nb-visitante')).toBeVisible();
});

test('ao entrar, as palavras salvas sem conta vão para a conta', async ({ page }) => {
  const local = [{ en: 'tractor', pt: 'trator', ctx: 'The tractor is red.', lang: 'en', criadaEm: 1000 }];
  const pedidos = await preparar(page, { local, words: [] });
  await page.goto('/smart_notebook.html');
  await page.locator('#np-words').click();
  await expect(page.locator('#nb-vazio')).toBeVisible();
  const imp = pedidos.find(p => p.url === '/api/notebook/importar');
  expect(imp.body.words).toEqual(local);
  expect(await page.evaluate(() => localStorage.getItem('capyNotebookLocal'))).toBe('[]');
});

test('página: lista só as salvas, busca sem acento, filtra e tira do caderno', async ({ page }) => {
  const agora = Date.now();
  const words = [
    { en: 'airplane', pt: 'avião', ctx: 'The airplane sprays the field.', salvaEm: agora - 1000, srs: { streak: 0, nextDue: agora + DIA },
      origem: { titulo: 'Yesterday We Harvested', url: 'agro_aula_12.html' } },
    { en: 'harvest', pt: 'colheita', salvaEm: agora - 2000, mastered: true, srs: { streak: 3, nextDue: agora } },
    { en: 'removida', pt: 'x', salvaEm: 10, removidaEm: 20, srs: { streak: 0, nextDue: 0 } },
    { en: 'errada', pt: 'da aula', srs: { streak: 0, nextDue: 0 } },
  ];
  const pedidos = await preparar(page, { words });
  await page.goto('/smart_notebook.html');
  await page.locator('#np-words').click();
  await expect(page.locator('.nb-palavra')).toHaveCount(2);
  await expect(page.locator('#nb-total')).toHaveText('2');
  await expect(page.locator('#nb-dominadas')).toHaveText('1');
  await expect(page.locator('.nb-palavra').first().locator('mark')).toHaveText('airplane');
  await expect(page.locator('.nb-palavra').first().getByRole('link')).toHaveAttribute('href', 'agro_aula_12.html');
  await expect(page.locator('#nb-revisao-card')).toBeHidden();   // nada vencido

  await page.locator('#nb-busca').fill('aviao');
  await expect(page.locator('.nb-palavra')).toHaveCount(1);
  await page.locator('#nb-busca').fill('');
  await page.locator('[data-status="dominada"]').click();
  await expect(page.locator('.nb-palavra')).toHaveCount(1);
  await expect(page.locator('.nb-palavra h3')).toHaveText('harvest');
  await page.locator('[data-status=""]').click();

  await page.getByRole('button', { name: 'Tirar airplane do caderno' }).click();
  await expect(page.locator('.nb-palavra')).toHaveCount(1);
  expect(pedidos.find(p => p.url === '/api/notebook/remover').body).toEqual({ en: 'airplane' });
});

test('revisão do dia: lembrei/não lembrei atualizam a palavra e dão +10 XP uma vez', async ({ page }) => {
  const agora = Date.now();
  const words = [
    { en: 'plant', pt: 'plantar', salvaEm: 1, srs: { streak: 1, nextDue: agora - 5000 } },
    { en: 'rain', pt: 'chuva', salvaEm: 2, srs: { streak: 0, nextDue: agora - 1000 } },
    { en: 'sun', pt: 'sol', salvaEm: 3, srs: { streak: 0, nextDue: agora + DIA } },
  ];
  const pedidos = await preparar(page, { words });
  await page.goto('/smart_notebook.html');
  await page.locator('#np-words').click();
  await expect(page.locator('#nb-vencidas')).toHaveText('2 palavras esperando');
  await expect(page.locator('#nb-revisar')).toHaveText('Revisar 2 palavras');
  await page.waitForFunction(() => window.Store && Store.addXP);
  await page.evaluate(() => {
    window.__xp = [];
    const original = Store.addXP.bind(Store);
    Store.addXP = n => { window.__xp.push(n); return original(n); };
  });

  const revisar = async () => {
    await page.locator('#nb-revisar').click();
    await expect(page.locator('#nb-cartao-palavra')).toHaveText('plant');   // a mais atrasada primeiro
    await page.locator('#nb-mostrar').click();
    await expect(page.locator('#nb-cartao-traducao')).toHaveText('plantar');
    await page.locator('#nb-lembrei').click();
    await expect(page.locator('#nb-cartao-palavra')).toHaveText('rain');
    await page.locator('#nb-mostrar').click();
    await page.locator('#nb-nao-lembrei').click();
    await expect(page.locator('#nb-fim')).toBeVisible();
    await expect(page.locator('#nb-fim-placar')).toHaveText('Você lembrou de 1 de 2 palavras.');
  };
  await revisar();
  await expect(page.locator('#nb-fim-xp')).toBeVisible();

  const enviados = pedidos.filter(p => p.url === '/api/memory').map(p => p.body.words[0]);
  expect(enviados.map(w => w.en)).toEqual(['plant', 'rain']);
  expect(enviados[0].srs.streak).toBe(2);
  expect(enviados[0].srs.nextDue).toBeGreaterThan(agora + 2.9 * DIA);
  expect(enviados[1].srs.streak).toBe(0);
  for (const w of enviados) expect(w.revistaEm).toBeGreaterThanOrEqual(agora);
  expect(await page.evaluate(() => localStorage.getItem('capyRevisaoDia'))).toMatch(/^\d{4}-\d{2}-\d{2}$/);

  // Mesmo dia, outra revisão (a página recarregada com as mesmas vencidas): sem XP de novo.
  await page.reload();
  await page.locator('#np-words').click();
  await page.waitForFunction(() => window.Store && Store.addXP);
  await page.evaluate(() => {
    window.__xp = [];
    const original = Store.addXP.bind(Store);
    Store.addXP = n => { window.__xp.push(n); return original(n); };
  });
  await revisar();
  await expect(page.locator('#nb-fim-xp')).toBeHidden();
  expect(await page.evaluate(() => window.__xp)).toEqual([]);
});

test.describe('celular', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('Minha conta (regra rígida): o "Mais" leva ao Smart Notebook', async ({ page }) => {
    await preparar(page);
    await page.goto('/account.html');
    await page.locator('#mobile-nav-placeholder').getByRole('button', { name: /Explorar/ }).tap();
    await page.waitForURL(/\/explorar\.html$/);
    await page.locator('#ex-todos').getByRole('link', { name: /Smart Notebook/ }).tap();
    await page.waitForURL(/\/smart_notebook\.html$/);
    await expect(page.locator('#np-title')).toBeVisible();
    await page.locator('#np-words').tap();
    await expect(page.locator('#nb-vazio')).toBeVisible();
    const largura = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(largura).toBeLessThanOrEqual(390);
  });
});

test('páginas: anotações, tarefa e lousa sobrevivem à recarga e saem da tela ao trocar de conta', async ({ page }) => {
  await preparar(page);
  await page.goto('/smart_notebook.html');
  await page.locator('#np-title').fill('At the airport');
  await page.locator('#np-blocks textarea').fill('Where is the check-in counter?');
  await page.locator('[data-add=task]').click();
  await page.locator('[data-kind=task] input').check();
  await page.locator('[data-add=draw]').click();
  const canvas = page.locator('canvas.np-paper');
  await canvas.click();
  const saved = await canvas.evaluate(el => el.toDataURL());
  await page.locator('#np-add').click();
  await page.locator('#np-title').fill('Página 2');
  await page.reload();
  await expect(page.locator('#np-title')).toHaveValue('Página 2');
  await page.locator('#np-select').selectOption('0');
  await expect(page.locator('[data-kind=text] textarea')).toHaveValue('Where is the check-in counter?');
  await expect(page.locator('[data-kind=task] input')).toBeChecked();
  expect(await canvas.evaluate(el => el.toDataURL())).toBe(saved);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('capy:session', { detail:null })));
  await expect(page.locator('#np-editor')).toBeHidden();
  await expect(page.locator('#np-blocks textarea')).toHaveCount(0);
});

test('cadastro manual: salva na conta, sem tradução automática ou POST duplicado', async ({ page }) => {
  const pedidos = await preparar(page);
  await page.goto('/smart_notebook.html');
  await page.locator('#np-words').click();
  await page.locator('#nb-add').click();
  await page.locator('#nb-term').fill('aéroport');
  await page.locator('#nb-lang').selectOption('fr');
  await page.locator('#nb-pt').fill('aeroporto');
  await page.locator('#nb-context').fill('Je vais à l’aéroport.');
  await page.locator('#nb-submit').click();
  await expect(page.locator('#nb-lista h3')).toHaveText('aéroport');
  expect(pedidos.filter(p => p.url === '/api/notebook').map(p => p.body)).toEqual([{
    en: 'aéroport', pt: 'aeroporto', lang: 'fr', ctx: 'Je vais à l’aéroport.',
    origem: { titulo: 'Adicionada no caderno', url: '' },
  }]);
  expect(pedidos.some(p => p.url === '/api/translate')).toBe(false);
  await expect(page.locator('#nb-revisar')).toBeVisible();
});

test('cadastro local: recarrega, protege progresso e revisa por busca', async ({ page }) => {
  const original = { en: 'pick up', pt: 'buscar', criadaEm: 1, mastered: true, srs: { streak: 3 } };
  const pedidos = await preparar(page, { logada: false, local: [original] });
  await page.goto('/smart_notebook.html');
  await page.locator('#np-words').click();
  await page.locator('#nb-add').click();
  await page.locator('#nb-term').fill(' PICK   UP ');
  await page.locator('#nb-pt').fill('troca');
  await page.locator('#nb-submit').click();
  await expect(page.locator('#nb-result')).toContainText('já está no caderno');
  await page.locator('#nb-term').fill('take off');
  await page.locator('#nb-pt').fill('decolar');
  await page.locator('#nb-context').fill('We take off at six.');
  await page.locator('#nb-submit').click();
  await expect(page.locator('#nb-total')).toHaveText('2');
  await page.reload();
  await page.locator('#np-words').click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('capyNotebookLocal'))[0])).toEqual(original);
  await page.locator('#nb-busca').fill('take six');
  await page.locator('#nb-revisar-filtro').click();
  await page.locator('#nb-mostrar').click();
  await expect(page.locator('#nb-cartao-traducao')).toHaveText('decolar');
  expect(pedidos.some(p => p.url === '/api/notebook')).toBe(false);
});
