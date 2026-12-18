// Microfone da trilha no iPhone (17/dez/2026). O Luis falava a frase certa no
// francês e levava "Quase! Tente novamente" com "Você disse: Sous-titres
// réalisés para la communauté d'Amara.org": o Whisper inventando legenda porque
// o áudio chegou mudo.
//
// Causa: o CapyAudio põe navigator.audioSession.type = 'playback' para a voz do
// "Ouvir exemplo" tocar com a chave de silencioso, e só devolve 'auto' quando o
// clipe termina. Em 'playback' o iOS não grava. Quem tocava o exemplo e logo o
// microfone (ou tinha a voz pausada pelo sistema, sem 'ended') gravava silêncio.
//
// O Chromium não tem audioSession nem a regra do iOS: aqui um audioSession de
// mentira registra cada troca de tipo e o MediaRecorder falso diz em que tipo
// estava a sessão quando a gravação começou.
const { test, expect } = require('playwright/test');

const ALUNA = { id: 'aluna-teste', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };

function mocks() {
  const mock = window.__mic = { tracks: [], sessaoAoGravar: [] };
  const sessao = { _type: 'auto', trocas: [] };
  Object.defineProperty(sessao, 'type', {
    get() { return this._type; },
    set(v) { this._type = v; this.trocas.push(v); },
  });
  Object.defineProperty(navigator, 'audioSession', { configurable: true, value: sessao });
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => {
    const track = { stopped: false, stop() { this.stopped = true; } };
    mock.tracks.push(track);
    return { getTracks: () => [track], getAudioTracks: () => [track] };
  } } });
  window.MediaRecorder = class {
    static isTypeSupported(t) { return t === 'audio/mp4'; }
    constructor(stream, opts) { this.mimeType = (opts && opts.mimeType) || ''; this.state = 'inactive'; }
    start() { this.state = 'recording'; mock.sessaoAoGravar.push(navigator.audioSession.type); }
    stop() {
      this.state = 'inactive';
      setTimeout(() => {
        if (this.ondataavailable) this.ondataavailable({ data: new Blob(['x'.repeat(400)], { type: this.mimeType }) });
        if (this.onstop) this.onstop();
      }, 0);
    }
  };
}

async function abrir(page, pagina, whisper) {
  const transcricoes = [];
  // Sessão de aluna e teste de nível feito: sem isto a trilha manda para o
  // teste de nível no meio do teste (como em trilha-dias.spec.js).
  await page.addInitScript(a => {
    localStorage.setItem('capySession', JSON.stringify(a));
    localStorage.setItem('capyPlacementDone', '1');
  }, ALUNA);
  await page.addInitScript(mocks);
  await page.route('**/api/**', route => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/transcribe') {
      transcricoes.push(JSON.parse(route.request().postData() || '{}').lang);
      return route.fulfill({ status: 200, json: whisper() });
    }
    if (url.pathname === '/api/auth/session') return route.fulfill({ status: 200, json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } });
    if (url.pathname === '/api/profile') return route.fulfill({ status: 200, json: { onboarding_complete: true } });
    return route.fulfill({ status: 200, json: {} });
  });
  await page.goto('/' + pagina);
  await page.waitForFunction(() => !!(window.CapyMic && window.CapyAudio));
  return transcricoes;
}

test('voz do exemplo ainda em "playback": o mic para a voz e grava em play-and-record, e devolve auto no fim', async ({ page }) => {
  await abrir(page, 'agro_aula_01.html', () => ({ text: 'I can hear you' }));
  // O exemplo começou a tocar e não terminou: a sessão está em 'playback'.
  await page.evaluate(() => { CapyAudio.prepare(); });
  expect(await page.evaluate(() => navigator.audioSession.type)).toBe('playback');

  expect(await page.evaluate(() => CapyMic.start())).toBe(true);
  expect(await page.evaluate(() => window.__mic.sessaoAoGravar)).toEqual(['play-and-record']);

  // Voz pedida no meio da gravação (o CapyTTS terminou o fetch depois do toque
  // no mic): não pode voltar a sessão para 'playback'.
  await page.evaluate(() => CapyAudio.prepare());
  expect(await page.evaluate(() => navigator.audioSession.type)).toBe('play-and-record');

  await page.waitForTimeout(500);
  const r = await page.evaluate(() => CapyMic.stopAndTranscribe({ lang: 'en' }));
  expect(r).toEqual({ text: 'I can hear you', empty: false });
  expect(await page.evaluate(() => navigator.audioSession.type)).toBe('auto');
  expect(await page.evaluate(() => window.__mic.tracks.every(t => t.stopped))).toBe(true);
});

test('voz pausada pelo sistema (sem "ended") devolve a sessão para auto', async ({ page }) => {
  await abrir(page, 'agro_aula_01.html', () => ({ text: 'ok' }));
  const sessao = await page.evaluate(() => {
    const SILENCIO = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
    CapyAudio.play(SILENCIO).catch(() => {});
    const el = CapyAudio.element();
    const durante = navigator.audioSession.type;
    // O iOS pausa sozinho (outro app, ligação, o mic abrindo): só 'pause',
    // nunca 'ended'. Medido na hora, antes de qualquer outro evento do clipe.
    el.onpause(new Event('pause'));
    return { durante, depois: navigator.audioSession.type };
  });
  expect(sessao.durante).toBe('playback');
  expect(sessao.depois).toBe('auto');
});

test('trilha: áudio mudo (servidor devolve semVoz) mostra "Não ouvi sua voz", sem "Quase!" nem "Faltou:"', async ({ page }) => {
  const navegou = [];
  page.on('framenavigated', f => { if (f === page.mainFrame()) { navegou.push(f.url()); console.log('[mic-iphone] navegou para', f.url()); } });
  const transcricoes = await abrir(page, 'lessons.html?lesson=201', () => ({ text: '', semVoz: true }));
  await page.waitForFunction(() => typeof currentLesson !== 'undefined' && currentLesson && currentLesson.id === 201 && CUR_TTS_LANG === 'fr-FR', null, { timeout: 15000 });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<button id="mic-btn"></button><span id="mic-hint"></span><div id="speak-feedback" class="hidden"></div>');
    toggleMic("Au petit-déjeuner, je mange du pain avec du beurre.");
  });
  await page.waitForFunction(() => isListening === true && window.CapyMic.isRecording());
  // Aqui o que se testa é a tela do "não ouvi", não a trava de toque duplo
  // (que tem teste próprio abaixo): sem espera, nada da página corre no meio.
  await page.evaluate(() => { CapyMic.MIN_MS = 0; toggleMic("Au petit-déjeuner, je mange du pain avec du beurre."); });
  const fb = page.locator('#speak-feedback');
  await expect(fb).toContainText('Não ouvi sua voz');
  await expect(fb).not.toContainText('Quase');
  await expect(fb).not.toContainText('Faltou');
  expect(transcricoes).toEqual(['fr']);
  expect(await page.evaluate(() => navigator.audioSession.type)).toBe('auto');
  expect(navegou.filter(u => !u.includes('lessons.html'))).toEqual([]);
});

test('toque duplo sem querer (menos de 0,35s) não vai ao servidor nem gasta cota', async ({ page }) => {
  const transcricoes = await abrir(page, 'agro_aula_01.html', () => ({ text: 'nunca' }));
  const r = await page.evaluate(async () => { await CapyMic.start(); return CapyMic.stopAndTranscribe({ lang: 'en' }); });
  expect(r).toEqual({ text: '', empty: true });
  expect(transcricoes).toEqual([]);
});
