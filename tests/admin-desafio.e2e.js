// Run: CAPY_CHROMIUM=/path/to/chromium node --test tests/admin-desafio.e2e.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8' };
test('Admin challenge: navigation, authorisation gate, mobile and daily message', async () => {
  const server = http.createServer(async (req,res) => {
    const name = new URL(req.url,'http://localhost').pathname;
    const target = path.join(root,name);
    try {
      const b = await fs.readFile(target);
      res.writeHead(200, {'Content-Type':mime[path.extname(name)] || 'application/octet-stream',
        'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:"});
      res.end(b);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.CAPY_CHROMIUM || undefined});
    for (const [width,role] of [[390,'admin'],[1360,'admin'],[390,'student'],[390,'guest']]) {
      const ctx=await browser.newContext({viewport:{width,height:844}});
      await ctx.addInitScript(() => {
        Object.defineProperty(navigator,'clipboard',{ configurable:true,
          value:{writeText: async value => { if(window.capyFailClipboard) throw new Error('denied'); window.capyTestClipboard=value; }} });
      });
      await ctx.route(url+'/auth-secure.js?*', route => route.fulfill({contentType:'text/javascript',
        body:`window.Auth={ready:async()=>({role:${JSON.stringify(role)},name:'Test'}),getSession:()=>({role:${JSON.stringify(role)},name:'Test'})};`}));
      const calls=[];
      await ctx.route(url+'/api/**', route => {
        const r=route.request(); calls.push(r.method()+' '+new URL(r.url()).pathname);
        return route.fulfill({status:200,json:r.url().includes('/mfa/')?{aal:'aal2',factors:[]}:{}});
      });
      const page=await ctx.newPage();
      const failures=[];page.on('pageerror', e=>failures.push(e.message));
      await page.goto(url+'/admin.html'+(role==='admin'?'#hoje':'#desafio-30-dias'));
      if (role!=='admin') {
        await page.locator('#gate').waitFor({state:'visible'});
        assert.equal(await page.getByRole('heading',{name:'Desafio de 30 dias',level:2}).count(),0);
        assert.deepEqual(calls,[]);
      } else {
        if(width<700) await page.locator('#menu-btn').click();
        await page.getByRole('link',{name:'Desafio de 30 dias',exact:true}).click();
        await page.getByRole('heading',{name:'Desafio de 30 dias',level:2}).waitFor({timeout:5000});
        assert.equal(await page.getByRole('heading',{name:'Desafio de 30 dias',level:2}).count(),1);
        assert.equal(await page.locator('.d30-ramos button').count(),5);
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
        assert.equal(overflow,false);
        await page.locator('.d30-ramos button').first().click();
        assert.equal(await page.evaluate(()=>document.activeElement.id),'d30-motivo');
        const check=page.locator('.d30 input').first();
        await check.check();
        await page.reload();
        await check.waitFor();
        assert.equal(await check.isChecked(),true);
        const select=page.getByLabel('Missão',{exact:true});
        assert.equal(await select.locator('option').count(),30);
        await select.selectOption('7');
        const msg=page.getByLabel('Mensagem editável para copiar');
        assert.match(await msg.inputValue(),/Dia 7\/30.*|7\/30/);
        assert.match(await msg.inputValue(),/4–6 frases/);
        await msg.fill('Texto de teste');
        await page.getByRole('button',{name:'Copiar mensagem'}).click();
        assert.equal(await page.evaluate(()=>window.capyTestClipboard),'Texto de teste');
        await page.evaluate(()=>{window.capyFailClipboard=true});
        await page.getByRole('button',{name:'Copiar mensagem'}).click();
        await page.getByText('Selecione e copie manualmente o texto.').waitFor();
        assert(calls.every(c=>c.startsWith('GET ')));
      }
      assert.deepEqual(failures,[]);
      await ctx.close();
    }
  } finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
});
