// Prática autoral da Aula 1 dos quatro cursos prioritários.
// Vocab: [expressão, sentido, exemplo]. Escolha: [situação, correta, alternativas].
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
    choose: [
      ['São 9h. Cumprimente alguém na oficina.', 'Good morning!', 'Good night!', 'How old are you?'],
      ['Acabou de conhecer uma pessoa na feira.', 'Nice to meet you!', 'See you tomorrow!', 'Good night!'],
      ['Você quer saber de onde a pessoa é.', 'Where are you from?', 'How old are you?', 'How do you spell it?'],
      ['Você quer que a pessoa soletre o nome.', 'How do you spell it?', 'Where are you from?', 'Nice to meet you.'],
    ],
    fill: [
      ['Diga que é estudante de agronomia.', 'I’m an ___ student.', ['agronomy']],
      ['Diga que o trator está na oficina.', 'The tractor is in the ___.', ['workshop']],
      ['Diga que o trator é grande.', 'The ___ is big.', ['tractor']],
      ['Pergunte de onde a pessoa é.', 'Where are you ___?', ['from']],
    ],
    speak: [
      ['Chegou de manhã à feira. Cumprimente e diga seu nome.', 'Good morning! I’m Alex. Nice to meet you.'],
      ['Pergunte de onde a outra pessoa é. Depois responda com sua cidade.', 'Where are you from? I’m from Dourados.'],
      ['Você não entendeu o nome da pessoa. Peça que ela soletre.', 'Sorry, how do you spell your name?'],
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
    choose: [
      ['Você enviou o arquivo errado sem querer.', 'I sent the wrong file by accident.', 'I sent the wrong file on purpose.', 'I chose the wrong file on purpose.'],
      ['Você deixou a carteira em casa sem se lembrar dela.', 'I forgot my wallet at home.', 'I spent the weekend at home.', 'I met my friend at home.'],
      ['Vocês chegaram atrasados por causa do trânsito.', 'We arrived late because of traffic.', 'We chose to arrive early.', 'We left early because of traffic.'],
      ['Você costumava dirigir, mas hoje vai de ônibus.', 'I used to drive to work.', 'I decided to drive to work today.', 'I arrived at work by car today.'],
    ],
    fill: [
      ['Diga que escolheu a opção mais barata.', 'I ___ the cheaper option.', ['chose']],
      ['Diga que passou o domingo com a família.', 'I ___ Sunday with my family.', ['spent']],
      ['Diga que conheceu sua melhor amiga na escola.', 'I ___ my best friend at school.', ['met']],
      ['Diga que você notou um erro no relatório.', 'I ___ a mistake in the report.', ['noticed']],
    ],
    speak: [
      ['Abra uma história contando quando tudo começou.', 'It all started when I met my best friend at school.'],
      ['Conte um imprevisto de ontem e como resolveu.', 'Yesterday, I forgot my keys at work, so I went back to get them.'],
      ['Compare um hábito antigo com o que faz hoje.', 'I used to drive to work, but now I take the bus.'],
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
    choose: [
      ['É de dia. Você acabou de entrar no café.', 'Bonjour !', 'Bonne nuit !', 'Au revoir !'],
      ['Você já pagou e quer desejar um bom dia ao sair.', 'Bonne journée !', 'Bonsoir Madame !', 'Bienvenue !'],
      ['Você encontrou um amigo e quer perguntar se está tudo bem.', 'Salut, ça va ?', 'Au revoir et bonne journée !', 'Parlez-vous portugais ?'],
      ['Você quer perguntar educadamente o nome de uma pessoa.', 'Comment vous appelez-vous ?', 'Comment allez-vous ?', 'Parlez-vous portugais ?'],
    ],
    fill: [
      ['Complete o pedido de um café com “por favor”.', 'Un café, ___.', ['s’il vous plaît', 's il vous plait']],
      ['Complete: “Eu venho do Brasil”.', 'Je viens du ___.', ['Brésil']],
      ['Pergunte se a pessoa fala português.', 'Parlez-vous ___ ?', ['portugais']],
      ['Depois que o atendente ajudou, agradeça.', '___ pour votre aide !', ['Merci']],
    ],
    speak: [
      ['Entre no café e peça um café com educação.', 'Bonjour ! Un café, s’il vous plaît.'],
      ['Diga seu nome e que você vem do Brasil.', 'Je m’appelle Lucas. Je viens du Brésil.'],
      ['Agradeça pelo café e deseje um bom dia na saída.', 'Merci pour le café. Au revoir et bonne journée !'],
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
    choose: [
      ['Você quer puxar papo com alguém que ainda não conhece no evento.', 'Hi! I don’t think we’ve met.', 'It was nice meeting you.', 'What a coincidence!'],
      ['Você quer saber qual é a profissão da pessoa.', 'What do you do?', 'What are you working on?', 'Are you free next week?'],
      ['Você quer saber qual é o projeto atual da pessoa.', 'What are you working on?', 'What do you do?', 'What’s your name?'],
      ['É hora de se despedir de alguém que você acabou de conhecer.', 'It was nice meeting you.', 'I don’t think we’ve met.', 'What a coincidence!'],
    ],
    fill: [
      ['Diga que sua formação é em relações internacionais.', 'My ___ is in international relations.', ['background']],
      ['Diga que a equipe fica em Bucareste.', 'Our team is ___ in Bucharest.', ['based']],
      ['Diga que trabalha em um relatório novo.', 'I’m working ___ a new report.', ['on']],
      ['Diga que uma colega trabalha na embaixada.', 'A colleague works at the ___.', ['embassy']],
    ],
    speak: [
      ['Abra a conversa no intervalo de um evento. Apresente-se em uma frase.', 'Hi! I don’t think we’ve met. I’m Alex. Nice to meet you.'],
      ['Diga sua formação e fale de um projeto atual. Depois pergunte pelo projeto da pessoa.', 'My background is in international relations. I’m working on a new report. What are you working on?'],
      ['Feche a conversa e ofereça seu cartão.', 'Here’s my card. It was nice meeting you!'],
    ],
    transfer: 'Simule um intervalo de evento por um minuto. Use sua própria função, cidade e um projeto real ou fictício. Faça pelo menos uma pergunta de acompanhamento.',
  },
};
