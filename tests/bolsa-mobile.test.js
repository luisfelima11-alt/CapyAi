const test = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

test('celular: prova, cadastro, confirmação em outra aba, ativação e painel', async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport:{width:375,height:812} });
  p.setDefaultTimeout(5000);
  let user, envio, link;
  const base = 'https://capy.test';
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== base) return route.abort();
    const file = url.pathname.slice(1);
    if (file === 'api/auth/session') return route.fulfill({status:user ? 200:401,json:{user,csrfToken:'token'}});
    if (file === 'api/auth/magic-link') {
      link=req.postDataJSON(); return route.fulfill({json:{ok:true}});
    }
    if (file === 'api/bolsa') {
      envio = req.postDataJSON();
      assert.equal(req.headers()['x-csrf-token'],'token');
      return route.fulfill({json:{estado:'ativada',fim:'2099-01-01T00:00:00Z',acertos:10}});
    }
    if (file === 'api/auth/mfa/status') return route.fulfill({json:{enforced:true,aal:'aal2',factors:[{id:'teste',status:'verified'}]}});
    if (file === 'api/admin/overview') return route.fulfill({json:{}});
    if (file === 'api/admin/bolsas') return route.fulfill({json:{lista:[
      {conta:'x',accounts:{name:'Ana <teste>'},inicio:'2026-12-17',fim:'2027-01-16',acertos:8,origem:'instagram',objetivo:'viagem',autorizado:true,contato:'abc'},
      {conta:'y',accounts:{name:'João'},inicio:'2026-12-17',fim:'2027-01-16',acertos:4,origem:'direto',autorizado:false}
    ]}});
    const local = path.resolve(__dirname,'..',file === 'bolsa'?'bolsa.html':file);
    return fs.existsSync(local) && fs.statSync(local).isFile() ? route.fulfill({path:local}) : route.abort();
  });
  const ver = async nome => {
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),nome);
    if (process.env.BOLSA_QA) await p.screenshot({path:path.join(process.env.BOLSA_QA,nome+'.png'),fullPage:true});
  };
  await p.goto(base+'/bolsa?utm_source=instagram&utm_campaign=teste');
  await ver('capa');
  await p.click('#iniciar');
  for (const r of '1022020210') {
    await ver('questao');
    await p.locator('#opcoes button').nth(Number(r)).click();
  }
  await p.waitForSelector('#acesso');
  user={id:'x',name:'Ana',email:'ana@example.test',role:'student',emailComprovado:false};
  await p.goto(base+'/bolsa.html');
  await p.click('#enviar');
  await p.waitForSelector('#aviso:not(:empty)');
  assert.equal(link.prova,'1022020210');
  user.emailComprovado=true;
  await p.evaluate(()=>localStorage.clear());
  await p.goto(base+'/bolsa.html?retorno=1#prova=1022020210.instagram.teste');
  await p.selectOption('#objetivo','viagem');
  await ver('ativar');
  await p.click('form button');
  await p.waitForSelector('#resultado');
  assert.equal(envio.origem,'instagram');
  assert.equal(envio.autorizado,false);
  await ver('resultado');
  user.role='admin';
  await p.goto(base+'/admin.html#bolsas');
  await p.waitForSelector('#secao-bolsas select');
  assert.equal(await p.locator('#secao-bolsas .linha').count(),2);
  await p.selectOption('#secao-bolsas select',{label:'Contato autorizado'});
  assert.equal(await p.locator('#secao-bolsas .linha').count(),1);
  await ver('painel');
  assert.deepEqual(errors,[]);
});
