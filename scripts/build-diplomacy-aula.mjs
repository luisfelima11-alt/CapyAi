#!/usr/bin/env node
/**
 * build-diplomacy-aula.mjs — monta diplomacy_aula_NN.html a partir do molde.
 *
 *   node scripts/build-diplomacy-aula.mjs 1
 *
 * Irmão do scripts/build-agro-aula.mjs (mesmo molde, mesmas libs). O curso
 * English for Diplomacy troca o hub, a chave de conclusão, os personagens e o
 * rótulo — o desenho da aula é o mesmo.
 *
 * Molde: gpstronic_aula_09.html. Fontes: scripts/diplomacyNN-dialogo.json +
 * scripts/diplomacyNN-conteudo.json
 *
 * Público: adultos da área de Relações Internacionais, Ciência Política,
 * embaixadas e ONGs, com inglês básico (A1+ → A2) que precisam montar frases
 * no trabalho. Por isso o teto de palavras por fala é maior que o do Agro (A0).
 */

import fs from 'node:fs';
import path from 'node:path';
import { blocoGramaticaSlides, checarSlides } from './lib/gramatica-slides.mjs';
import { aplicarHomework, checarHomework } from './lib/homework-plus.mjs';
import { aplicarPreparacao, checarPreparacao } from './lib/preparacao.mjs';

const RAIZ = path.resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const MOLDE = path.join(RAIZ, 'gpstronic_aula_09.html');
const caminhoAudio = (pasta, i) => `/assets/audio/${pasta}/s${String(i + 1).padStart(2, '0')}.mp3`;
const temAudio = (pasta, i) => fs.existsSync(path.join(RAIZ, caminhoAudio(pasta, i).slice(1)));

function entre(t, abre, fecha, novo) {
    const i = t.indexOf(abre);
    if (i < 0) throw new Error(`âncora não encontrada: ${abre.slice(0, 60)}`);
    const j = t.indexOf(fecha, i + abre.length);
    if (j < 0) throw new Error(`fecho não encontrado: ${fecha.slice(0, 60)}`);
    return t.slice(0, i) + novo + t.slice(j);
}

function trocarArray(t, nome, corpoNovo) {
    const decl = new RegExp(`const\\s+${nome}\\s*=\\s*(/\\*[^*]*\\*/)?\\s*\\[`);
    const m = decl.exec(t);
    if (!m) throw new Error(`array não encontrado: ${nome}`);
    const inicio = m.index + m[0].length - 1;
    let d = 0, aspas = null, k = inicio;
    for (; k < t.length; k++) {
        const c = t[k];
        if (aspas) { if (c === '\\') { k++; continue; } if (c === aspas) aspas = null; continue; }
        if (c === '"' || c === "'" || c === '`') { aspas = c; continue; }
        if (c === '[') d++; else if (c === ']') { d--; if (d === 0) break; }
    }
    if (d !== 0) throw new Error(`array não fecha: ${nome}`);
    return t.slice(0, inicio) + '[\n' + corpoNovo + '\n]' + t.slice(k + 1);
}

const j = o => JSON.stringify(o);
// Dado dentro de <script>: "</script>" num texto fecharia a tag antes da hora.
const jsonNoScript = o => JSON.stringify(o).replace(/</g, '\\u003c');

const CONTINUAR = `  <div class="mt-6 pt-6 border-t border-slate-100"><button type="button" onclick="proximoPasso()" class="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-navy text-white font-black px-7 py-3.5 rounded-2xl hover:opacity-90 transition-opacity">Continuar <span class="material-symbols-outlined text-lg">arrow_forward</span></button></div>`;

