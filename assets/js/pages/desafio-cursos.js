(() => {
  'use strict';
  const reply = ['✅ Fiz a Trilha e a missão.', '🔥 Fiz só a Trilha hoje.', '⏳ Hoje não consegui. Amanhã eu retomo.'];
  const routine = ['Abra o desafio que seu professor mandou no WhatsApp.', 'Conclua a próxima atividade da Trilha de inglês na Capy.', 'Faça a missão do dia e responda no WhatsApp.'];
  const flow = (name, content) => ({name, slides: [
    ['01 · O convite', content.title, content.invite, ['30 dias de prática, um dia de cada vez.', 'Uma Trilha diária + uma missão que muda a cada dia.'], content.motto, content.opening],
    ['02 · Seu motivo', content.whyTitle, content.why, content.goals, content.whyPrompt, content.whyNotes],
    ['03 · Como funciona', 'O combinado do dia', 'Todo dia seu professor manda a missão no WhatsApp. Use o mesmo horário sempre que puder.', routine, 'O básico é a atividade da Capy. A missão dá variedade.', 'Abra a Trilha de inglês no celular junto com o aluno. Aponte onde continuar. Explique que o material chega pelo WhatsApp e que a resposta confirma como foi o dia, não é uma prova.'],
    ['04 · Na prática', content.missionTitle, 'Cada missão termina com algo simples que você consegue fazer, e não só assistir.', content.missions, content.example, content.missionNotes],
    ['05 · WhatsApp', 'Uma resposta, todo dia', 'Responda ao professor mesmo na correria. Uma linha já vale.', reply, 'Não deixe o silêncio virar uma semana sem praticar.', 'Mostre as três respostas e peça que o aluno escolha qual usaria num dia cheio. Diga: se não der hoje, me avisa mesmo assim; saber como foi me ajuda a ajustar a missão.'],
    ['06 · Dia corrido', 'Faça primeiro a Capy', 'Sem tempo para tudo? Faça a próxima atividade curta da Trilha. A missão extra pode ficar para outro dia.', ['Com tempo: Trilha + missão.', 'Com pouco tempo: Trilha + resposta no WhatsApp.', 'Sem tempo: avise e combine quando retomar.'], 'O mínimo conta. Não dobre as tarefas para compensar.', 'Peça um exemplo real: num dia de trabalho puxado, em que momento ainda cabe a atividade da Capy? Escolham juntos um plano B que a pessoa consegue repetir.'],
    ['07 · Quando desanimar', 'Perdeu um dia? Volte no próximo.', 'É normal perder o ritmo. Um dia difícil não apaga o que você já aprendeu.', ['Responda com sinceridade, sem inventar atividade feita.', 'Volte pela próxima atividade da Trilha.', 'Peça uma versão mais curta se a missão estiver pesada.'], 'Seu próximo passo importa mais que o dia perdido.', 'Tire o peso do foguinho sem desvalorizar a meta. Não prometa recuperar a sequência automaticamente. Pergunte o que costuma atrapalhar e combinem uma saída.'],
    ['08 · Evolução', 'Veja o que mudou', 'No fim, compare uma tarefa da primeira semana com outra parecida. Veja o que já sai com mais facilidade.', content.evidence, content.share, content.progressNotes],
    ['09 · Dúvidas', 'O que pode atrapalhar?', 'Vamos tirar as dúvidas antes de marcar o primeiro dia.', ['Preciso entender tudo? Não. A meta vem com cada missão.', 'Preciso postar? Não. A resposta no WhatsApp é que importa.', 'E se ficar difícil? Avise o professor para ajustar.'], content.faq, 'Deixe espaço para o aluno perguntar. Depois peça que ele diga com as próprias palavras o que fará se não tiver tempo para tudo.'],
    ['10 · Nosso acordo', 'O primeiro passo é pequeno', 'Escolha seu horário principal e um horário reserva. Deixe um lembrete no telefone para começar.', ['Eu recebo a missão no WhatsApp.', 'Eu faço a Trilha e tento a missão do dia.', 'Eu respondo todos os dias, mesmo se não conseguir.'], content.close, 'Confirme a data e o horário com o aluno, peça autorização antes de combinar qualquer postagem e feche com uma primeira ação simples. O acompanhamento é pelo WhatsApp, feito pelo professor.']
  ]});
  // Public course area: do not bundle student names, contact information, or private notes.
  const decks = {
    viagem: flow('Viagens e Marketing', {
      title:'Seu passaporte de inglês', invite:'Use o inglês que você já conhece em viagens, em séries e em situações de marketing.',
      motto:'Do episódio de Friends ao seu pitch em inglês.',
      opening:'Abra perguntando: “Em qual situação você mais gostaria de usar inglês sem travar hoje?” Escute e conecte a resposta às missões, sem prometer fluência em 30 dias.',
      whyTitle:'Inglês que serve fora da aula', why:'Escolha um motivo que faça você voltar até num dia em que a vontade estiver baixa.',
      goals:['Viajar com mais autonomia.','Entender falas que passam rápido em Friends.','Apresentar uma ideia de marketing em inglês.'],
      whyPrompt:'Qual desses objetivos faria mais diferença hoje?',
      whyNotes:'Peça uma cena concreta: chegar num aeroporto no Canadá ou apresentar uma campanha. Anote a escolha e retome no último encontro.',
      missionTitle:'Da música ao pitch', missions:['Friends duas vezes por semana: 10 minutos em inglês. Anote 5 expressões novas e 5 que reconheceu.','Canadá e música: use imagens ou letra para conferir o que entendeu; depois diga uma ideia em inglês.','Marketing e diário: grave um pitch curto e escreva 4–6 frases à mão no fim da semana.'],
      example:'Exemplo: em 45 segundos, apresente uma viagem ao Canadá para um público que você escolheu.',
      missionNotes:'Mostre o Dia 1: ouça Under Pressure para entender a ideia geral, confira a letra, anote 5 expressões novas e 5 conhecidas e use uma em frase. O foco é entender e usar, não traduzir tudo.',
      evidence:['Guarde uma amostra de fala da primeira semana.','Compare as frases e o que consegue fazer no fim dos 30 dias.','A sequência na Capy ajuda a enxergar a rotina.'],
      share:'Se quiser, poste o selo sobre uma foto. Se alguém responder, convide para praticar junto.',
      progressNotes:'Compare dois áudios parecidos e dê um exemplo de avanço observável. Confirme que publicar é totalmente opcional.',
      faq:'Preciso usar legenda em inglês? Pode usar para confirmar o que ouviu.',
      close:'Dia 1: escute Under Pressure, use uma expressão e faça sua atividade na Capy.'
    }),
    agro: flow('Agro English', {
      title:'Inglês no campo, um dia de cada vez', invite:'Comece com palavras e frases curtas do trabalho, do agro e das coisas de que você gosta.',
      motto:'Sem vídeo seu, sem improviso obrigatório.',
      opening:'Pergunte qual palavra do trabalho ele teria vontade de entender em inglês. Dê tempo para responder em português e mostre o objetivo de usar frases curtas com apoio.',
      whyTitle:'Inglês para o seu trabalho', why:'Você não precisa saber muito para começar a se apresentar ou reconhecer palavras úteis no trabalho.',
      goals:['Dizer seu nome e onde trabalha.','Reconhecer palavras como truck e tractor.','Pedir que alguém repita devagar, quando precisar.'],
      whyPrompt:'Qual frase você gostaria de conseguir dizer no trabalho?',
      whyNotes:'Traga um exemplo pequeno de uma situação do agro. Não peça nomes de clientes, fotos internas da empresa nem vocabulário técnico demais.',
      missionTitle:'Poucas palavras. Uma frase.', missions:['Vídeo curto do agro ou do futebol: veja um trecho, encontre 2 ou 3 palavras e repita uma frase.','Música country: escute um pedacinho e procure duas palavras que você já viu.','Nos dias de fala: mande ao professor um áudio privado de até 1 minuto lendo frases prontas. Sem filmar.'],
      example:'Hi, teacher. I work in agriculture. I like soccer.',
      missionNotes:'Leia o exemplo devagar, uma frase por vez. Combine que ele pode ler do papel e mandar um áudio de poucos segundos, sem precisar ocupar o minuto inteiro. Não peça para improvisar.',
      evidence:['Guarde a primeira leitura curta para comparar com uma leitura no fim.','Traga uma frase pronta que ficou mais confortável de dizer.','Observe a prática na Capy, sem comparar com outros alunos.'],
      share:'Postar não é obrigatório. Os áudios de fala ficam no WhatsApp com seu professor.',
      progressNotes:'Compare o conforto lendo as mesmas frases, não o sotaque. Celebre uma palavra reconhecida num vídeo ou uma frase usada sem tanta hesitação.',
      faq:'Se o vídeo falar rápido demais, use um trecho menor ou peça uma alternativa.',
      close:'Dia 1: leia as frases prontas, mande um áudio só para o professor e pratique na Capy.'
    })
  };
  const get = id => document.getElementById(id);
  const dialog = get('dc-deck');
  const section = get('desafio-30-dias');
  if (!dialog || !section) return;
  const title = get('dc-slide-title');
  const prev = dialog.querySelector('[data-dc-prev]');
  const next = dialog.querySelector('[data-dc-next]');
  const scroller = dialog.querySelector('.dc-slides');
  const notes = dialog.querySelector('.dc-notes');
  const present = dialog.querySelector('[data-dc-present]');
  let deck, opener, index = 0;

  function render(focus) {
    const [chapter, heading, lead, points, spotlight, script] = deck.slides[index];
    get('dc-label').textContent = deck.name;
    get('dc-chapter').textContent = chapter;
    title.textContent = heading;
    get('dc-slide-lead').textContent = lead;
    get('dc-spotlight').textContent = spotlight;
    get('dc-notes').textContent = script;
    get('dc-points').replaceChildren(...points.map(point => {
      const li = document.createElement('li');
      li.textContent = point;
      return li;
    }));
    get('dc-counter').textContent = (index + 1) + ' de ' + deck.slides.length;
    const progress = get('dc-progress');
    progress.max = deck.slides.length;
    progress.value = index + 1;
    prev.disabled = index === 0;
    next.textContent = index === deck.slides.length - 1 ? 'Concluir' : 'Próximo →';
    scroller.scrollTop = 0;
    if (focus) title.focus({preventScroll:true});
  }
  section.querySelectorAll('[data-dc-deck]').forEach(button => button.addEventListener('click', () => {
    const chosen = decks[button.dataset.dcDeck];
    if (!chosen || dialog.open) return;
    deck = chosen; index = 0; opener = button;
    notes.open = false;
    render(false);
    dialog.showModal();
    title.focus({preventScroll:true});
  }));
  function shift(offset) {
    const destination = index + offset;
    if (destination >= 0 && destination < deck.slides.length) {
      index = destination;
      render(true);
    }
  }
  prev.addEventListener('click', () => shift(-1));
  next.addEventListener('click', () => index === deck.slides.length - 1 ? dialog.close() : shift(1));
  function expand(on) {
    dialog.classList.toggle('dc-presenting', on);
    present.setAttribute('aria-pressed', String(on));
    present.textContent = on ? 'Reduzir' : 'Ampliar';
    if (on) notes.open = false;
  }
  present.addEventListener('click', () => expand(!dialog.classList.contains('dc-presenting')));
  dialog.querySelector('[data-dc-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    expand(false);
    notes.open = false;
    if (opener) opener.focus({preventScroll:true});
  });
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      shift(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
})();
