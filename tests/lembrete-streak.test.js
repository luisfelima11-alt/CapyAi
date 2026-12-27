'use strict';

// Lembrete diário (/api/send-reminders, 19h de Brasília): só fala da sequência
// de quem ainda TEM sequência para salvar hoje.
//
// O servidor guarda o estado do jeito que o aluno o deixou. Quem parou há duas
// semanas com 12 dias seguidos continua com `streakDays: 12` no banco, porque a
// sequência só é recalculada no navegador. Até 13/nov/2026 o lembrete lia esse
// número cru e mandava, todo dia, "Sua streak de 12 dias expira à meia-noite!".
// Ao voltar, o aluno via 0: o e-mail tinha prometido uma coisa que já não existia.

process.env.SUPABASE_URL = 'https://supabase.invalid';
process.env.SUPABASE_SECRET_KEY = 'sk-teste';
process.env.SUPABASE_PUBLISHABLE_KEY = 'pk-teste';
process.env.CRON_SECRET = 'cron-segredo-de-teste-1234567890';   // gitleaks:allow (fixture)
process.env.RESEND_API_KEY = 're-teste';
delete process.env.VAPID_PUBLIC_KEY;
delete process.env.VAPID_PRIVATE_KEY;
delete process.env.VERCEL;

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');

// Relógio falso: 10/set/2026, 19h em Brasília (a hora do cron).
const RelogioReal = Date;
const AGORA = '2026-09-10T22:00:00Z';
class RelogioFake extends RelogioReal {
  constructor(...args) { if (args.length === 0) super(AGORA); else super(...args); }
  static now() { return new RelogioReal(AGORA).getTime(); }
}
global.Date = RelogioFake;

const ALUNOS = [
  // parou em 26/ago: a sequência de 12 já morreu
  { id: 'sumida', name: 'Sumida', email: 'sumida@example.test', data: { xp: 900, streakDays: 12, lastPracticeDate: '2026-08-26' } },
  // praticou ontem: a sequência de 5 acaba hoje à meia-noite se não estudar
  { id: 'ontem', name: 'Ontem', email: 'ontem@example.test', data: { xp: 300, streakDays: 5, lastPracticeDate: '2026-09-09' } },
  // faltou ontem, mas tem 🧊: o freeze cobre ontem quando ela abrir o app
  { id: 'gelo', name: 'Gelo', email: 'gelo@example.test', data: { xp: 300, streakDays: 7, lastPracticeDate: '2026-09-08', streakFreezes: 1 } },
  // faltou ontem, sem freeze: já perdeu
  { id: 'semgelo', name: 'Sem Gelo', email: 'semgelo@example.test', data: { xp: 300, streakDays: 7, lastPracticeDate: '2026-09-08', streakFreezes: 0 } },
];

const emails = [];
let resend = null;   // o que o Resend responde (null = sempre aceita)
const horas = [];    // quando cada pedido chegou
global.fetch = async (url, opcoes = {}) => {
  const u = new URL(String(url));
  let corpo = [];
  if (u.hostname === 'api.resend.com') {
    horas.push(performance.now());
    const recusa = resend && resend(JSON.parse(opcoes.body), horas.length);
    if (recusa) return { ok: false, status: recusa.status, headers: { get: h => (recusa.headers || {})[h] ?? null }, text: async () => JSON.stringify(recusa.corpo) };
    emails.push(JSON.parse(opcoes.body));
    corpo = { id: 'email-teste' };
  } else if (u.pathname.endsWith('/user_state') && (opcoes.method || 'GET') === 'GET') {
    corpo = ALUNOS.map(a => ({ user_id: a.id, data: a.data }));
  } else if (u.pathname.endsWith('/accounts')) {
    corpo = ALUNOS.map(a => ({ id: a.id, name: a.name, email: a.email }));
  }
  return { ok: true, status: 200, text: async () => JSON.stringify(corpo), json: async () => corpo };
};

const api = require('../api/index');
const { RITMO_RESEND } = api._lembretes;
const ritmoReal = { ...RITMO_RESEND };

