#!/usr/bin/env node
'use strict';
// Áudio fixo da trilha. Por padrão, só inventaria; nunca chama a API ou grava.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const MODEL = 'eleven_flash_v2_5';
const FORMAT = 'mp3_44100_128';
const clean = text => typeof text === 'string' ? text.normalize('NFC').trim().replace(/\s+/g,' ') : '';

function inventory(root, ids, group='todos') {
  const clips = new Map();
  function add(id, type, value) {
    if (group !== 'todos' && group !== type) return;
    const text = clean(value);
    if (!text) return;
    const clip = clips.get(text) || { text, chars: text.length, lessons: [], uses: [] };
    if (!clip.lessons.includes(id)) clip.lessons.push(id);
    if (!clip.uses.includes(type)) clip.uses.push(type);
    clips.set(text, clip);
  }
  for (const id of ids) {
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('ID de aula inválido.');
    const lesson = JSON.parse(fs.readFileSync(path.join(root, 'data', 'lessons', id + '.json'), 'utf8'));
    if (lesson.lang !== 'en' || Number(lesson.id) !== id) throw new Error('Aula ' + id + ' não pertence ao catálogo em inglês.');
    for (const x of lesson.vocab || []) add(id,'vocab',x.en);
    for (const x of lesson.expressions || []) add(id,'expressoes',x.expr);
    for (const x of lesson.sentences || []) add(id,'frases',x);
    for (const x of lesson.speak || []) add(id,'frases',x);
  }
  return [...clips.values()];
}

const clipId = (voice, text) => crypto.createHash('sha256')
  .update(JSON.stringify({ voice, model:MODEL, format:FORMAT, lang:'en', text })).digest('hex').slice(0,24);
const validMp3 = b => b.length > 128 && (b.subarray(0,3).toString() === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0));
function existsMp3(file) {
  try { return validMp3(fs.readFileSync(file)); }
  catch (err) { if (err.code === 'ENOENT') return false; throw err; }
}

async function exportClips(clips, { out, voice, key, max, fetcher=fetch, log=console.log }) {
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(voice||'') || !key) throw new Error('Configure ELEVENLABS_API_KEY2 (ou ELEVENLABS_API_KEY) e ELEVENLABS_VOICE_ID somente no ambiente privado.');
  if (!Number.isSafeInteger(max) || max < 1 || max > 30_000) throw new Error('Informe --max-creditos (1 a 30000), dentro do saldo disponível.');
  fs.mkdirSync(out,{recursive:true});
  // O manifest acumula os lotes: gerar a aula 2 não pode apagar a aula 1.
  const manifest = Object.create(null);
  const manifestFile = path.join(out,'manifest.json');
  let anterior = null;
  try { anterior = JSON.parse(fs.readFileSync(manifestFile,'utf8')); }
  catch (err) { if (err.code !== 'ENOENT') throw new Error('manifest.json ilegível em ' + out + '. Lote interrompido para não apagá-lo.'); }
  if (anterior && anterior.model === MODEL && anterior.format === FORMAT && anterior.clips && typeof anterior.clips === 'object') {
    for (const [text, filename] of Object.entries(anterior.clips)) {
      if (typeof filename === 'string' && /^[a-f0-9]{24}\.mp3$/.test(filename) && existsMp3(path.join(out, filename))) manifest[text] = filename;
    }
  }
  let reserved = 0, generated = 0, reused = 0;
  for (const clip of clips) {
    const id = clipId(voice,clip.text), filename = id + '.mp3', file = path.join(out,filename);
    if (!existsMp3(file)) {
      // Para uma voz padrão sem multiplicador, reservar 1 crédito por caractere
      // é conservador para Flash. Não iniciar requisição acima do teto escolhido.
      if (reserved + clip.chars > max) break;
      reserved += clip.chars;
      const response = await fetcher('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voice) + '?output_format=' + FORMAT, {
        method:'POST', redirect:'error', signal:AbortSignal.timeout(35_000),
        headers:{'xi-api-key':key,'Content-Type':'application/json',Accept:'audio/mpeg'},
        body:JSON.stringify({text:clip.text,model_id:MODEL,language_code:'en'}),
      });
      if (!response.ok) throw new Error('ElevenLabs respondeu HTTP ' + response.status + '. Lote interrompido, sem nova tentativa automática. Confira o saldo antes de retomar.');
      const mp3 = Buffer.from(await response.arrayBuffer());
      if (!validMp3(mp3)) throw new Error('A resposta não parece um MP3 válido. Lote interrompido.');
      const temp = file + '.' + process.pid + '.tmp';
      fs.writeFileSync(temp,mp3,{flag:'wx'});
      fs.renameSync(temp,file);
      generated++;
      log('Salvo ' + filename);
    } else reused++;
    manifest[clip.text] = filename;
  }
  fs.writeFileSync(manifestFile,JSON.stringify({language:'en',model:MODEL,format:FORMAT,clips:manifest},null,2)+'\n');
  return {reserved,generated,reused,selected:clips.length,completed:clips.filter(c => c.text in manifest).length};
}

const usage = 'node scripts/elevenlabs-trilha.js [--aulas 1,2] [--grupo vocab|expressoes|frases|todos] [--json] [--gerar --max-creditos 200]';
function args(argv) {
  const opts = {ids:[1],group:'todos',generate:false,json:false,max:0};
  for(let i=0;i<argv.length;i++){
    const arg=argv[i];
    if (arg==='--ajuda'||arg==='--help') return null;
    if (arg==='--gerar') opts.generate=true;
    else if (arg==='--json') opts.json=true;
    else if (arg==='--aulas'&&/^[1-9]\d*(,[1-9]\d*)*$/.test(argv[i+1]||'')) opts.ids=[...new Set(argv[++i].split(',').map(Number))];
    else if (arg==='--grupo'&&['vocab','expressoes','frases','todos'].includes(argv[i+1])) opts.group=argv[++i];
    else if (arg==='--max-creditos'&&/^[1-9]\d*$/.test(argv[i+1]||'')) opts.max=Number(argv[++i]);
    else throw new Error('Argumento inválido. ' + usage);
  }
  return opts;
}
async function main() {
  const opts=args(process.argv.slice(2));
  if (!opts) { console.log(usage); return; }
  const root=path.resolve(__dirname,'..'), clips=inventory(root,opts.ids,opts.group);
  const total=clips.reduce((n,x)=>n+x.chars,0);
  console.log(JSON.stringify({aulas:opts.ids,grupo:opts.group,clipes:clips.length,caracteres:total,
    estimativaFlash:clips.reduce((n,x)=>n+Math.ceil(x.chars/2),0),reservaConservadora:total,
    ...(opts.json?{entradas:clips}:{})},null,2));
  if (!opts.generate) return;
  if (!clips.length) throw new Error('Nenhum trecho selecionado.');
  const result=await exportClips(clips,{
    out:path.join(root,'assets','audio','trilha-elevenlabs',clipId(process.env.ELEVENLABS_VOICE_ID,'colecao')),
    voice:process.env.ELEVENLABS_VOICE_ID,key:process.env.ELEVENLABS_API_KEY2 || process.env.ELEVENLABS_API_KEY,max:opts.max,
  });
  console.log(JSON.stringify(result,null,2));
}
if(require.main===module) main().catch(err=>{ console.error(err.message); process.exitCode=1; });
module.exports={inventory,exportClips,args};
