/**
 * Gera data/trilha-xp.json: o XP de cada lição da trilha diária, { "<id>": xp }.
 *
 * POR QUÊ (dez/2026): a trilha (learn.html) promete "🏆 Earn N XP" por dia, com
 * N = Math.ceil(TRAIL.xp / 4). O lessons.html pagava Math.ceil((currentLesson.xp || 50) / 4),
 * mas nenhum data/lessons/<id>.json tem `xp`: todo dia pagava 13, prometendo de 8 a 90.
 * A fonte do XP continua sendo o TRAIL do learn.html; este arquivo é só a cópia que
 * o lessons.html consegue ler. `tests/trilha-codigo.spec.js` abre o learn.html e
 * falha se o TRAIL e este arquivo divergirem.
 *
 * Rode depois de mexer no `xp` do TRAIL, no lessons_tr_data.js ou no
 * trail-language-catalog.js:
 *   node scripts/build-trilha-xp.js
 * e troque a etiqueta `?v=` do fetch('data/trilha-xp.json…') no lessons.html.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'learn.html'), 'utf8');

// 1. O array estático do learn.html (JSON entre "const TRAIL = [" e a linha "];").
const ini = html.indexOf('const TRAIL = [');
if (ini < 0) throw new Error('não achei o const TRAIL no learn.html');
const abre = html.indexOf('[', ini);
const fecha = html.indexOf('\n];', abre);
const trail = JSON.parse(html.slice(abre, fecha + 2));

// 2. O turco entra no TRAIL pelo learn.html com xp fixo de 40 (o mesmo push de lá).
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'lessons_tr_data.js'), 'utf8') + ';window.LESSONS_TR = LESSONS_TR;', ctx);
const xpDoTurco = html.match(/TRAIL\.push\(\.\.\.window\.LESSONS_TR\.map[\s\S]*?xp:\s*(\d+)/);
if (!xpDoTurco) throw new Error('não achei o xp do turco no learn.html');
for (const l of ctx.window.LESSONS_TR || []) trail.push({ id: l.id, xp: Number(xpDoTurco[1]) });

// 3. Espanhol e italiano (trail-language-catalog.js).
vm.runInContext(fs.readFileSync(path.join(ROOT, 'trail-language-catalog.js'), 'utf8'), ctx);
for (const curso of ctx.window.CapyLanguageTrails || []) trail.push(...curso.lessons);

const xp = {};
for (const l of trail) {
  if (!Number.isFinite(l.xp) || l.xp <= 0) throw new Error('lição ' + l.id + ' sem xp no TRAIL');
  xp[l.id] = l.xp;
}
const saida = path.join(ROOT, 'data', 'trilha-xp.json');
fs.writeFileSync(saida, JSON.stringify(xp) + '\n');
console.log('data/trilha-xp.json: ' + Object.keys(xp).length + ' lições');
