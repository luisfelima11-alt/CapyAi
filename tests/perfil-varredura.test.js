// Varredura de 19/dez/2026 (perfil, ajustes e hub de Medicina).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('Progresso: zerar tudo passa pela verificação dos pais em Ajustes', () => {
  const prog = ler('progress.html');
  assert.doesNotMatch(prog, /Store\.resetProgress\(/, 'progress.html zera sem a verificação dos pais');
  assert.match(prog, /settings\.html#reset/);
  const ajustes = ler('settings.html');
  assert.match(ajustes, /<section id="reset"/);
  assert.match(ajustes, /function resetProgress\(\) \{\s*openParentGate\(/);
});

test('Jornada: visitante é convidado a entrar, não a "atualizar a página"', () => {
  const js = ler('capy-ranks.js');
  const i = js.indexOf('owner = identity(session);');
  assert.ok(i > 0);
  const trecho = js.slice(i, i + 600);
  assert.match(trecho, /if \(!owner\) \{[\s\S]*Entre na sua conta/);
});

test('Hub de Medicina: o índice é anunciado como Medical English', () => {
  assert.doesNotMatch(ler('classes_med.html'), /aria-label="Todas as aulas do curso Agro English"/);
});

test('Ajustes: sem textos em inglês nos títulos, botões e avisos', () => {
  const s = ler('settings.html');
  for (const t of ['Enter your name', 'Sign Out', 'Resetting will delete', 'Are you sure? All XP', 'Progress reset!', 'Quinze jeitos']) {
    assert.ok(!s.includes(t), `ainda aparece: ${t}`);
  }
});
