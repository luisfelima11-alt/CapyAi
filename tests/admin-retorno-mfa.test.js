// node --test tests/admin-retorno-mfa.test.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

test('Admin: outra aba validou MFA; o retorno não pede outro código', async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const base = 'https://capy.test';
  const arquivos = ['admin.html', 'auth-secure.js', 'assets/js/pages/admin-v2.js'];
  let aal = 'aal1', factorId = 'teste', statusHttp = 200, envios = 0, aberturas = 0;
  await ctx.route('**/*', route => {
    const url = new URL(route.request().url());
    const arquivo = url.pathname.slice(1);
    if (url.origin !== base) return route.abort();
    if (arquivos.includes(arquivo)) return route.fulfill({
      body: fs.readFileSync(path.join(__dirname, '..', arquivo)),
      contentType: arquivo.endsWith('.html') ? 'text/html' : 'text/javascript',
    });
    if (arquivo === 'api/auth/session') return route.fulfill({ json: {
      user: { id: 'test', role: 'admin' }, csrfToken: 'csrf-teste',
    } });
    if (arquivo === 'api/auth/mfa/status') return route.fulfill({ status: statusHttp, json: {
      aal, enforced: true, factors: [{ id: factorId, status: 'verified' }],
    } });
    if (arquivo === 'api/auth/mfa/verify') {
      envios++;
      aal = 'aal2';
      return route.fulfill({ json: { ok: true, aal, csrfToken: 'novo' } });
    }
    if (arquivo === 'api/admin/overview') {
      aberturas++;
      return route.fulfill({ status: aal === 'aal2' ? 200 : 403, json: {} });
    }
    return route.abort();
  });
  const a = await ctx.newPage(), b = await ctx.newPage();
  for (const page of [a, b]) {
    page.setDefaultTimeout(3500);
    await page.goto(base + '/admin.html');
    await page.waitForSelector('#mfa-code-form:not(.hidden)');
  }
  const voltar = async () => {
    const check = a.waitForResponse(r => r.url().endsWith('/api/auth/mfa/status'));
    await a.evaluate(() => window.dispatchEvent(new Event('focus')));
    await (await check).finished();
    await a.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  };
  await a.fill('#mfa-code', '12');
  await voltar(); // ainda aal1
  statusHttp = 503;
  await voltar();
  statusHttp = 200;
  assert.equal(await a.inputValue('#mfa-code'), '12');
  assert.equal(aberturas, 0);
  await b.fill('#mfa-code', '123456');
  await b.click('#mfa-code-btn');
  await b.waitForSelector('#app:not(.hidden)');
  factorId = 'outra-conta';
  await voltar();
  assert.equal(await a.inputValue('#mfa-code'), '12');
  assert.equal(aberturas, 1);
  factorId = 'teste';
  await a.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await a.waitForSelector('#app:not(.hidden)');
  assert.equal(envios, 1);
  assert.equal(aberturas, 2);
});
