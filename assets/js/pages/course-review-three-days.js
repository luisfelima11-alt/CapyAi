// Prática autoral da Aula 1 dos quatro cursos prioritários.
// Vocab: [expressão, sentido, exemplo].
// Lacuna: [intenção, frase, respostas]. Produção: [situação, modelo].
window.CapyRevisaoTresDias = {
  'agro:1': {
    tip: 'Na primeira conversa, use “Nice to meet you”. Para conferir um nome que não entendeu, pergunte “How do you spell it?”.',
    vocab: [
      ['Good morning', 'Bom dia', 'Good morning! Welcome to the workshop.'],
      ['Nice to meet you', 'Prazer em conhecer você', 'Hi, I’m Alex. Nice to meet you!'],
      ['Where are you from?', 'De onde você é?', 'Where are you from? I’m from Dourados.'],
      ['How do you spell it?', 'Como se soletra?', 'Sorry, how do you spell it?'],
      ['workshop / tractor', 'oficina / trator', 'The tractor is in the workshop.'],
      ['agronomy student', 'estudante de agronomia', 'I’m an agronomy student.'],
    ],
    transfer: 'Refaça a conversa como se estivesse na sua oficina. Troque o nome e a cidade. Depois acrescente uma frase sobre um trator.',
  },
  'intermediate:1': {
    tip: '“I used to…” descreve algo que você costumava fazer. Para contar um acontecimento, comece com uma pista de tempo e vá direto ao fato: “Yesterday, I forgot my wallet.”',
    vocab: [
      ['forgot', 'esqueci / esqueceu', 'I forgot my keys at home.'],
      ['arrived late', 'cheguei / chegou atrasado', 'We arrived late because of traffic.'],
      ['chose', 'escolhi / escolheu', 'We chose the cheaper option.'],
      ['spent', 'passei / gastei', 'I spent the weekend with my family.'],
      ['by accident / on purpose', 'sem querer / de propósito', 'I sent it to the wrong person by accident.'],
      ['I used to…', 'Eu costumava…', 'I used to drive to work, but now I take the bus.'],
    ],
    transfer: 'Conte uma história real de 45 a 60 segundos. Use uma expressão de tempo, dois verbos da aula e diga como terminou.',
  },
  'fr:1': {
    tip: 'No café ou no trabalho, “Bonjour” é para chegar durante o dia; “Bonne journée” é para se despedir. Entre amigos, “Salut, ça va ?” soa natural.',
    vocab: [
      ['Bonjour', 'Olá / Bom dia', 'Bonjour Madame, comment allez-vous ?'],
      ['Salut, ça va ?', 'Oi, tudo bem? (informal)', 'Salut Léa, ça va ?'],
      ['Bonne journée !', 'Tenha um bom dia!', 'Merci pour le café, bonne journée !'],
      ['S’il vous plaît', 'Por favor (formal)', 'Un café, s’il vous plaît.'],
      ['Comment vous appelez-vous ?', 'Como o(a) senhor(a) se chama?', 'Bonjour, comment vous appelez-vous ?'],
      ['Je viens du Brésil', 'Eu venho do Brasil', 'Je m’appelle Lucas. Je viens du Brésil.'],
    ],
    transfer: 'Faça a cena inteira duas vezes. Na segunda, troque o café por um croissant e use seu nome. Se estiver só, você faz os dois papéis.',
  },
  'diplomacy:1': {
    tip: '“What do you do?” pergunta sobre a função da pessoa; “What are you working on?” pergunta sobre o projeto atual. Compare as duas antes do próximo evento.',
    vocab: [
      ['I don’t think we’ve met', 'Acho que a gente ainda não se conhece', 'Hi! I don’t think we’ve met. I’m Alex.'],
      ['What do you do?', 'Com o que você trabalha?', 'Nice to meet you! What do you do?'],
      ['What are you working on?', 'Em que você está trabalhando?', 'What are you working on this week?'],
      ['my background is in…', 'minha formação é em…', 'My background is in international relations.'],
      ['based in', 'com sede em / trabalha em', 'Our team is based in Bucharest.'],
      ['embassy / colleague', 'embaixada / colega de trabalho', 'A colleague works at the Brazilian embassy.'],
    ],
    transfer: 'Simule um intervalo de evento por um minuto. Use sua própria função, cidade e um projeto real ou fictício. Faça pelo menos uma pergunta de acompanhamento.',
  },
};

