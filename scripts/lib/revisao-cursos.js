'use strict';

// Revisão stays a course activity. Titles/phrases are copied from the publicly
// authored lessons at build time. Never use progress or a route from Trilha.
const courses = {
  starter: ['Inglês Starter', 'aula', 'classes.html#lessons-panel', 'en'],
  advanced: ['Advanced English', 'advanced_aula', 'classes_advanced.html', 'en'],
  agro: ['Agro English', 'agro_aula', 'classes_agro.html', 'en'],
  business: ['Business English', 'business_aula', 'classes_business.html', 'en'],
  diplomacy: ['English for Diplomacy', 'diplomacy_aula', 'classes_diplomacy.html', 'en'],
  es: ['Espanhol', 'es_aula', 'classes_es.html', 'es'],
  fr: ['Francês', 'fr_aula', 'classes_fr.html', 'fr'],
  gpstronic: ['GPS Tronic', 'gpstronic_aula', 'classes_gpstronic.html', 'en'],
  holidays: ['English for the Holidays', 'holidays_aula', 'classes_holidays.html', 'en'],
  intermediate: ['Inglês Intermediário', 'intermediate_aula', 'classes_intermediate.html', 'en'],
  interview: ['Entrevista em Inglês', 'interview_aula', 'classes_interview.html', 'en'],
  it: ['Italiano', 'it_aula', 'classes_it.html', 'it'],
  med: ['Medical English', 'med_aula', 'classes_med.html', 'en'],
  tr: ['Turco', 'trilha_tr', 'classes_tr.html', 'tr'],
  travel: ['Travel English', 'travel_aula', 'classes_travel.html', 'en'],
};

