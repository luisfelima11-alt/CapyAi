// Super Semestral + live da turma (21/dez/2026).
// Cobre: o webhook da Kiwify liberando 190 dias no semestral (sem cair nos 35 do
// mensal), o link do Meet só para quem é Super, as rotas do admin atrás do CSRF
// e do admin, e a landing/conta com os preços novos.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const ler = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const API = ler('api/index.js');

function funcao(nome) {
  const ini = API.indexOf('function ' + nome + '(');
  assert.ok(ini >= 0, nome + ' não encontrada');
  return API.slice(ini, API.indexOf('\n}\n', ini) + 3);
}

function assinatura() {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(funcao('isAnnualSubscription') + funcao('isSemestralSubscription') + funcao('diasDaAssinatura') +
    funcao('linkDeLiveValido') + '\n;globalThis.r = { diasDaAssinatura, linkDeLiveValido };', ctx);
  return ctx.r;
}

test('webhook: semestral libera 190 dias, anual 400, mensal 35', () => {
  const { diasDaAssinatura: dias } = assinatura();
  assert.equal(dias({ Subscription: { plan: { name: 'Super Semestral' } } }), 190);
  assert.equal(dias({ Subscription: { charge_frequency: 'semiannual' } }), 190);
  assert.equal(dias({ Product: { product_name: 'Capy English Super - 6 meses' } }), 190);
  assert.equal(dias({ Subscription: { plan: { name: 'Super Anual' } } }), 400);
  assert.equal(dias({ Subscription: { plan: { name: 'Super Mensal' } } }), 35);
  assert.equal(dias({}), 35);
  assert.match(API, /expiresAt = new Date\(Date\.now\(\) \+ diasDaAssinatura\(payload\) \* 24/);
});

test('live: só aceita link de reunião do Google Meet', () => {
  const { linkDeLiveValido: ok } = assinatura();
  assert.equal(ok('https://meet.google.com/abc-defg-hij'), true);
  for (const ruim of ['http://meet.google.com/abc-defg-hij', 'https://meet.google.com.evil.com/abc-defg-hij',
    'https://zoom.us/j/123', 'javascript:alert(1)', 'https://meet.google.com/abc-defg-hij?x=1', '', null]) {
    assert.equal(ok(ruim), false, String(ruim));
  }
});

test('live: GET /api/live exige login e só entrega o link ao Super', () => {
  const ini = API.indexOf("url === '/api/live'");
  const rota = API.slice(ini, API.indexOf('\n    }\n', ini));
  assert.match(rota, /requireAppUser\(req, res\)/);
  assert.match(rota, /getUserPlan\(identity\.appUserId\)/);
  const bloqueio = rota.indexOf("plano !== 'super'");
  assert.ok(bloqueio > 0 && bloqueio < rota.indexOf('lerLive()'), 'o plano é conferido antes de ler o link');
  assert.match(rota, /bloqueado: true/);
});

test('live: rotas do admin com CSRF antes do admin, e o link validado no servidor', () => {
  const get = API.slice(API.indexOf("req.method === 'GET' && url === '/api/admin/live'"));
  assert.match(get.slice(0, 300), /isAdminReq/);
  const post = API.slice(API.indexOf("req.method === 'POST' && url === '/api/admin/live'"));
  const corpo = post.slice(0, post.indexOf('\n    }\n'));
  assert.ok(corpo.indexOf('assertCsrf(req)') < corpo.indexOf('isAdminReq'), 'CSRF antes do admin');
  assert.match(corpo, /linkDeLiveValido\(link\)/);
  assert.match(corpo, /writeSecurityAudit\(req, 'admin\.live\.update'/);
  assert.match(API, /const LIVE_ID = '__admin_live'/);
});

test('landing: Super a R$127, cartão do Semestral R$597 e a live no Super', () => {
  const h = ler('landing.html');
  assert.match(h, /super-price-monthly">R\$127</);
  assert.match(h, /id="super-semestral"/);
  assert.match(h, /semestral__valor">R\$597</);
  assert.match(h, /Live em turma todo sábado às 17h/);
  assert.ok(!/R\$97\b/.test(h), 'nenhum R$97 sobrando');
  assert.ok(!/yara\.png/.test(h), 'a foto yara.png saiu da landing (pedido do Luis, 21/dez)');
  assert.match(h, /landing\.css\?v=vidro1/);
  // 6 × 127 = 762; 762 − 597 = 165; 12 × 127 = 1524; 1524 − 997 = 527
  assert.match(h, /Economia de R\$165/);
  assert.match(h, /Economia de R\$527/);
});

test('conta e widget: preço novo e cartão da live montado com textContent', () => {
  const js = ler('assets/js/pages/account-1.js');
  assert.match(js, /fetch\('\/api\/live'/);
  const live = js.slice(js.indexOf('function montarLive'), js.indexOf('(function carregarLive'));
  assert.ok(!/innerHTML/.test(live), 'sem innerHTML no cartão da live');
  assert.match(live, /a\.rel = 'noopener noreferrer'/);
  for (const f of ['assets/js/pages/account-1.js', 'yara-widget.js', 'classes_fr.html']) {
    assert.ok(!/R\$97\//.test(ler(f)), f + ' ainda com R$97');
  }
  assert.match(ler('account.html'), /account-1\.js\?v=curso46/);
  const adm = ler('assets/js/pages/admin-v2.js');
  const cartao = adm.slice(adm.indexOf('function cartaoLive'), adm.indexOf('// ══ CONTEÚDO'));
  assert.ok(!/innerHTML/.test(cartao));
  assert.match(cartao, /postar\('\/api\/admin\/live'/);
});