// Padrão de 12/nov/2026: "How do you say it in English?" e texto com lacunas, montados
// pelo aula-molde.js. Só entram quando o conteudo.json traz `traducao` e `lacunas`
// (todas as aulas deste curso).
const SECAO_TRADUCAO = `<!-- HOW DO YOU SAY IT IN ENGLISH? (padrão de 12/nov/2026, montado pelo aula-molde.js) -->
<div id="tab-traducao" class="tab-content fade-in hidden">
  <h2 class="text-2xl font-black text-navy mb-2">🇧🇷 How do you say it in English?</h2>
  <p class="text-slate-500 text-sm mb-5">Leia a frase em português e escreva em inglês, com as palavras e os padrões da aula. Depois de conferir, a resposta certa aparece escrita.</p>
  <div id="trad-area"></div>
${CONTINUAR}
</div>

`;
const SECAO_LACUNAS = `<!-- COMPLETE THE TEXT (padrão de 12/nov/2026, montado pelo aula-molde.js) -->
<div id="tab-lacunas" class="tab-content fade-in hidden">
  <h2 class="text-2xl font-black text-navy mb-2">🔤 Complete the text</h2>
  <p class="text-slate-500 text-sm mb-5">Um texto com partes faltando. Os pedaços estão na caixa: escolha cada um e encaixe no lugar certo.</p>
  <div id="lacunas-area"></div>
${CONTINUAR}
</div>

`;
// "🔁 Past verbs" (23/dez/2026): treino dos verbos no passado, montado pelo treino-passado.js.
// Só entra quando o conteudo.json traz `passado` (aulas 5 a 8).
const SECAO_PASSADO = `<!-- PAST VERBS (treino de verbos no passado, montado pelo treino-passado.js) -->
<div id="tab-passado" class="tab-content fade-in hidden">
  <h2 class="text-2xl font-black text-navy mb-2">🔁 Past verbs</h2>
  <p class="text-slate-500 text-sm mb-5">Os verbos desta aula no passado: ouça, escreva, mude a frase e relembre os das aulas anteriores.</p>
  <div id="passado-area" style="scroll-margin-top:9rem"></div>
${CONTINUAR}
</div>

`;
// Os verbos das aulas anteriores que voltam. A aula 5 é a primeira do treino e traz os dela
// escritos em `passado.voltam`; da 6 em diante saem da frase de exemplo das aulas passadas,
// 6 por aula, sem repetir os que já voltaram.
function verbosQueVoltam(n, c = lerConteudo(n)) {
    if (c.passado.voltam) return c.passado.voltam;
    const fora = new Set(c.passado.grupos.flatMap(g => g.verbos).map(v => v.base));
    const anteriores = [];
    for (let k = n - 1; k >= 5; k--) {
        const ant = lerConteudo(k);
        verbosQueVoltam(k, ant).forEach(v => fora.add(v.base));
        anteriores.push(ant.passado.grupos.flatMap(g => g.verbos));
    }
    // Uma de cada aula por vez, um verbo de cada grupo por vez.
    const filas = anteriores.map(vs => { const l = vs.filter(v => !fora.has(v.base)); return l.filter((_, i) => i % 2 === 0).concat(l.filter((_, i) => i % 2)); });
    const saida = [];
    for (let i = 0; saida.length < 6 && filas.some(f => f[i]); i++) for (const f of filas) {
        const v = f[i];
        if (v && saida.length < 6 && !saida.some(x => x.base === v.base)) {
            saida.push({ base: v.base, passado: v.passado, frase: v.ex.replace(new RegExp(`\\b${v.passado}\\b`), '___'), pt: v.exPt });
        }
    }
    return saida;
}
const lerConteudo = n => JSON.parse(fs.readFileSync(path.join(RAIZ, `scripts/diplomacy${String(n).padStart(2, '0')}-conteudo.json`), 'utf8'));
const temPadraoNovo = c => Array.isArray(c.traducao) && !!c.lacunas;
const palavras = s => String(s).replace(/<[^>]+>/g, '').trim().split(/\s+/).filter(Boolean).length;

function trocar(t, de, para, oQue) {
    if (!t.includes(de)) throw new Error(`não achei ${oQue} no molde`);
    return t.split(de).join(para);
}

function blocoHero(c) {
    const f = c.hero.flutuantes;
    const pos = [
        'top:10%;left:3%;animation-delay:0s', 'top:60%;left:7%;animation-delay:.7s',
        'top:20%;left:15%;animation-delay:1.3s', 'top:70%;left:22%;animation-delay:.4s',
        'top:5%;right:22%;animation-delay:.9s', 'top:55%;right:15%;animation-delay:1.6s',
        'top:30%;right:5%;animation-delay:.2s', 'top:75%;right:28%;animation-delay:1s',
    ];
    return '  <div class="absolute inset-0 pointer-events-none select-none">\n' + pos.map((p, i) =>
        `    <span class="absolute text-${i % 2 ? 4 : 5}xl float-emoji opacity-${i % 3 === 2 ? 15 : 20}" style="${p}">${f[i % f.length]}</span>`
    ).join('\n') + '\n  </div>\n';
}

