// "🔁 Past verbs" no navegador: as quatro etapas do começo ao fim, no celular.
const { test, expect } = require('@playwright/test');
const AULA = '/diplomacy_aula_05.html';

async function abrir(page) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route(/\/api\//, r => r.fulfill({ status: 401, json: {} }));
    await page.goto(AULA);
    await page.evaluate(() => {
        window.__ditas = [];
        window.speak = t => window.__ditas.push(t);
        irParaPasso(ROTA.findIndex(s => s.id === 'passado'));
    });
    await expect(page.locator('#tab-passado')).toBeVisible();
}
// Responde tudo da etapa aberta com a resposta dos próprios dados.
async function responderTudo(page, etapa) {
    await page.evaluate(nome => {
        const itens = CapyTreinoPassado.puras.itensDe(window.PASSADO_DATA)[nome];
        const area = document.getElementById('passado-area');
        for (let i = 0; i < 80 && area.querySelector('form'); i++) {
            const inp = area.querySelector('.tp-inp');
            inp.value = itens.find(x => x.rotulo === inp.getAttribute('aria-label')).aceitas[0];
            area.querySelector('form').requestSubmit();
            area.querySelector('form').requestSubmit();
        }
    }, etapa);
}

test('ouvir, escrever, mudar e relembrar: o errado volta e a seção credita uma vez', async ({ page }) => {
    const erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await abrir(page);
    const area = page.locator('#passado-area');
    const xp = () => page.evaluate(() => Store.state.xp);
    const antes = await xp();

    // 1. Ouvir: cada verbo com as duas formas e o exemplo.
    await expect(area.getByRole('button', { name: /^Ouvir / })).toHaveCount(12);
    await area.getByRole('button', { name: 'Ouvir buy, bought e o exemplo' }).click();
    expect(await page.evaluate(() => window.__ditas)).toEqual(['buy. bought. I bought a new phone.']);
    await area.getByRole('button', { name: 'Ouvi e repeti →' }).click();
    await area.getByRole('button', { name: /Próxima etapa: Escreva o passado/ }).click();

    // 2. Escrever: o erro mostra a forma certa e o verbo volta no fim.
    await area.getByLabel('Passado de buy').fill('buyed');
    await page.keyboard.press('Enter');
    await expect(area.getByRole('status')).toContainText('O certo é:');
    await expect(area.locator('.tp-certa')).toHaveText('buy → bought');
    await expect(area).toContainText('0 de 12');
    await area.getByRole('button', { name: 'Próxima →' }).click();
    await area.getByLabel('Passado de bring').fill('Brought');
    await area.getByRole('button', { name: 'Conferir' }).click();
    await expect(area.getByRole('status')).toContainText('✅ Isso!');
    await expect(area.locator('.tp-certa')).toHaveText('bring → brought');
    await area.getByRole('button', { name: 'Próxima →' }).click();

    // Trocar de etapa e voltar não perde onde parou.
    await area.getByRole('button', { name: '1. Ouça' }).or(area.getByRole('button', { name: '✓ Ouça' })).click();
    await area.getByRole('button', { name: '2. Escreva' }).click();
    await expect(area).toContainText('1 de 12');
    await responderTudo(page, 'escrever');
    await expect(area.locator('.tp-fim')).toHaveText('11 de 12 certas de primeira');
    await expect(area).toContainText('buy → bought');
    expect(await xp()).toBe(antes);

    // 3 e 4.
    await area.getByRole('button', { name: /Próxima etapa: Mude a frase/ }).click();
    await area.getByLabel('Negativa de: She sent the invitation.').fill("she didn't sent the invitation");
    await page.keyboard.press('Enter');
    await expect(area.locator('.tp-certa')).toHaveText('She didn’t send the invitation.');
    await area.getByRole('button', { name: 'Próxima →' }).click();
    await responderTudo(page, 'mudar');
    await area.getByRole('button', { name: /Próxima etapa: Verbos que voltam/ }).click();
    await responderTudo(page, 'voltam');
    await expect(area).toContainText('Treino completo');
    expect(await xp()).toBe(antes + 20);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('capyDiplomacy05Done') || '[]').includes('passado'))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(erros).toEqual([]);
});
