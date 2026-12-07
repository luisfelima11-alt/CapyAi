// Seção Plano do admin (02/dez/2026): o plano de vendas do Luis.
// Cobre o servidor (rotas atrás do admin e do CSRF, rascunho padrão, limpeza do
// que é gravado), a migração (RLS, nada para anon/authenticated) e a página
// (script carregado antes do admin-v2.js, sem innerHTML, telas registradas).
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const ler = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const API = ler('api/index.js').replace(/\r\n/g, '\n');   // checkout do Windows vem com CRLF

// Tira do api/index.js o bloco do plano (constantes e funções) e roda num vm.
function blocoDoPlano() {
  const ini = API.indexOf('const GRUPOS_FACEBOOK');
  assert.ok(ini > 0, 'bloco do plano não encontrado');
  const fimBloco = API.indexOf('\n}\n', API.indexOf('function planoLimparBlocos')) + 3;
  const san = API.slice(API.indexOf('function sanitizeStoredJson'), API.indexOf('\n}\n', API.indexOf('function sanitizeStoredJson')) + 3);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(san + API.slice(ini, fimBloco) +
    '\n;globalThis.r = { PLANO_PAGINAS_PADRAO, PLANO_SLUGS, planoCalendarioPadrao, planoLimparBlocos };', ctx);
  return ctx.r;
}

test('rascunho do plano: as páginas combinadas com o Luis', () => {
  const { PLANO_PAGINAS_PADRAO: P, PLANO_SLUGS } = blocoDoPlano();
  assert.deepEqual([...PLANO_SLUGS].sort(), ['anuncio', 'branding', 'contratos', 'grupos', 'indicacao', 'organico', 'pedagogico', 'precos', 'scripts']);
  const pos = P.branding.blocos.find(b => b.titulo === 'Posicionamento');
  assert.match(pos.texto, /feito do zero para a sua vida/);
  const precos = JSON.stringify(P.precos.blocos);
  for (const v of ['R$ 280', 'R$ 400', 'R$ 600', 'Dupla: R$ 300', 'Trio: R$ 250', '4 pessoas: R$ 220']) assert.ok(precos.includes(v), v);
  assert.ok(!/por aula/.test(precos), 'sem valor por aula nos preços (pedido do Luis)');
  assert.match(JSON.stringify(P.indicacao.blocos), /R\$ 50 de desconto na mensalidade seguinte/);
  const contratos = JSON.stringify(P.contratos.blocos);
  for (const v of ['1º mês sem fidelidade', 'ciclos de 6 meses', 'multa de 1 mensalidade', 'dia 5', '2% + juros de 1%']) assert.ok(contratos.includes(v), v);
});

test('calendário padrão: dezembro e janeiro, 10 pedidos de indicação, 3 vídeos por semana no pessoal', () => {
  const { planoCalendarioPadrao } = blocoDoPlano();
  const c = planoCalendarioPadrao(2026);
  assert.equal(c[0].data, '2026-12-02');
  assert.equal(c[c.length - 1].data, '2027-01-31');
  assert.ok(c.every(i => ['pessoal', 'capy', 'vendas'].includes(i.perfil) && i.acao && /^padrao-\d+$/.test(i.id) && i.feito === false));
  assert.equal(c.filter(i => /Pedir indicação/.test(i.acao)).length, 10, 'um amigo por dia útil, de 8 a 21/dez');
  const semana = c.filter(i => i.data >= '2026-12-07' && i.data <= '2026-12-13');
  assert.equal(semana.filter(i => i.perfil === 'pessoal').length, 3);
  assert.equal(semana.filter(i => i.canal === 'Post').length, 4);
  assert.equal(semana.filter(i => i.canal === 'Story').length, 7);
});

test('o que vai para o banco é limpo: sem tags, com limite de tamanho e de quantidade', () => {
  const { planoLimparBlocos } = blocoDoPlano();
  const limpo = planoLimparBlocos([{ titulo: '<b>Oi</b>', texto: 'x'.repeat(5000), itens: ['<script>a</script>', '', 'ok'], extra: 1 }, {}, null]);
  assert.equal(limpo.length, 1, 'seção vazia sai');
  assert.equal(limpo[0].titulo, 'bOi/b');
  assert.ok(limpo[0].texto.length <= 2000);
  assert.deepEqual(JSON.parse(JSON.stringify(limpo[0].itens)), ['scripta/script', 'ok']);   // objeto de outro realm (vm)
  assert.ok(!('extra' in limpo[0]));
  assert.equal(planoLimparBlocos(Array.from({ length: 50 }, () => ({ titulo: 't' }))).length, 30);
  assert.equal(planoLimparBlocos('nada').length, 0);
});

test('rotas do plano: leitura e escrita só para admin; escrita pede CSRF', () => {
  const get = API.slice(API.indexOf("url === '/api/admin/plano')"), API.indexOf("url.startsWith('/api/admin/plano/')"));
  assert.match(get, /isAdminReq\(req, res\)/);
  const post = API.slice(API.indexOf("req.method === 'POST' && url.startsWith('/api/admin/plano/')"), API.indexOf('// POST /api/admin/notas'));
  assert.match(post, /req\.method === 'POST'/);
  assert.ok(post.indexOf('assertCsrf(req)') > 0 && post.indexOf('assertCsrf(req)') < post.indexOf('isAdminReq'), 'CSRF antes de tudo');
  for (const rota of ["'pagina'", "'semear'", "'calendario'", "'indicacao'", "'calendario/apagar'"]) assert.ok(post.includes(rota), rota);
  assert.match(post, /PLANO_UUID\.test/, 'id validado antes de ir para a URL do banco');
  assert.match(post, /writeSecurityAudit/, 'apagar fica registrado');
});

