const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const test = require('node:test');
const { chromium } = require('playwright');

test('course placement keeps lesson 1, gates submissions and preserves data on failure', async () => {
  const root = path.resolve(__dirname, '..');
  let attempts = [];
  let loggedIn = false;
  const server = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/api/homework') {
      const body = [];
      for await (const part of req) body.push(part);
      attempts.push(JSON.parse(Buffer.concat(body)));
      res.writeHead(attempts.length === 1 ? 503 : 200, {'Content-Type': 'application/json'});
      res.end(JSON.stringify({ success: attempts.length === 2 }));
      return;
    }
    if (pathname === '/auth-secure.js') {
      res.writeHead(200, {'Content-Type':'text/javascript'});
      res.end('window.Auth={ready:async()=>('+JSON.stringify(loggedIn ? {role:'student'} : {role:'guest'})+')};');
      return;
    }
    if (pathname === '/components.js') {
      res.writeHead(200, {'Content-Type':'text/javascript'});
      res.end("window.Components=new Proxy({},{get:()=>()=>''});");
      return;
    }
    const allowed = ['/classes_diplomacy.html','/assets/js/pages/diplomacy-placement.js','/assets/css/pages/diplomacy-placement.css'];
    if (!allowed.includes(pathname)) { res.writeHead(404).end(); return; }
    const types = {'.js':'text/javascript','.css':'text/css','.html':'text/html'};
    res.writeHead(200, {'Content-Type':types[path.extname(pathname)]});
    res.end(fs.readFileSync(path.join(root, pathname)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    const args = {headless:true, args:['--no-sandbox']};
    if (process.env.CAPY_CHROMIUM) args.executablePath=process.env.CAPY_CHROMIUM;
    browser = await chromium.launch(args);
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const origin = 'http://127.0.0.1:'+server.address().port;
    await page.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
    await page.goto(origin+'/classes_diplomacy.html#placement');
    await page.getByRole('link',{name:'Sign in to start'}).waitFor();
    assert.equal(await page.locator('#dp-form input').count(),0);
    assert.equal(await page.getByRole('heading',{name:'Nice to Meet You'}).count(),1);
    assert.match(await page.locator('a#dp-login').getAttribute('href'),/next=classes_diplomacy\.html$/);
    loggedIn = true;
    await page.reload();
    await page.getByRole('button',{name:'Send to my teacher'}).waitFor();
    assert.equal(await page.locator('#dp-form fieldset').count(),10);
    assert.equal(await page.locator('#dp-form textarea').count(),20);
    assert.equal(await page.locator('#placement').evaluate(el => el.nextElementSibling.querySelector('#lessons-grid') !== null),true);
    const dimensions=await page.locator('#placement').evaluate(el=>[el.clientWidth,el.scrollWidth]);
    assert.ok(dimensions[1]<=dimensions[0]+1,'form does not overflow a 390px phone');
    for (let n=1;n<=10;n++) await page.locator('input[name="Q'+n+'"]').first().check();
    for (const label of [11,12,13,14,15,16,17,18,23,24]) await page.locator('textarea[name="Q'+label+'"]').fill('Synthetic answer '+label);
    await page.locator('textarea[name="Interest 3"]').fill('Synthetic music answer');
    const originalXP=await page.locator('#progress-label').textContent();
    await page.getByRole('button',{name:'Send to my teacher'}).click();
    await page.getByText('Your answers were not confirmed as sent.',{exact:false}).waitFor();
    assert.equal(await page.locator('textarea[name="Q24"]').inputValue(),'Synthetic answer 24');
    await page.getByRole('button',{name:'Send to my teacher'}).click();
    await page.getByRole('button',{name:'Form sent'}).waitFor();
    assert.equal(attempts.length,2);
    assert.deepEqual(attempts[0],attempts[1]);
    assert.equal(attempts[1].xp,0);
    assert.equal(attempts[1].lessonId,'diplomacy_placement');
    assert.equal(attempts[1].answers['Interest 3'],'Synthetic music answer');
    assert.equal(attempts[1].answers.Q19,undefined);
    assert.equal(await page.locator('#progress-label').textContent(),originalXP);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
