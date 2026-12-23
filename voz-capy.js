/**
 * voz-capy.js — a voz da Capy (ElevenLabs, pelo /api/tts) nas páginas que falavam com a
 * voz do navegador: jogos, alfabeto, pronúncia, leitura, histórias, lousa e provas (14/dez/2026).
 *
 *   CapyVoz.falar(texto, { lang, voice, rate, onend })  devolve uma Promise: true quando a fala
 *       terminou, false se foi interrompida. lang: 'en' (padrão), 'fr', 'tr', 'es', 'it', 'de', 'pt' ou
 *       'en-US'/'fr-FR'... rate: a velocidade que a página pedia ao navegador (0.9 é o normal);
 *       abaixo de 0.85 o áudio toca mais devagar, como no "ouvir devagar" das provas.
 *   CapyVoz.parar()  para a fala.
 *
 * Texto longo (história, listening) é dividido em frases de até 280 caracteres, faladas em
 * sequência: o /api/tts lê no máximo 500. O servidor fala com a ElevenLabs e guarda a resposta
 * no CDN por um ano, então cada frase gasta crédito uma vez só. Se o servidor falhar (sem rede,
 * limite do dia), a página cai na voz do navegador, como antes.
 *
 * Toca pelo CapyAudio do components.js (o elemento que o primeiro toque libera no iPhone). Nas
 * páginas sem o components.js, este arquivo cria um CapyAudio mínimo com a mesma ideia.
 */
