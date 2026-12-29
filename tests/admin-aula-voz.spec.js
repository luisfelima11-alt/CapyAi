// Lançar aula por voz no navegador: fala, confere e só então lança (microfone e IA de mentira).
const { test, expect } = require('playwright/test');
test.use({ launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } });

const { CURSOS } = (() => {
  // A mesma lista do servidor, montada do catálogo de verdade.
  const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
  const api = fs.readFileSync(path.join(__dirname, '..', 'api/index.js'), 'utf8');
  const i = api.indexOf('const CURSOS_DE_AULA'), ctx = vm.createContext({ c: require('../api/aulas-contexto.json') });
  return { CURSOS: JSON.parse(vm.runInContext(api.slice(i, api.indexOf('function acharAulaDeCurso')) + '\nJSON.stringify(cursosDeAula(c))', ctx)) };
})();
const DA_ANA = [{ id: 'x', aluno: 'ana', data: '2026-12-20', hora: '19:00', curso: 'business', cursoNome: 'Business', aula: 'business_aula_11', licao: 11, titulo: 'Y', notas: {} }];

async function abrir(page, ditado) {
  const visto = { lancadas: [], faltas: [], transcricoes: [] };
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('capySession', JSON.stringify({ id: 'eu', name: 'Eu', role: 'admin' })));
  await page.route(/\/api\//, route => {
    const req = route.request(), p = new URL(req.url()).pathname, ok = json => route.fulfill({ json });
    if (p === '/api/auth/session') return ok({ user: { id: 'eu', name: 'Eu', email: 'eu@exemplo.com', role: 'admin' }, csrfToken: 'x' });
    if (p === '/api/transcribe') { visto.transcricoes.push(req.postDataJSON()); return ok({ text: 'Aula com a Ana ontem, lição 20.' }); }
    if (p === '/api/admin/aulas/ditado') return ok(ditado);
    if (p === '/api/admin/aulas' && req.method() === 'POST') { visto.lancadas.push(req.postDataJSON()); return ok({ ok: true, aula: { curso: 'business', cursoNome: 'Business', licao: 12, titulo: 'X' }, avisos: [] }); }
    if (p === '/api/admin/aulas/cursos') return ok({ cursos: CURSOS });
    if (p === '/api/admin/calendario' && req.method() === 'POST') { visto.faltas.push(req.postDataJSON()); return ok({ ok: true, calendario: {} }); }
    if (p === '/api/admin/calendario') return ok({ alunos: [], outros: [], recebido: 0, aReceber: 0 });
    if (p === '/api/admin/particulares/ano') return ok({ ano: '2026', meses: [], dadas: 0, recebido: 0 });
    if (p === '/api/admin/students') return ok({ students: [{ id: 'ana', name: 'Ana Souza', particular: { plano: '2x por semana' } }, { id: 'ana2', name: 'Ana Lima', particular: { plano: '1x por semana' } }, { id: 'outro', name: 'Ana Cadastro' }], summary: {} });
    if (p === '/api/admin/aulas') return ok({ tabela: true, aulas: new URL(req.url()).searchParams.get('aluno') === 'ana' ? DA_ANA : [] });
    return ok({});
  });
  await page.goto('/admin.html#aulas');
  await page.getByRole('button', { name: 'Lançar aula' }).click();
  if (!ditado) return visto;
  await page.getByRole('button', { name: 'Falar como foi a aula' }).click();
  await expect(page.getByRole('button', { name: /^Parar · 0:0/ })).toBeVisible();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: /^Parar/ }).click();
  await expect(page.getByRole('button', { name: 'Falar de novo' })).toBeEnabled();
  return visto;
}

