#!/usr/bin/env node
// Gera o CSS do Tailwind de cada página e tira o Tailwind do navegador (18/dez/2026).
//
// Por quê: as páginas carregavam https://cdn.tailwindcss.com, que baixa ~400 KB de JS e
// monta o CSS no celular a cada página aberta. Trocar de página pelo menu ficava lento.
// Agora o CSS sai pronto daqui, um arquivo por configuração (o `tailwind.config` de cada
// página), em assets/css/tw/<nome>.css, e fica no cache do celular.
//
// Uso:
//   node scripts/build-site-css.mjs          gera os CSS e troca as tags das páginas
//   node scripts/build-site-css.mjs --check  só confere: falha se algo estiver velho
//
// Página nova ou gerada com o <script src="https://cdn.tailwindcss.com"> e o
// `tailwind.config = {...}`: rode este script e ela passa a usar o CSS pronto.
// Página que já usa o CSS pronto guarda a configuração no comentário
// <!-- tailwind-config: {...} -->, para a próxima geração saber qual é.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAIDA = path.join(RAIZ, 'assets/css/tw');
const CHECAR = process.argv.includes('--check');

// Páginas endurecidas já usam o security-pages.css e não entram aqui.
const CDN_RE = /<script\s+src="https:\/\/cdn\.tailwindcss\.com(?:\?plugins=([^"]*))?"\s*>\s*<\/script>\s*\n?/;
const CONFIG_RE = /<script\b[^>]*>\s*(?:window\.)?tailwind\.config\s*=([\s\S]*?)<\/script>\s*\n?/;
const MARCA_RE = /<!-- tailwind-config: (.*?) -->\n?/;
const LINK_RE = /<link rel="stylesheet" href="\/assets\/css\/tw\/[a-z0-9-]+\.css\?v=[a-f0-9]+" data-tw\/>\n?/;

// Classes montadas em JS com `${}` (o leitor do Tailwind não as vê no código).
// Conferido em 18/dez: self-study.js (cor da correção), aula_23.html (chunks) e
// study_plan.html (tipo de atividade). Nova classe montada assim? Ponha aqui.
const SAFELIST = [
  { pattern: /^(bg|text|border)-(emerald|amber|red|violet|purple|blue|slate)-(50|200|500|600|700)$/, variants: ['hover'] },
];

// Todo script que monta marcação pode estar em qualquer página (menu, Yara, skins...).
const CONTEUDO_COMUM = ['*.js', 'assets/js/**/*.js', 'data/**/*.json'];

function lerConfig(js) {
  const ctx = { tailwind: {}, window: {} };
  ctx.window.tailwind = ctx.tailwind;
  vm.runInNewContext(`tailwind.config = ${js}`, ctx, { timeout: 1000 });
  return ctx.tailwind.config || ctx.window.tailwind.config || {};
}

