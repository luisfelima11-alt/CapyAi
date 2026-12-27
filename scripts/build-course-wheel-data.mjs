#!/usr/bin/env node
/**
 * build-course-wheel-data.mjs
 * Generates assets/js/pages/course-wheel-data.js from REAL course catalogs and lesson data files.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'js', 'pages', 'course-wheel-data.js');

const COURSE_META = {
  agro:         { icon: '🚜', short: 'Agro English',     color: '#22c55e', desc: 'Vocabulário real do campo, máquinas, safra e atendimento agro.' },
  gpstronic:    { icon: '🛰️', short: 'GPS Tronic',       color: '#06b6d4', desc: 'Agricultura de precisão, RTK, display, sensores e suporte técnico.' },
  starter:      { icon: '🌱', short: 'Inglês Starter',   color: '#10b981', desc: 'Base sólida do dia a dia: rotina, viagem, comida e conversação.' },
  intermediate: { icon: '🔥', short: 'Intermediário',    color: '#f59e0b', desc: 'Destrave sua fala com situações reais, opiniões e phrasal verbs.' },
  advanced:     { icon: '💎', short: 'Advanced English', color: '#8b5cf6', desc: 'Debates, ênfase, diplomacia verbal e expressões naturais.' },
  business:     { icon: '💼', short: 'Business English', color: '#3b82f6', desc: 'Reuniões, e-mails, negociação, KPIs e apresentações globais.' },
  travel:       { icon: '✈️', short: 'Travel English',   color: '#0ea5e9', desc: 'Aeroporto, hotel, restaurantes, compras e emergências em viagem.' },
  med:          { icon: '🩺', short: 'Medical English',  color: '#f43f5e', desc: 'Consultas, sintomas, histórico médico e atendimento ao paciente.' },
  diplomacy:    { icon: '🌐', short: 'Diplomacy',        color: '#6366f1', desc: 'Eventos internacionais, reuniões, relatos e comunicação formal.' },
  interview:    { icon: '🎯', short: 'Entrevista EN',    color: '#ec4899', desc: 'Perguntas clássicas de RH, pontos fortes, carreira e simulações.' },
  holidays:     { icon: '🎄', short: 'Holidays Special', color: '#e11d48', desc: 'Natal, Ano Novo e Thanksgiving: expressões e tradições festivas.' },
  fr:           { icon: '🇫🇷', short: 'Francês',          color: '#2563eb', desc: 'Saudações, café parisiense, compras, rotina e passé composé.' },
  es:           { icon: '🇪🇸', short: 'Espanhol',         color: '#f97316', desc: 'Conversação prática, trabalho, viagem e cotidiano em espanhol.' },
  it:           { icon: '🇮🇹', short: 'Italiano',         color: '#16a34a', desc: 'Expressões essenciais, viagens, comida e diálogo em italiano.' },
  tr:           { icon: '🇹🇷', short: 'Turco',            color: '#dc2626', desc: 'Nível A1–A2: cumprimentos, números, cidade e conversação turca.' },
};

const LESSON_FILES = {
  agro:         { file: 'lessons_agro_data.js',      varName: 'LESSONS_AGRO' },
  gpstronic:    { file: 'lessons_gps_data.js',       varName: 'LESSONS_GPS' },
  starter:      { file: 'lessons_data.js',           varName: 'LESSONS' },
  intermediate: { file: 'lessons_int_data.js',       varName: 'LESSONS_INT' },
  med:          { file: 'lessons_med_data.js',       varName: 'LESSONS_MED' },
  interview:    { file: 'lessons_interview_data.js', varName: 'LESSONS_INTERVIEW' },
  es:           { file: 'lessons_es_data.js',        varName: 'LESSONS_ES' },
  fr:           { file: 'lessons_fr_data.js',        varName: 'LESSONS_FR' },
  it:           { file: 'lessons_it_data.js',        varName: 'LESSONS_IT' },
  tr:           { file: 'lessons_tr_data.js',        varName: 'LESSONS_TR' },
};

// Authentic supplemental vocabulary for courses that don't have a standalone lessons_*_data.js file
const EXTRA_VOCAB = {
  business: [
    ['deadline','prazo final',2],['agenda','pauta da reunião',3],['revenue','receita',4],['stakeholder','parte interessada',4],
    ['proposal','proposta',9],['negotiate','negociar',6],['compromise','acordo mútuo',6],['feedback','retorno / avaliação',3],
    ['follow up','dar retorno depois',12],['meeting minutes','ata da reunião',3],['budget','orçamento',14],['profit margin','margem de lucro',14],
    ['quarterly target','meta trimestral',13],['onboarding','integração de novo membro',11],['remote work','trabalho remoto',12],
    ['on mute','no mudo',12],['key metric','métrica principal',13],['conversion rate','taxa de conversão',13],
    ['apologize','pedir desculpas formalmente',7],['complaint','reclamação',7],['refund','reembolso',7],['invoice','fatura',14],
    ['sign-off','aprovação final',14],['networking','rede de contatos',8],['business card','cartão de visitas',8],
    ['resume / CV','currículo',10],['strength','ponto forte',10],['weakness','ponto a melhorar',10],['teamwork','trabalho em equipe',11],
    ['cross-cultural','intercultural',15],['custom','costume local',15],['action items','próximas tarefas',12],
    ['benchmark','referência de mercado',13],['ROI','retorno sobre investimento',14],['pitch','apresentação curta',4],
    ['schedule','agendar / cronograma',3],['delay','atraso',7],['contract','contrato',6],['partnership','parceria',6],
    ['growth','crescimento',13],['expense','despesa',14],['launch','lançamento',4],['summary','resumo',3],['client','cliente',1],
  ],
  travel: [
    ['boarding pass','cartão de embarque',1],['passport','passaporte',1],['luggage','bagagem',2],['carry-on','bagagem de mão',2],
    ['customs','alfândega',1],['departure gate','portão de embarque',1],['flight delay','atraso de voo',2],['round-trip ticket','passagem de ida e volta',1],
    ['check-in','registro de entrada',3],['reservation','reserva',3],['room key','chave do quarto',3],['breakfast included','café da manhã incluído',3],
    ['shuttle bus','ônibus de traslado',4],['subway','metrô',5],['crosswalk','faixa de pedestres',5],['directions','direções',5],
    ['turn left','vire à esquerda',5],['go straight','siga em frente',5],['menu','cardápio',6],['waiter','garçom',6],
    ['bill / check','conta do restaurante',6],['tip','gorjeta',6],['allergy','alergia',6],['sparkling water','água com gás',6],
    ['souvenir','lembrancinha',8],['receipt','recibo / nota',8],['fitting room','provador',8],['discount','desconto',8],
    ['exchange rate','taxa de câmbio',9],['pharmacy','farmácia',10],['insurance','seguro viagem',10],['embassy','embaixada',11],
    ['lost and found','achados e perdidos',11],['museum','museu',12],['guided tour','passeio guiado',12],['ticket booth','bilheteria',12],
    ['window seat','assento na janela',1],['aisle seat','assento no corredor',1],['jet lag','cansaço de fuso horário',4],
    ['sightseeing','turismo / passear',12],['local dish','prato típico',7],['emergency','emergência',10],
  ],
  diplomacy: [
    ['policy analyst','analista de políticas',1],['bilateral meeting','reunião bilateral',2],['agreement','acordo',2],['treaty','tratado',8],
    ['embassy','embaixada',1],['consulate','consulado',1],['delegation','delegação',2],['protocol','protocolo',4],
    ['follow up','acompanhar depois',2],['confirm attendance','confirmar presença',4],['summit','cúpula internacional',8],
    ['press release','nota à imprensa',8],['journalist','jornalista',8],['according to','segundo / de acordo com',8],
    ['headline','manchete',8],['conference','conferência',3],['itinerary','itinerário',3],['visiting official','autoridade visitante',2],
    ['best regards','atenciosamente',4],['attached','em anexo',4],['reschedule','reagendar',4],['deadline','prazo',4],
    ['career path','trajetória profissional',6],['background','experiência / formação',6],['setback','contratempo',7],
    ['unexpectedly','inesperadamente',7],['fortunately','felizmente',7],['report','relatório',5],['briefing','resumo executivo',5],
    ['cooperation','cooperação',8],['dialogue','diálogo',2],['consensus','consenso',2],['border','fronteira',8],
    ['passport control','controle de passaportes',3],['schedule','agenda',2],['colleague','colega',1],
  ],
  advanced: [
    ['nevertheless','no entanto / mesmo assim',9],['broaden horizons','ampliar horizontes',10],['misunderstanding','mal-entendido',8],
    ['unlikely','improvável',8],['meaningful','significativo',8],['unforgettable','inesquecível',8],['come down to','resumir-se a',3],
    ['put up with','tolerar / aguentar',3],['come up with','bolar / inventar',3],['look forward to','aguardar ansioso',3],
    ['stereotype','estereótipo',10],['heritage','herança cultural',10],['nuance','nuance / sutileza',7],['hedging','suavização educada',7],
    ['emphasis','ênfase',1],['rarely','raramente',1],['not until','somente quando',1],['rocket science','algo super complicado',4],
    ['play it by ear','improvisar conforme vai',4],['at the end of the day','no fim das contas',4],['in other words','em outras palavras',9],
    ['as a matter of fact','na verdade',9],['point of view','ponto de vista',5],['counterargument','contra-argumento',5],
    ['evidence','evidência',5],['convincing','convincente',5],['claimed','alegou / afirmou',6],['source','fonte',6],
    ['politely decline','recusar com educação',7],['tactful','com tato / diplomático',7],['subtle','sutil',7],['articulate','articulado',5],
  ],
  holidays: [
    ['Christmas tree','árvore de Natal',1],['wrapping paper','papel de embrulho',1],['stocking','meia de Natal',1],['sleigh','trenó',1],
    ['reindeer','rena',1],['candy cane','bengala doce',1],['gingerbread','biscoito de gengibre',1],['ornament','enfeite de Natal',1],
    ['garland','guirlanda',1],['chimney','chaminé',1],['carol','canção natalina',1],['gift exchange','amigo secreto / troca',1],
    ['Merry Christmas','Feliz Natal',1],['Happy New Year','Feliz Ano Novo',2],['countdown','contagem regressiva',2],
    ['fireworks','fogos de artifício',2],['midnight','meia-noite',2],['resolution','meta de Ano Novo',2],['toast','brinde',2],
    ['cheers','saúde / tim-tim',2],['celebration','comemoração',2],['fresh start','recomeço',2],['Thanksgiving','Dia de Ação de Graças',3],
    ['turkey','peru assado',3],['pumpkin pie','torta de abóbora',3],['grateful','grato / agradecido',3],['thankful','cheio de gratidão',3],
    ['harvest','colheita',3],['feast','banquete',3],['family gathering','reunião de família',3],['tradition','tradição',3],
    ['leftovers','sobras da ceia',3],['cozy','aconchegante',1],['snowflake','floco de neve',1],['wish list','lista de desejos',1],
  ],
};

// Load CapyRevisaoCatalog
const catCode = fs.readFileSync(path.join(ROOT, 'assets', 'js', 'pages', 'course-review-data.js'), 'utf8');
const catCtx = { window: {} };
vm.runInNewContext(catCode, catCtx);
const catalog = catCtx.window.CapyRevisaoCatalog || {};

function cleanStr(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}
function isForbidden(s) {
  return /\b(gramática|gramatica|grammar|gramatical|chunk|chunks)\b/i.test(s);
}

function loadLessonFileVocab(courseKey, maxLesson) {
  const spec = LESSON_FILES[courseKey];
  if (!spec) return [];
  const full = path.join(ROOT, spec.file);
  if (!fs.existsSync(full)) return [];
  const code = fs.readFileSync(full, 'utf8');
  const ctx = { window: {} };
  let arr = null;
  try {
    vm.runInNewContext(code + `;this.__OUT = typeof ${spec.varName} !== 'undefined' ? ${spec.varName} : (window.${spec.varName} || null);`, ctx);
    arr = ctx.__OUT;
  } catch (e) {
    console.warn('WARN loading', spec.file, e.message);
    return [];
  }
  if (!Array.isArray(arr) || !arr.length) return [];

  const out = [];
  const seen = new Set();
  arr.forEach((les, i) => {
    const lessonNum = Math.min(maxLesson, Math.max(1, Math.round(((i + 1) / arr.length) * maxLesson)));
    const rawVocab = Array.isArray(les.vocab) ? les.vocab : [];
    for (const v of rawVocab) {
      let term = '', pt = '';
      if (v && typeof v === 'object') {
        term = cleanStr(v.en || v.word || v.fr || v.es || v.it || v.tr || '');
        pt = cleanStr(v.pt || v.meaning || v.hint || '');
      }
      if (!term || !pt || term.length > 55) continue;
      if (isForbidden(term) || isForbidden(pt)) continue;
      const k = term.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ term, pt, lesson: lessonNum });
    }
  });
  return out;
}

const result = {};
const summary = [];

for (const [key, c] of Object.entries(catalog)) {
  const meta = COURSE_META[key] || { icon: '📚', short: c.title, color: '#38bdf8', desc: 'Vocabulário e desafios do curso.' };
  const lessons = (c.lessons || []).map(l => ({
    n: l.n,
    title: cleanStr(l.title),
    exprs: (l.chunks || []).map(cleanStr).filter(x => x && !isForbidden(x)),
    prompt: cleanStr(l.prompt),
    model: cleanStr(l.model),
  }));
  const maxLesson = lessons.length ? Math.max(...lessons.map(l => l.n)) : 1;

  // Merge vocab from lesson file + extra curated list
  const vocab = [];
  const seenV = new Set();
  for (const v of loadLessonFileVocab(key, maxLesson)) {
    const k = v.term.toLowerCase();
    if (!seenV.has(k)) { seenV.add(k); vocab.push(v); }
  }
  for (const [term, pt, ln] of (EXTRA_VOCAB[key] || [])) {
    const k = term.toLowerCase();
    if (!seenV.has(k) && !isForbidden(term) && !isForbidden(pt)) {
      seenV.add(k);
      vocab.push({ term, pt, lesson: Math.min(maxLesson, Math.max(1, ln)) });
    }
  }

  result[key] = {
    id: key,
    title: c.title,
    short: meta.short,
    icon: meta.icon,
    color: meta.color,
    lang: c.lang || 'en',
    hub: c.hub || 'classes.html',
    desc: meta.desc,
    lessonCount: lessons.length,
    lessons,
    vocab: vocab.slice(0, 260), // cap per course to keep bundle snappy
  };
  summary.push(`${key.padEnd(13)} | ${c.lang} | ${String(lessons.length).padStart(2)} aulas | ${String(result[key].vocab.length).padStart(3)} vocab | ${lessons.reduce((s,l)=>s+l.exprs.length,0)} exprs`);
}

const banner = `/* Roleta dos Cursos — Gerado automaticamente por scripts/build-course-wheel-data.mjs */\nwindow.COURSE_WHEEL_DATA = ${JSON.stringify(result)};\n`;
fs.writeFileSync(OUT, banner, 'utf8');
console.log('SUCCESS! Wrote', OUT, `(${Math.round(fs.statSync(OUT).size / 1024)} KB)`);
summary.forEach(line => console.log(' ', line));
