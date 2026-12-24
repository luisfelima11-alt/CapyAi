// "🔁 Past verbs" (treino-passado.js): a conferência, a fila e os dados das aulas.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RAIZ = path.join(__dirname, '..');
const ler = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const mundo = {};
mundo.globalThis = mundo;
vm.createContext(mundo);
vm.runInContext(ler('aula-molde.js'), mundo);
vm.runInContext(ler('treino-passado.js'), mundo);
const { certo, itensDe, criarFila } = mundo.CapyTreinoPassado.puras;

test('a forma do verbo tem que estar certa; contração, maiúscula e ponto não contam', () => {
    assert.ok(certo(' Bought ', ['bought']));
    for (const errado of ['buyed', 'bougth', 'buy', '']) assert.equal(certo(errado, ['bought']), false, errado);
    const neg = ['She didn’t send the invitation.'];
    for (const bom of ["she didn't send the invitation", 'She did not send the invitation.', 'she didnt send the invitation']) assert.ok(certo(bom, neg), bom);
    assert.equal(certo('She didn’t sent the invitation.', neg), false, 'o erro clássico não passa');
    assert.equal(certo('Did she sent the invitation?', ['Did she send the invitation?']), false);
});

test('o errado volta no fim da fila, até três vezes', () => {
    const f = criarFila(['a', 'b']);
    f.responder(false);
    assert.equal(f.atual(), 'b');
    f.responder(true);
    assert.equal(f.atual(), 'a');
    assert.equal(f.feitos(), 1);
    f.responder(false); f.responder(false);
    assert.equal(f.atual(), null, 'não prende o aluno para sempre');
    assert.equal(f.deprimeira(), 1);
    assert.deepEqual([...f.errados()], ['a']);
});

const dadosDe = nn => {
    const m = ler(`diplomacy_aula_${nn}.html`).match(/window\.PASSADO_DATA=([\s\S]*?);<\/script>/);
    return JSON.parse(m[1]);
};

test('aulas 5 a 8: verbos novos, frases para mudar e verbos que voltam sem repetir', () => {
    const jaVoltaram = new Set();
    for (const nn of ['05', '06', '07', '08']) {
        const html = ler(`diplomacy_aula_${nn}.html`);
        assert.match(html, /id="tab-passado"/);
        assert.match(html, /\{id:'passado',\s+rotulo:'🔁 Past verbs'\},\n\s+\{id:'traducao'/);
        const d = dadosDe(nn), it = itensDe(d);
        assert.ok(it.escrever.length >= 10 && it.mudar.length >= 8, nn);
        assert.equal(it.voltam.length, 6);
        for (const x of [...it.escrever, ...it.mudar, ...it.voltam]) {
            for (const a of x.aceitas) assert.ok(certo(a, x.aceitas));
            assert.ok(x.pt && x.certa && x.diga && !/undefined|___/.test(x.certa + x.diga), nn + ': ' + x.rotulo);
        }
        for (const v of d.voltam) {
            assert.equal(jaVoltaram.has(v.base), false, v.base + ' já voltou numa aula anterior');
            jaVoltaram.add(v.base);
        }
    }
    for (const nn of ['01', '02', '03', '04']) assert.doesNotMatch(ler(`diplomacy_aula_${nn}.html`), /tab-passado|treino-passado/);
});
