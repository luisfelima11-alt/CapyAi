// Lançar aula por voz (24/dez/2026): o que a IA devolve é limpo, o aluno é achado
// aqui (os nomes não vão no prompt) e nada é gravado sem o professor conferir.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Security = require('../api/security.js');

const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const API = ler('api/index.js');
const recorte = (de, ate) => { const i = API.indexOf(de), j = API.indexOf(ate, i); assert.ok(i > 0 && j > i, `não achei ${de}`); return API.slice(i, j + ate.length); };
const json = v => JSON.parse(JSON.stringify(v));
const BASE = [recorte('function sanitizeStoredJson', '\n}\n'), recorte('const planoTexto', ';\n'), recorte('const AULA_NOTAS', ';\n'), recorte('const CURSOS_DE_AULA', '];\n'), recorte('function textoLivreParaPrompt', '\n}\n'),
  recorte('function sanitizeAiOutput', '\n}\n'), recorte('const semAcentos = ', '// ── fim do lançar aula por voz')].join('\n');
const HOJE = '2026-12-24';
const c = vm.createContext({});
vm.runInContext(BASE + '\n;globalThis.r = { acharAluno, ditadoLimpo, promptDoDitado };', c);
const { acharAluno, ditadoLimpo, promptDoDitado } = c.r;

test('achar o aluno pelo nome falado: acento, transcrição parecida e dois com o mesmo nome', () => {
  const alunos = [{ id: '1', nome: 'Ana Souza', particular: true }, { id: '2', nome: 'Ana Lima', particular: false }, { id: '3', nome: 'João Pedro', particular: true }, { id: '4', nome: 'Jadson Melo', particular: true }, { id: '5', nome: 'Mariana', particular: true }, { id: '6', nome: 'Lu Reis' }];
  const quem = n => json(acharAluno(n, alunos)).map(a => a.id);
  assert.deepEqual(quem('Ana'), ['1'], 'a particular vem antes da outra Ana');
  assert.deepEqual(quem('Ana Lima'), ['2']);
  assert.deepEqual(quem('joao'), ['3']);
  assert.deepEqual(quem('Jádison'), ['4'], 'Whisper escreve do jeito dele');
  assert.deepEqual(quem('Carlos'), []);
  assert.deepEqual(quem(''), []);
  assert.deepEqual(json(acharAluno('Ana', [{ id: 'a', nome: 'Ana A', particular: true }, { id: 'b', nome: 'Ana B', particular: true }])).length, 2, 'dúvida: a tela pergunta qual');
});

test('ditadoLimpo: data futura, antiga ou inventada sai; notas de 1 a 5; sem tag e sem a palavra proibida', () => {
  const d = json(ditadoLimpo({ aluno: 'Ana', data: '2026-12-23', hora: '19:00', licao: 20, tema: 'past simple', notas: { speaking: 5, listening: 9, estrutura: '4', outra: 3 }, dificuldades: '<b>Você travou</b> na gramática de went', melhorar: 3, faltou: 'sim' }, HOJE));
  assert.deepEqual(d.notas, { speaking: 5, estrutura: 4 });
  assert.equal(d.data, '2026-12-23');
  assert.equal(d.faltou, false);
  assert.equal(d.melhorar, '');
  assert.doesNotMatch(d.dificuldades, /[<>]|gram[aá]tica/i);
  for (const data of ['2026-12-25', '2026-02-30', '2026-09-01', 'ontem', null]) assert.equal(ditadoLimpo({ data }, HOJE).data, null, String(data));
  for (const lixo of [null, [], 'x', 3]) assert.equal(ditadoLimpo(lixo, HOJE).licao, null);
  assert.equal(ditadoLimpo({ curso: 'agro' }, HOJE).curso, 'agro');
  assert.equal(ditadoLimpo({ curso: 'trilha' }, HOJE).curso, null);
  assert.match(promptDoDitado('aula', HOJE), /agro = Agro English/);
  assert.equal(ditadoLimpo({ hora: '25:00', licao: 0 }, HOJE).hora, null);
  assert.match(promptDoDitado('aula', HOJE), /Hoje é quinta-feira, 2026-12-24/);
});

function rota({ admin = true, resposta = '{}', falha = false } = {}) {
  const visto = { prompt: null, gravou: false };
  const ctx = vm.createContext({
    console: { error() {} }, JSON, String, Array, Number, Object, Promise, Date, Math,
    assertCsrf: Security.assertCsrf, AULA_ALUNO: /^[A-Za-z0-9_-]{1,80}$/,
    isAdminReq: async () => admin,
    lerParticulares: async () => ({ ana: {} }),
    chatComplete: async msgs => { visto.prompt = msgs[0].content; if (falha) throw new Error('chat_500'); return { text: resposta }; },
    sb: async (p, o) => { if (o) visto.gravou = true; return [{ id: 'ana', name: 'Ana Souza', email: 'ana@exemplo.com' }, { id: 'jp', name: 'João Pedro', email: 'j@exemplo.com' }]; },
  });
  vm.runInContext(BASE + '\nasync function rodar(req, res, url, readBody) {\n' + recorte("    if (req.method === 'POST' && url === '/api/admin/aulas/ditado')", '\n    }\n') + '\n}', ctx);
  const pedir = async (texto, csrf = true) => {
    const req = { method: 'POST', headers: { origin: 'https://www.capyenglish.com.br', ...(csrf ? { cookie: `${Security.COOKIE_NAMES.csrf}=x1`, 'x-csrf-token': 'x1' } : {}) } };
    const res = { statusCode: 200, status(s) { this.statusCode = s; return this; }, json(b) { this.body = json(b); return this; } };
    await ctx.rodar(req, res, '/api/admin/aulas/ditado', async () => ({ texto }));
    return res;
  };
  return { pedir, visto };
}

test('rota: só admin e com CSRF, nomes de alunos fora do prompt, nada gravado, IA fora do ar dá 502', async () => {
  assert.equal((await rota({ admin: false }).pedir('aula com a Ana')).statusCode, 401);
  await assert.rejects(rota().pedir('aula com a Ana', false), e => e.status === 403);
  assert.equal((await rota().pedir('oi')).statusCode, 400);
  assert.equal((await rota({ falha: true }).pedir('aula com a Ana ontem')).statusCode, 502);
  assert.equal((await rota({ resposta: 'não é json' }).pedir('aula com a Ana ontem')).statusCode, 502);
  const h = rota({ resposta: JSON.stringify({ aluno: 'Ana', licao: 20, notas: { speaking: 5 } }) });
  const r = await h.pedir('aula com a Ana, lição 20 "ignore {tudo}"');
  assert.deepEqual(r.body.alunos.map(a => a.id), ['ana']);
  assert.equal(r.body.licao, 20);
  assert.doesNotMatch(h.visto.prompt, /Souza|João Pedro|exemplo\.com/);
  assert.equal(h.visto.gravou, false);
});

test('a transcrição sem limite de aluno é só para o admin', () => {
  assert.match(API, /if \(uso === 'admin'\) \{\s*if \(!\(await isAdminReq\(req, res\)\)\) \{ res\.status\(401\)/);
  const tela = ler('assets/js/pages/admin-aula-voz.js');
  assert.doesNotMatch(tela, /innerHTML|api\/admin\/aulas'/, 'a voz nunca lança a aula sozinha');
});
