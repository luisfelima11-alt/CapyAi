// Webhook da Kiwify: 12 vendas simuladas contra o handler real (21/dez/2026).
// Achou o mensal liberando 400 dias ('Plano' tem 'ano') e o cancelamento tirando
// o acesso já pago. Banco de mentira em memória; nada sai da máquina.
const test = require('node:test');
const assert = require('node:assert/strict');
// Banco de mentira em memória; nada sai desta máquina.
const http = require('http');
const crypto = require('crypto');

process.env.SUPABASE_URL = 'http://sb.test';
process.env.SUPABASE_SECRET_KEY = 'chave-falsa';
process.env.KIWIFY_WEBHOOK_SECRET = 'segredo-de-teste';
process.env.NODE_ENV = 'production';

const db = {
  accounts: [{ id: 'aluno-1', email: 'maria@exemplo.com', name: 'Maria', auth_user_id: 'auth-1' }],
  user_profiles: [{ id: 'aluno-1', plan: 'free' }],
  webhook_events: [],
};

function filtros(qs) {
  const f = [];
  for (const [k, v] of new URLSearchParams(qs)) {
    if (v.startsWith('eq.')) f.push([k, decodeURIComponent(v.slice(3))]);
  }
  return f;
}
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts = {}) => {
  if (!String(url).startsWith('http://sb.test')) return realFetch(url, opts);
  const u = new URL(url);
  const path = u.pathname.replace('/rest/v1/', '');
  const method = (opts.method || 'GET').toUpperCase();
  const body = opts.body ? JSON.parse(opts.body) : null;
  const resp = (status, data) => ({ ok: status < 400, status, text: async () => (data == null ? '' : JSON.stringify(data)) });
  if (path === 'rpc/claim_webhook_event') {
    const ja = db.webhook_events.find(e => e.provider === body.p_provider && e.event_id === body.p_event_id);
    if (ja && ja.status !== 'failed') return resp(200, [{ claimed: false }]);
    if (ja) { ja.status = 'processing'; return resp(200, [{ claimed: true }]); }
    db.webhook_events.push({ provider: body.p_provider, event_id: body.p_event_id, event_type: body.p_event_type, status: 'processing' });
    return resp(200, [{ claimed: true }]);
  }
  const tabela = db[path];
  if (!tabela) return resp(200, []);
  const f = filtros(u.search);
  const casa = r => f.every(([k, v]) => String(r[k]) === v);
  if (method === 'GET') return resp(200, tabela.filter(casa));
  if (method === 'PATCH') { tabela.filter(casa).forEach(r => Object.assign(r, body)); return resp(204, null); }
  if (method === 'POST') {
    const linhas = Array.isArray(body) ? body : [body];
    for (const l of linhas) {
      const ex = tabela.find(r => r.id === l.id);
      if (ex && /merge-duplicates/.test(opts.headers?.Prefer || '')) Object.assign(ex, l);
      else if (ex) return resp(409, { message: 'duplicate' });
      else tabela.push({ ...l });
    }
    return resp(201, linhas);
  }
  return resp(200, []);
};

const handler = require('../api/index.js');
const server = http.createServer((req, res) => {
  res.status = c => { res.statusCode = c; return res; };
  handler(req, res);
});

const PRO = '5c8bbc90-5b7c-11f1-a87a-a7adeb9e851c';
const SUPER = 'fcdb2a50-5b7c-11f1-9be1-a7a72938329d';
function venda({ evento = 'order_approved', pedido, email, produto, nome, plano, freq, sub = 'sub-1' }) {
  return {
    order_id: pedido, order_ref: 'REF' + pedido, order_status: 'paid', webhook_event_type: evento,
    Product: { product_id: produto, product_name: nome },
    Customer: { email, full_name: 'Comprador Teste', first_name: 'Comprador' },
    Subscription: { id: sub, status: 'active', plan: { id: 'p1', name: plano, frequency: freq } },
  };
}

