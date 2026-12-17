// node tests/onboarding-push.e2e.js (Chromium do Playwright; sem rede nem conta real).
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

async function scenario(browser, mode) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', route => {
    const { pathname } = new URL(route.request().url());
    if (['/onboarding.html', '/components.js', '/store.js'].includes(pathname)) {
      return route.fulfill({ path: path.join(__dirname, '..', pathname) });
    }
    if (pathname === '/api/push-public-key') return route.fulfill({ json: { key: 'QQ' } });
    if (pathname === '/lessons.html') return route.fulfill({ contentType: 'text/html', body: 'lesson' });
    if (route.request().url().startsWith('https://cdn.tailwindcss.com') && process.env.TAILWIND_FIXTURE) {
      return route.fulfill({ path: process.env.TAILWIND_FIXTURE, contentType: 'application/javascript' });
    }
    return route.fulfill({ status: 204 });
  });
  await page.addInitScript(mode => {
    window.prompts = [];
    window.tailwind = {};
    window.scrollTo = () => {};
    window.Auth = {
      getSession: () => ({id:'fixture'}), isLoggedIn: () => true, fetchProfile: async () => ({}),
      saveProfile: async (_, p) => { window.saved = p; return true; }
    };
    if (mode === 'ios' || mode === 'installed') {
      Object.defineProperty(navigator, 'userAgent', { value: 'iPhone' });
      Object.defineProperty(navigator, 'standalone', { value: mode === 'installed' });
    }
    if (mode === 'offline') Object.defineProperty(navigator, 'onLine', { value: false });
    if (mode === 'unsupported') { delete window.Notification; return; }
    window.Notification = {
      permission: mode === 'blocked' ? 'denied' : mode === 'existing' ? 'granted' : 'default',
      async requestPermission() {
        prompts.push(navigator.userActivation.isActive);
        this.permission = mode === 'deny' ? 'denied' : 'granted';
        return this.permission;
      }
    };
    let sub = null;
    if (mode === 'existing') {
      sub = { endpoint: 'https://example.invalid/device' };
      localStorage.setItem('capyYaraState', JSON.stringify({ pushSub:sub }));
    }
    window.PushManager = class {};
    const pushManager = {
      getSubscription: async () => sub,
      subscribe: async () => {
        if (mode === 'error') throw Error('subscription failed');
        sub = { endpoint: 'https://example.invalid/device', toJSON() { return { endpoint: this.endpoint }; } };
        return sub;
      }
    };
    Object.defineProperty(navigator, 'serviceWorker', { value: {
      register: async () => ({}), ready: mode === 'pending' ? new Promise(()=>{}) : Promise.resolve({pushManager})
    }});
  }, mode);
  await page.goto('https://capy.invalid/onboarding.html' + (mode === 'edit' ? '?editar=1' : ''));
  await page.addStyleTag({ content: "* { animation:none!important;transition:none!important;scroll-behavior:auto!important }" });
  for (const selector of ['.level-btn', '.goal-btn', '.interest-btn', null]) {
    if (selector) await page.locator(selector).first().click();
    await page.click('#btn-next');
  }
  assert.equal(await page.isVisible('#daily-reminder'), false);
  await page.click('.time-btn[data-value="10"]');
  assert.equal(await page.isVisible('#daily-reminder'), mode !== 'edit');
  assert.equal(await page.isEnabled('#btn-save'), true);
  if (['skip','grant','installed','deny','error'].includes(mode)) {
    await page.waitForSelector('#reminder-enable');
    assert.deepEqual(await page.evaluate(() => prompts), []);
    await page.click(mode === 'skip' ? '#reminder-later' : '#reminder-enable');
  }
  const expected = { existing:'ativadas neste', skip:'depois', grant:'ativadas neste', installed:'ativadas neste', deny:'bloqueadas',
    error:'Não foi possível', ios:'Adicionar à Tela de Início', offline:'Sem conexão',
    blocked:'bloqueadas', unsupported:'não aceita' }[mode];
  if (expected) await page.locator('#reminder-status').filter({hasText:expected}).waitFor();
  assert.deepEqual(await page.evaluate(() => prompts), ['grant','installed','deny','error'].includes(mode) ? [true] : []);
  if (process.env.TAILWIND_FIXTURE) assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click('#btn-save');
  await page.waitForFunction(() => window.saved?.onboarding_complete && saved.daily_goal_minutes === 10);
  if (mode === 'deny') await page.waitForURL('**/lessons.html?lesson=1&mini=1&guided=1&from=onboarding');
  assert.deepEqual(errors, []);
  console.log('OK', mode);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const mode of ['deny','grant','skip','ios','installed','offline','unsupported','error','pending','blocked','edit','existing','ignore']) {
      await scenario(browser, mode);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
