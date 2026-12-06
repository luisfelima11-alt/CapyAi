// Vendas no admin (03/dez/2026): leads, funil e agenda.
// Cobre o servidor (rotas atrás do admin e do CSRF, regras de negócio dos
// follow-ups e da perda, importação do CRM antigo, limpeza do que é gravado), a
// migração (RLS, nada para anon/authenticated) e a página (script antes do
// admin-v2.js, sem innerHTML, telas registradas).
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const ler = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');   // checkout do Windows vem com CRLF
const API = ler('api/index.js');

// Tira do api/index.js as funções das vendas e roda num vm.
function blocoDasVendas() {
  const trecho = (de, ate) => {
    const i = API.indexOf(de);
    assert.ok(i > 0, `não achei ${de}`);
    return API.slice(i, API.indexOf(ate, i) + ate.length);
  };
  const san = trecho('function sanitizeStoredJson', '\n}\n');
  const texto = trecho('const planoTexto', ';\n');
  const ini = API.indexOf('const CRM_ETAPAS');
  const fim = API.indexOf('\n}\n', API.indexOf('function crmDoLegado')) + 3;
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(san + texto + API.slice(ini, fim) +
    '\n;globalThis.r = { CRM_ETAPAS, CRM_FOLLOWUPS, crmContatoLimpo, crmFollowups, crmDoLegado, crmSomaDias };', ctx);
  return ctx.r;
}
const json = v => JSON.parse(JSON.stringify(v));   // objeto de outro realm (vm)

test('lead: o que vai para o banco é limpo e limitado', () => {
  const { crmContatoLimpo } = blocoDasVendas();
  const c = crmContatoLimpo({ nome: '<b>Ana</b>', tipo: 'hacker', origem: 'tiktok', valor: '999999', whatsapp: '(67) 99999-0000<script>', notas: 'x'.repeat(5000), etapa: 'ganho' });
  assert.equal(c.nome, 'bAna/b');
  assert.equal(c.tipo, 'aluno', 'tipo fora da lista vira aluno');
  assert.equal(c.origem, 'manual', 'origem fora da lista vira manual');
  assert.equal(c.valor, 100000, 'valor com teto');
  assert.equal(c.whatsapp, '(67) 99999-0000', 'só número, espaço e sinais no WhatsApp');
  assert.ok(c.notas.length <= 2000);
  assert.ok(!('etapa' in c), 'a etapa só muda pela rota própria');
  assert.equal(crmContatoLimpo({ nome: 'Bia', valor: -5 }).valor, 0);
  assert.equal(crmContatoLimpo({ nome: 'Empresa X', tipo: 'empresa' }).tipo, 'empresa');
});

test('follow-ups: D+2, D+5 e D+10 a partir de hoje, um por data', () => {
  const { crmFollowups, crmSomaDias } = blocoDasVendas();
  const f = json(crmFollowups('11111111-1111-4111-8111-111111111111', 'Carla Souza', '2026-12-29'));
  assert.deepEqual(f.map(t => t.vence), ['2026-12-31', '2027-01-03', '2027-01-08'], 'vira o ano sem erro');
  assert.ok(f.every(t => t.origem === 'followup' && t.contato_id.startsWith('1111') && /Carla Souza/.test(t.titulo)));
  assert.equal(crmSomaDias('2026-02-27', 2), '2026-03-01');
});

test('CRM antigo: o status vira a etapa nova e o id antigo impede duplicar', () => {
  const { crmDoLegado } = blocoDasVendas();
  const map = s => crmDoLegado({ id: 'lead_abc', name: 'Rui', status: s }).etapa;
  assert.equal(map('lead'), 'novo');
  assert.equal(map('conversando'), 'conversa');
  assert.equal(map('aluno'), 'ganho');
  assert.equal(map('pausado'), 'perdido');
  assert.equal(map('qualquer'), 'novo');
  const p = crmDoLegado({ id: 'lead_x1', name: 'Pedro', status: 'pausado', contact: 'pedro@ex.com', source: 'Indicação da Ana', notes: 'gosta de futebol', nextAction: 'ligar', nextActionDate: '2026-09-10' });
  assert.equal(p.legado_id, 'lead_x1');
  assert.equal(p.email, 'pedro@ex.com');
  assert.equal(p.whatsapp, '');
  assert.equal(p.origem, 'indicacao');
  assert.match(p.motivo_perda, /CRM antigo/, 'perdido precisa de motivo também no importado');
  assert.match(p.notas, /gosta de futebol/);
  assert.match(p.notas, /ligar em 2026-09-10/);
  assert.equal(crmDoLegado({ id: '../evil', name: 'X' }).legado_id, null, 'id fora do formato não entra');
});

