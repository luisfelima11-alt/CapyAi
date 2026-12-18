'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const { inventory,exportClips,args }=require('../scripts/elevenlabs-trilha');
const root=path.resolve(__dirname,'..');

test('piloto lê apenas o inglês fixo e elimina frases repetidas',()=>{
  const clips=inventory(root,[1],'todos');
  assert.equal(clips.length,44);
  assert.equal(clips.filter(x=>x.text==='I have a car.').length,1);
  assert.equal(inventory(root,[1],'vocab').length,30);
  assert.equal(args([]).generate,false);
  assert.throws(()=>args(['--aulas','../1']));
});

test('não ultrapassa teto e reutiliza MP3 sem repetir pedido',async()=>{
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'capy-audio-test-'));
  const clips=[{text:'Water',chars:5},{text:'Coffee',chars:6}];
  let calls=0;
  const mp3=Buffer.alloc(200);mp3.write('ID3');
  const opt={out,voice:'DemoVoice01',key:'fake-test-key',max:5,log:()=>{},
    fetcher:async(url,req)=>{calls++; assert.match(url,/^https:\/\/api\.elevenlabs\.io\//);
      assert.equal(JSON.parse(req.body).text,'Water');
      return {ok:true,arrayBuffer:async()=>mp3};}};
  try {
    assert.deepEqual(await exportClips(clips,opt),{reserved:5,generated:1,reused:0,selected:2,completed:1});
    assert.equal(await fs.existsSync(path.join(out,'manifest.json')),true);
    assert.deepEqual(await exportClips(clips,opt),{reserved:0,generated:0,reused:1,selected:2,completed:1});
    assert.equal(calls,1);
  } finally {fs.rmSync(out,{recursive:true,force:true});}
});

test('manifest acumula os lotes: gerar a aula 2 não apaga a aula 1',async()=>{
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'capy-audio-test-'));
  const mp3=Buffer.alloc(200);mp3.write('ID3');
  const opt={out,voice:'DemoVoice01',key:'fake-test-key',max:100,log:()=>{},
    fetcher:async()=>({ok:true,arrayBuffer:async()=>mp3})};
  try {
    await exportClips([{text:'Water',chars:5}],opt);
    await exportClips([{text:'Coffee',chars:6}],opt);
    const m=JSON.parse(fs.readFileSync(path.join(out,'manifest.json'),'utf8'));
    assert.deepEqual(Object.keys(m.clips).sort(),['Coffee','Water']);
    fs.writeFileSync(path.join(out,'manifest.json'),'{quebrado');
    await assert.rejects(exportClips([{text:'Tea',chars:3}],opt),/ilegível/);
  } finally {fs.rmSync(out,{recursive:true,force:true});}
});
