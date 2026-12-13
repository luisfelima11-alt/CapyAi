'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const { courses } = require('../scripts/lib/revisao-cursos');

test('revisões partem dos hubs e não mudam progresso nem misturam cursos', async () => {
  const root = path.resolve(__dirname,'..');
  const known = new Set(['course_review.html', ...Object.values(courses).map(([, , p]) => p.split('#')[0]),
    'assets/js/pages/review-intermediate-20.js','assets/img/intermediate20-dialogue.jpg','assets/audio/intermediate20/s18.mp3',
    'assets/js/pages/course-review.js','assets/js/pages/course-review-data.js','assets/css/pages/course-review.css']);
  const server = http.createServer((req,res)=>{
    const p=new URL(req.url,'http://localhost').pathname.slice(1);
    if(!known.has(p)) {res.writeHead(404).end();return;}
    const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.mp3':'audio/mpeg'};
    res.writeHead(200,{'Content-Type':types[path.extname(p)]}).end(fs.readFileSync(path.join(root,p)));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    const args={headless:true,args:['--no-sandbox']};
    if(process.env.CAPY_CHROMIUM)args.executablePath=process.env.CAPY_CHROMIUM;
    browser=await chromium.launch(args);
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
    await page.addInitScript(()=>{
      localStorage.setItem('test-trilha-diaria','unchanged');
      window.__spoken=[];
      window.SpeechSynthesisUtterance=class {constructor(x){this.text=x}};
      Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel:()=>{},speak:u=>window.__spoken.push([u.lang,u.text])}});
    });
    const routes={fr:'fr-FR', intermediate:'en-US', agro:'en-US', diplomacy:'en-US'};
    for (const [id, lang] of Object.entries(routes)) {
      const hub=courses[id][2];
      await page.goto(origin+'/'+hub);
      await page.getByRole('link',{name:'Escolher aula para revisar'}).click();
      assert.match(page.url(),new RegExp('course='+id+'$'));
      await page.locator('.cr-tile').first().click();
      const geometry=await page.locator('main').evaluate(el=>[el.clientWidth,el.scrollWidth]);
      assert.ok(geometry[1]<=geometry[0]+1);
      assert.equal(await page.getByRole('link',{name:'Voltar ao curso'}).getAttribute('href'),hub);
      await page.getByText('Ver expressões da aula').click();
      assert.ok(await page.locator('.cr-chunks li:first-child').isVisible());
      await page.getByText('Ver uma resposta de exemplo').click();
      await page.getByRole('button',{name:'Ouvir exemplo'}).click();
      assert.equal(await page.evaluate(()=>window.__spoken[0][0]),lang);
      await page.getByRole('button',{name:'Marcar como revisada'}).click();
      await page.reload();
      assert.ok(await page.getByRole('button',{name:'Revisão concluída'}).isDisabled());
      assert.equal(await page.evaluate(k=>localStorage.getItem('capy-course-review-v1:'+k),id),'[1]');
      await page.getByRole('link',{name:'Próxima revisão'}).click();
      assert.equal(new URL(page.url()).searchParams.get('course'),id);
      assert.equal(new URL(page.url()).searchParams.get('lesson'),'2');
      await page.goBack();
      assert.equal(new URL(page.url()).searchParams.get('lesson'),'1');
      assert.equal(await page.evaluate(()=>localStorage.getItem('test-trilha-diaria')),'unchanged');
      assert.equal(await page.locator('a[href*="learn.html"], a[href*="lessons.html"]').count(),0);
    }
    await page.setViewportSize({width:1360,height:900});
    for (const id of Object.keys(courses)) {
      await page.goto(origin+'/course_review.html?course='+id);
      assert.ok(await page.locator('.cr-tile').count()>0,id);
      if(id==='diplomacy'){
        await page.locator('.cr-tile').last().click();
        assert.equal(await page.getByRole('link',{name:'Próxima revisão'}).count(),0);
      }
    }
    await page.goto(origin+'/course_review.html?course=fr&lesson=9999');
    await page.getByText('Essa aula não está disponível',{exact:false}).waitFor();
    assert.ok(await page.locator('.cr-tile').count()>0);
    await checkIntermediate20(page,origin);
  }finally{
    if(browser)await browser.close();
    await new Promise(r=>server.close(r));
  }
});