async function rodarCron() {
  const req = new EventEmitter();
  Object.assign(req, {
    method: 'GET', url: '/api/send-reminders', socket: { remoteAddress: '127.0.0.1' }, destroy() {},
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  const res = new EventEmitter();
  Object.assign(res, { statusCode: 200, headers: {}, body: '', headersSent: false, writableEnded: false });
  res.setHeader = (k, v) => { res.headers[String(k).toLowerCase()] = v; };
  res.getHeader = k => res.headers[String(k).toLowerCase()];
  res.status = c => { res.statusCode = c; return res; };
  res.json = v => { res.end(JSON.stringify(v)); return res; };
  res.end = v => { if (v) res.body += String(v); res.headersSent = true; res.writableEnded = true; res.emit('finish'); return res; };
  setImmediate(() => req.emit('end'));
  await api(req, res);
  return res;
}

const emailDe = id => emails.find(e => e.to === ALUNOS.find(a => a.id === id).email);

test('o lembrete so promete salvar a sequencia de quem ainda tem uma', async () => {
  // A mensagem é sorteada entre três: várias rodadas cobrem o sorteio.
  RITMO_RESEND.intervaloMs = 0;
  for (let rodada = 0; rodada < 8; rodada++) {
    emails.length = 0;
    const res = await rodarCron();
    assert.equal(res.statusCode, 200, res.body);
    assert.equal(emails.length, 4, 'os quatro não praticaram hoje: todos recebem o lembrete');
    for (const id of ['sumida', 'semgelo']) {
      const e = emailDe(id);
      assert.doesNotMatch(e.subject, /streak/i, `${id}: a sequência já acabou`);
      assert.doesNotMatch(e.html, /streak|expira/i, `${id}: não promete salvar o que já perdeu`);
    }
  }

  const ontem = emailDe('ontem');
  assert.match(ontem.subject, /streak de 5 dias/, 'praticou ontem: a sequência está viva');
  assert.match(ontem.html, /Sua streak de 5 dias expira à meia-noite!/);

  const gelo = emailDe('gelo');
  assert.match(gelo.subject, /streak de 7 dias/, 'o freeze segura ontem: ainda dá para salvar hoje');
  assert.match(gelo.html, /expira à meia-noite/);
});

const LIMITE = { status: 429, headers: { 'retry-after': '0.05' }, corpo: { name: 'rate_limit_exceeded', message: 'Too many requests.' } };
async function cronCom(resposta, ritmo) {
  Object.assign(RITMO_RESEND, ritmoReal, ritmo);
  emails.length = 0; horas.length = 0; resend = resposta;
  try { return JSON.parse((await rodarCron()).body); } finally { resend = null; Object.assign(RITMO_RESEND, ritmoReal); }
}

test('os envios respeitam o limite de 10 por segundo do Resend', async () => {
  assert.ok(ritmoReal.intervaloMs >= 110, 'intervalo de produção: ' + ritmoReal.intervaloMs);
  const r = await cronCom(null, {});
  assert.equal(r.emailed, 4);
  for (let i = 1; i < horas.length; i++) assert.ok(horas[i] - horas[i - 1] >= 100, `envio ${i}: ${horas[i] - horas[i - 1]} ms depois do anterior`);
});

test('429 de ritmo: espera, tenta de novo, e o aluno recebe uma vez só', async () => {
  const r = await cronCom((_, n) => (n === 2 || n === 3 ? LIMITE : null), { intervaloMs: 0 });
  assert.equal(r.emailed, 4);
  assert.equal(r.errors, 0);
  assert.equal(new Set(emails.map(e => e.to)).size, 4);
  assert.equal(horas.length, 6, '4 e-mails e 2 novas tentativas');
});

test('Resend recusando sempre: desiste de cada um depois de 3 tentativas e conta o erro', async () => {
  const r = await cronCom(() => LIMITE, { intervaloMs: 0 });
  assert.equal(r.emailed, 0);
  assert.equal(r.errors, 4);
  assert.equal(horas.length, 12);
});

test('cota do dia estourada: para de enviar, não fica insistindo', async () => {
  const r = await cronCom((_, n) => (n > 1 ? { status: 429, corpo: { name: 'daily_quota_exceeded', message: 'You have reached your daily email sending quota.' } } : null), { intervaloMs: 0 });
  assert.equal(r.emailed, 1);
  assert.equal(r.errors, 1);
  assert.equal(horas.length, 2);
});

test('outro erro (403) não é repetido, e os próximos alunos recebem', async () => {
  const r = await cronCom((_, n) => (n === 1 ? { status: 403, corpo: { message: 'domain is not verified' } } : null), { intervaloMs: 0 });
  assert.equal(r.emailed, 3);
  assert.equal(r.errors, 1);
  assert.equal(horas.length, 4);
});
