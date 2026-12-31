#!/usr/bin/env node
/**
 * build-aula-conversa.mjs — monta a aula de CONVERSAÇÃO de revisão de um curso.
 *
 *   node scripts/build-aula-conversa.mjs scripts/diplomacy09-conversa.json
 *
 * É um molde diferente das aulas normais (pedido do Luis, 24/dez/2026): não ensina
 * conteúdo novo, revisa as últimas aulas do curso em 8 etapas montadas pelo
 * aula-conversa.js (Remember? → Verb Sprint → Listening só em áudio → Build the scene
 * → Error detective → What would you say? → Coffee with Andrei → Homework).
 *
 * A página leva, além do window.CONVERSA (os dados inteiros), arrays com os nomes que o
 * resto do site já lê:
 *   - VOCAB_DATA, EXPR_DATA, PADROES_DATA e window.PASSADO_DATA → a folha em PDF
 *     (scripts/gera-folha-aula.mjs);
 *   - LISTEN_FALAS (quem + fala) e CONV_TURNOS (perguntas) → api/aulas-contexto.json, o
 *     material da Yara na ligação e no chat da aula (scripts/gera-contexto-aulas.js).
 * Depois deste script: gera-folha-aula.mjs, npm run aulas:contexto e npm run build:css.
 */
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const arq = process.argv[2];
if (!arq) { console.error('uso: node scripts/build-aula-conversa.mjs scripts/<curso>NN-conversa.json'); process.exit(1); }
const D = JSON.parse(fs.readFileSync(path.resolve(arq), 'utf8'));
const NN = String(D.aula).padStart(2, '0');
const slug = `${D.familia}_${NN}`;
const destino = path.join(RAIZ, `${slug}.html`);

// ── Conferências: a aula não sai com dado quebrado ─────────────────────────────
const erros = [];
const ok = (c, m) => { if (!c) erros.push(m); };
const PROIBIDA = /gram[aá]tic|grammar/i;
ok(!PROIBIDA.test(JSON.stringify(D)), 'a palavra proibida (gramática/grammar) apareceu no conteúdo');
ok(D.seo.descricao.length >= 50 && !/"/.test(D.seo.descricao), 'descrição SEO com 50+ caracteres e sem aspas retas');
const L = D.listening;
const palavrasAudio = L.partes.flatMap(p => p.frases).map(f => f.en).join(' ').split(/\s+/).length;
ok(palavrasAudio >= 150 && palavrasAudio <= 260, `listening com ${palavrasAudio} palavras (150 a 260)`);
L.partes.forEach((p, i) => p.frases.forEach((f, j) => ok((f.tts || f.en).length <= 280, `parte ${i + 1}, frase ${j + 1}: mais de 280 caracteres para a voz`)));
let nPerg = 0;
L.etapas.forEach(e => e.perguntas.forEach(q => {
  nPerg++;
  ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < q.opts.length, `pergunta "${q.q}": resposta fora das opções`);
  ok(L.partes[q.prova[0]] && L.partes[q.prova[0]].frases[q.prova[1]], `pergunta "${q.q}": frase de prova não existe`);
  if (e.tocar === 'partes') ok(Number.isInteger(q.parte) && L.partes[q.parte], `pergunta "${q.q}": sem parte`);
}));
ok(nPerg >= 6, 'listening com pelo menos 6 perguntas');
ok(L.partes[L.ditado.parte] && L.partes[L.ditado.parte].frases[L.ditado.frase], 'frase do ditado não existe');
const textoAudio = L.partes.flatMap(p => p.frases).map(f => f.en).join(' ');
(L.destaques || []).forEach(d => ok(textoAudio.includes(d), `destaque "${d}" não está no áudio`));
D.cena.itens.forEach((it, i) => ok(it.pecas.length >= 3 && it.erradas.every(e => !it.pecas.includes(e)), `cena ${i + 1}: peças`));
D.detetive.itens.forEach((it, i) => {
  ok(it.erro >= 0 && it.erro < it.partes.length, `detetive ${i + 1}: erro fora da frase`);
  ok(it.ans >= 0 && it.ans < it.opts.length, `detetive ${i + 1}: resposta fora das opções`);
  const montada = it.partes.map((p, k) => (k === it.erro ? it.opts[it.ans] : p)).join(' ');
  ok(montada === it.certa, `detetive ${i + 1}: "${montada}" ≠ "${it.certa}"`);
});
D.escolha.itens.forEach((it, i) => ok(it.ans >= 0 && it.ans < it.opts.length, `escolha ${i + 1}: resposta fora das opções`));
if (D.sprint.itens) {
  // Sprint genérico (Agro 27): {som, mostra?, pede, ans, aceitas?, ex, aula}.
  ok(D.sprint.itens.length >= 8, 'sprint com 8+ itens');
  D.sprint.itens.forEach((it, i) => ok(it.som && it.pede && it.ans && it.ex && D.revisa.includes(it.aula), `sprint ${i + 1}: falta som, pede, ans, ex ou aula revisada`));
  ok(new Set(D.sprint.itens.map(it => it.som)).size === D.sprint.itens.length, 'sprint: item repetido');
} else ok(new Set(D.sprint.verbos.map(v => v.base)).size === D.sprint.verbos.length, 'sprint: verbo repetido');
D.conversa.turnos.forEach((t, i) => (t.procura || []).forEach(p => { try { new RegExp(p.re, 'i'); } catch (e) { erros.push(`conversa ${i + 1}: regex inválida ${p.re}`); } }));
// Toda frase-modelo da conversa tem que mostrar ao menos uma peça que o turno procura.
D.conversa.turnos.forEach((t, i) => { if (t.procura) ok(t.procura.some(p => new RegExp(p.re, 'i').test(' ' + t.modelo.toLowerCase() + ' ')), `conversa ${i + 1}: o modelo não usa nada do que o turno procura`); });
ok(D.conversa.turnos.length >= 4, 'conversa com 4+ turnos');
if (erros.length) { console.error('✗ ' + slug + '\n  - ' + erros.join('\n  - ')); process.exit(1); }