test('fala → formulário preenchido → o professor lança', async ({ page }) => {
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  const visto = await abrir(page, { nomeFalado: 'Ana', alunos: [{ id: 'ana', nome: 'Ana Souza' }], data: '2026-12-23', hora: '19:00', curso: null, licao: 12, tema: '', faltou: false, notas: { speaking: 5 }, dificuldades: 'Você travou em went.', melhorar: 'Treine os verbos.' });
  const form = page.locator('#secao-aulas form.painel');
  await expect(form).toContainText('Confira e toque em "Lançar aula"');
  await expect(form.getByLabel('O que você contou da aula')).toHaveValue('Aula com a Ana ontem, lição 20.');
  await expect(form.getByLabel('Aluno')).toHaveValue('ana');
  // Só os particulares aparecem para escolher (29/dez): o cadastro comum fica de fora.
  await expect(form.getByLabel('Aluno').locator('option', { hasText: 'Ana Cadastro' })).toHaveCount(0);
  await expect(form.getByLabel('Dia')).toHaveValue('2026-12-23');
  // O curso não foi dito: vale o da última aula da Ana.
  await expect(form.getByLabel('Curso')).toHaveValue('business');
  await expect(form.getByLabel('Aula', { exact: true })).toHaveValue('business_aula_12');
  await expect(form.getByRole('button', { name: 'Speaking: 5 de 5' })).toHaveAttribute('aria-pressed', 'true');
  expect(visto.transcricoes[0]).toMatchObject({ lang: 'pt', uso: 'admin' });
  expect(visto.transcricoes[0].audioBase64.length).toBeGreaterThan(200);
  expect(visto.lancadas).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await form.getByRole('button', { name: 'Lançar aula' }).click();
  await expect.poll(() => visto.lancadas.length).toBe(1);
  expect(visto.lancadas[0]).toMatchObject({ aluno: 'ana', data: '2026-12-23', hora: '19:00', aula: 'business_aula_12', notas: { speaking: 5 }, melhorar: 'Treine os verbos.' });
  expect(erros).toEqual([]);
});

test('duas Anas, sem lição e falta: a tela pergunta em vez de adivinhar', async ({ page }) => {
  const visto = await abrir(page, { nomeFalado: 'Ana', alunos: [{ id: 'ana', nome: 'Ana Souza' }, { id: 'ana2', nome: 'Ana Lima' }], data: '2026-12-22', hora: null, licao: null, tema: 'zzz nada', faltou: true, notas: {}, dificuldades: '', melhorar: '' });
  const form = page.locator('#secao-aulas form.painel');
  await expect(form).toContainText('Falta conferir: o aluno, a hora, o curso, a aula');
  await expect(form.getByRole('button', { name: /Marcar falta/ })).toBeVisible();
  await form.getByRole('button', { name: 'Ana Lima' }).click();
  await expect(form.getByLabel('Aluno')).toHaveValue('ana2');
  await form.getByRole('button', { name: /Marcar falta/ }).click();
  await expect(form).toContainText('✓ Falta marcada');
  expect(visto.faltas).toEqual([{ aluno: 'ana2', dia: '2026-12-22', marca: 'falta' }]);
  expect(visto.lancadas).toEqual([]);
});

test('na mão: os cursos na lista (sem a trilha), a próxima aula num toque, e o servidor recebe o id da aula', async ({ page }) => {
  const visto = await abrir(page, null);
  const form = page.locator('#secao-aulas form.painel');
  const curso = form.getByLabel('Curso'), aula = form.getByLabel('Aula', { exact: true });
  await expect(form).not.toContainText(/trilha/i);
  await expect(aula).toBeDisabled();
  expect(await curso.locator('option').count()).toBe(16);
  await curso.selectOption('agro');
  await expect(aula.locator('option').nth(12)).toHaveText(/^Aula 12 · /);
  // Quem escolheu o curso foi o professor: trocar de aluno não mexe nele.
  await form.getByLabel('Aluno').selectOption('ana');
  await page.waitForTimeout(300);
  await expect(curso).toHaveValue('agro');
  await form.getByRole('button', { name: 'Lançar aula' }).click();
  expect(visto.lancadas).toEqual([]);
  await aula.selectOption('agro_aula_12');
  await form.getByRole('button', { name: 'Lançar aula' }).click();
  await expect.poll(() => visto.lancadas.length).toBe(1);
  expect(visto.lancadas[0]).toMatchObject({ aluno: 'ana', aula: 'agro_aula_12' });
  await page.getByRole('button', { name: 'Lançar aula' }).first().click();
  await form.getByLabel('Aluno').selectOption('ana');
  await expect(curso).toHaveValue('business');
  await form.getByRole('button', { name: /^A próxima: Aula 12 · / }).click();
  await expect(aula).toHaveValue('business_aula_12');
  await form.getByLabel('Aluno').selectOption('ana2');
  await expect(aula).toHaveValue('business_aula_12');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