(() => {
  'use strict';
  // Cada par conserva o vocabulário da aula e troca a situação.
  // Formato: intenção 1 | exemplo 1 | intenção 2 | exemplo 2. {…} marca a lacuna.
  const banks = {
    'agro:1': `
Dê bom dia ao chegar na oficina.|{Good morning}!|Dê bom dia ao técnico.|{Good morning}, Alex!
Dê as boas-vindas à oficina.|{Welcome} to the workshop!|Dê as boas-vindas à feira.|{Welcome} to the fair!
Diga como você se chama: Alex.|My {name} is Alex.|Diga como você se chama: Sam.|My {name} is Sam.
Diga que é estudante de agronomia.|I'm an {agronomy} student.|Apresente sua amiga como estudante de agronomia.|She's an {agronomy} student.
Diga que você é técnico.|I'm a {technician}.|Apresente Alex como técnico.|Alex is a {technician}.
Diga onde está o trator: na oficina.|The tractor is in the {workshop}.|Diga que a oficina é grande.|The {workshop} is big.
Diga que o trator é grande.|The {tractor} is big.|Aponte o trator.|This is the {tractor}.
Cumprimente com “prazer em conhecer”.|Nice to {meet} you!|Apresente-se à Sam e diga que é um prazer.|Hi, Sam. Nice to {meet} you!
Devolva “o prazer é meu também”.|Nice to meet you {too}!|Devolva o cumprimento ao Alex.|Nice to meet you {too}, Alex!
Pergunte de onde a pessoa é.|Where are you {from}?|Pergunte ao Alex de onde ele é.|Alex, where are you {from}?
Diga que você é de Dourados.|I'm {from} Dourados.|Diga que você é do Brasil.|I'm {from} Brazil.
Diga que você é brasileiro.|I'm {Brazilian}.|Diga que Sam é brasileira.|Sam is {Brazilian}.
Peça que a pessoa soletre algo que você não entendeu.|How do you {spell} it?|Peça que a pessoa soletre o nome.|How do you {spell} your name?
Peça desculpa e pergunte como se soletra.|Sorry, how do you {spell} it?|Diga seu nome antes de soletrar.|My {name} is Alex. A-L-E-X.
Pergunte a idade da pessoa.|How {old} are you?|Diga que você tem 21 anos.|I'm twenty-one years {old}.
Diga que agronomia é difícil.|Agronomy is {difficult}.|Diga que inglês não é difícil.|English isn't {difficult}.
Apresente a oficina ao visitante.|This is the {workshop}.|Mostre onde o técnico trabalha.|The technician works in the {workshop}.
Diga que você é estudante.|I'm a {student}.|Diga que Alex é estudante.|Alex is a {student}.
Apresente-se e diga de onde é.|I'm Alex. I'm from {Brazil}.|Troque os dados: agora você é Sam, de Dourados.|I'm Sam. I'm from {Dourados}.
Apresente seu nome e profissão ao visitante.|I'm Alex. I'm a {technician}.|Cumprimente o visitante e diga que é estudante de agronomia.|Good morning! I'm an {agronomy} student.
`,
    'intermediate:1': `
Diga que esqueceu as chaves em casa.|I {forgot} my keys at home.|Explique que esqueceu a carteira no trabalho.|I {forgot} my wallet at work.
Diga que vocês chegaram atrasados.|We {arrived} late.|Diga que chegaram tarde por causa do trânsito.|We {arrived} late because of traffic.
Diga que escolheu a opção mais barata.|I {chose} the cheaper option.|Diga que vocês escolheram o ônibus.|We {chose} the bus.
Diga que passou o fim de semana com a família.|I {spent} the weekend with my family.|Diga que passou o domingo com amigos.|I {spent} Sunday with friends.
Conte que conheceu sua melhor amiga na escola.|I {met} my best friend at school.|Conte que conheceu Sam no trabalho.|I {met} Sam at work.
Diga que sua família mudou de cidade.|My family {moved} to another city.|Diga que você se mudou em 2019.|I {moved} in 2019.
Conte que pediu demissão no ano passado.|I {quit} my job last year.|Diga que Sam pediu demissão e abriu um negócio.|Sam {quit} her job and started a business.
Diga que percebeu um erro no relatório.|I {noticed} a mistake in the report.|Conte que percebeu um erro no e-mail.|I {noticed} a mistake in the email.
Diga que você apagou um arquivo sem querer.|I deleted the file {by accident}.|Diga que enviou o arquivo errado sem querer.|I sent the wrong file {by accident}.
Diga que ele fez isso de propósito.|He did it {on purpose}.|Diga que ela fechou a porta de propósito.|She closed the door {on purpose}.
Diga que antigamente você ia a pé à escola.|I {used to} walk to school.|Diga que você costumava pegar o ônibus.|I {used to} take the bus.
Comece uma lembrança falando que antigamente vocês escreviam cartas.|{Back in the day}, we wrote letters.|Fale como você se comunicava antigamente.|{Back in the day}, I used to call my friends every night.
Diga que tudo começou quando você conheceu Sam.|It all {started} when I met Sam.|Abra a história com a mudança de cidade.|It all {started} when I moved to a new city.
Diga que aquele momento foi um ponto de virada.|That was a {turning point}.|Conte que mudar de emprego foi um ponto de virada.|Changing jobs was a {turning point} for me.
Diga que viajou para o Chile no ano passado.|I {travelled} to Chile last year.|Conte que viajou com amigos nas férias.|I {travelled} with friends on vacation.
Diga que decidiu estudar inglês.|I {decided} to study English.|Diga que sua amiga resolveu mudar de emprego.|My friend {decided} to change jobs.
Diga que gastou cinquenta dólares numa passagem.|I {spent} fifty dollars on the ticket.|Diga que gastou vinte dólares no almoço.|I {spent} twenty dollars on lunch.
Diga que preferiram chegar mais cedo.|We chose to {arrive} early.|Diga que chegaram cedo e esperaram lá fora.|We {arrived} early and waited outside.
Diga que antes detestava inglês, mas hoje gosta.|I {used to} hate English, but now I like it.|Compare seu transporte de antes com o de hoje.|I {used to} drive to work, but now I take the bus.
Conserte um mal-entendido: diga que não fez de propósito.|I didn't do it {on purpose}.|Conte que esqueceu a chave e voltou para pegá-la.|I {forgot} my key, so I went back to get it.
`,
    'fr:1': `
Cumprimente a atendente ao chegar de manhã.|{Bonjour} Madame !|Dê bom dia ao atendente.|{Bonjour} Monsieur !
Cumprimente ao entrar num restaurante à noite.|{Bonsoir} !|Cumprimente a senhora ao chegar à noite.|{Bonsoir} Madame !
Deseje boa noite a alguém que vai dormir.|{Bonne nuit} !|Deseje boa noite e diga até amanhã.|{Bonne nuit}, à demain !
Diga oi a um amigo chamado Léo.|{Salut} Léo !|Diga oi a Léa e pergunte se está bem.|{Salut} Léa, ça va ?
Diga tchau ao sair da loja.|{Au revoir} !|Agradeça e se despeça da atendente.|Merci Madame, {au revoir} !
Diga “até breve”.|À {bientôt} !|Deseje bom dia na saída e diga “até breve”.|Bonne journée et à {bientôt} !
Diga “até amanhã”.|À {demain} !|Despida-se de Marie e diga que a vê amanhã.|Au revoir Marie, à {demain} !
Agradeça pelo café.|{Merci} pour le café !|Agradeça pela ajuda.|{Merci} pour votre aide !
Responda a um obrigado entre amigos.|{De rien} !|Responda de modo mais formal a um agradecimento.|Je vous en {prie}.
Peça um croissant com educação ao atendente.|Un croissant, {s'il vous plaît}.|Peça um café ao atendente formalmente.|Un café, {s'il vous plaît}.
Peça ajuda a um amigo usando “por favor”.|Aide-moi, {s'il te plaît}.|Peça que um amigo escute, por favor.|Écoute-moi, {s'il te plaît}.
Peça licença antes de perguntar pelo metrô.|{Excusez-moi}, où est le métro ?|Peça licença ao abordar uma senhora.|{Excusez-moi} Madame.
Diga que fala um pouco de francês.|Oui, je {parle} un peu français.|Pergunte se o atendente fala inglês.|Parlez-vous {anglais} ?
Recuse com educação: “não, obrigado”.|{Non}, merci.|Aceite com educação: “sim, obrigado”.|{Oui}, merci.
Apresente-se pelo nome e diga que é um prazer.|Je m'appelle Léa, {enchantée} !|Troque o nome e apresente-se como Lucas.|Je m'appelle Lucas, {enchanté} !
Pergunte educadamente como a pessoa se chama.|Comment vous {appelez}-vous ?|Diga o próprio nome: Lucas.|Je {m'appelle} Lucas.
Pergunte informalmente se está tudo bem.|Ça {va} ?|Diga que vai bem e agradeça.|Ça va très {bien}, merci !
Diga que você vem do Brasil.|Je viens du {Brésil}.|Diga seu nome e de onde vem.|Je m'appelle Léa. Je viens du {Brésil}.
Deseje um bom dia ao sair durante o dia.|Bonne {journée} !|Deseje uma boa noite ao se despedir à noite.|Bonne {soirée} !
Pergunte se a pessoa fala português.|Parlez-vous {portugais} ?|Peça para a pessoa falar mais devagar.|Pouvez-vous parler plus {lentement} ?
`,
    'diplomacy:1': `
Abra a conversa com alguém que ainda não conhece.|I don't think we've {met}.|Faça isso no intervalo e diga seu nome.|Hi! I don't think we've {met}. I'm Alex.
Diga que é um prazer conhecer a pessoa logo no começo.|Nice to {meet} you.|Diga que é um prazer conhecer Sam.|Nice to {meet} you, Sam.
Pergunte qual é a profissão da pessoa.|What do you {do}?|Faça a pergunta durante o café.|So, what do you {do}?
Pergunte sobre o projeto atual.|What are you working {on}?|Pergunte em que o colega está trabalhando nesta semana.|What are you working {on} this week?
Diga que a formação é em ciência política.|My {background} is in political science.|Diga que a formação é em relações internacionais.|My {background} is in international relations.
Diga que estudou relações internacionais.|I studied international {relations}.|Diga que uma colega estudou relações internacionais.|A colleague studied international {relations}.
Diga que trabalha no Ministério das Relações Exteriores.|I work at the Ministry of Foreign {Affairs}.|Diga que Alex trabalha no mesmo ministério.|Alex works at the Ministry of Foreign {Affairs}.
Diga que a colega é analista de políticas públicas.|She's a {policy} analyst.|Apresente-se como analista de políticas públicas.|I'm a {policy} analyst.
Diga que eles assinaram um acordo comercial.|They signed a trade {agreement}.|Diga que sua equipe está trabalhando num acordo.|Our team is working on an {agreement}.
Diga que as negociações levaram dois anos.|The {negotiations} took two years.|Diga que acompanhou as negociações no ano passado.|I followed the {negotiations} last year.
Diga que a embaixada brasileira fica em Bucareste.|The Brazilian {embassy} is in Bucharest.|Diga que uma colega trabalha na embaixada.|A colleague works at the {embassy}.
Apresente Sam como nova colega de trabalho.|Sam is a new {colleague}.|Diga que um colega vai participar da reunião.|A {colleague} will join the meeting.
Diga que trabalha para uma organização internacional.|I work for an international {organization}.|Apresente a organização de forma simples.|We are an international {organization}.
Diga que a equipe tem sede em Bucareste.|Our team is {based} in Bucharest.|Diga que você trabalha em Bucareste.|I'm {based} in Bucharest.
Diga que está trabalhando num relatório novo.|I'm working {on} a new report.|Explique que a equipe está trabalhando numa proposta.|We're working {on} a proposal.
Reaja ao descobrir algo em comum.|What a {coincidence}!|Descubram que estudaram no mesmo lugar e reaja.|What a {coincidence}! I studied there too.
Ofereça seu cartão de visita.|Here's my {card}.|Ofereça o cartão antes de ir embora.|Before I go, here's my {card}.
Pergunte se a pessoa está livre na semana que vem.|Are you {free} next week?|Pergunte se a pessoa está livre na terça.|Are you {free} on Tuesday?
Despeça-se de quem acabou de conhecer no evento.|It was nice {meeting} you.|Despeça-se de Sam após a conversa.|It was nice {meeting} you, Sam.
Conte cidade e projeto numa apresentação rápida.|I'm based in Bucharest and I'm working on a new {report}.|Diga que trabalha na embaixada e pergunte o projeto atual da pessoa.|I work at the {embassy}. What are you working on?
`,
  };
  const strip = v => v.replace(/[{}]/g, '');
  const distractors = {
    'agro:1': 'in|near;French|Canadian;say|write;say|read;big|tall;workshop|farm;help|call;again|today;going|staying;in|near;job|farm;economics|engineering;student|farmer;tractor|farm;workshop|office',
    'intermediate:1': 'decided to|forgot to;Yesterday|Last weekend;ended|changed;mistake|surprise;returned|moved;found|started;expected|made;on purpose|as usual;by accident|as usual;decided to|forgot to;missed|left;planned|enjoyed;called|helped;retired|graduated;started|found',
    'fr:1': "merci|à demain;Bonne nuit|Au revoir;comprends|lis;Oui|Bravo;désolée|fatiguée;bientôt|vendredi;Désolé|Bravo;parle|vais;au revoir|à demain;s'il vous plaît|à demain;Bonjour|Merci;Merci|Adieu;à lundi|bonne nuit;demain|lundi;bientôt|vendredi",
    'diplomacy:1': 'office|team;client|minister;conference|school;meeting|arriving;into|at;Trade|Policy;financial|marketing;event|analysis;visits|elections;university|airport;wear|eat;into|at;interest|project;trade|law;Trade|Policy',
  };
  const practice = {
    'agro:1': `
Bom dia, pessoal!|Good {morning}, everyone!|night|week
Bem-vindo à nossa fazenda!|{Welcome} to our farm!|Thanks|Nice
Esse é o seu trator?|Is this your {tractor}?|workshop|name
Sou estudante de agronomia no Brasil.|I'm an {agronomy} student in Brazil.|engineering|economics
O técnico está aqui?|Is the {technician} here?|student|tractor
Como se escreve seu sobrenome?|How do you {spell} your last name?|say|remember
De onde é a sua equipe?|Where is your team {from}?|at|going
Meu nome é Ana. E o seu?|My {name} is Ana. What's yours?|job|farm
Muito prazer, Ana!|Nice to {meet} you, Ana!|help|call
Você é estudante também?|Are you a {student} too?|technician|farmer
A oficina fica perto da fazenda.|The {workshop} is near the farm.|tractor|student
Quantos anos tem esse trator?|How {old} is this tractor?|big|fast
Meu colega é brasileiro.|My colleague is {Brazilian}.|Canadian|French
A agronomia é difícil para você?|Is agronomy {difficult} for you?|easy|new
Você trabalha na oficina?|Do you work in the {workshop}?|field|office
`,
    'intermediate:1': `
Esqueci seu nome. Desculpe!|I {forgot} your name. Sorry!|remembered|wrote
Chegamos antes do almoço.|We {arrived} before lunch.|left|called
Por que você escolheu esse hotel?|Why did you {choose} this hotel?|leave|recommend
Passei a manhã no escritório.|I {spent} the morning at the office.|planned|enjoyed
Conheci sua irmã ontem.|I {met} your sister yesterday.|called|helped
Eles se mudaram para cá em maio.|They {moved} here in May.|worked|stayed
Saí do meu emprego em junho.|I {quit} my job in June.|started|found
Percebi uma mudança na sua voz.|I {noticed} a change in your voice.|expected|wanted
Liguei para você sem querer.|I called you {by accident}.|on purpose|as usual
Você fez isso de propósito?|Did you do that {on purpose}?|by accident|at work
Eu costumava correr aqui.|I {used to} run here.|forgot to|decided to
Antigamente, não tínhamos celulares.|{Back in the day}, we didn't have cell phones.|Last Sunday|On our trip
A reunião começou ao meio-dia.|The meeting {started} at noon.|ended|resumed
Essa viagem foi um divisor de águas para mim.|That trip was a {turning point} for me.|surprise|mistake
Decidimos ficar mais uma noite.|We {decided} to stay one more night.|forgot|refused
`,
    'fr:1': `
Dê bom dia ao seu professor.|{Bonjour}, Monsieur Dupont !|Bonsoir|Merci
Deseje uma boa noite antes de dormir.|{Bonne nuit}, papa !|Bonjour|Bienvenue
Diga oi a um amigo.|{Salut}, Paul !|Merci|Adieu
Diga até amanhã a uma amiga.|À {demain}, Julie !|bientôt|lundi
Agradeça pelo chá.|{Merci} pour le thé !|Désolé|Bravo
Peça um chá com formalidade.|Un thé, {s'il vous plaît}.|s'il te plaît|à demain
Diga a um amigo: espere, por favor.|Attends, {s'il te plaît}.|s'il vous plaît|à bientôt
Peça licença antes de perguntar as horas.|{Excusez-moi}, quelle heure est-il ?|Bonne nuit|Au revoir
Eu falo um pouco de português.|Je {parle} un peu portugais.|comprends|lis
Recuse o café educadamente.|{Non}, merci, pas de café.|Oui|Avec plaisir
Pergunte o nome da pessoa de maneira formal.|Comment vous {appelez}-vous, Madame ?|sentez|portez
Pergunte se está tudo bem com Paul.|Ça {va}, Paul ?|coûte|commence
Diga que vem do Brasil e mora aqui.|Je viens du {Brésil} et j'habite ici.|Canada|Portugal
Deseje um bom dia ao sair da loja.|Bonne {journée}, Monsieur !|soirée|nuit
Pergunte se a pessoa fala francês.|Parlez-vous {français}, Madame ?|anglais|portugais
`,
    'diplomacy:1': `
Acho que já nos conhecemos antes.|I think we've {met} before.|worked|spoken
É um prazer conhecer sua equipe.|It's nice to {meet} your team.|help|join
O que você faz na embaixada?|What do you {do} at the embassy?|eat|wear
Estou trabalhando em um discurso.|I'm working {on} a speech.|at|into
Minha formação é em economia.|My {background} is in economics.|interest|project
Ela estuda relações internacionais.|She studies international {relations}.|law|trade
Ele trabalha na embaixada em Paris.|He works at the {embassy} in Paris.|university|airport
Nossa analista de políticas públicas chegou.|Our {policy} analyst has arrived.|financial|marketing
Precisamos de um novo acordo comercial.|We need a new trade {agreement}.|report|minister
Quando começam as negociações?|When do the {negotiations} start?|visits|interviews
Posso apresentar meu colega?|Can I introduce my {colleague}?|director|client
Nossa organização tem sede em Londres.|Our organization is {based} in London.|meeting|expanding
Posso pegar seu cartão de visita?|Could I have your business {card}?|plan|address
Você está livre depois do almoço?|Are you {free} after lunch?|busy|leaving
Foi um prazer conhecer sua equipe.|It was nice {meeting} your team.|helping|calling
`,
  };
  function gap(prompt, marked, a, b) {
    const answer = marked.match(/\{([^}]+)\}/)[1];
    return { type: 'fill', prompt, sentence: marked.replace(/\{[^}]+\}/, '___'),
      answer, options: [answer, a, b], model: strip(marked) };
  }
  const sets = [
    ['choose','choose','choose','choose','choose','listen','listen','listen','listen','listen','fill','fill','fill','fill','fill','order','order','order','order','record'],
    ['fill','fill','fill','fill','fill','choose','choose','choose','choose','choose','listen','listen','listen','listen','listen','order','order','order','order','record'],
    ['listen','listen','listen','listen','listen','speak','speak','speak','speak','speak','fill','fill','fill','fill','fill','order','order','order','order','record'],
  ];
  for (const [key, bank] of Object.entries(banks)) {
    const rows = bank.trim().split('\n').map(line => line.split('|'));
    const pack = window.CapyRevisaoTresDias[key];
    pack.days = sets.map((types, day) => types.map((type, i) => {
      const index = (i + day * 6) % rows.length;
      const pair = day === 1 || (day === 2 && i >= 5) ? 2 : 0;
      const [prompt, marked] = rows[index].slice(pair, pair + 2);
      const model = strip(marked);
      const card = { type, prompt, model };
      if (type === 'choose') {
        const alternatives = [...new Set([1, 7, 11, 3].map(n => strip(rows[(index + n) % rows.length][pair + 1])))].filter(s => s !== model);
        card.options = [model, ...alternatives.slice(0, 2)];
      }
      if (type === 'fill') {
        const slot = day * 5 + i % 5;
        return gap(prompt, marked, ...distractors[key].split(';')[slot].split('|'));
      }
      if (type === 'record') card.prompt = pack.transfer;
      return card;
    }));
    const bonus = practice[key].trim().split('\n').map(line => gap(...line.split('|')));
    pack.days.forEach((cards, day) => cards.unshift(...bonus.slice(day * 5, day * 5 + 5)));
  }
})();
