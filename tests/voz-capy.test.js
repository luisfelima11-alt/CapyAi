// Voz da Capy (ElevenLabs pelo /api/tts) nas páginas que falavam com a voz do
// navegador, e o botão "Ouvir todas as palavras" do vocabulário (14/dez/2026).
// O teste no navegador (ouvir-todas.spec.js) cobre o clique; aqui ficam o motor
// do voz-capy.js (num vm, com fetch e áudio de mentira) e as ligações das páginas.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RAIZ = path.join(__dirname, '..');
const ler = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

function carregar({ fetchOk = true } = {}) {
  const pedidos = [];
  const tocados = [];
  const navegador = [];
  const ctx = {
    console,
    Promise, setTimeout, Blob, Uint8Array, Response: class { constructor(b) { this.b = b; } },
    URL: { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} },
    localStorage: { getItem: () => '1', setItem: () => {} },
    document: { addEventListener: () => {} },
    fetch: async url => {
      pedidos.push(url);
      if (!fetchOk) return { ok: false, status: 429 };
      return { ok: true, status: 200, blob: async () => ({ size: 2000, slice: () => ({}) }) };
    },
    SpeechSynthesisUtterance: function (t) { this.text = t; },
  };
  ctx.speechSynthesis = {
    cancel() {},
    speak(u) { navegador.push({ text: u.text, lang: u.lang, rate: u.rate }); setTimeout(() => u.onend && u.onend(), 1); },
  };
  ctx.CapyAudio = {
    stop() {},
    play(src, o) { tocados.push(o.rate); setTimeout(() => o.onended && o.onended(), 1); return Promise.resolve(); },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(ler('voz-capy.js'), ctx);
  return { CapyVoz: ctx.CapyVoz, pedidos, tocados, navegador };
}

test('fala pelo /api/tts, no mesmo endereço das aulas (inglês sem lang, outros idiomas com lang)', async () => {
  const { CapyVoz, pedidos } = carregar();
  assert.equal(await CapyVoz.falar('Good morning!'), true);
  assert.equal(await CapyVoz.falar('Bonjour', { lang: 'fr-FR' }), true);
  assert.deepEqual(pedidos, ['/api/tts?text=Good%20morning!&voice=nova', '/api/tts?text=Bonjour&voice=nova&lang=fr&vz=fr2']);
});

test('texto longo vira frases de até 280 caracteres, faladas em ordem, sem perder palavra', async () => {
  const { CapyVoz, pedidos } = carregar();
  const historia = Array.from({ length: 12 }, (_, i) => `This is sentence number ${i + 1} of a long story about Yara, the capybara, and her friends.`).join(' ');
  assert.ok(historia.length > 900);
  const pedacos = CapyVoz._emPedacos(historia);
  assert.ok(pedacos.length >= 4);
  assert.ok(pedacos.every(p => p.length <= 280));
  assert.equal(pedacos.join(' '), historia);
  assert.equal(await CapyVoz.falar(historia), true);
  assert.equal(pedidos.length, pedacos.length);
  // Uma frase sem ponto e maior que o limite também é cortada.
  assert.ok(CapyVoz._emPedacos('word, '.repeat(120)).every(p => p.length <= 280));
});

test('modo lento toca o áudio mais devagar; velocidade normal toca em 1x', async () => {
  const { CapyVoz, tocados } = carregar();
  await CapyVoz.falar('Slow please', { rate: 0.6 });
  await CapyVoz.falar('Normal', { rate: 0.94 });
  assert.ok(tocados[0] < 0.8 && tocados[0] >= 0.6);
  assert.equal(tocados[1], 1);
});

test('servidor fora (limite do dia, sem rede): cai na voz do navegador, uma vez', async () => {
  const { CapyVoz, navegador } = carregar({ fetchOk: false });
  assert.equal(await CapyVoz.falar('Hello', { rate: 0.88 }), true);
  assert.deepEqual(navegador, [{ text: 'Hello', lang: 'en-US', rate: 0.88 }]);
});

test('parar interrompe a fala e a promessa termina com false', async () => {
  const { CapyVoz } = carregar();
  const fala = CapyVoz.falar('One. '.repeat(200));
  CapyVoz.parar();
  assert.equal(await fala, false);
});

