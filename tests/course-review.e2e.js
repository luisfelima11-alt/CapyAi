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
    'assets/js/pages/course-review.js','assets/js/pages/course-review-data.js','assets/css/pages/course-review.css']);
  const server = http.createServer((req,res)=>{
    const p=new URL(req.url,'http://localhost').pathname.slice(1);
    if(!known.has(p)) {res.writeHead(404).end();return;}
    const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'};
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
      if(id!=='diplomacy'){
        await page.getByRole('link',{name:'Próxima revisão'}).click();
        assert.equal(new URL(page.url()).searchParams.get('course'),id);
        assert.equal(new URL(page.url()).searchParams.get('lesson'),'2');
        await page.goBack();
        assert.equal(new URL(page.url()).searchParams.get('lesson'),'1');
      }else assert.equal(await page.getByRole('link',{name:'Próxima revisão'}).count(),0);
      assert.equal(await page.evaluate(()=>localStorage.getItem('test-trilha-diaria')),'unchanged');
      assert.equal(await page.locator('a[href*="learn.html"], a[href*="lessons.html"]').count(),0);
    }
    await page.setViewportSize({width:1360,height:900});
    for (const id of Object.keys(courses)) {
      await page.goto(origin+'/course_review.html?course='+id);
      assert.ok(await page.locator('.cr-tile').count()>0,id);
    }
    await page.goto(origin+'/course_review.html?course=fr&lesson=9999');
    await page.getByText('Essa aula não está disponível',{exact:false}).waitFor();
    assert.ok(await page.locator('.cr-tile').count()>0);
  }finally{
    if(browser)await browser.close();
    await new Promise(r=>server.close(r));
  }
});
