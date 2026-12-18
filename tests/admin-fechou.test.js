// "Fechou!" no admin (05/dez/2026): o lead vira aluno com plano, receita e acesso.
// Cobre a limpeza do fechamento, a data da próxima cobrança, a planilha (CSV),
// a rota (admin + CSRF, recusa fechar duas vezes, avisos sem desfazer), a
// cortesia usando a mesma função de dar plano e a tela (Ganho abre o
// formulário, Vendas do mês no Dinheiro, sem innerHTML).
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const ler = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const API = ler('api/index.js');
const VENDAS = ler('assets/js/pages/admin-vendas.js');
const V2 = ler('assets/js/pages/admin-v2.js');
const HTML = ler('admin.html');

function helpers() {
  const trecho = (de, ate) => {
    const i = API.indexOf(de);
    assert.ok(i > 0, `não achei ${de}`);
    return API.slice(i, API.indexOf(ate, i) + ate.length);
  };
  const san = trecho('function sanitizeStoredJson', '\n}\n');
  const texto = trecho('const planoTexto', ';\n');
  const ini = API.indexOf('const CRM_ETAPAS');
  const fim = API.indexOf('\n}\n', API.indexOf('function crmCsv')) + 3;
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(san + texto + API.slice(ini, fim) + '\n;globalThis.r = { crmFechamentoLimpo, crmProximoPagamento, crmCsv };', ctx);
  return ctx.r;
}
const json = v => JSON.parse(JSON.stringify(v));

function rota(nome) {
  const i = API.indexOf(`if (rota === '${nome}') {`);
  assert.ok(i > 0, `rota ${nome}`);
  return API.slice(i, API.indexOf('\n        }\n\n', i));
}

test('fechamento: limpa plano, valor, dia e e-mail; acesso exige e-mail', () => {
  const { crmFechamentoLimpo } = helpers();
  const f = json(crmFechamentoLimpo({ plano: 'Individual · 2 aulas por semana', valor: '400', dia_pagamento: 10, acesso: 'super', email: ' Ana@Mail.com ', primeira_aula: '2026-12-08T19:00:00-03:00' }, '2026-12-05'));
  assert.equal(f.valor, 400);
  assert.equal(f.diaPagamento, 10);
  assert.equal(f.email, 'ana@mail.com');
  assert.equal(f.primeiraAula, '2026-12-08T22:00:00.000Z');
  assert.equal(f.lancarReceita, true);
  assert.equal(f.proximoPagamento, '2027-01-10');
  assert.deepEqual(json(crmFechamentoLimpo({ plano: 'X', valor: 400, acesso: 'super', email: 'sem-arroba' }, '2026-12-05')), { erro: 'email_invalido' });
  assert.deepEqual(json(crmFechamentoLimpo({ plano: '', valor: 400 }, '2026-12-05')), { erro: 'plano_vazio' });
  assert.deepEqual(json(crmFechamentoLimpo({ plano: 'X', valor: 0 }, '2026-12-05')), { erro: 'valor_invalido' });
  assert.deepEqual(json(crmFechamentoLimpo({ plano: 'X', valor: 400, primeira_aula: 'amanhã' }, '2026-12-05')), { erro: 'data_invalida' });
  const g = json(crmFechamentoLimpo({ plano: 'X', valor: 999999, dia_pagamento: 31, acesso: 'admin', lancar_receita: false, email: 'lixo' }, '2026-06-20'));
  assert.equal(g.valor, 100000, 'teto do valor');
  assert.equal(g.diaPagamento, 5, 'dia fora de 1–28 volta para 5');
  assert.equal(g.acesso, 'nenhum', 'acesso fora da lista vira nenhum');
  assert.equal(g.email, '', 'e-mail inválido sem acesso é descartado');
  assert.equal(g.lancarReceita, false);
});

test('próxima cobrança: o dia combinado do mês seguinte, virando o ano', () => {
  const { crmProximoPagamento } = helpers();
  assert.equal(crmProximoPagamento('2026-12-05', 5), '2027-01-05');
  assert.equal(crmProximoPagamento('2027-01-31', 28), '2027-02-28');
  assert.equal(crmProximoPagamento('2027-03-01', 5), '2027-04-05');
});