const custom = {
  diplomacy_aula_01: {
    prompt: 'Você acabou de chegar a um evento internacional. Cumprimente alguém, diga seu nome, de onde é e com o que trabalha. Termine com uma pergunta.',
    model: "Nice to meet you. I’m from Brazil, but I live in Bucharest. I work as a policy analyst. What do you do?",
  },
  diplomacy_aula_02: {
    prompt: 'Você voltou de uma reunião. Conte com quem se reuniu, o assunto e o que combinaram. Termine dizendo o próximo passo.',
    model: 'I met with Elena. We talked about the visit. We agreed to check our calendars. I’ll follow up tomorrow.',
  },
  diplomacy_aula_03: {
    prompt: 'Conte uma viagem ou um evento de trabalho: aonde você foi, o que fez e uma coisa que não deu tempo de fazer. Use o passado.',
    model: 'Last week, I went to Brussels. I attended a conference. I didn’t have much free time.',
  },
  diplomacy_aula_04: {
    prompt: 'Dite um e-mail curto de trabalho: a saudação, por que você escreve, um pedido educado e o fecho.',
    model: 'Dear Ms. Ionescu, I’m writing to suggest two dates. Could you confirm by Friday? Best regards, Clara',
  },
  diplomacy_aula_05: {
    prompt: 'Conte o seu dia de ontem no trabalho: o que fez, o que alguém disse e uma coisa que não deu tempo de fazer. Use verbos irregulares.',
    model: 'Yesterday, I had a busy day. I sent the report and bought coffee. My boss said it was good. I didn’t have time for lunch.',
  },
  diplomacy_aula_06: {
    prompt: 'Conte a sua trajetória: onde cresceu, o que escolheu, onde começou e como chegou ao trabalho de hoje. Use First, Then e After that.',
    model: 'I grew up in a small town. First, I chose Law. Then I began at a small office. After that, I became a manager.',
  },
  diplomacy_aula_07: {
    prompt: 'Conte um dia em que algo deu errado: o que você estava fazendo e o que aconteceu no meio. Use when ou while.',
    model: 'Last Monday, I woke up late. I was driving when it began to rain. I lost my way, but it wasn’t so bad in the end.',
  },
  agro_aula_27: {
    prompt: 'Numa chamada com um comprador, apresente a sua fazenda (tamanho, o que plantam, quem trabalha lá) e venda a safra com números: sacas, preço e data.',
    model: 'Welcome to our farm! It has six hundred hectares and there are two hundred cows. Ana is our vet. We have three thousand bags at twenty-four dollars and fifty cents a bag.',
  },
  diplomacy_aula_09: {
    prompt: 'Conte, numa conversa, três coisas: como você chegou ao seu trabalho, um dia em que algo deu errado (I was …ing when…) e uma notícia desta semana.',
    model: 'It’s a long story. I grew up in Recife and I began at an NGO. Last week, I was driving when my phone rang. According to the news, prices rose again.',
  },
  diplomacy_aula_08: {
    prompt: 'Conte uma notícia desta semana: o que aconteceu, quem estava lá, o que disseram e de onde veio a informação.',
    model: 'Last week, twenty countries met in Lisbon. There were many journalists. According to the newspaper, they signed a plan and prices fell.',
  },
  aula_45: {
    prompt: 'Apresente um prato ou um lugar da sua cidade: com o que é feito, quando foi feito ou construído e quem fez.',
    model: 'Pão de queijo is made with cheese and eggs. It was created in Minas Gerais a long time ago. It’s sold all over Brazil.',
  },
  aula_46: {
    prompt: 'Conte uma conversa desta semana: com quem você falou, o que a pessoa disse e o que ela perguntou.',
    model: 'I talked to my sister last night. She said she was tired. She told me she had a new dog. She asked me if I was free on Sunday.',
  },
  fr_aula_01: {
    prompt: 'Em francês, cumprimente a pessoa, apresente-se e pergunte o nome dela. Depois, diga de onde você é.',
    model: 'Bonjour ! Je m’appelle Camille. Comment vous appelez-vous ? Je viens du Brésil.',
  },
  holidays_aula_01: {
    prompt: 'Você está num jantar de Thanksgiving. Agradeça o convite, peça um prato à mesa e diga duas coisas pelas quais você é grato este ano.',
    model: 'Thank you for having me! Could you pass the gravy, please? This year, I’m grateful for my family and my health.',
  },
  holidays_aula_02: {
    prompt: 'Você está comprando um presente de Natal. Diga para quem é, peça para embrulhar e conte o que vai fazer na véspera de Natal.',
    model: 'I’m looking for a gift for our Secret Santa. Could you gift-wrap it, please? Tonight we’re decorating the tree.',
  },
  holidays_aula_03: {
    prompt: 'É quase meia-noite no Ano Novo. Conte duas resoluções com “I’m going to…” e faça um brinde.',
    model: 'This year, I’m going to speak English every day and read one book a month. Cheers! Happy New Year!',
  },
  intermediate_aula_01: {
    prompt: 'Conte, em três frases, sobre algo que você fez no fim de semana passado. Diga onde foi, com quem e o que aconteceu.',
    model: 'Last weekend, I went to a café with a friend. We talked for an hour. I took the bus home.',
  },
  agro_aula_01: {
    prompt: 'Imagine que chegou a uma feira do agro. Cumprimente alguém, diga seu nome e de onde você é.',
    model: 'Good morning! I’m Alex. I’m from Brazil. Nice to meet you.',
  },
  advanced_aula_05: {
    prompt: 'Escolha uma pergunta da conversa da Aula 5. Responda por um minuto, com uma opinião, um motivo e um exemplo próprio.',
    model: 'The main reason is… One example from my own experience is…',
  },
  intermediate_aula_05: {
    prompt: 'Conte uma história curta: diga quando começou, o que aconteceu e como terminou.',
    model: 'It happened last year. At first, I was nervous. In the end, everything went well.',
  },
  intermediate_aula_10: {
    prompt: 'Descreva o seu trabalho e uma decisão ou mudança que marcou a sua carreira.',
    model: 'I work in sales. Two years ago, I moved to a new team. That was a turning point for me.',
  },
  intermediate_aula_15: {
    prompt: 'Descreva como seria a sua vida ideal. Inclua uma coisa que você já pode fazer para chegar mais perto.',
    model: 'I’d like to work abroad someday. To get started, I can practise every morning.',
  },
};