function blocoDialogo(c, d) {
    const achar = c.dialogo.achar.map(a =>
        `      <div class="bg-white rounded-xl p-2 border border-emerald-200">✅ <strong>${a}</strong></div>`).join('\n');
    return `<div id="tab-dialogue" class="tab-content fade-in">
  <h2 class="text-2xl font-black text-navy mb-2">${c.dialogo.h2}</h2>
  <p class="text-slate-500 text-sm mb-5">${c.dialogo.sub}</p>

  <figure class="mb-5">
    <img src="/${d.imagem.arquivo}" width="1200" height="800" loading="eager"
         alt="${d.imagem.alt}"
         class="w-full rounded-2xl border-2 border-emerald-200 shadow-sm"/>
  </figure>

  <div class="flex flex-wrap items-center gap-2 mb-4">
    <button type="button" id="dlg-play" onclick="dlgTocarTudo()" class="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-green-600 text-white font-black px-5 py-3 rounded-2xl hover:scale-105 active:scale-95 transition-transform">
      <span class="material-symbols-outlined" style="font-variation-settings:'FILL' 1" id="dlg-play-icone">headphones</span>
      <span id="dlg-play-txt">Ouvir o diálogo</span>
    </button>
    <button type="button" id="dlg-modo" onclick="dlgTrocarModo()" class="border-2 border-slate-200 text-slate-600 font-black text-xs px-4 py-2.5 rounded-2xl hover:border-emerald-300 hover:text-emerald-600 transition-colors">
      ➕ Versão longa
    </button>
    <button type="button" id="dlg-pt" onclick="dlgTrocarTraducao()" class="border-2 border-slate-200 text-slate-600 font-black text-xs px-4 py-2.5 rounded-2xl hover:border-emerald-300 hover:text-emerald-600 transition-colors">
      🇧🇷 Mostrar tradução
    </button>
  </div>

  <div class="space-y-3 mb-6" id="dialogue-lines"></div>

  <div class="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-4">
    <p class="font-black text-emerald-800 text-sm mb-2">🎯 Encontre no diálogo:</p>
    <div class="grid grid-cols-2 gap-2 text-xs">
${achar}
    </div>
  </div>
  <button onclick="markSectionBtn(this,'dialogue')" class="mt-4 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white font-black px-6 py-3 rounded-2xl transition-all hover:scale-105 active:scale-95">
    ✓ Li e ouvi o diálogo! (+20 XP)
  </button>
  <div class="mt-6 pt-6 border-t border-slate-100"><button type="button" onclick="proximoPasso()" class="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-navy text-white font-black px-7 py-3.5 rounded-2xl hover:opacity-90 transition-opacity">Continuar <span class="material-symbols-outlined text-lg">arrow_forward</span></button></div>
</div>

`;
}

