// Formulário de aula particular da landing (05/dez/2026) → POST /api/lead → CRM.
// Cobre a limpeza do pedido (isca, nome, WhatsApp, empresa), a rota pública
// (Origin obrigatório, limite próprio, resposta 503 quando o banco falha, sem
// sessão nem CSRF) e a página (sem script inline novo, sem innerHTML, plano B
// pelo WhatsApp).
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const ler = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const API = ler('api/index.js');
const LANDING = ler('landing.html');
const JS = ler('assets/js/pages/landing-lead.js');
const CSS = ler('assets/css/landing.css');

function leadDoSite() {
  const trecho = (de, ate) => {
    const i = API.indexOf(de);
    assert.ok(i > 0, `não achei ${de}`);
    return API.slice(i, API.indexOf(ate, i) + ate.length);
  };
  const san = trecho('function sanitizeStoredJson', '\n}\n');
  const texto = trecho('const planoTexto', ';\n');
  const ini = API.indexOf('const CRM_ETAPAS');
  const fim = API.indexOf('\n}\n', API.indexOf('function leadDoSite')) + 3;
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(san + texto + API.slice(ini, fim) + '\n;globalThis.f = leadDoSite;', ctx);
  return v => JSON.parse(JSON.stringify(ctx.f(v)));
}

function rotaDoLead() {
  const i = API.indexOf("req.method === 'POST' && url === '/api/lead'");
  assert.ok(i > 0, 'rota /api/lead existe');
  return API.slice(i, API.indexOf('\n    }\n\n', i));
}

test('pedido: vira lead novo de origem site, com WhatsApp só em dígitos', () => {
  const f = leadDoSite();
  const r = f({ nome: ' Ana Lima ', whatsapp: '(67) 99999-0000', tipo: 'aluno', objetivo: 'Viajar para Orlando', etapa: 'ganho', origem: 'manual' });
  assert.equal(r.contato.nome, 'Ana Lima');
  assert.equal(r.contato.whatsapp, '67999990000');
  assert.equal(r.contato.origem, 'site', 'a origem não vem do corpo');
  assert.equal(r.contato.etapa, 'novo', 'a etapa não vem do corpo');
  assert.equal(r.contato.valor, 400);
  assert.equal(r.contato.empresa, '');
  assert.match(r.texto, /para mim/);
  assert.match(r.texto, /Orlando/);
});

test('pedido: empresa leva o nome da empresa e valor em aberto', () => {
  const r = leadDoSite()({ nome: 'Rui', whatsapp: '5567999990000', tipo: 'empresa', empresa: 'Agro Forte' });
  assert.equal(r.contato.tipo, 'empresa');
  assert.equal(r.contato.empresa, 'Agro Forte');
  assert.equal(r.contato.valor, 0);
  assert.match(r.texto, /Agro Forte/);
});

test('pedido: isca preenchida é robô; nome e WhatsApp são obrigatórios', () => {
  const f = leadDoSite();
  assert.deepEqual(f({ nome: 'Bot', whatsapp: '67999990000', website: 'http://spam' }), { robo: true });
  assert.deepEqual(f({ nome: 'A', whatsapp: '67999990000' }), { erro: 'nome_vazio' });
  assert.deepEqual(f({ nome: 'Ana', whatsapp: '9999-0000' }), { erro: 'whatsapp_invalido' });
  assert.deepEqual(f({ nome: 'Ana', whatsapp: '1'.repeat(14) }), { erro: 'whatsapp_invalido' });
});

test('pedido: campos longos e marcação são cortados', () => {
  const r = leadDoSite()({ nome: '<b>' + 'x'.repeat(500), whatsapp: '67999990000', objetivo: 'y'.repeat(5000), tipo: 'hacker' });
  assert.ok(r.contato.nome.length <= 100);
  assert.ok(!/[<>]/.test(r.contato.nome));
  assert.ok(r.contato.objetivo.length <= 300);
  assert.equal(r.contato.tipo, 'aluno');
});

test('rota: Origin obrigatório, limite próprio, sem sessão; 503 quando o banco falha', () => {
  const rota = rotaDoLead();
  assert.match(rota, /if \(!req\.headers\.origin\) throw new HttpError\(403/);
  assert.match(rota, /assertOrigin\(req\)/);
  assert.match(rota, /checkRateLimit\(req, 'lead', null\)/);
  assert.match(API, /\n\s+lead:\s+\{ free:\s+5, pro:\s+5, super:\s+5 \}/, 'balde lead com 5 por dia');
  assert.match(rota, /status\(503\)/);
  assert.match(rota, /tipo: 'formulario'/);
  assert.match(rota, /direcao: 'entrada'/);
  assert.match(rota, /Responder lead do site/);
  assert.match(rota, /etapa=not\.in\.\(ganho,perdido\)/, 'só junta com lead ainda aberto');
  assert.ok(!/isAdminReq|requireAppUser|assertCsrf/.test(rota), 'rota pública, sem sessão');
  // O robô é respondido antes do limite, para não gastar a cota de quem divide o IP.
  assert.ok(rota.indexOf('pedido.robo') < rota.indexOf("checkRateLimit"));
});

test('página: formulário no lugar do antigo bloco, script externo e plano B no WhatsApp', () => {
  assert.ok(!LANDING.includes('landing-private'), 'bloco antigo saiu');
  assert.match(LANDING, /<form class="lead-form" id="lead-form" novalidate>/);
  for (const nome of ['nome', 'whatsapp', 'tipo', 'empresa', 'objetivo', 'website']) {
    assert.match(LANDING, new RegExp(`name="${nome}"`), `campo ${nome}`);
  }
  assert.match(LANDING, /<script src="assets\/js\/pages\/landing-lead\.js\?v=\w+" defer><\/script>/);
  assert.match(LANDING, /id="lead-whats" href="https:\/\/wa\.me\/5567998667499/);
  assert.equal((LANDING.match(/<script>/g) || []).length, 2, 'nenhum script inline novo');
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(JS));
  assert.match(JS, /fetch\('\/api\/lead'/);
  assert.match(JS, /whats\.href = mensagemWhats\(d\)/, 'falhou → o link leva os dados');
  assert.ok(!/window\.open/.test(JS), 'nada de pop-up depois do await');
  assert.match(CSS, /\.lead-isca \{ position: absolute; left: -10000px/);
});