// ── Página ────────────────────────────────────────────────────────────────────
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonNoScript = o => JSON.stringify(o).replace(/</g, '\\u003c');
const url = `https://www.capyenglish.com.br/${slug}.html`;
const H = D.hero;
const POS = [['top:10%;left:3%', '0s', 20], ['top:60%;left:7%', '.7s', 20], ['top:20%;left:15%', '1.3s', 15], ['top:70%;left:22%', '.4s', 20],
  ['top:5%;right:22%', '.9s', 20], ['top:55%;right:15%', '1.6s', 15], ['top:30%;right:5%', '.2s', 20], ['top:75%;right:28%', '1s', 20]];
const flutuantes = POS.map(([pos, atraso, op], i) => `    <span class="absolute ${i % 2 ? 'text-4xl' : 'text-5xl'} float-emoji opacity-${op}" style="${pos};animation-delay:${atraso}">${H.flutuantes[i % H.flutuantes.length]}</span>`).join('\n');

const VOCAB_DATA = D.vocab.map(v => ({ en: v.en, pt: v.pt, ex: v.ex }));
const EXPR_DATA = D.expressoes.map(e => ({ expr: e.expr, pt: e.pt }));
const PADROES_DATA = D.recap.padroes.map(p => ({ titulo: p.titulo, certo: p.exemplos }));
const LISTEN_FALAS = L.partes.flatMap(p => p.frases).map(f => ({ who: L.quem || 'clara', en: f.en }));
const CONV_TURNOS = D.conversa.turnos.map(t => ({ q: t.q }));
const porAula = (D.sprint.verbos || []).length ? D.revisa.map(n => ({ titulo: 'Aula ' + n, verbos: D.sprint.verbos.filter(v => v.aula === n).map(v => ({ base: v.base, passado: v.passado, pt: v.pt, ex: v.ex })) })) : [];

