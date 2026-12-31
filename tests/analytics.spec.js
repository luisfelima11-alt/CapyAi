// Google Analytics com aviso de cookies: nada do Google antes do "Aceitar".
// O site é servido do disco como se fosse www.capyenglish.com.br (o analytics.js só liga
// no domínio de produção), com um ID de medição de teste no lugar do provisório.
const { test, expect } = require('playwright/test');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const SITE = 'https://www.capyenglish.com.br';
// components.js registra o sw.js: com ele ativo, as páginas seguintes passam pelo
// service worker e o page.route deixa de ver os pedidos (e o mock do site some).
test.use({ serviceWorkers: 'block' });

const TIPOS = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

async function montar(page, { idDeTeste = true, meta = null } = {}) {
  const google = [];
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (/googletagmanager\.com|google-analytics\.com/.test(url.host)) {
      google.push(url.href);
      return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    }
    if (/facebook\.(net|com)$/.test(url.host)) {
      if (meta) meta.push(url.href);
      return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    }
    if (url.origin !== SITE) return route.fulfill({ status: 204, body: '' });
    if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    const arquivo = path.join(RAIZ, decodeURIComponent(url.pathname === '/' ? '/landing.html' : url.pathname));
    if (!arquivo.startsWith(RAIZ) || !fs.existsSync(arquivo)) return route.fulfill({ status: 404, body: '' });
    let corpo = fs.readFileSync(arquivo);
    if (idDeTeste && url.pathname === '/analytics.js') corpo = corpo.toString().replace("const GA_ID = 'G-XXXXXXXXXX'", "const GA_ID = 'G-TESTE12345'");
    return route.fulfill({ status: 200, contentType: TIPOS[path.extname(arquivo)] || 'application/octet-stream', body: corpo });
  });
  return google;
}

test('sem consentimento nada do Google carrega; Aceitar carrega o gtag e lembra a escolha', async ({ page }) => {
  const google = await montar(page);
  await page.goto(SITE + '/privacidade.html');
  const aviso = page.locator('#capy-cookies');
  await expect(aviso).toBeVisible();
  await expect(aviso).toContainText('Google Analytics');
  expect(google).toEqual([]);

  await aviso.getByRole('button', { name: 'Aceitar' }).click();
  await expect(aviso).toHaveCount(0);
  await expect.poll(() => google.some(u => u.includes('gtag/js?id=G-TESTE12345'))).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('capyCookies'))).toBe('aceito');

  // Próxima página: carrega direto, sem perguntar de novo.
  google.length = 0;
  await page.goto(SITE + '/termos.html');
  await expect(page.locator('#capy-cookies')).toHaveCount(0);
  await expect.poll(() => google.length).toBeGreaterThan(0);
});

test('Recusar não carrega nada, não volta a perguntar, e a política reabre o aviso', async ({ page }) => {
  const google = await montar(page);
  await page.goto(SITE + '/privacidade.html');
  await page.locator('#capy-cookies').getByRole('button', { name: 'Recusar' }).click();
  await page.goto(SITE + '/termos.html');
  await expect(page.locator('#capy-cookies')).toHaveCount(0);
  await page.goto(SITE + '/privacidade.html');
  await page.getByRole('button', { name: 'Mudar minha escolha de cookies' }).click();
  await expect(page.locator('#capy-cookies')).toBeVisible();
  expect(google).toEqual([]);
});

test('com o ID provisório do GA nada do Google carrega, nem depois do Aceitar (o pixel da Meta segue)', async ({ page }) => {
  const google = await montar(page, { idDeTeste: false });
  await page.goto(SITE + '/privacidade.html');
  await page.locator('#capy-cookies').getByRole('button', { name: 'Aceitar' }).click();
  await expect.poll(() => page.evaluate(() => typeof window.fbq)).toBe('function');
  expect(google).toEqual([]);
});

test('pixel da Meta: nada antes do Aceitar; depois, PageView e o cadastro uma vez só', async ({ page }) => {
  const meta = [];
  await montar(page, { meta });
  await page.addInitScript(() => { if (!sessionStorage.getItem('jaMarcou')) { sessionStorage.setItem('jaMarcou', '1'); localStorage.setItem('capyContaNova', String(Date.now())); } });
  await page.goto(SITE + '/privacidade.html');
  await expect(page.locator('#capy-cookies')).toContainText('Meta');
  expect(meta).toEqual([]);
  expect(await page.evaluate(() => typeof window.fbq)).toBe('undefined');

  await page.locator('#capy-cookies').getByRole('button', { name: 'Aceitar' }).click();
  await expect.poll(() => meta.some(u => u.includes('connect.facebook.net/en_US/fbevents.js'))).toBe(true);
  const chamadas = await page.evaluate(() => window.fbq.queue.map(a => Array.from(a)));
  expect(chamadas).toContainEqual(['init', '1199430359267999']);
  expect(chamadas).toContainEqual(['track', 'PageView']);
  expect(chamadas).toContainEqual(['track', 'CompleteRegistration']);
  expect(await page.evaluate(() => localStorage.getItem('capyContaNova'))).toBe(null);

  // Próxima página: sem a marca, o cadastro não conta de novo.
  await page.goto(SITE + '/termos.html');
  await expect.poll(() => page.evaluate(() => typeof window.fbq)).toBe('function');
  const depois = await page.evaluate(() => window.fbq.queue.map(a => Array.from(a)));
  expect(depois).not.toContainEqual(['track', 'CompleteRegistration']);
});

test('volta do Google com #conta-nova conta o cadastro e limpa o endereço', async ({ page }) => {
  await montar(page);
  await page.addInitScript(() => localStorage.setItem('capyCookies', 'aceito'));
  await page.goto(SITE + '/privacidade.html#conta-nova');
  await expect.poll(() => page.evaluate(() => typeof window.fbq)).toBe('function');
  const chamadas = await page.evaluate(() => window.fbq.queue.map(a => Array.from(a)));
  expect(chamadas).toContainEqual(['track', 'CompleteRegistration']);
  expect(await page.evaluate(() => location.hash)).toBe('');
});

test('Recusar não carrega o pixel da Meta', async ({ page }) => {
  const meta = [];
  await montar(page, { meta });
  await page.goto(SITE + '/privacidade.html');
  await page.locator('#capy-cookies').getByRole('button', { name: 'Recusar' }).click();
  await page.goto(SITE + '/termos.html');
  expect(meta).toEqual([]);
  expect(await page.evaluate(() => typeof window.fbq)).toBe('undefined');
});

test('eventos do funil e cliques de WhatsApp vão para o GA só depois do Aceitar, sem dado pessoal', async ({ page }) => {
  await montar(page);
  await page.goto(SITE + '/privacidade.html');
  await page.locator('#capy-cookies').getByRole('button', { name: 'Aceitar' }).click();
  const eventos = await page.evaluate(() => {
    window.CapyAnalytics.evento('mini_complete', { lessonId: 'L12', email: 'aluno@x.com' });
    window.CapyAnalytics.evento('Nome Inválido', {});
    return window.dataLayer.filter(a => a[0] === 'event').map(a => [a[1], a[2]]);
  });
  expect(eventos).toEqual([['mini_complete', { lesson_id: 'L12' }]]);
});