// Atividades novas de revisão (ouvir e escolher, montar a frase), por aula.
// Ficam em scripts/revisao-atividades.json; a aula sem entrada segue só com os 3 passos de sempre.
function atividadesDe(key, extra) {
  const a = extra && Object.hasOwn(extra, key) ? extra[key] : null;
  if (!a) return null;
  const ouvir = (a.ouvir || []).map(o => ({ en: clean([o.en])[0], opts: clean(o.opts || []) }))
    .filter(o => o.en && o.opts.length >= 2);
  const montar = (a.montar || []).map(m => clean([m.s])[0]).filter(s => s && s.split(' ').length >= 3);
  if (!ouvir.length && !montar.length) return null;
  return { ouvir, montar };
}

function renderBanner(id) {
  if (!Object.hasOwn(courses, id)) throw new Error('Curso sem revisão: ' + id);
  return '<section class="cr-banner" id="revisao-das-aulas" aria-labelledby="cr-banner-title">'
    + '<div><p class="cr-kicker">PRÁTICA DO CURSO</p><h2 id="cr-banner-title">Revisão das aulas</h2>'
    + '<p>Escolha uma aula e relembre os chunks antes de seguir. A revisão não altera sua Trilha diária.</p></div>'
    + '<a class="cr-button" href="course_review.html?course=' + id + '">Escolher aula para revisar <span aria-hidden="true">→</span></a></section>';
}

function clean(list) {
  return list.map(x => String(x || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function catalog(context, starterOrder, extra = {}) {
  const data = {};
  for (const [id, [title, family, hub, lang]] of Object.entries(courses)) {
    const source = Object.entries(context).filter(([, lesson]) => lesson.familia === family);
    source.sort((a, b) => Number(a[0].split('_').at(-1)) - Number(b[0].split('_').at(-1)));
    if (!source.length) throw new Error('Nenhuma aula publicada para ' + id);

    let rows = source;
    if (id === 'starter' && starterOrder.length) {
      const n = new Map(starterOrder.map((key, i) => [key, i]));
      rows = source.sort(([a], [b]) => (n.get(a) ?? 9999) - (n.get(b) ?? 9999));
    }
    data[id] = { title, hub, lang, lessons: rows.map(([key, lesson], i) => {
      const n = id === 'starter' || id === 'tr' ? i + 1 : Number(key.split('_').at(-1));
      const special = custom[key];
      const chunks = [...new Set(clean([...lesson.frases, ...lesson.pratica, ...lesson.falas.map(f => f.t), ...lesson.palavras]))].slice(0, 4);
      const model = special?.model || clean([...lesson.pratica, ...lesson.falas.map(f => f.t), ...chunks])[0] || '';
      const prompt = special?.prompt || clean(lesson.perguntas)[0] ||
        'Use duas expressões da aula em frases sobre a sua rotina ou uma situação em que você precisaria falar.';
      const row = { n, title: lesson.titulo, chunks: chunks.length ? chunks : [model].filter(Boolean), prompt, model };
      const atividades = atividadesDe(key, extra);
      if (atividades) row.atividades = atividades;
      return row;
    }) };
  }
  return data;
}

function serializar(context, starterHtml, extra = {}) {
  // Ordem real do Starter, cujos ids de arquivo 33–44 não são a ordem exibida.
  const section = starterHtml.split('const LESSONS = [')[1]?.split('\n];')[0] || '';
  const starterOrder = [...section.matchAll(/href:'(aula_\d+)\.html'/g)].map(m => m[1]);
  const data = catalog(context, starterOrder, extra);
  return '// Generated by npm run aulas:contexto. Do not edit.\nwindow.CapyRevisaoCatalog = {\n'
    + Object.entries(data).map(([id, c]) => JSON.stringify(id) + ':' + JSON.stringify(c)).join(',\n') + '\n};\n';
}
module.exports = { catalog, serializar, renderBanner, courses, atividadesDe };