const PAGINAS = [
  'word_match_game.html', 'word_scramble_game.html', 'word_search_game.html', 'hangman_game.html',
  'matching_pairs_game.html', 'sound_seekers_game.html', 'rapid_translate_game.html', 'spelling_bee_game.html',
  'sentence_builder_game.html', 'phrase_path_game.html', 'fill_blank_game.html', 'dialogue_quest_game.html',
  'listening_sprint_game.html', 'preposition_picnic_game.html', 'verb_voyage_game.html',
  'alphabet.html', 'pronun_practice.html', 'reading_room.html', 'story_time.html', 'quadro.html',
  'agro_prova.html', 'gpstronic_prova.html', 'mini_prova.html', 'intermediate_prova.html', 'lesson_runner.html',
  'intermediate_aula_05.html', 'intermediate_aula_10.html', 'intermediate_aula_15.html', 'advanced_aula_05.html',
  '2_Flashcard_Journey_Expedition_Edition.html',
];

test('as páginas que falavam com a voz do navegador carregam o voz-capy.js e falam pela CapyVoz', () => {
  for (const f of PAGINAS) {
    const html = ler(f);
    const tags = html.match(/<script src="voz-capy\.js\?v=[^"]+"><\/script>/g) || [];
    assert.equal(tags.length, 1, `${f}: uma tag do voz-capy.js`);
    const comp = html.indexOf('<script src="components.js');
    if (comp >= 0) assert.ok(html.indexOf('voz-capy.js?v=') > comp, `${f}: voz-capy.js depois do components.js (usa o CapyAudio dele)`);
    if (f.startsWith('2_Flashcard')) assert.match(ler('flashcards.js'), /CapyVoz\.falar\(word/);
    else assert.match(html, /CapyVoz\.falar\(/, `${f}: fala pela CapyVoz`);
  }
});

test('nenhum jogo fala só com a voz do navegador', () => {
  const jogos = fs.readdirSync(RAIZ).filter(f => /_game\.html$/.test(f) && /speechSynthesis\.speak\(/.test(ler(f)));
  const semCapy = jogos.filter(f => !/CapyVoz\.falar\(/.test(ler(f)));
  assert.deepEqual(semCapy, []);
});

test('vocabulário: botão "Ouvir todas as palavras" e "Ouvir todos os verbos" no vocab-focus.js, em todas as aulas', () => {
  const vf = ler('vocab-focus.js');
  assert.match(vf, /Ouvir todas as palavras/);
  assert.match(vf, /Ouvir todos os verbos/);
  assert.match(vf, /getElementById\('vocab-grid'\)/);
  assert.match(vf, /getElementById\('verbs-grid'\)/);
  assert.match(vf, /speakEnEnd/);
  assert.match(vf, /speakFrEnd/);
  const semVocabFocus = fs.readdirSync(RAIZ)
    .filter(f => f.endsWith('.html') && /id="vocab-grid"/.test(ler(f)) && !/vocab-focus\.js\?v=/.test(ler(f)));
  assert.deepEqual(semVocabFocus, []);
});

test('áudio guardado no aparelho de antes da ElevenLabs é apagado uma vez (jogos e aulas)', () => {
  for (const f of ['voz-capy.js', 'vocab-focus.js']) {
    const c = ler(f);
    assert.match(c, /caches\.delete\('capy-tts-v1'\)/, f);
    assert.match(c, /capyTtsElevenPurged_v1/, f);
  }
});

test('Intermediate 22: diálogo ao vivo pela ElevenLabs, uma voz por personagem, sem mp3 gravado (16/dez)', () => {
  const d = JSON.parse(ler('scripts/intermediate22-dialogo.json'));
  assert.equal(d.audio, 'elevenlabs');
  assert.equal(fs.existsSync(path.join(RAIZ, 'assets/audio/intermediate22')) && fs.readdirSync(path.join(RAIZ, 'assets/audio/intermediate22')).some(f => f.endsWith('.mp3')), false);
  const html = ler('intermediate_aula_22.html');
  assert.doesNotMatch(html, /\/assets\/audio\/intermediate22\//);
  const falas = JSON.parse(html.match(/const DIALOGO=\/\*DIALOGO_JSON\*\/(\[[\s\S]*?\n\])\/\*FIM_DIALOGO\*\//)[1]);
  assert.equal(falas.length, 20);
  assert.ok(falas.every(l => l.voz === d.vozes[l.who] && !l.mp3));
  assert.deepEqual([...new Set(falas.map(l => l.voz))].sort(), ['nova', 'onyx']);
  assert.match(html, /speakEnEnd\(l\.en,\{voice:l\.voz,mp3:l\.mp3\}\)/);
});
