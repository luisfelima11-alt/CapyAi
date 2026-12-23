// Number Quest e Capy Noel: Entrega de Presentes (varredura de 19/dez/2026).
// 1) As alternativas de cada pergunta precisam ter 4 valores possíveis; senão o
//    `while (opts.size < 4)` nunca termina e a aba congela (Number Quest, n = 1).
// 2) Timers de "próxima pergunta"/"próxima rodada" precisam ser cancelados ao trocar
//    de modo ou tocar em Sair; senão a partida continua escondida e paga XP.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const nq = fs.readFileSync(path.join(RAIZ, 'number_quest.html'), 'utf8');
const sg = fs.readFileSync(path.join(RAIZ, 'santa_gift_rush_game.html'), 'utf8');

test('Number Quest: todo laço de alternativas tem pelo menos 4 valores possíveis', () => {
    // Pega cada "opts.add(Math.max(1, X + Math.floor(Math.random()*K) - D))" e confere
    // o pior caso, X = 1: valores possíveis = max(1, 1 + i - D) para i em 0..K-1.
    const re = /opts\.add\(Math\.max\(1,\s*\w+\s*\+\s*Math\.floor\(Math\.random\(\)\*(\d+)\)\s*-\s*(\d+)\)\)/g;
    let m, achou = 0;
    while ((m = re.exec(nq))) {
        achou++;
        const K = Number(m[1]), D = Number(m[2]);
        const vals = new Set();
        for (let i = 0; i < K; i++) vals.add(Math.max(1, 1 + i - D));
        assert.ok(vals.size >= 4, `alternativas com *${K} - ${D} só têm ${vals.size} valores para 1: laço infinito`);
    }
    assert.ok(achou >= 3, 'não achei os laços de alternativas do Number Quest');
});

test('Number Quest: trocar de modo cancela o timer da pergunta/fim pendente', () => {
    assert.match(nq, /function setMode\([^)]*\)\s*\{\s*clearTimeout\(pendingTimer\)/);
    assert.match(nq, /pendingTimer = setTimeout\(showGameOver/);
});

test('Entrega de Presentes: Sair e recomeçar cancelam a próxima rodada', () => {
    const sair = sg.match(/btn-quit'\)\.addEventListener\('click', \(\) => \{([\s\S]*?)\}\);/);
    assert.ok(sair, 'não achei o botão Sair');
    assert.match(sair[1], /clearTimeout\(pendingTimer\)/);
    assert.match(sg, /function startGame\(\)\s*\{\s*clearTimeout\(pendingTimer\)/);
    assert.doesNotMatch(sg, /[^=] setTimeout\((spawnRound|finishGame),/, 'timer de rodada sem guardar em pendingTimer');
});

test('Entrega de Presentes: a tela inicial pede as mesmas 6 entregas que o código', () => {
    assert.match(sg, /correctCount >= 6/);
    assert.doesNotMatch(sg, /Complete 12 entregas/);
});