async function checkIntermediate20(page,origin) {
  page.setDefaultTimeout(5000);
  // O servidor de teste não inclui a navegação autenticada da plataforma.
  await page.addInitScript(()=>{
    if(location.pathname==='/classes_intermediate.html') {
      window.Components={mount(){},renderTopNav(){},renderSideNav(){},renderMobileNav(){},renderFooter(){}};
    }
  });
  await page.goto(origin+'/classes_intermediate.html');
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.getByRole('link',{name:'Revisar aula 20 · 10 min'}).click();
  await page.waitForLoadState('load');
  assert.deepEqual(errors,[]);
  assert.equal(page.url(),origin+'/course_review.html?course=intermediate&lesson=20');
  const saved=()=>page.evaluate(()=>localStorage.getItem('capy-course-review-v1:intermediate'));
  const stage=page.locator('.cr-stage');
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const correct=['translator','used to','WAITING   LIST!',1,'’d studied',0,'would’ve laughed','I used to work late.','kept going','had been'];
  async function answer(value,ok) {
    if(value===null) await stage.getByText('Não lembro').click();
    else if(typeof value==='number') await stage.locator('.cr-task button').nth(value).click();
    else {
      await stage.locator('input').fill(value);
      await stage.locator('input').press('Enter');
    }
    assert.ok(await stage.locator('.cr-feedback').isVisible());
    assert.equal(await stage.locator('.cr-right').count(),Number(ok));
    await fits();
    await stage.locator('.cr-actions button').first().click();
  }
  for(const width of [320,1360]) {
    await page.setViewportSize({width,height:820});
    const retry=width===320;
    await fits();
    assert.ok(await page.locator('.cr-cover').evaluate(img=>img.naturalWidth>0));
    if(process.env.CAPY_REVIEW_PREVIEW) await page.screenshot({path:path.join(process.env.CAPY_REVIEW_PREVIEW,'review20-'+width+'.png'),fullPage:true});
    await stage.getByText('Conferir').click();
    assert.equal(await stage.locator('.cr-feedback').count(),0);
    for(const [i,value] of correct.entries()) {
      if(retry && i<2) await answer(i===0?'translation':null,false);
      else if(!retry && i===4) await answer('I wish I’d studied business before I opened the school.',true);
      else await answer(value,true);
    }
    await stage.getByText('Ler a pergunta').click();
    assert.ok(await stage.getByText(/What would you do/).isVisible());
    await stage.locator('audio').evaluate(async a=>{await a.play();a.pause();});
    await stage.locator('textarea').fill('I used to <think> differently.');
    await fits();
    await stage.getByText(/Já respondi/).click();
    assert.equal(await stage.locator('.cr-own').textContent(),'I used to <think> differently.');
    const done=stage.locator('.cr-actions button');
    for(const box of await stage.getByRole('checkbox').all()) {
      assert.ok(await done.isDisabled());
      await box.check();
    }
    await done.click();
    if(retry) {
      assert.equal(await saved(),'[1]');
      assert.match(await stage.innerText(),/My brother/);
      await answer('My brother works as a translator.',true);
      await answer('use to',false);
      assert.match(await stage.innerText(),/8 de 10[\s\S]*1 de 2[\s\S]*Para retomar amanhã/);
    } else assert.match(await stage.innerText(),/Acertos de primeira: 10 de 10/);
    assert.equal(await saved(),'[1,20]');
    assert.equal(await page.evaluate(()=>localStorage.getItem('capyIntermediateCompleted')),null);
    assert.equal(await page.evaluate(()=>localStorage.getItem('test-trilha-diaria')),'unchanged');
    await fits();
    if(retry) await stage.getByText('Refazer revisão').click();
  }
  await page.getByText('Todas as revisões').click();
  assert.deepEqual(errors,[]);
  assert.match(await page.locator('.cr-tile').filter({hasText:'Exercícios de 10 min'}).innerText(),/Revisada/);
}
