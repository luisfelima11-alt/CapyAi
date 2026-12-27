// O calendário das particulares no navegador: a ficha do admin e a conta do aluno.
const { test, expect } = require('playwright/test');

const HOJE = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const MES = HOJE.slice(0, 7);
const ANA = { id: 'ana', name: 'Ana Souza', email: 'ana@exemplo.com', status: 'idle', xp: 10, streakDays: 0 };

async function preparar(page, papel) {
  const banco = { total: 8, dias: {}, posts: [], pago: null };
  const cal = (mes = MES) => {
    const dias = mes === MES ? banco.dias : {};
    const v = Object.values(dias), dadas = v.filter(d => d.marca === 'dada').length, faltas = v.length - dadas;
    return { id: 'ana', nome: 'Ana Souza', mes, total: banco.total, dadas, faltas, faltam: Math.max(0, banco.total - dadas - faltas), extras: Math.max(0, dadas + faltas - banco.total), dias };
  };
  await page.addInitScript(r => localStorage.setItem('capySession', JSON.stringify({ id: 'eu', name: 'Eu', role: r })), papel);
  await page.route(/\/api\//, async route => {
    const req = route.request(), url = new URL(req.url()), p = url.pathname;
    const ok = json => route.fulfill({ json });
    if (p === '/api/auth/session') return ok({ user: { id: 'eu', name: 'Eu', email: 'eu@exemplo.com', role: papel }, csrfToken: 'x' });
    if (req.method() === 'POST' && p.startsWith('/api/admin/calendario')) {
      const c = req.postDataJSON();
      banco.posts.push([p, c]);
      if (p.endsWith('/total')) banco.total = c.total;
      else if (c.marca) banco.dias[c.dia] = { marca: c.marca, lancadas: 0 }; else delete banco.dias[c.dia];
      return ok({ ok: true, calendario: cal(c.mes || MES) });
    }
    if (p === '/api/admin/particulares/pago') { banco.pago = req.postDataJSON().pago ? 440 : null; return ok({ ok: true }); }
    if (p === '/api/admin/particulares/ano') {
      const c = cal();
      return ok({ ano: MES.slice(0, 4), dadas: c.dadas, recebido: banco.pago || 0, meses: Array.from({ length: 12 }, (_, i) => { const mes = `${MES.slice(0, 5)}${String(i + 1).padStart(2, '0')}`; return { mes, dadas: mes === MES ? c.dadas : 0, faltas: 0, recebido: mes === MES ? banco.pago || 0 : 0 }; }) });
    }
    if (p === '/api/admin/calendario') return ok({ mes: MES, hoje: HOJE, outros: [], recebido: banco.pago || 0, aReceber: banco.pago ? 0 : 440,
      alunos: [{ ...cal(url.searchParams.get('mes') || MES), mensalidade: 440, diaPagamento: 5, pago: banco.pago, emAberto: !banco.pago }] });
    if (p === '/api/admin/aluno') return ok({ aluno: ANA, plano: { plano: 'free' }, progresso: {}, perfil: {}, voz: {}, memoria: [], notas: [], particular: { plano: '2x por semana', valor: 440, diaPagamento: 5 } });
    if (p === '/api/admin/students') return ok({ students: [{ ...ANA, particular: { plano: '2x por semana' } }], summary: {} });
    if (p === '/api/admin/aulas') return ok({ tabela: true, aulas: [] });
    if (p === '/api/aulas') return ok({ aulas: [], calendario: cal() });
    return ok({});
  });
  return banco;
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`admin ${viewport.width}px: pinta o dia, conta quantas faltam e muda o total`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const erros = [];
    page.on('pageerror', e => erros.push(e.message));
    const banco = await preparar(page, 'admin');
    await page.goto('/admin.html#aluno/ana');
    const cartao = page.getByRole('region', { name: 'Calendário das aulas' });
    const numero = cartao.locator('.calp__numero');
    await expect(numero).toHaveText('8');
    await expect(cartao).toContainText('aulas faltam para fechar o mês');
    expect((await numero.boundingBox()).height).toBeGreaterThan(60);

    const dia = cartao.locator(`[data-foco="${HOJE}"]`);
    await dia.click();
    await expect(dia).toHaveClass(/calp__dia--dada/);
    await expect(numero).toHaveText('7');
    await dia.click();
    await expect(dia).toHaveClass(/calp__dia--falta/);
    await expect(dia).toHaveAttribute('aria-label', /o aluno faltou/);
    await expect(cartao.locator('.calp__resumo')).toHaveText('0 aulas dadas · 1 falta · 8 no mês');
    await dia.click();
    await expect(numero).toHaveText('8');
    expect(banco.posts.map(([, c]) => c.marca)).toEqual(['dada', 'falta', null]);

    await dia.click();
    await cartao.getByRole('button', { name: /20 aulas/ }).click();
    await expect(numero).toHaveText('19');
    await expect(cartao.getByRole('button', { name: /20 aulas/ })).toHaveAttribute('aria-pressed', 'true');
    await cartao.getByLabel('Outro número de aulas por mês').fill('1');
    await cartao.getByRole('button', { name: 'Usar outro número' }).click();
    await expect(cartao).toContainText('Mês fechado');

    await cartao.getByRole('button', { name: 'Próximo mês' }).click();
    await expect(cartao.locator('.calp__dia').first()).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await page.goto('/admin.html#aulas');
    const resumo = page.getByRole('region', { name: 'Particulares no mês' });
    await expect(resumo.getByRole('link', { name: /Ana Souza/ })).toHaveAttribute('href', '#aluno/ana');
    await expect(resumo).toContainText('mês fechado');
    await expect(resumo).toContainText('R$ 440 a receber');
    await resumo.getByRole('button', { name: /marcar R\$ 440 como pago/ }).click();
    await expect(resumo.locator('.calp__reais')).toHaveText('R$ 440');
    await expect(resumo.getByRole('button', { name: /pagou R\$ 440/ })).toHaveAttribute('aria-pressed', 'true');
    const ano = page.getByRole('region', { name: 'Particulares no ano' });
    await expect(ano.locator('tfoot')).toContainText('R$ 440');
    await expect(ano.locator('tbody tr').first().locator('td').first()).toHaveText('1');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(erros).toEqual([]);
  });
}

test('aluno: vê o mês dele com quantas faltam, e não marca nada', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const banco = await preparar(page, 'student');
  banco.dias[`${MES}-01`] = { marca: 'dada', lancadas: 1 };
  banco.dias[`${MES}-02`] = { marca: 'falta', lancadas: 0 };
  await page.goto('/account.html');
  const cartao = page.locator('#calendario-aulas');
  await expect(cartao.locator('.cal-numero')).toHaveText('6');
  await expect(cartao).toContainText('1 de 8 feita · 1 falta');
  await expect(cartao.getByRole('img', { name: 'Dia 2: você faltou' })).toBeVisible();
  await expect(cartao.getByRole('button')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