function blocoGramatica(c) {
    const g = c.gramatica;
    const acc = g.blocos.map(b => `
    <div class="rounded-2xl border-2 border-emerald-200 bg-emerald-50 overflow-hidden">
      <button class="w-full flex items-center justify-between p-5 text-left" onclick="toggleAccordion('g${b.n}')">
        <div class="flex items-center gap-3"><span class="w-8 h-8 rounded-full bg-emerald-500 text-white font-black text-sm flex items-center justify-center">${b.n}</span><div><div class="font-black text-navy">${b.t}</div><div class="text-emerald-700 text-sm font-semibold">${b.ex}</div></div></div>
        <span class="material-symbols-outlined text-emerald-400 transition-transform" id="g${b.n}-arrow">expand_more</span>
      </button>
      <div id="g${b.n}" class="px-5 pb-5 hidden"><div class="bg-white rounded-xl p-4 space-y-2 text-sm">${b.corpo}</div></div>
    </div>`).join('\n');

    const tb = g.tabela;
    const tabela = `
    <div class="rounded-2xl border-2 border-slate-200 bg-white overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-slate-50"><tr>${tb.cabecalho.map(h => `<th class="text-left font-black text-navy px-4 py-3 whitespace-nowrap">${h}</th>`).join('')}</tr></thead>
          <tbody>${tb.linhas.map(l => `<tr class="border-t border-slate-100">${l.map((cel, i) => `<td class="px-4 py-2.5 ${i === 0 ? 'font-black text-navy' : 'text-slate-600 font-semibold'}">${cel}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    </div>`;

    return `<div id="tab-grammar" class="tab-content fade-in hidden">
  <h2 class="text-2xl font-black text-navy mb-2">${g.titulo}</h2>
  <p class="text-slate-500 text-sm mb-6">${g.sub}</p>
  <div class="space-y-4">
${acc}
${tabela}
  </div>
  <button onclick="markSectionBtn(this,'grammar')" class="mt-5 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white font-black px-6 py-3 rounded-2xl transition-all hover:scale-105 active:scale-95">
    ✓ Entendi o padrão! (+20 XP)
  </button>
  <div class="mt-6 pt-6 border-t border-slate-100"><button type="button" onclick="proximoPasso()" class="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-navy text-white font-black px-7 py-3.5 rounded-2xl hover:opacity-90 transition-opacity">Continuar <span class="material-symbols-outlined text-lg">arrow_forward</span></button></div>
</div>

`;
}

// Roteiro de conversa opcional, incorporado só às aulas que o declaram.
function blocoSpeakingLab(data) {
    const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
    const rounds = data.rounds.map(round =>
        `<div class="rounded-2xl border border-emerald-200 bg-white p-4"><h4 class="font-black text-navy">${esc(round.label)}</h4><p class="text-slate-600 text-sm mt-2">${esc(round.text)}</p>` +
        (round.cards || []).map(card => `<details class="rounded-xl border border-slate-200 p-3 mt-2"><summary class="cursor-pointer font-bold text-navy">${esc(card.label)}</summary><p lang="en" class="text-sm text-slate-700 mt-2">${esc(card.text)}</p></details>`).join('') + '</div>').join('');
    return `<section id="diplomacy-speaking-lab" aria-labelledby="diplomacy-speaking-lab-title" class="rounded-3xl border border-emerald-200 bg-emerald-50 p-5 mb-6" tabindex="-1">
<h3 id="diplomacy-speaking-lab-title" class="text-xl font-black text-navy">${esc(data.title)}</h3>
<p class="text-slate-700 text-sm mt-2 mb-4">${esc(data.intro)}</p><div class="space-y-3">${rounds}</div>
<p class="text-sm font-bold text-emerald-800 mt-4">${esc(data.outro)}</p></section>
`;
}

function construir(n) {
    const nn = String(n).padStart(2, '0');
    const d = JSON.parse(fs.readFileSync(path.join(RAIZ, `scripts/diplomacy${nn}-dialogo.json`), 'utf8'));
    const c = JSON.parse(fs.readFileSync(path.join(RAIZ, `scripts/diplomacy${nn}-conteudo.json`), 'utf8'));
    // No Windows o checkout pode vir com CRLF, e as âncoras (aqui e nas libs) são com \n.
    let t = fs.readFileSync(MOLDE, 'utf8').replace(/\r\n/g, '\n');
    // O molde (GPS 09) já traz o cartão da folha apontando para o PDF dele. Sai aqui; o
    // gera-folha-aula.mjs põe o cartão certo desta aula.
    t = t.replace(/<script src="folha-da-aula\.js[^>]*><\/script>\n?/, '');
    const sufixo = c.sufixo;                          // diplomacy1
    const pastaAudio = `diplomacy${nn}`;
    const patternArt = /^diplomacy\d{2}$/.test(c.patternArt || '') ? c.patternArt : pastaAudio;

    // 1. SEO
    t = t.split('Walk Me Through It — suporte por telefone em inglês — Aula 9 GPS Tronic').join(c.seo.titulo);
    t = t.split('Guie o cliente por telefone em inglês: imperativo, passo a passo e vocabulário de suporte remoto. Aula 9 do curso GPS Tronic da Capy English, com diálogo em áudio.').join(c.seo.descricao);
    t = t.split('https://www.capyenglish.com.br/gpstronic_aula_09.html').join(`https://www.capyenglish.com.br/diplomacy_aula_${nn}.html`);

    // 2. Hero
    t = entre(t, '  <div class="absolute inset-0 pointer-events-none select-none">', '  <div class="relative max-w-5xl mx-auto px-6 py-12">', blocoHero(c));
    t = t.split('Lesson 09 · Curso exclusivo').join(c.hero.badge);
    t = entre(t, '<h1 class="text-4xl md:text-5xl font-black mb-2 leading-tight">', '</h1>',
        `<h1 class="text-4xl md:text-5xl font-black mb-2 leading-tight">${c.hero.emoji} ${c.hero.titulo1}<br><span class="text-emerald-300">${c.hero.titulo2}</span>`);
    t = entre(t, '<p class="text-white/60 text-base mb-5 max-w-lg">', '</p>',
        `<p class="text-white/60 text-base mb-5 max-w-lg">${c.hero.sub}`);
    t = entre(t, '<div class="flex flex-wrap gap-2 mb-6">', '    </div>',
        '<div class="flex flex-wrap gap-2 mb-6">\n' + c.hero.tags.map(x =>
            `      <span class="bg-white/10 border border-white/20 rounded-full px-3 py-1 text-sm font-bold">${x}</span>`).join('\n') + '\n');

    // 3. Seções com conteúdo
    t = entre(t, '<div id="tab-dialogue" class="tab-content fade-in">', '<!-- VOCAB', blocoDialogo(c, d));
    t = entre(t, '<div id="tab-grammar" class="tab-content fade-in hidden">', '<!-- CONVERSATION',
        c.gramatica.slides ? blocoGramaticaSlides(c, { slug: patternArt, raiz: RAIZ }) : blocoGramatica(c));   // slides: padrão desde 05/10/2026
    // O subtítulo das Key Expressions do molde é do GPS ("quem atende no telefone").
    t = trocar(t, 'Frases prontas de quem atende no telefone. Clique para ver o uso.',
        c.expressoesSub || 'Frases prontas para usar na conversa. Uma por slide.', 'o subtítulo das Expressions');
    if (c.speakingLab) {
        const grid = '  <div class="space-y-5" id="conv-grid"></div>';
        t = trocar(t, grid, blocoSpeakingLab(c.speakingLab) + grid, 'o quadro de prática oral');
        const shortcut = `<p class="mb-5"><button type="button" class="bg-emerald-700 text-white rounded-xl font-bold px-4 py-3" onclick="irParaPasso(ROTA.findIndex(s => s.id === 'conversation'));document.getElementById('diplomacy-speaking-lab').focus()">Ir direto para a prática oral</button></p>
`;
        const dia = '  <div class="space-y-3 mb-6" id="dialogue-lines"';
        t = trocar(t, dia, shortcut + dia, 'atalho oral junto ao diálogo');
    }
    if (temPadraoNovo(c)) {
        t = trocar(t, '<!-- CONVERSATION', SECAO_TRADUCAO + '<!-- CONVERSATION', 'a âncora da Conversation');
        t = trocar(t, '<!-- SPEAK', SECAO_LACUNAS + '<!-- SPEAK', 'a âncora do Speak');
        t = trocar(t, "  {id:'grammar',     rotulo:'🧩 Patterns'},\n", "  {id:'grammar',     rotulo:'🧩 Patterns'},\n  {id:'traducao',    rotulo:'🇧🇷 How do you say it?'},\n", 'o Patterns na ROTA');
        t = trocar(t, "  {id:'practice',    rotulo:'✏️ Practice'},\n", "  {id:'practice',    rotulo:'✏️ Practice'},\n  {id:'lacunas',     rotulo:'🔤 Complete the text'},\n", 'o Practice na ROTA');
        t = trocar(t, '<script src="aula-molde.js',
            `<script>const TRAD_DATA=${jsonNoScript(c.traducao)};const LACUNAS_DATA=${jsonNoScript(c.lacunas)};</script>\n<script src="aula-molde.js`, 'a tag do aula-molde.js');
    }

    if (c.passado) {
        t = trocar(t, '<!-- HOW DO YOU SAY IT', SECAO_PASSADO + '<!-- HOW DO YOU SAY IT', 'a âncora da tradução');
        t = trocar(t, "  {id:'traducao',", "  {id:'passado',     rotulo:'🔁 Past verbs'},\n  {id:'traducao',", 'a tradução na ROTA');
        const dados = { grupos: c.passado.grupos, transformar: c.passado.transformar, voltam: verbosQueVoltam(n, c) };
        t = t.replace(/<script src="aula-molde\.js[^>]*><\/script>/, m =>
            `${m}\n<script>window.PASSADO_DATA=${jsonNoScript(dados)};</script>\n<script src="treino-passado.js?v=tp1"></script>`);
        c.passado.voltamUsados = dados.voltam;
    }

    // 4. Homework
    t = t.split('Lesson 09 — Walk Me Through It').join(`Lesson ${nn} — ${d.titulo}`);
    t = entre(t, '      <p class="text-xs font-black text-red-700 mb-1">❌ Frase com erro:</p>', '      <input id=',
        `      <p class="text-xs font-black text-red-700 mb-1">❌ Corrija:</p>\n      <p class="text-sm font-bold text-navy mb-2">${c.homework.erro.enunciado}</p>\n`);

    // 5. Arrays
    t = trocarArray(t, 'DIALOGO', d.linhas.map((l, i) => '  ' + j({
        who: l.who, en: l.en, pt: l.pt, extra: !!l.extra,
        // A voz do personagem (para a voz da IA) e o arquivo gravado, só se ele existir:
        // apontar para um mp3 que não foi gravado dava 404 e quebrava o "Ouvir o diálogo".
        ...((d.vozes || {})[l.who] ? { voz: d.vozes[l.who] } : {}),
        ...(temAudio(pastaAudio, i) ? { mp3: caminhoAudio(pastaAudio, i) } : {}),
    })).join(',\n'));
    t = trocarArray(t, 'VOCAB_DATA', c.vocab.map(v => {
        const o = { en: v.en, pt: v.pt, ex: v.ex, emoji: v.emoji };
        if (v.verb) { o.verb = true; o.forms = v.forms; }
        if (v.revisao) o.revisao = v.revisao;
        return '  ' + j(o);
    }).join(',\n'));
    t = trocarArray(t, 'EXPR_DATA', c.expressoes.map(e => '  ' + j(e)).join(',\n'));
    t = trocarArray(t, 'CONV_DATA', c.conversation.map(x => '  ' + j(x)).join(',\n'));
    t = trocarArray(t, 'QUIZ', c.quiz.map(x => '  ' + j(x)).join(',\n'));
    t = trocarArray(t, 'VERBS_QUIZ_DATA', c.verbsQuiz.map(x => '  ' + j(x)).join(',\n'));
    t = trocarArray(t, 'SPEAK_DATA', c.speak.map(s =>
        '  ' + j({ text: s.replace(/<b>/g, "<strong class='text-emerald-600'>").replace(/<\/b>/g, '</strong>') })).join(',\n'));
    t = trocarArray(t, 'WO_GPS9_DATA', '  ' + j(c.homework.ordem));
    t = trocarArray(t, 'MP_GPS9', c.homework.pares.map(p => '  ' + j(p)).join(',\n'));

    // 6. Correção de erro por lista de respostas aceitas
    const aceitas = c.homework.erro.aceitas.map(a => a.toLowerCase());
    t = entre(t, 'function checkErrorGps9(){', '\n\nlet hwEntregue=false;',
        `function checkErrorGps9(){const inp=document.getElementById('err-gps9'),fb=document.getElementById('err-gps9-fb');if(!inp||!fb)return;const v=inp.value.toLowerCase().replace(/[?.!,]/g,'').replace(/’/g,"'").trim();if(!v){fb.classList.add('hidden');return;}fb.classList.remove('hidden');if(${j(aceitas)}.includes(v)){fb.textContent='✅ Correto!';fb.className='text-xs font-black text-emerald-600 mt-1';}else{fb.textContent=${j('❌ Quase. ' + c.homework.erro.dica)};fb.className='text-xs font-black text-red-500 mt-1';}}`);

    // 6b. Homework: escrita desta aula (não a da aula 09) e, nas aulas com o homework
    //     novo, as 8 tarefas e o card para o teacher (scripts/lib/homework-plus.mjs).
    t = aplicarHomework(t, { c, d, n, pagina: `diplomacy_aula_${nn}`, raiz: RAIZ, curso: 'English for Diplomacy', cor: '#1e40af' });
    // 6c. 🎯 Prepare: a preparação antes da aula, no começo da rota (scripts/lib/preparacao.mjs).
    t = aplicarPreparacao(t, { c, paginaNova: false });

    // 7. Curso English for Diplomacy: hub, chave de conclusão e rótulo próprios.
    //    Sem isso a aula marcaria progresso na trilha do GPS Tronic.
    t = t.split('classes_gpstronic.html').join('classes_diplomacy.html');
    t = t.split('← GPS Tronic Course').join('← English for Diplomacy');
    t = t.split('capyGpstronicCompleted').join('capyDiplomacyCompleted');
    t = t.replace(/arr\.includes\(9\)/, `arr.includes(${n})`).replace(/arr\.push\(9\)/, `arr.push(${n})`);

    // 8. Personagens do diálogo (o molde traz "Yara (GPS Tronic)" e "Marcos" no HTML)
    t = t.split("'🐾 Yara (GPS Tronic)'").join(j(c.personagens.yara));
    t = t.split("'🙋 Marcos'").join(j(c.personagens.client));

    // 9. Widget
    t = t.replace(/window\.YARA_WIDGET=\{[^}]*\}/,
        `window.YARA_WIDGET={lang:'en',lessonTitle:${j(d.titulo)},lessonNum:${n},course:'diplomacy'}`);

    // 10. Identificadores. Ordem importa: as chaves com "09" primeiro, senão
    //     "gps9" não as alcança e elas ficariam apontando para a aula anterior.
    t = t.split('/assets/audio/gps09/').join(`/assets/audio/${pastaAudio}/`);
    t = t.split('capyGps09Done').join(`capyDiplomacy${nn}Done`);
    t = t.split('capyGps09Passo').join(`capyDiplomacy${nn}Passo`);
    t = t.split('Gps9').join('Diplomacy' + n);
    t = t.split('GPS9').join('DIPLOMACY' + n);
    t = t.split('gps9').join(sufixo);

    // 10b. Regra do Luis (12/out/2026): a palavra "grammar/gramática" não aparece para o aluno.
    //     O id interno tab-grammar e a chave 'grammar' ficam: o self-study.js depende deles.
    t = t.split("rotulo:'📐 Grammar'").join("rotulo:'🧩 Patterns'");

    // 11. Aula sem verbo no vocabulário: não anunciar "Verbos"
    if (!c.vocab.some(v => v.verb)) {
        t = t.split("rotulo:'📚 Vocab + Verbos'").join("rotulo:'📚 Vocabulário'");
    }

    const destino = path.join(RAIZ, `diplomacy_aula_${nn}.html`);
    fs.writeFileSync(destino, t, 'utf8');
    return { destino, t, d, c, n, nn };
}

function validar({ t, d, c, n, nn }) {
    const p = [];
    const ok = (cond, msg) => p.push({ ok: !!cond, msg });
    // O que não pode sobrar do molde é identificador: id, chave de storage, link, pasta de áudio.
    ok(!/gps9|Gps9|GPS9|gps09|gpstronic|Gpstronic|GPS Tronic|agro/i.test(t.replace(/<!--[\s\S]*?-->/g, '')), 'sem resíduo do curso GPS Tronic nem do Agro');
    ok(t.includes('capyDiplomacyCompleted'), 'grava capyDiplomacyCompleted');
    ok(t.includes(`arr.push(${n})`), `push(${n}) na chave do curso`);
    ok(!/Ã[©¡ªµ§]|â€/.test(t), 'zero mojibake');
    const novo = temPadraoNovo(c);
    ok((t.match(/id="tab-/g) || []).length === (novo ? 11 : 9) + (c.passado ? 1 : 0), novo ? `${c.passado ? 12 : 11} seções tab-* (Prepare + 8 do molde + tradução + lacunas${c.passado ? ' + verbos' : ''})` : '9 seções tab-* (com o 🎯 Prepare)');
    ok(!t.includes('quem atende no telefone'), 'subtítulo das Expressions do curso, não o do GPS');
    if (novo) {
        // Padrão de 12/nov/2026: tradução e texto com lacunas.
        ok(/\{id:'traducao'/.test(t) && /\{id:'lacunas'/.test(t), 'tradução e lacunas na ROTA');
        ok(c.expressoes.length === 6 && c.expressoes.every(e => e.expr && e.pt && e.usage && e.example), '6 expressões completas (slides)');
        const tr = c.traducao;
        ok(tr.length === 6 && tr.every(x => x.pt && x.en && !/</.test(x.pt + x.en)), '6 frases de "How do you say it in English?" (pt + en, sem HTML)');
        ok(tr.every(x => palavras(x.en) <= (c.tetoPalavras || 10) + 1), 'frases de tradução curtas (nível A2)');
        const pecas = [...String(c.lacunas.texto || '').matchAll(/\[\[([^\]]+)\]\]/g)].map(m => m[1]);
        ok(pecas.length >= 6 && pecas.length <= 8, `texto com 6 a 8 lacunas (${pecas.length})`);
        ok(Array.isArray(c.lacunas.extras) && c.lacunas.extras.length === 2 && c.lacunas.extras.every(x => !pecas.includes(x)), '2 pedaços de distração que não são respostas');
        ok(palavras(String(c.lacunas.texto).replace(/\[\[|\]\]/g, '')) >= 60, 'texto com 60 palavras ou mais');
        ok(t.includes('id="trad-area"') && t.includes('id="lacunas-area"') && (t.match(/aula-molde\.js\?v=/g) || []).length === 1, 'seções novas ligadas ao aula-molde.js');
    }
    if (c.passado) {
        const vs = c.passado.grupos.flatMap(g => g.verbos), volta = c.passado.voltamUsados;
        ok(vs.length >= 10 && vs.length <= 12 && new Set(vs.map(v => v.base)).size === vs.length, `Past verbs: 10 a 12 verbos sem repetir (${vs.length})`);
        ok(vs.every(v => v.pt && v.exPt && new RegExp(`\\b${v.passado}\\b`).test(v.ex)), 'todo verbo tem tradução e uma frase com o passado');
        ok(c.passado.transformar.length >= 4 && c.passado.transformar.every(f => f.pt && f.negativa.every(x => (/\b(was|were)\b/i.test(f.frase) ? /\b(wasn’t|weren’t)\b/ : /\bdidn’t\b/).test(x)) && f.pergunta.every(x => (/\b(was|were)\b/i.test(f.frase) ? /^(Was|Were) .*\?$/ : /^Did .*\?$/).test(x))), 'frases para mudar: didn’t e Did…? (was/were nas que pedem)');
        ok(volta.length === 6 && volta.every(v => v.pt && v.frase.split('___').length === 2) && volta.every(v => !vs.some(x => x.base === v.base)), '6 verbos de aulas anteriores voltam: ' + volta.map(v => v.base).join(', '));
        ok(t.indexOf("{id:'passado'") > t.indexOf("{id:'grammar'") && t.indexOf('window.PASSADO_DATA=') > t.indexOf('src="aula-molde.js') && /treino-passado\.js\?v=/.test(t), 'Past verbs na ROTA, com os dados e o script');
    }
    // Com arquivo gravado, a aula aponta para ele; sem arquivo, cada fala leva a voz do personagem
    // (a voz da IA) e nenhum caminho de mp3 que daria 404.
    // "audio": "elevenlabs": a aula fala ao vivo pelo /api/tts (ElevenLabs, OpenAI de reserva).
    // Um mp3 esquecido na pasta tomaria o lugar da voz ao vivo.
    if (d.audio === 'elevenlabs') ok(!temAudio(`diplomacy${nn}`, 0), 'áudio ElevenLabs ao vivo: nenhum mp3 gravado na pasta');
    if (temAudio(`diplomacy${nn}`, 19)) ok(t.includes(`/assets/audio/diplomacy${nn}/s20.mp3`), 'áudio da 20ª fala apontado');
    else ok(!t.includes(`/assets/audio/diplomacy${nn}/`) && d.linhas.every(l => (d.vozes || {})[l.who]), 'sem mp3 gravado: nenhuma fala aponta para arquivo, e todas têm a voz do personagem');
    ok(c.vocab.length === 14, '14 palavras de vocabulário');
    ok(c.vocab.every(v => v.ex), 'toda palavra tem exemplo');

    // Mix de inglês geral e da área: a aluna está aprendendo INGLÊS para o trabalho,
    // não glossário técnico. Nenhum lado acima de 75% numa aula.
    ok(c.vocab.every(v => v.tema === 'geral' || v.tema === 'area'), 'toda palavra classificada em geral/area');
    const ar = c.vocab.filter(v => v.tema === 'area').length, ge = c.vocab.length - ar;
    ok(ar / c.vocab.length <= 0.75 && ge / c.vocab.length <= 0.75,
        `mix da aula: ${ge} geral / ${ar} da área (nenhum lado acima de 75%)`);
    ok(c.vocab.every(v => !v.verb || v.forms), 'todo verbo tem as formas');
    ok(c.vocab.filter(v => v.revisao).length <= 3, `revisão deliberada dentro do teto (${c.vocab.filter(v => v.revisao).length}/3)`);
    ok(c.quiz.every(q => q.opts.includes(q.a)), 'a resposta certa está entre as opções');
    ok(c.quiz.every(q => new Set(q.opts).size === q.opts.length), 'sem opção repetida no quiz');
    ok(d.linhas.filter(x => !x.extra).length === 12, '12 falas na versão curta');
    ok(d.linhas.filter(x => x.extra).length === 8, '8 falas extras');
    const visivel = t.replace(/<!--[\s\S]*?-->/g, '').replace(/tab-grammar|'grammar'|"grammar"|assets\/img\/gramatica\/|gramatica-slides\.js/g, '');
    ok(!/gram[aá]tic|grammar/i.test(visivel), 'sem a palavra proibida gramática/grammar (regra de 12/out)');
    ok(t.includes('id="dialogue-lines"') && t.includes('id="speak-grid"'), 'contrato de DOM do listening-lab');

    // Calibragem A1+/A2: fala longa demais no diálogo perde o aluno básico já na primeira seção.
    const teto = c.tetoPalavras || 10;
    const longas = d.linhas.filter(l => l.en.split(/\s+/).length > teto);
    ok(longas.length === 0, `nenhuma fala acima de ${teto} palavras${longas.length ? ` (${longas.length}: "${longas[0].en}")` : ''}`);
    const speakLongas = c.speak.filter(s => s.replace(/<\/?b>/g, '').split(/\s+/).length > 10);
    ok(speakLongas.length === 0, `frases do Speak com no máximo 10 palavras${speakLongas.length ? ` (${speakLongas.length} passaram)` : ''}`);

    const img = fs.existsSync(path.join(RAIZ, d.imagem.arquivo));
    if (!img) console.log(`    ⚠ imagem ainda não gerada: ${d.imagem.arquivo} (Higgsfield, prompt em scripts/diplomacy${nn}-dialogo.json)`);

    // Gramática em slides de exemplos (regra do Luis, 05/out/2026): scripts/lib/gramatica-slides.mjs.
    checarSlides(c, ok, { teto: c.tetoPalavras || 14, slug: /^diplomacy\d{2}$/.test(c.patternArt || '') ? c.patternArt : `diplomacy${nn}`, raiz: RAIZ });
    checarHomework(c, t, ok);
    checarPreparacao(c, t, ok, { paginaNova: false });

    let scripts = 0, quebrados = 0;
    for (const m of t.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
        scripts++;
        try { new Function(m[1]); } catch (e) { quebrados++; console.log('    script quebrado: ' + e.message.slice(0, 90)); }
    }
    ok(quebrados === 0, `${scripts} scripts inline compilam`);
    return p;
}

const alvos = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
if (!alvos.length) { console.log('uso: node scripts/build-diplomacy-aula.mjs 1'); process.exit(1); }
let falhas = 0;
for (const n of alvos) {
    const r = construir(n);
    console.log(`\n── diplomacy_aula_${r.nn}.html  (${(r.t.length / 1024).toFixed(0)}KB) ──`);
    for (const { ok, msg } of validar(r)) { console.log(`  ${ok ? '✓' : '✗'} ${msg}`); if (!ok) falhas++; }
}
console.log(falhas ? `\n${falhas} verificação(ões) falharam` : '\ntudo passou');
process.exitCode = falhas ? 1 : 0;