// JSON estável (chaves em ordem) para agrupar páginas com a mesma configuração.
function estavel(v) {
  if (Array.isArray(v)) return `[${v.map(estavel).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${estavel(v[k])}`).join(',')}}`;
  }
  if (typeof v === 'function') throw new Error('tailwind.config com função não é suportado');
  return JSON.stringify(v);
}

const paginas = fs.readdirSync(RAIZ).filter((f) => f.endsWith('.html')).sort();
const grupos = new Map(); // chave -> { config, plugins, paginas: [] }
const porPagina = new Map();

for (const pagina of paginas) {
  const html = fs.readFileSync(path.join(RAIZ, pagina), 'utf8');
  let config;
  let plugins;
  const cdn = html.match(CDN_RE);
  const marca = html.match(MARCA_RE);
  if (cdn) {
    plugins = (cdn[1] || '').split(',').filter(Boolean).sort();
    const bloco = html.match(CONFIG_RE);
    config = bloco ? lerConfig(bloco[1].trim().replace(/;\s*$/, '')) : {};
  } else if (marca) {
    ({ config, plugins } = JSON.parse(marca[1]));
  } else {
    continue;
  }
  const chave = estavel({ config, plugins });
  if (!grupos.has(chave)) grupos.set(chave, { config, plugins, paginas: [] });
  grupos.get(chave).paginas.push(pagina);
  porPagina.set(pagina, chave);
}

// O grupo com mais páginas se chama "site"; os outros, "site-<hash da configuração>".
const ordem = [...grupos.entries()].sort((a, b) => b[1].paginas.length - a[1].paginas.length);
ordem.forEach(([chave, g], i) => {
  g.nome = i === 0 ? 'site' : `site-${crypto.createHash('sha256').update(chave).digest('hex').slice(0, 8)}`;
});

const cli = path.join(RAIZ, 'node_modules/tailwindcss/lib/cli.js');
if (!fs.existsSync(cli)) {
  console.error('Falta o Tailwind: rode `npm ci` antes.');
  process.exit(1);
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'capy-tw-'));
const entrada = path.join(tmp, 'in.css');
fs.writeFileSync(entrada, '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');

const problemas = [];
if (!CHECAR) fs.mkdirSync(SAIDA, { recursive: true });
const esperados = new Set();

for (const [, g] of ordem) {
  const pluginsReq = g.plugins.map((p) => {
    if (p === 'forms') return "require('@tailwindcss/forms')";
    if (p === 'container-queries') return "require('@tailwindcss/container-queries')";
    throw new Error(`plugin do Tailwind desconhecido: ${p}`);
  });
  const conteudo = [...g.paginas, ...CONTEUDO_COMUM].map((p) => path.join(RAIZ, p));
  const cfg = path.join(tmp, `${g.nome}.config.cjs`);
  fs.writeFileSync(cfg, [
    `module.paths.unshift(${JSON.stringify(path.join(RAIZ, 'node_modules'))});`,
    `const base = ${JSON.stringify(g.config)};`,
    'module.exports = {',
    '  ...base,',
    `  content: ${JSON.stringify(conteudo)},`,
    `  safelist: [...(base.safelist || []), ${SAFELIST.map((s) => `{ pattern: ${s.pattern}, variants: ${JSON.stringify(s.variants)} }`).join(', ')}],`,
    `  plugins: [${pluginsReq.join(', ')}],`,
    '};',
  ].join('\n'));
  const destino = path.join(tmp, `${g.nome}.css`);
  execFileSync(process.execPath, [cli, '-c', cfg, '-i', entrada, '-o', destino, '--minify'], { stdio: 'pipe' });
  const css = fs.readFileSync(destino, 'utf8');
  g.css = css;
  g.versao = crypto.createHash('sha256').update(css).digest('hex').slice(0, 10);
  const final = path.join(SAIDA, `${g.nome}.css`);
  esperados.add(`${g.nome}.css`);
  if (CHECAR) {
    if (!fs.existsSync(final) || fs.readFileSync(final, 'utf8') !== css) problemas.push(`assets/css/tw/${g.nome}.css está velho`);
  } else {
    fs.writeFileSync(final, css);
  }
}

for (const pagina of porPagina.keys()) {
  const g = grupos.get(porPagina.get(pagina));
  const arq = path.join(RAIZ, pagina);
  const antes = fs.readFileSync(arq, 'utf8');
  let html = antes.replace(CDN_RE, '').replace(CONFIG_RE, '').replace(MARCA_RE, '').replace(LINK_RE, '');
  const marca = `<!-- tailwind-config: ${JSON.stringify({ config: g.config, plugins: g.plugins })} -->`;
  const link = `<link rel="stylesheet" href="/assets/css/tw/${g.nome}.css?v=${g.versao}" data-tw/>`;
  // No fim do <head>, onde o Tailwind do navegador punha o <style> dele: a ordem da cascata fica igual.
  html = html.replace('</head>', `${marca}\n${link}\n</head>`);
  if (html !== antes) {
    if (CHECAR) problemas.push(`${pagina} precisa do CSS pronto (rode node scripts/build-site-css.mjs)`);
    else fs.writeFileSync(arq, html);
  }
}

if (CHECAR) {
  for (const f of fs.existsSync(SAIDA) ? fs.readdirSync(SAIDA) : []) {
    if (!esperados.has(f)) problemas.push(`assets/css/tw/${f} não é usado por nenhuma página`);
  }
} else {
  for (const f of fs.readdirSync(SAIDA)) if (!esperados.has(f)) fs.rmSync(path.join(SAIDA, f));
}
fs.rmSync(tmp, { recursive: true, force: true });

const resumo = ordem.map(([, g]) => `${g.nome}: ${g.paginas.length} páginas, ${Math.round(g.css.length / 1024)} KB`);
if (CHECAR) {
  if (problemas.length) {
    console.error(problemas.join('\n'));
    process.exit(1);
  }
  console.log('CSS do Tailwind em dia.');
} else {
  console.log(resumo.join('\n'));
}
