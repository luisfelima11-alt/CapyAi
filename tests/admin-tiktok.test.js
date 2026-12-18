'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const Monid = require('../api/monid');

test('Monid: prioriza endpoint grátis (sft $0.00) e bloqueia endpoints acima do teto ($0.05)', () => {
  const ranked = Monid.rankDiscoveredEndpoints([
    { provider: 'expensive', endpoint: '/tiktok/search', price: { amount: { value: 0.25 } }, score: 0.99 },
    { provider: 'apify', endpoint: '/clockworks/tiktok-search', price: { amount: { value: 0.002 } }, score: 0.95 },
    { provider: 'sft', endpoint: '/free/tiktok/search', price: { amount: { value: 0 } }, score: 0.85 },
    { provider: 'litescrape', endpoint: '/tiktok/comments', price: { amount: { value: 0.00015 } }, score: 0.9 },
  ], {
    preferProviders: ['sft', 'litescrape', 'tikhub', 'apify'],
    endpointHint: /tiktok.*search/i,
    avoidEndpoint: /comment/i,
  });

  assert.equal(ranked.length, 2, 'exclui endpoint caro ($0.25) e o de comments');
  assert.equal(ranked[0].provider, 'sft', 'endpoint grátis $0.00 vem primeiro');
  assert.equal(ranked[1].provider, 'apify');
});

test('Monid: adapta input ao schema retornado pelo /v1/inspect', () => {
  const inputVideos = Monid.buildAdaptedInput('videos', { query: 'aprender ingles', limit: 15, sortBy: 'most-liked' }, {
    properties: { keyword: { type: 'string' }, count: { type: 'number' }, sortBy: { type: 'string' } },
  });
  assert.deepEqual(inputVideos, { keyword: 'aprender ingles', count: 15, sortBy: 'most-liked' });

  const inputComments = Monid.buildAdaptedInput('comments', { videoUrl: 'https://www.tiktok.com/@prof/video/7412345678901234567', limit: 25 }, {
    properties: { aweme_id: { type: 'string' }, maxComments: { type: 'number' } },
  });
  assert.deepEqual(inputComments, { aweme_id: '7412345678901234567', maxComments: 25 });
});

test('Monid: runMonidEndpoint suporta execução síncrona (200) e assíncrona (202 + polling)', async () => {
  let calls = 0;
  const fakeFetch = async (url) => {
    calls++;
    if (url.endsWith('/v1/run')) {
      return { status: 202, ok: true, text: async () => JSON.stringify({ runId: 'run_123', status: 'READY' }) };
    }
    assert.ok(url.endsWith('/v1/runs/run_123'));
    return {
      status: 200, ok: true,
      text: async () => JSON.stringify({
        runId: 'run_123',
        status: 'COMPLETED',
        cost: { amount: { value: 0.00015 } },
        output: { items: [{ id: '7412345678901234567', desc: 'Aprender inglês rápido', stats: { playCount: 120000, diggCount: 9500, commentCount: 410 }, author: { uniqueId: 'teacher_ana', nickname: 'Ana' } }] },
      }),
    };
  };
  const run = await Monid.runMonidEndpoint('apify', '/tiktok/search', { query: 'ingles' }, {
    apiKey: 'monid_test_key',
    fetchImpl: fakeFetch,
    pollIntervalMs: 1,
    maxPollMs: 1000,
  });
  assert.equal(calls, 2);
  assert.equal(run.ok, true);
  assert.equal(run.costUsd, 0.00015);
  const videos = Monid.normalizeVideos(run.output);
  assert.equal(videos.length, 1);
  assert.equal(videos[0].authorHandle, 'teacher_ana');
  assert.equal(videos[0].isViral, true);
  assert.equal(videos[0].url, 'https://www.tiktok.com/@teacher_ana/video/7412345678901234567');
});