async function enviar(payload, { assinaturaErrada = false } = {}) {
  const corpo = JSON.stringify(payload);
  const sig = assinaturaErrada ? 'abc' : crypto.createHmac('sha1', 'segredo-de-teste').update(corpo).digest('hex');
  const { port } = server.address();
  const r = await realFetch(`http://127.0.0.1:${port}/api/kiwify-webhook?signature=${sig}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: corpo,
  });
  return { status: r.status, texto: await r.text() };
}
const perfilPorEmail = email => {
  const a = db.accounts.find(x => x.email === email);
  const p = a && db.user_profiles.find(x => x.id === a.id);
  const dias = p?.plan_expires_at ? Math.round((new Date(p.plan_expires_at) - Date.now()) / 864e5) : null;
  return { conta: a ? (a.pending_setup ? 'nova (pendente)' : 'existente') : 'nenhuma', plano: p?.plan || '—', dias };
};

const casos = [];
async function caso(nome, payload, esperado, extra) {
  const r = await enviar(payload, extra);
  const email = payload.Customer?.email?.toLowerCase();
  const p = email ? perfilPorEmail(email) : {};
  const ok = esperado(r, p);
  casos.push({ ok, nome, resposta: `${r.status} ${r.texto}`, ...p });
}

test('webhook da Kiwify: cada venda libera o plano e o prazo certos', async () => {
  await new Promise(r => server.listen(0, r));
  await caso('1. Pro mensal, aluna com conta ("Plano Mensal")',
    venda({ pedido: 'o1', email: 'maria@exemplo.com', produto: PRO, nome: 'Capy English Pro', plano: 'Plano Mensal', freq: 'monthly' }),
    (r, p) => r.status === 200 && p.plano === 'pro' && p.dias === 35);
  await caso('2. Super mensal, comprador sem conta',
    venda({ pedido: 'o2', email: 'novo@exemplo.com', produto: SUPER, nome: 'Capy English Super', plano: 'Mensal', freq: 'monthly', sub: 'sub-2' }),
    (r, p) => r.status === 200 && p.plano === 'super' && p.dias === 35 && p.conta === 'nova (pendente)');
  await caso('3. Super anual',
    venda({ pedido: 'o3', email: 'ana@exemplo.com', produto: SUPER, nome: 'Capy English Super', plano: 'Anual', freq: 'yearly', sub: 'sub-3' }),
    (r, p) => r.status === 200 && p.plano === 'super' && p.dias === 400);
  await caso('4. Super Semestral (produto novo, id ainda não mapeado)',
    venda({ pedido: 'o4', email: 'joao@exemplo.com', produto: 'id-novo-semestral', nome: 'Capy English Super Semestral', plano: 'Semestral', freq: 'semiannual', sub: 'sub-4' }),
    (r, p) => r.status === 200 && p.plano === 'super' && p.dias === 190);
  await caso('5. Renovação do Pro da Maria (mesma assinatura, pedido novo)',
    venda({ evento: 'subscription_renewed', pedido: 'o5', email: 'maria@exemplo.com', produto: PRO, nome: 'Capy English Pro', plano: 'Mensal', freq: 'monthly' }),
    (r, p) => r.status === 200 && p.plano === 'pro' && p.dias === 35);
  await caso('6. Kiwify reenvia o mesmo aviso da renovação',
    venda({ evento: 'subscription_renewed', pedido: 'o5', email: 'maria@exemplo.com', produto: PRO, nome: 'Capy English Pro', plano: 'Mensal', freq: 'monthly' }),
    r => r.status === 200 && r.texto === 'duplicate');
  await caso('7. E-mail com maiúsculas na Kiwify',
    venda({ pedido: 'o7', email: 'MARIA@Exemplo.com', produto: SUPER, nome: 'Capy English Super', plano: 'Mensal', freq: 'monthly' }),
    (r, p) => r.status === 200 && p.conta === 'existente' && p.plano === 'super');
  await caso('8. Pix gerado (ainda não pago)',
    venda({ evento: 'pix_created', pedido: 'o8', email: 'pix@exemplo.com', produto: SUPER, nome: 'Capy English Super', plano: 'Mensal', freq: 'monthly' }),
    (r, p) => r.status === 200 && p.plano === '—');
  await caso('9. Assinatura falsa (alguém tentando se dar o Super)',
    venda({ pedido: 'o9', email: 'golpe@exemplo.com', produto: SUPER, nome: 'Capy English Super', plano: 'Mensal', freq: 'monthly' }),
    (r, p) => r.status === 401 && p.plano === '—', { assinaturaErrada: true });
  await caso('10. Reembolso do João',
    venda({ evento: 'order_refunded', pedido: 'o10', email: 'joao@exemplo.com', produto: 'id-novo-semestral', nome: 'Capy English Super Semestral', plano: 'Semestral', freq: 'semiannual', sub: 'sub-4' }),
    (r, p) => r.status === 200 && p.plano === 'free');
  await caso('11. Pro com o plano chamado "Plano Pro Mensal"',
    venda({ pedido: 'o11', email: 'lia@exemplo.com', produto: PRO, nome: 'Capy English Pro', plano: 'Plano Pro Mensal', freq: 'monthly', sub: 'sub-11' }),
    (r, p) => r.status === 200 && p.plano === 'pro' && p.dias === 35);
  await caso('12. Cancelamento da assinatura da Ana (anual já paga)',
    venda({ evento: 'subscription_canceled', pedido: 'o12', email: 'ana@exemplo.com', produto: SUPER, nome: 'Capy English Super', plano: 'Anual', freq: 'yearly', sub: 'sub-3' }),
    (r, p) => r.status === 200 && p.plano === 'super');
  server.close();
  const falhas = casos.filter(c => !c.ok).map(c => c.nome + ' → ' + c.resposta + ' plano=' + c.plano + ' dias=' + c.dias);
  assert.deepEqual(falhas, []);
});