test('planilha: BOM, ; e aspas, sem virar fórmula no Excel', () => {
  const { crmCsv } = helpers();
  const csv = crmCsv([{ nome: 'Ana "Lia"', whatsapp: '+55 67 99999-0000', valor: 400.5, objetivo: '=HYPERLINK("x")', criado_em: '2026-12-05T13:00:00Z', etapa: 'ganho' }]);
  assert.ok(csv.startsWith('﻿"Nome";"Tipo"'));
  const linha = csv.split('\r\n')[1];
  assert.match(linha, /^"Ana ""Lia"""/);
  assert.match(linha, /"'\+55 67 99999-0000"/);
  assert.match(linha, /"400,5"/);
  assert.match(linha, /"'=HYPERLINK\(""x""\)"/);
  assert.match(linha, /"2026-12-05"/);
});

test('rota fechou: admin + CSRF, recusa fechar duas vezes, receita, cobrança e acesso', () => {
  const r = rota('fechou');
  const i = API.indexOf("if (req.method === 'POST' && url.startsWith('/api/admin/crm/')) {");
  assert.ok(i > 0 && API.indexOf("if (rota === 'fechou')") > i, 'mora no bloco que já pede CSRF e admin');
  assert.match(API.slice(i, i + 300), /assertCsrf\(req\);\n\s+if \(!\(await isAdminReq\(req, res\)\)\)/);
  assert.match(r, /crmFechamentoLimpo\(body, hoje\)/);
  assert.match(r, /status\(409\)\.json\(\{ error: 'ja_fechado' \}\)/);
  assert.match(r, /etapa: 'ganho'/);
  assert.match(r, /apagarPendentes\(id, false\)/);
  assert.match(r, /Cobrar mensalidade/);
  assert.match(r, /lancarReceitaDoMes\(hoje\.slice\(0, 7\)/);
  assert.match(r, /concederPlano\(req, f\.email, f\.acesso\)/);
  assert.match(r, /avisos\.push\('receita'\)/);
  assert.ok(r.indexOf("status(409)") < r.indexOf("etapa: 'ganho'"), 'confere antes de gravar');
});

test('cortesia e Fechou! usam a mesma função de dar plano', () => {
  const i = API.indexOf("url === '/api/admin/grant-plan'");
  const g = API.slice(i, API.indexOf('\n    }\n', i));
  assert.match(g, /assertCsrf\(req\)/);
  assert.match(g, /await concederPlano\(req, norm, plan, expiresAt\)/);
  assert.equal((API.match(/\/auth\/v1\/admin\/generate_link/g) || []).length >= 1, true);
  assert.match(API, /async function concederPlano\(req, norm, plan, expiresAt\) \{\n\s+const newPlan = plan === 'super' \? 'super' : 'pro';/);
});

test('planilha: GET só para admin, com auditoria', () => {
  const i = API.indexOf("url === '/api/admin/crm/csv'");
  const c = API.slice(i, API.indexOf('\n    }\n', i));
  assert.match(c, /isAdminReq/);
  assert.match(c, /writeSecurityAudit\(req, 'admin\.crm\.exportar'/);
  assert.match(c, /text\/csv; charset=utf-8/);
  assert.match(c, /no-store/);
});

test('tela: Ganho abre o Fechou!, Vendas do mês no Dinheiro, sem innerHTML', () => {
  assert.match(VENDAS, /if \(etapa === 'ganho'\) \{\n\s+ficha\.fechando = c\.id;/);
  assert.match(VENDAS, /postar\('\/api\/admin\/crm\/fechou', corpo\)/);
  assert.match(VENDAS, /\['ind2', 'Individual · 2 aulas por semana', 400\]/);
  assert.match(VENDAS, /\['grupo2', 'Grupo de 4 · 2 aulas por semana \(por pessoa\)', 220\]/);
  assert.match(VENDAS, /blocoDinheiro,/);
  assert.match(VENDAS, /href: '\/api\/admin\/crm\/csv', download: ''/);
  assert.match(V2, /VENDAS\.blocoDinheiro\(\)\.catch\(\(\) => null\)/);
  assert.match(V2, /cartaoMeta, editar, vendasMes,/);
  assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(VENDAS));
  assert.match(HTML, /admin-vendas\.js\?v=vendas3-grupos/);
  // A etiqueta muda a cada mudança no admin-v2.js; o teste só exige que exista uma.
  assert.match(HTML, /admin-v2\.js\?v=[a-z0-9-]+"/);
  assert.ok(HTML.indexOf('<script src="assets/js/pages/admin-vendas.js') < HTML.indexOf('<script src="assets/js/pages/admin-v2.js'));
});