test('migração do plano: RLS ligada e nada liberado para anon ou authenticated', () => {
  const sql = ler('supabase/migrations/202612020001_plano_de_vendas.sql');
  for (const t of ['plano_paginas', 'plano_calendario', 'plano_indicacoes']) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${t}`));
    assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`));
    assert.match(sql, new RegExp(`revoke all on public\\.${t} from anon, authenticated`));
  }
  assert.doesNotMatch(sql, /create policy|grant (select|insert|update|delete)/i);
});

test('admin.html: o script do plano carrega antes do admin-v2.js e as seções existem', () => {
  const html = ler('admin.html');
  const plano = html.indexOf('<script src="assets/js/pages/admin-plano.js');
  assert.ok(plano > 0 && plano < html.indexOf('<script src="assets/js/pages/admin-v2.js'));
  for (const s of ['plano', 'plano-mapa', 'plano-calendario', 'plano-indicacao', 'plano-pagina']) {
    assert.ok(html.includes(`data-secao="${s}"`), s);
  }
  const nav = html.slice(html.indexOf('<nav class="nav"'));
  assert.equal((nav.match(/data-nav=/g) || []).length, 5, 'barra de baixo com 5 itens no celular');
});

test('admin-plano.js: sem innerHTML nem eval, e registra as telas no admin', () => {
  const js = ler('assets/js/pages/admin-plano.js');
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|\beval\s*\(|new Function/);
  const ctx = { window: {}, document: { getElementById: () => null } };
  vm.createContext(ctx);
  vm.runInContext(js, ctx);
  assert.equal(typeof ctx.window.CapyAdminPlano, 'function');
  const nada = () => {};
  const p = ctx.window.CapyAdminPlano({ el: nada, icone: nada, api: nada, postar: nada, toast: nada, montar: nada, carregando: nada, mostrarErro: nada,
    aindaEm: () => false, bloco: nada, carregar: nada, esquecer: nada, copiar: nada, linkWhatsApp: nada, hojeISO: () => '2026-12-02', numero: String, FUSO: 'America/Sao_Paulo' });
  assert.deepEqual(Object.keys(p.telas).sort(), ['plano', 'plano-calendario', 'plano-indicacao', 'plano-mapa', 'plano-pagina']);
  assert.deepEqual(Object.keys(p.titulos).sort(), Object.keys(p.telas).sort());
  assert.equal(typeof p.blocoHoje, 'function');
  // O admin-v2.js recebe as telas e abre no Plano quando ele existe.
  const v2 = ler('assets/js/pages/admin-v2.js');
  assert.match(v2, /window\.CapyAdminPlano\(/);
  assert.match(v2, /telaInicial/);
});

test('grupos do Facebook (06/dez): no Plano orgânico, com scripts, calendário a cada 2 dias e sem automação', () => {
  const { PLANO_PAGINAS_PADRAO: P, planoCalendarioPadrao } = blocoDoPlano();
  const org = JSON.stringify(P.organico.blocos);
  for (const t of ['Grupos do Facebook: como funciona', 'Tipos de grupo e ideias de post', 'Parceria com donos de grupo']) assert.ok(org.includes(t), t);
  assert.match(org, /Nada de robô/, 'postado à mão: automação em massa é spam para o Facebook');
  assert.match(org, /página \\"Grupos do Facebook\\"/,'o Orgânico aponta para a página dos grupos');
  const scripts = P.scripts.blocos.map(b => b.titulo);
  for (const t of ['Post de grupo: dica de inglês', 'Post de grupo: pergunta', 'Post de grupo: aula grátis (só onde pode)', 'Proposta ao dono do grupo']) assert.ok(scripts.includes(t), t);
  // A página dos grupos: 10 tipos, cada um com onde procurar e 4 ideias de post.
  const tipos = P.grupos.blocos.filter(b => /^Procure por/.test(b.texto || ''));
  assert.equal(tipos.length, 10);
  assert.ok(tipos.every(b => b.itens.length === 4), '4 ideias por tipo');
  assert.ok(P.grupos.blocos.some(b => b.titulo === 'Minha lista de grupos'));
  const grupos = planoCalendarioPadrao(2026).filter(i => i.canal === 'Grupos do Facebook');
  assert.equal(grupos[0].data, '2026-12-07', 'primeiro: entrar nos grupos e ler as regras');
  const postar = grupos.filter(i => /^Postar num grupo de /.test(i.acao));
  assert.equal(postar[0].data, '2026-12-08');
  assert.ok(postar.every(i => [2, 4, 6].includes(new Date(i.data + 'T12:00:00Z').getUTCDay()) && i.script_slug === 'grupos'));
  const porDia = {};
  for (const i of postar) porDia[i.data] = (porDia[i.data] || 0) + 1;
  assert.ok(Object.values(porDia).every(n => n === 3), '3 grupos por dia de postagem');
  const dias = Object.keys(porDia).sort().slice(0, 4);
  const vistos = new Set(postar.filter(i => dias.includes(i.data)).map(i => i.acao.split(':')[0]));
  assert.equal(vistos.size, 10, 'os 10 tipos aparecem nos 4 primeiros dias de postagem');
  assert.ok(postar.every(i => i.acao.length <= 300), 'cabe no limite do calendário');
  assert.match(API, /const CRM_ORIGENS = \[[^\]]*'facebook'/);
  assert.match(ler('supabase/migrations/202612060001_crm_origem_facebook.sql'), /'facebook'/);
});