test('rotas das vendas: leitura e escrita só para admin; escrita pede CSRF', () => {
  const get = API.slice(API.indexOf("url === '/api/admin/crm')"), API.indexOf("url.startsWith('/api/admin/crm/')"));
  assert.equal((get.match(/isAdminReq\(req, res\)/g) || []).length, 3, 'as três leituras (lista, planilha e ficha) pedem admin');
  assert.match(get, /PLANO_UUID\.test\(id\)/, 'id da ficha validado');
  const post = API.slice(API.indexOf("req.method === 'POST' && url.startsWith('/api/admin/crm/')"), API.indexOf('// POST /api/admin/notas'));
  assert.ok(post.indexOf('assertCsrf(req)') > 0 && post.indexOf('assertCsrf(req)') < post.indexOf('isAdminReq'), 'CSRF antes de tudo');
  for (const rota of ["'contato'", "'etapa'", "'atividade'", "'reuniao'", "'tarefa'", "'importar'", "'contato/apagar'", "'reuniao/apagar'", "'tarefa/apagar'"]) assert.ok(post.includes(rota), rota);
  assert.match(post, /idDe = v =>[^\n]*PLANO_UUID\.test/, 'todo id passa pelo UUID antes de ir para a URL do banco');
  assert.doesNotMatch(post, /id=eq\.\$\{body\./, 'nenhum id cru do corpo na URL');
  assert.match(post, /writeSecurityAudit\(req, `admin\.crm\.\$\{tabela\}\.delete`/, 'apagar fica registrado');
});

test('regras do funil no servidor: perda pede motivo, resposta cancela follow-up, fechar limpa tarefas', () => {
  const post = API.slice(API.indexOf("req.method === 'POST' && url.startsWith('/api/admin/crm/')"), API.indexOf('// POST /api/admin/notas'));
  const etapa = post.slice(post.indexOf("rota === 'etapa'"), post.indexOf("rota === 'atividade'"));
  assert.match(etapa, /etapa === 'perdido' && !motivo[^\n]*motivo_obrigatorio/);
  assert.match(etapa, /if \(fechado\) await apagarPendentes\(id, false\)/);
  assert.match(etapa, /etapa === 'conversa'[\s\S]*crmFollowups\(id/);
  assert.match(etapa, /registrar\(id, 'etapa'/, 'mudar de etapa vira linha do tempo');
  const atividade = post.slice(post.indexOf("rota === 'atividade'"), post.indexOf("rota === 'reuniao'"));
  assert.match(atividade, /direcao === 'entrada'\) await apagarPendentes\(id, true\)/);
  const reuniao = post.slice(post.indexOf("rota === 'reuniao'"), post.indexOf("rota === 'tarefa'"));
  assert.match(reuniao, /etapa: 'marcado'/, 'marcar reunião passa o lead para "marcado"');
  const importar = post.slice(post.indexOf("rota === 'importar'"), post.indexOf("rota === 'contato/apagar'"));
  assert.match(importar, /on_conflict=legado_id/);
  assert.match(importar, /ignore-duplicates/, 'importar de novo não duplica');
});

test('migração das vendas: RLS ligada e nada liberado para anon ou authenticated', () => {
  const sql = ler('supabase/migrations/202612030001_crm_vendas.sql');
  for (const t of ['crm_contatos', 'crm_atividades', 'crm_reunioes', 'crm_tarefas']) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${t}`));
    assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`));
    assert.match(sql, new RegExp(`revoke all on public\\.${t} from anon, authenticated`));
  }
  assert.doesNotMatch(sql, /create policy|grant (select|insert|update|delete)/i);
  assert.match(sql, /etapa in \('novo', 'conversa', 'marcado', 'proposta', 'ganho', 'perdido'\)/);
  assert.match(sql, /legado_id\s+text unique/);
  assert.match(sql, /on delete cascade/);
});

test('admin.html: o script das vendas carrega antes do admin-v2.js, seções e barra de baixo', () => {
  const html = ler('admin.html');
  const vendas = html.indexOf('<script src="assets/js/pages/admin-vendas.js');
  assert.ok(vendas > 0 && vendas < html.indexOf('<script src="assets/js/pages/admin-v2.js'));
  for (const s of ['leads', 'lead', 'funil', 'agenda']) assert.ok(html.includes(`data-secao="${s}"`), s);
  const nav = html.slice(html.indexOf('<nav class="nav"'));
  assert.deepEqual((nav.match(/data-nav="([^"]+)"/g) || []).map(s => s.slice(10, -1)), ['plano', 'hoje', 'leads', 'funil', 'agenda']);
  // O que saiu da barra de baixo continua no menu do celular.
  for (const h of ['#plano-calendario', '#alunos', '#dinheiro']) assert.ok(html.includes(`class="so-celular" href="${h}"`), h);
});

test('admin-vendas.js: sem innerHTML nem eval, e registra as telas no admin', () => {
  const js = ler('assets/js/pages/admin-vendas.js');
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|\beval\s*\(|new Function/);
  const ctx = { window: {}, document: { getElementById: () => null } };
  vm.createContext(ctx);
  vm.runInContext(js, ctx);
  assert.equal(typeof ctx.window.CapyAdminVendas, 'function');
  const nada = () => {};
  const v = ctx.window.CapyAdminVendas({ el: nada, icone: nada, api: nada, postar: nada, toast: nada, montar: nada, carregando: nada, mostrarErro: nada,
    aindaEm: () => false, bloco: nada, carregar: nada, esquecer: nada, copiar: nada, linkWhatsApp: nada, hojeISO: () => '2026-12-03', numero: String, FUSO: 'America/Sao_Paulo',
    reais: String, dataCurta: String, quandoFoi: String, iniciais: String, primeiroNome: String, semAcento: String });
  assert.deepEqual(Object.keys(v.telas).sort(), ['agenda', 'funil', 'lead', 'leads']);
  assert.deepEqual(Object.keys(v.titulos).sort(), Object.keys(v.telas).sort());
  assert.equal(typeof v.blocoHoje, 'function');
  const v2 = ler('assets/js/pages/admin-v2.js');
  assert.match(v2, /window\.CapyAdminVendas\(/);
  assert.match(v2, /VENDAS\.blocoHoje/, 'a tela Hoje mostra as vendas do dia');
});