(function () {
  'use strict';
  if (window.CapyVoz) return;

  // ── CapyAudio mínimo (só quando a página não carrega o components.js) ──────
  if (!window.CapyAudio) {
    window.CapyAudio = (function () {
      let el = null, liberado = false, vez = 0;
      function element() {
        if (!el) { el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', ''); }
        return el;
      }
      // WAV vazio como blob: (a CSP libera blob:, não data:).
      function silencio() {
        const b = new Uint8Array([82,73,70,70,36,0,0,0,87,65,86,69,102,109,116,32,16,0,0,0,1,0,1,0,64,31,0,0,64,31,0,0,1,0,8,0,100,97,116,97,0,0,0,0]);
        return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
      }
      function unlock() {
        if (liberado) return;
        liberado = true;
        try {
          const a = element();
          a.src = silencio();
          const p = a.play();
          if (p && p.catch) p.catch(err => { if (err && err.name === 'NotAllowedError') liberado = false; });
        } catch (e) {}
      }
      ['touchend', 'pointerup', 'click', 'keydown'].forEach(t =>
        document.addEventListener(t, unlock, { capture: true, passive: true }));
      function stop() {
        vez++;
        if (!el) return;
        el.onended = null; el.onerror = null;
        try { el.pause(); } catch (e) {}
      }
      function play(src, opts = {}) {
        const a = element();
        stop();
        a.onended = opts.onended || null;
        a.onerror = opts.onerror || null;
        a.defaultPlaybackRate = opts.rate || 1;
        a.src = src;
        a.playbackRate = opts.rate || 1;
        return a.play();
      }
      return { element, unlock, stop, play, prepare() {}, release() {} };
    })();
  }

  // ── Áudio guardado no aparelho de antes da ElevenLabs (12/dez) ─────────────
  // capy-tts-v1 guarda a frase por texto, sem dizer de qual voz veio: quem ouviu
  // antes de 12/dez continuaria ouvindo a voz antiga. Apaga uma vez por aparelho.
  (function limpaCacheAntigo() {
    const flag = 'capyTtsElevenPurged_v1';
    try {
      if (localStorage.getItem(flag) || !window.caches) return;
      caches.delete('capy-tts-v1').then(() => { try { localStorage.setItem(flag, '1'); } catch (e) {} }, () => {});
    } catch (e) {}
  })();

  const CACHE = 'capy-tts-v1';
  const VOZES = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];
  const BCP47 = { en: 'en-US', fr: 'fr-FR', tr: 'tr-TR', es: 'es-ES', it: 'it-IT', de: 'de-DE', pt: 'pt-BR' };

  function idioma(lang) {
    const l = String(lang || 'en').toLowerCase().slice(0, 2);
    return BCP47[l] ? l : 'en';
  }

  function limpar(texto) {
    return String(texto || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{200D}\u{FE0F}]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Frases de até 280 caracteres, cortando no ponto (ou na vírgula, se a frase for enorme).
  function emPedacos(texto, max = 280) {
    if (texto.length <= max) return [texto];
    const frases = texto.match(/[^.!?…]+[.!?…]+["”')]*\s*|[^.!?…]+$/g) || [texto];
    const saida = [];
    let atual = '';
    const juntar = f => {
      if (!f) return;
      if ((atual + ' ' + f).trim().length <= max) { atual = (atual + ' ' + f).trim(); return; }
      if (atual) saida.push(atual);
      atual = '';
      if (f.length <= max) { atual = f; return; }
      // Frase maior que o limite: corta nas vírgulas, e em último caso no espaço.
      let resto = f;
      while (resto.length > max) {
        let corte = resto.lastIndexOf(', ', max - 2);
        if (corte < max / 3) corte = resto.lastIndexOf(' ', max - 1);
        if (corte < 1) corte = max - 1;
        saida.push(resto.slice(0, corte + 1).trim());
        resto = resto.slice(corte + 1).trim();
      }
      atual = resto;
    };
    frases.forEach(f => juntar(f.trim()));
    if (atual) saida.push(atual);
    return saida;
  }

  // O mesmo endereço que as aulas usam (tts-en.js): a frase que a aula já pediu
  // vem pronta do CDN, sem gastar crédito de novo.
  function endereco(texto, lang, voice) {
    // Francês: o mesmo endereço novo (vz=fr2) das aulas, com a voz francesa nativa.
    return '/api/tts?text=' + encodeURIComponent(texto) + '&voice=' + voice + (lang === 'en' ? '' : '&lang=' + lang) + (lang === 'fr' ? '&vz=fr2' : '');
  }

  async function baixar(texto, lang, voice) {
    const chave = '/__capy-tts-cache/' + (lang === 'fr' ? 'fr2' : lang) + '-' + voice + '/' + encodeURIComponent(texto.toLowerCase());
    let cache = null, blob = null;
    try {
      if (window.caches) {
        cache = await caches.open(CACHE);
        const hit = await cache.match(chave);
        if (hit) blob = await hit.blob();
      }
    } catch (e) { cache = null; }
    if (!blob) {
      const r = await fetch(endereco(texto, lang, voice));
      if (!r.ok) throw new Error('tts_http_' + r.status);
      blob = await r.blob();
      if (cache && blob.size > 500) {
        try { await cache.put(chave, new Response(blob.slice(0), { headers: { 'Content-Type': 'audio/mpeg' } })); } catch (e) {}
      }
    }
    return blob;
  }

  let turno = 0;
  let encerra = null;

  function parar() {
    turno++;
    if (encerra) { const f = encerra; encerra = null; f(false); }
    try { window.CapyAudio.stop(); } catch (e) {}
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
  }

  function vozDoNavegador(texto, bcp47, rate, meu) {
    return new Promise(resolve => {
      try {
        if (!window.speechSynthesis || meu !== turno) return resolve(false);
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(texto);
        u.lang = bcp47; u.rate = rate;
        u.onend = () => resolve(true);
        u.onerror = () => resolve(false);
        speechSynthesis.speak(u);
      } catch (e) { resolve(false); }
    });
  }

  // Um pedaço: a voz da Capy; se falhar, a do navegador (uma vez só).
  async function falarPedaco(texto, lang, voice, rate, meu) {
    const velocidade = rate < 0.85 ? Math.max(0.6, Math.min(1, rate / 0.9)) : 1;
    try {
      const blob = await baixar(texto, lang, voice);
      if (meu !== turno) return false;
      const url = URL.createObjectURL(blob);
      const solta = () => { try { URL.revokeObjectURL(url); } catch (e) {} };
      return await new Promise(resolve => {
        let caiu = false;
        const reserva = () => {
          if (caiu) return; caiu = true; solta();
          vozDoNavegador(texto, BCP47[lang], rate, meu).then(resolve);
        };
        try {
          const p = window.CapyAudio.play(url, { rate: velocidade, onended: () => { solta(); resolve(true); }, onerror: reserva });
          if (p && p.catch) p.catch(reserva);
        } catch (e) { reserva(); }
      });
    } catch (e) {
      return vozDoNavegador(texto, BCP47[lang], rate, meu);
    }
  }

  function falar(texto, opts = {}) {
    const limpo = limpar(texto);
    if (!limpo) return Promise.resolve(false);
    const lang = idioma(opts.lang);
    const voice = VOZES.includes(opts.voice) ? opts.voice : 'nova';
    const rate = typeof opts.rate === 'number' && opts.rate > 0 ? opts.rate : 0.9;
    parar();
    const meu = turno;
    const pedacos = emPedacos(limpo);
    const fala = new Promise(resolve => {
      let feito = false;
      const fim = v => { if (feito) return; feito = true; if (encerra === fim) encerra = null; resolve(v); };
      encerra = fim;
      (async () => {
        for (const p of pedacos) {
          if (meu !== turno) return fim(false);
          const ok = await falarPedaco(p, lang, voice, rate, meu);
          if (!ok || meu !== turno) return fim(false);
        }
        fim(true);
      })();
    });
    if (typeof opts.onend === 'function') fala.then(opts.onend);
    return fala;
  }

  window.CapyVoz = { falar, parar, _emPedacos: emPedacos };
})();