const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8"/>
<meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate"/>
<meta http-equiv="Pragma" content="no-cache"/>
<meta http-equiv="Expires" content="0"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(D.seo.titulo)}</title>
<meta name="description" content="${esc(D.seo.descricao)}"/>
<link rel="canonical" href="${url}"/>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block" rel="stylesheet"/>
<style>
*{font-family:'Plus Jakarta Sans',sans-serif}
@keyframes floatEmoji{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-12px) rotate(5deg)}}
.float-emoji{animation:floatEmoji 3s ease-in-out infinite}
@keyframes fadeIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
.fade-in{animation:fadeIn .35s ease both}
.prog-dot{width:10px;height:10px;border-radius:50%;transition:all .3s;display:inline-block}
.rota-trilho{height:4px;background:#e2e8f0}
.rota-preenche{height:100%;background:linear-gradient(90deg,#059669,#16a34a);transition:width .4s cubic-bezier(.4,0,.2,1)}
.rota-item{display:flex;align-items:center;gap:.75rem;width:100%;padding:.7rem .9rem;border-radius:.85rem;text-align:left;transition:background .15s}
.rota-item:hover{background:#f0fdf4}
.rota-item[aria-current="true"]{background:#ecfdf5;box-shadow:inset 0 0 0 2px #6ee7b7}
.rota-num{width:26px;height:26px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:.7rem;flex-shrink:0}
/* Aula de conversação (aula-conversa.js) */
.cv-som{flex-shrink:0;min-width:2.25rem;height:2.25rem;padding:0 .6rem;border-radius:999px;background:#ecfdf5;color:#047857;font-weight:900;font-size:.85rem;transition:transform .15s}
.cv-som:active{transform:scale(.94)}
.cv-tag{display:inline-block;font-size:.65rem;font-weight:900;letter-spacing:.04em;text-transform:uppercase;padding:.2rem .55rem;border-radius:999px;background:#e0e7ff;color:#1e3a8a;margin-left:.25rem}
.cv-chip{display:inline-block;padding:.35rem .75rem;border-radius:999px;background:#f1f5f9;color:#0f172a;font-size:.85rem}
.cv-chip-btn{font-weight:700;color:#1e3a8a;background:#eef2ff;transition:transform .12s}
.cv-chip-btn:active{transform:scale(.96)}
.cv-input{border:2px solid #e2e8f0;border-radius:1rem;padding:.7rem 1rem;font-size:1rem;outline:none;background:#fff;min-width:9rem}
.cv-input:focus{border-color:#34d399}
.cv-fb{border-radius:1rem;padding:.9rem 1rem;margin-top:.75rem}
.cv-fb-ok{background:#ecfdf5;color:#065f46}
.cv-fb-no{background:#fff7ed;color:#7c2d12}
.cv-op{width:100%;text-align:left;padding:.8rem 1rem;border-radius:1rem;border:2px solid #e2e8f0;background:#fff;font-weight:700;color:#001f3f;transition:border-color .15s,transform .1s}
.cv-op:not(:disabled):hover{border-color:#6ee7b7}
.cv-op:not(:disabled):active{transform:scale(.98)}
.cv-op:disabled{cursor:default}
.cv-op-ok{border-color:#10b981;background:#ecfdf5}
.cv-op-ok::before{content:'✓ ';color:#047857}
.cv-op-no{border-color:#ba1a1a;background:#fef2f2}
.cv-op-no::before{content:'✗ ';color:#ba1a1a}
.cv-q{padding:1rem 0;border-top:1px solid #f1f5f9}
.cv-parte{padding:1rem;border-radius:1.5rem;background:#f8fafc;margin-bottom:1rem}
.cv-ctrl{position:sticky;top:76px;z-index:30;display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;padding:.6rem .8rem;border-radius:1.5rem;background:rgba(255,255,255,.95);box-shadow:0 2px 10px rgba(0,31,63,.08);margin-bottom:1.25rem}
.cv-placar{text-align:center;padding:1.25rem;border-radius:1.5rem;background:linear-gradient(135deg,#ecfdf5,#eef2ff);color:#001f3f}
.cv-mark{background:#fef3c7;color:#001f3f;border-radius:.3rem;padding:0 .15rem;font-weight:700}
.cv-w-ok{color:#047857;font-weight:700}
.cv-w-falta{color:#ba1a1a;font-weight:800;text-decoration:underline}
.cv-reconte{padding:1rem;border-radius:1rem;background:#eef2ff}
.cv-ans{min-height:3.5rem;display:flex;flex-wrap:wrap;gap:.5rem;padding:.75rem;border-radius:1rem;background:#f8fafc;border:2px dashed #cbd5e1;margin-bottom:.75rem;align-items:center}
.cv-bank{display:flex;flex-wrap:wrap;gap:.5rem}
.cv-tile{padding:.6rem .9rem;border-radius:.9rem;background:#fff;border:2px solid #e2e8f0;font-weight:700;color:#001f3f;box-shadow:0 2px 0 #e2e8f0;transition:transform .1s}
.cv-tile:active{transform:translateY(2px);box-shadow:none}
.cv-tile-on{background:#ecfdf5;border-color:#6ee7b7}
.cv-tile-erro{background:#fef2f2;border-color:#ba1a1a;text-decoration:line-through}
.cv-chat{display:flex;flex-direction:column;gap:.6rem}
.cv-bolha{max-width:88%;border-radius:1.25rem;padding:.8rem 1rem;animation:fadeIn .3s ease both}
.cv-bolha-a{align-self:flex-start;background:#001f3f;color:#fff}
.cv-bolha-a .cv-som{background:rgba(255,255,255,.15);color:#fff}
.cv-bolha-eu{align-self:flex-end;background:#ecfdf5;color:#064e3b}
.cv-link{font-size:.75rem;font-weight:800;text-decoration:underline;opacity:.8}
.cv-modelo{margin-top:.75rem;padding:1rem;border-radius:1rem;background:#f8fafc}
.cv-carta{text-align:center;padding:.8rem .4rem;border-radius:1rem;background:#f8fafc;border:2px solid #e2e8f0}
@keyframes cvSobe{0%{opacity:0;transform:translate(-50%,10px)}20%{opacity:1;transform:translate(-50%,0)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-30px)}}
.cv-xp{position:fixed;left:50%;bottom:110px;z-index:80;background:#10b981;color:#fff;font-weight:900;padding:.6rem 1.2rem;border-radius:999px;box-shadow:0 8px 24px rgba(16,185,129,.35);animation:cvSobe 1.6s ease both;pointer-events:none}
@media (prefers-reduced-motion:reduce){.fade-in,.cv-bolha,.cv-xp,.float-emoji{animation:none}}
</style>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=cap1"/>
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png?v=cap1"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=cap1"/>
<meta property="og:type" content="website"/>
<meta property="og:site_name" content="Capy Yara English"/>
<meta property="og:locale" content="pt_BR"/>
<meta property="og:url" content="${url}"/>
<meta property="og:title" content="${esc(D.seo.titulo)}"/>
<meta property="og:description" content="${esc(D.seo.descricao)}"/>
<meta property="og:image" content="https://www.capyenglish.com.br/og-cover.png?v=og2"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="A Yara, capivara professora, ao lado da frase Aprenda inglês conversando."/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${esc(D.seo.titulo)}"/>
<meta name="twitter:description" content="${esc(D.seo.descricao)}"/>
<meta name="twitter:image" content="https://www.capyenglish.com.br/og-cover.png?v=og2"/>
<script src="analytics.js?v=meta1" defer></script>
<script src="https://cdn.tailwindcss.com"></script>
<script>tailwind.config={theme:{extend:{colors:{navy:'#001f3f'},fontFamily:{sans:['Plus Jakarta Sans','sans-serif']}}}}</script>
</head>
<body class="bg-slate-50 min-h-screen">
<div id="top-nav-placeholder"></div>
<div id="side-nav-placeholder"></div>
<main class="md:pl-24 pb-32 md:pb-10">

<!-- HERO -->
<div class="relative overflow-hidden bg-gradient-to-br from-navy via-emerald-950 to-green-900 text-white">
  <div class="absolute inset-0 pointer-events-none select-none">
${flutuantes}
  </div>
  <div class="relative max-w-5xl mx-auto px-6 py-12">
    <div class="flex items-center gap-3 flex-wrap mb-5">
      <a href="${D.hub}" class="inline-flex items-center gap-1 text-white/60 hover:text-white text-sm font-bold transition-colors">← ${esc(D.hubNome)}</a>
    </div>
    <div class="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 rounded-full px-4 py-1 text-sm font-black text-emerald-300 mb-3">${esc(H.badge)}</div>
    <h1 class="text-4xl md:text-5xl font-black mb-2 leading-tight">${H.emoji} ${esc(H.titulo1)}<br><span class="text-emerald-300">${esc(H.titulo2)}</span></h1>
    <p class="text-white/60 text-base mb-5 max-w-lg">${esc(H.sub)}</p>
    <div class="flex flex-wrap gap-2 mb-6">
${H.tags.map(t => `      <span class="bg-white/10 border border-white/20 rounded-full px-3 py-1 text-sm font-bold">${esc(t)}</span>`).join('\n')}
    </div>
    <div class="flex items-center gap-3">
      <div class="flex gap-1.5 w-40" id="section-dots"></div>
      <span class="text-white/40 text-xs" id="section-label">0 / 8 etapas feitas</span>
    </div>
  </div>
</div>

<!-- BARRA DO PERCURSO -->
<div class="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-100 shadow-sm">
  <div class="rota-trilho"><div class="rota-preenche" id="rota-preenche" style="width:0%"></div></div>
  <div class="max-w-5xl mx-auto px-4 py-2.5 flex items-center gap-3">
    <button id="rota-indice-btn" type="button" onclick="toggleIndice()" class="flex items-center gap-1.5 text-slate-500 hover:text-emerald-600 font-black text-xs px-2 py-1.5 rounded-lg hover:bg-emerald-50 transition-colors" aria-expanded="false" aria-controls="rota-indice">
      <span class="material-symbols-outlined text-lg" style="display:inline-block;width:1em;overflow:hidden;white-space:nowrap;flex-shrink:0">menu</span> Índice
    </button>
    <div class="flex-1 min-w-0">
      <p class="font-black text-navy text-sm truncate" id="rota-titulo">${esc((D.rotulos && D.rotulos.recap) || '🔁 Remember?')}</p>
      <p class="text-[11px] text-slate-400 font-bold" id="rota-passo">Passo 1 de 8</p>
    </div>
    <button type="button" onclick="passoAnterior()" id="rota-voltar" class="w-9 h-9 rounded-xl border-2 border-slate-200 text-slate-400 hover:border-emerald-300 hover:text-emerald-600 flex items-center justify-center transition-colors disabled:opacity-30" aria-label="Seção anterior">
      <span class="material-symbols-outlined text-lg" style="display:inline-block;width:1em;overflow:hidden;white-space:nowrap;flex-shrink:0">chevron_left</span>
    </button>
    <button type="button" onclick="proximoPasso()" id="rota-avancar" class="w-9 h-9 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-30" aria-label="Próxima seção">
      <span class="material-symbols-outlined text-lg" style="display:inline-block;width:1em;overflow:hidden;white-space:nowrap;flex-shrink:0">chevron_right</span>
    </button>
  </div>
  <div id="rota-indice" class="hidden border-t border-slate-100 bg-white">
    <div class="max-w-5xl mx-auto px-3 py-2 grid sm:grid-cols-2 gap-1" id="rota-indice-lista"></div>
  </div>
</div>

<div class="max-w-5xl mx-auto px-4 md:px-6 py-8">
<noscript><p class="text-center text-slate-500">Esta aula precisa do JavaScript ligado.</p></noscript>
<div id="tab-recap" class="tab-content fade-in"></div>
<div id="tab-sprint" class="tab-content fade-in hidden"></div>
<div id="tab-listening" class="tab-content fade-in hidden"></div>
<div id="tab-cena" class="tab-content fade-in hidden"></div>
<div id="tab-detetive" class="tab-content fade-in hidden"></div>
<div id="tab-escolha" class="tab-content fade-in hidden"></div>
<div id="tab-conversa" class="tab-content fade-in hidden"></div>
<div id="tab-homework" class="tab-content fade-in hidden">
  <div id="hw-conteudo"></div>
  <button type="button" id="hw-entregar" onclick="submitHomeworkConversa(this)" class="mt-2 w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black py-4 rounded-2xl hover:scale-105 transition-all shadow-sm text-base disabled:opacity-40">✓ Entregar a lição +75 XP</button>
  <p id="hw-aviso" class="text-sm text-red-700 font-bold mt-2 text-center"></p>
  <div id="hw-feito" class="hidden mt-4 bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-5 text-center"></div>
</div>
</div>
</main>
<div id="mobile-nav-placeholder"></div>

<script src="capy-skins.js?v=skins2"></script>
<script src="auth-secure.js?v=sexp1"></script>
<script src="store.js?v=j2312"></script>
<script src="streak-overlay.js?v=land1"></script>
<script src="components.js?v=j2312"></script>
<script>
Components.mount('top-nav-placeholder', Components.renderTopNav('classes'));
Components.mount('side-nav-placeholder', Components.renderSideNav('classes'));
Components.mount('mobile-nav-placeholder', Components.renderMobileNav('classes'));
</script>
<script>window.YARA_WIDGET={lang:'en',lessonTitle:${JSON.stringify(H.titulo1 + ' ' + H.titulo2)},lessonNum:${D.aula},course:${JSON.stringify(D.curso)}};</script>
<script src="yara-widget.js?v=yw14"></script>
<script src="voz-capy.js?v=vc3"></script>
<!-- Dados da aula. Os nomes VOCAB_DATA, EXPR_DATA, PADROES_DATA e PASSADO_DATA são os que a folha em PDF lê;
     LISTEN_FALAS e CONV_TURNOS alimentam o material da Yara (api/aulas-contexto.json). -->
<script>
const VOCAB_DATA=${jsonNoScript(VOCAB_DATA)};
const EXPR_DATA=${jsonNoScript(EXPR_DATA)};
const PADROES_DATA=${jsonNoScript(PADROES_DATA)};
const LISTEN_FALAS=${jsonNoScript(LISTEN_FALAS)};
const CONV_TURNOS=${jsonNoScript(CONV_TURNOS)};
window.CONVERSA=${jsonNoScript(D)};
</script>
${porAula.length ? `<script>window.PASSADO_DATA=${jsonNoScript({ grupos: porAula })};</script>` : ''}
<script>
// Entrega do Homework: o aula-conversa.js confere os textos; se a entrega vale, o botão
// desabilita e o components.js (autoEnviarLicaoDeCasa) manda as respostas ao professor.
function submitHomeworkConversa(btn) {
  if (!window.__capyConversaEntregar || !window.__capyConversaEntregar(btn)) return;
  btn.disabled = true;
}
</script>
<script src="aula-conversa.js?v=cv2"></script>
<script src="tela-cheia.js?v=tc1"></script>
<script src="folha-da-aula.js?v=fa1" data-pdf="assets/pdf/${slug}-folha.pdf"></script>
</body>
</html>
`;
fs.writeFileSync(destino, html);
console.log(`✓ ${slug}.html  (${palavrasAudio} palavras no listening, ${nPerg} perguntas, ${D.cena.itens.length} cenas, ${D.detetive.itens.length} erros, ${D.escolha.itens.length} situações, ${D.conversa.turnos.length} turnos)`);