test('Leads nos comentários: classifica intenção quente/morno/comum e gera DM personalizada', () => {
  const comments = Monid.normalizeComments({
    comments: [
      { cid: '1', uniqueId: 'carlos_sp', nickname: 'Carlos Silva', text: 'Hahaha muito bom esse vídeo!' },
      { cid: '2', uniqueId: 'maria_dev', nickname: 'Maria Souza', text: 'Eu quero aprender inglês do zero, quanto custa o curso? Manda o link!' },
      { cid: '3', uniqueId: 'joao_ti', nickname: 'João Pedro', text: 'Sempre travo na hora de falar em entrevista de trabalho em inglês' },
      { cid: '4', uniqueId: 'bia_vlog', nickname: 'Bia', text: 'Ótima dica de pronúncia em inglês!' },
    ],
  }, 'https://www.tiktok.com/@canal/video/7412345678901234567');

  assert.equal(comments.length, 4);
  assert.equal(comments[0].handle, 'maria_dev');
  assert.equal(comments[0].intentLevel, 'quente');
  assert.ok(comments[0].intentScore >= 80);
  assert.match(comments[0].suggestedDm, /Oi Maria!/);

  const joao = comments.find(c => c.handle === 'joao_ti');
  assert.equal(joao.intentLevel, 'quente');
  assert.match(joao.suggestedDm, /trabalho\/entrevista/);

  const bia = comments.find(c => c.handle === 'bia_vlog');
  assert.equal(bia.intentLevel, 'morno');

  const carlos = comments.find(c => c.handle === 'carlos_sp');
  assert.equal(carlos.intentLevel, 'comum');
});

test('Influenciadores: agrega criadores de vídeos e classifica faixa Nano/Micro/Médio/Macro', () => {
  const list = Monid.normalizeInfluencers(null, {
    fromVideos: [
      { authorHandle: 'prof_lu', authorName: 'Prof Lu', authorFollowers: 42000, views: 80000, likes: 5000, url: 'https://www.tiktok.com/@prof_lu/video/1' },
      { authorHandle: 'prof_lu', authorName: 'Prof Lu', authorFollowers: 42000, views: 120000, likes: 7000, url: 'https://www.tiktok.com/@prof_lu/video/2' },
      { authorHandle: 'nano_eng', authorName: 'Nano Eng', authorFollowers: 6500, views: 15000, likes: 900, url: 'https://www.tiktok.com/@nano_eng/video/3' },
    ],
  });
  assert.equal(list.length, 2);
  assert.equal(list[0].handle, 'prof_lu');
  assert.equal(list[0].tier, 'Micro (15k–100k)');
  assert.equal(list[0].avgViews, 100000);
  assert.match(list[0].suggestedDm, /parceria/i);
  assert.equal(list[1].tier, 'Nano (1k–15k)');
});

test('Segurança e CSP: rotas exigem admin + CSRF, frontend sem innerHTML nem chave da Monid', () => {
  const apiSrc = fs.readFileSync(path.join(ROOT, 'api/index.js'), 'utf8');
  const bloco = apiSrc.slice(apiSrc.indexOf('TikTok Radar (Monid API'), apiSrc.indexOf('fim do TikTok Radar'));
  assert.ok(bloco.includes("url === '/api/admin/tiktok/status'"));
  assert.ok(bloco.includes("url.startsWith('/api/admin/tiktok/')"));
  assert.ok(bloco.indexOf('assertCsrf(req)') > 0 && bloco.indexOf('assertCsrf(req)') < bloco.lastIndexOf('isAdminReq(req, res)'));

  const html = fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8');
  assert.ok(html.indexOf('src="assets/js/pages/admin-tiktok.js') > 0 && html.indexOf('src="assets/js/pages/admin-tiktok.js') < html.indexOf('src="assets/js/pages/admin-v2.js'), 'admin-tiktok.js carrega antes de admin-v2.js');
  assert.ok(html.includes('id="secao-tiktok"'));

  const frontJs = fs.readFileSync(path.join(ROOT, 'assets/js/pages/admin-tiktok.js'), 'utf8');
  assert.doesNotMatch(frontJs, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|monid_live_|api\.monid\.ai/i, 'sem HTML cru nem chamada direta à Monid pelo navegador');
});
