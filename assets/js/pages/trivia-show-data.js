/**
 * Banco expandido do Show do Conhecimento (Perguntas do Milhão / Jeopardy) — Capy English.
 * 8 tabuleiros completos 5×5 = 200 perguntas únicas (125 Adulto & Jovem + 75 Versão Kids).
 * Cada item: { q, s, opts: [4 opções únicas], ans, exp, hint }.
 */
window.TRIVIA_SHOW_BOARDS = {
  // ═══════════════════════════════════════════════════════════════════════════
  // 🎓 ADULTO & JOVEM — 5 tabuleiros (125 perguntas)
  // ═══════════════════════════════════════════════════════════════════════════
  b1: {
    id: 'b1',
    aud: 'adult',
    label: 'Tabuleiro 1: Vida Real & Vocabulário',
    cats: ['🌱 Cotidiano', '⚡ Verbos em Ação', '🎭 Falsos Cognatos', '💬 Expressões', '🔥 Desafio C1'],
    rows: [
      // 100 pts
      [
        { q:'O que significa "Receipt"?', s:'Receipt', opts:['Recibo / Nota fiscal','Receita de bolo','Recipiente','Recepção'], ans:'Recibo / Nota fiscal', exp:'"Receipt" = recibo; receita culinária é "recipe".', hint:'Você recebe isso no caixa depois de pagar.' },
        { q:'Qual é o passado de "Go"?', s:'I went yesterday.', opts:['Went','Goed','Gone','Going'], ans:'Went', exp:'Verbo irregular: go → went.', hint:'É um verbo irregular bem diferente da forma base.' },
        { q:'O que significa "Actually"?', s:'Actually', opts:['Na verdade','Atualmente','Ação','Atencioso'], ans:'Na verdade', exp:'Falso cognato clássico! Atualmente = "currently".', hint:'Cuidado: NÃO significa "atualmente".' },
        { q:'O que significa "I\'ll be right back"?', s:"I'll be right back.", opts:['Já volto.','Estou atrasado.','Vou embora.','Estou ocupado.'], ans:'Já volto.', exp:'Usada o tempo todo em conversas e reuniões.', hint:'"Back" dá a ideia de retornar logo.' },
        { q:'O que significa "Wrap up"?', s:"Let's wrap up.", opts:['Encerrar / Finalizar','Embrulhar','Começar','Atrasar'], ans:'Encerrar / Finalizar', exp:'"Let\'s wrap up the meeting" = Vamos encerrar a reunião.', hint:'Muito dita no fim de uma reunião ou aula.' }
      ],
      // 200 pts
      [
        { q:'Complete: "Our class starts ___ 8 p.m."', s:'Our class starts at 8 p.m.', opts:['at','in','on','by'], ans:'at', exp:'Horários exatos usam "at".', hint:'Preposição usada antes de horas exatas no relógio.' },
        { q:'Qual é o passado de "Buy"?', s:'She bought a ticket.', opts:['Bought','Buyed','Brought','Built'], ans:'Bought', exp:'Buy → bought (bring → brought).', hint:'Parece com "brought", mas sem a letra R.' },
        { q:'O que significa "Pretend"?', s:'Pretend', opts:['Fingir','Pretender','Prender','Aprender'], ans:'Fingir', exp:'"Pretend" = fingir; pretender = "intend".', hint:'É o que crianças fazem no jogo de faz de conta.' },
        { q:'O que significa "Figure out"?', s:'We will figure it out.', opts:['Descobrir / Resolver','Desenhar','Desistir','Sair correndo'], ans:'Descobrir / Resolver', exp:'Uma das expressões mais úteis do inglês.', hint:'Pense em achar a solução para um problema.' },
        { q:'O que significa "Meet halfway"?', s:'We agreed to meet halfway.', opts:['Chegar a um meio-termo','Encontrar na esquina','Desistir no meio','Concordar com tudo'], ans:'Chegar a um meio-termo', exp:'Cada lado cede um pouco para fechar acordo.', hint:'"Halfway" significa literalmente "na metade do caminho".' }
      ],
      // 300 pts
      [
        { q:'O que significa "Spare key"?', s:'Spare key', opts:['Chave reserva','Chave quebrada','Chave eletrônica','Chave do carro'], ans:'Chave reserva', exp:'"Spare" = sobressalente / reserva.', hint:'Você deixa uma dessas com alguém de confiança.' },
        { q:'Complete: "I ___ here since 2022."', s:'I have lived here since 2022.', opts:['have lived','live','lived','am living'], ans:'have lived', exp:'Começou no passado e continua até hoje: "have lived".', hint:'A palavra "since" liga o passado ao presente.' },
        { q:'O que significa "Push" na porta de uma loja?', s:'Push', opts:['Empurre','Puxe','Entre','Fechado'], ans:'Empurre', exp:'"Push" = empurre; "Pull" = puxe!', hint:'Famoso erro de brasileiro! É o oposto de "pull".' },
        { q:'O que significa "It slipped my mind"?', s:'It slipped my mind.', opts:['Esqueci completamente','Mudei de ideia','Concordo plenamente','Não ouvi direito'], ans:'Esqueci completamente', exp:'Forma natural de dizer que deu um branco.', hint:'"Slipped" = escorregou (da memória).' },
        { q:'O que significa "Cut corners"?', s:'Never cut corners on quality.', opts:['Fazer malfeito / Pular etapas','Cortar custos planejados','Virar à direita','Reduzir o texto'], ans:'Fazer malfeito / Pular etapas', exp:'Economizar tempo sacrificando a qualidade.', hint:'Tem a ver com pegar atalhos que pioram o resultado.' }
      ],
      // 400 pts
      [
        { q:'O que significa "Overwhelmed"?', s:'I feel overwhelmed.', opts:['Sobrecarregado(a)','Entediado(a)','Orgulhoso(a)','Aliviado(a)'], ans:'Sobrecarregado(a)', exp:'Sensação de ter coisas demais ao mesmo tempo.', hint:'Quando chegam 50 tarefas e mensagens ao mesmo tempo.' },
        { q:'Complete: "I look forward to ___ you."', s:'I look forward to seeing you.', opts:['seeing','see','saw','be see'], ans:'seeing', exp:'Depois de "look forward to", sempre usamos "-ing".', hint:'Pegadinha clássica: esse "to" pede verbo com -ing!' },
        { q:'O que significa "Parents"?', s:'My parents live in Curitiba.', opts:['Pais (pai e mãe)','Parentes em geral','Padrinhos','Primos'], ans:'Pais (pai e mãe)', exp:'Parentes em geral = "relatives".', hint:'Não inclui tios e primos — só o casal mais próximo.' },
        { q:'O que significa "Get the hang of it"?', s:'You will get the hang of it.', opts:['Pegar o jeito','Pendurar no cabide','Ficar preso','Desistir rápido'], ans:'Pegar o jeito', exp:'Aprender na prática como algo funciona.', hint:'Fala-se para quem está aprendendo algo novo.' },
        { q:'O que significa "In hindsight"?', s:'In hindsight, that was smart.', opts:['Olhando em retrospectiva','Sem pensar antes','Por precaução','Em segredo'], ans:'Olhando em retrospectiva', exp:'Analisar um fato depois que ele já aconteceu.', hint:'"Hind" lembra "atrás" — olhar para trás depois que passou.' }
      ],
      // 500 pts
      [
        { q:'Complete: "___ the rain, we went out."', s:'Despite the rain, we went out.', opts:['Despite','Although','However','Because'], ans:'Despite', exp:'"Despite" precede substantivo ("the rain").', hint:'Logo depois vem só um substantivo, sem verbo.' },
        { q:'Complete: "I wish I ___ studied earlier."', s:'I wish I had studied earlier.', opts:['had','have','would','was'], ans:'had', exp:'Arrependimento sobre o passado: "wish + had + particípio".', hint:'"Studied" está no particípio — qual auxiliar combina?' },
        { q:'O que significa "Attend a conference"?', s:'Attend a conference', opts:['Participar / Assistir a uma conferência','Atender um cliente','Organizar um evento','Cancelar a viagem'], ans:'Participar / Assistir a uma conferência', exp:'"Attend" = comparecer/participar (atender = assist/serve).', hint:'É o mesmo sentido de "attend class" (ir à aula).' },
        { q:'O que significa "A blessing in disguise"?', s:'A blessing in disguise', opts:['Um mal que vem para o bem','Uma mentira bem contada','Um disfarce de festa','Uma sorte passageira'], ans:'Um mal que vem para o bem', exp:'Algo ruim no começo que traz um resultado ótimo depois.', hint:'"Blessing" = bênção; "disguise" = disfarce.' },
        { q:'Complete a inversão: "Not only ___ late, he forgot the files."', s:'Not only did he arrive late, he forgot the files.', opts:['did he arrive','he arrived','arrived he','he did arrive'], ans:'did he arrive', exp:'Após "Not only" no início da frase, inverte-se auxiliar + sujeito.', hint:'Funciona igual a uma pergunta no passado simples.' }
      ]
    ]
  },

  b2: {
    id: 'b2',
    aud: 'adult',
    label: 'Tabuleiro 2: Viagem, Trabalho & Agro',
    cats: ['✈️ Aeroporto & Hotel', '💼 Trabalho & Calls', '🚜 Agro English', '🛰️ GPS Tronic', '🩺 Medical'],
    rows: [
      // 100 pts
      [
        { q:'O que é "Boarding pass"?', s:'Boarding pass', opts:['Cartão de embarque','Passaporte','Etiqueta de mala','Visto'], ans:'Cartão de embarque', exp:'Necessário no portão de embarque.', hint:'Tem o QR code que você passa antes de entrar no avião.' },
        { q:'O que significa "You\'re on mute"?', s:"You're on mute!", opts:['Seu microfone está no mudo','Sua câmera desligou','A reunião terminou','Você caiu da chamada'], ans:'Seu microfone está no mudo', exp:'Frase #1 de reuniões online!', hint:'Todos veem sua boca mexendo, mas ninguém ouve nada.' },
        { q:'O que é "Soil moisture"?', s:'Soil moisture', opts:['Umidade do solo','Acidez da chuva','Profundidade da semente','Velocidade do trator'], ans:'Umidade do solo', exp:'"Soil" = solo; "moisture" = umidade.', hint:'Mede quanta água existe na terra.' },
        { q:'O que é "Wiring harness"?', s:'Wiring harness', opts:['Chicote elétrico','Antena de teto','Monitor da cabine','Cabo USB'], ans:'Chicote elétrico', exp:'Conjunto de fios e conectores.', hint:'"Wire" = fio elétrico.' },
        { q:'O que é "Blood pressure"?', s:'Blood pressure', opts:['Pressão arterial','Exame de sangue','Febre alta','Glicemia'], ans:'Pressão arterial', exp:'"Check your blood pressure" = medir a pressão.', hint:'Medida com aparelho no braço (ex.: 12 por 8).' }
      ],
      // 200 pts
      [
        { q:'Qual assento é "Aisle seat"?', s:'Aisle seat', opts:['Assento no corredor','Assento na janela','Saída de emergência','Primeira fileira'], ans:'Assento no corredor', exp:'"Aisle" = corredor.', hint:'O oposto de "window seat".' },
        { q:'O que significa "Deadline"?', s:'Deadline', opts:['Prazo final','Orçamento','Relatório','Reunião'], ans:'Prazo final', exp:'Data/hora limite de entrega.', hint:'A data em que um projeto precisa estar pronto.' },
        { q:'O que é "Combine harvester"?', s:'Combine harvester', opts:['Colheitadeira','Plantadeira','Pulverizador','Carreta'], ans:'Colheitadeira', exp:'Máquina usada na colheita de grãos.', hint:'"Harvest" significa colheita.' },
        { q:'O que faz "Section control"?', s:'Section control', opts:['Corte automático de seção','Controle de marcha','Alarme de ré','Ajuste de banco'], ans:'Corte automático de seção', exp:'Desliga bicos/linhas para evitar sobreposição.', hint:'Evita desperdiçar produto em área já aplicada.' },
        { q:'O que significa "Swelling"?', s:'Swelling', opts:['Inchaço','Tosse','Febre','Tontura'], ans:'Inchaço', exp:'"Swollen" = inchado(a).', hint:'Acontece quando você torce o tornozelo, por exemplo.' }
      ],
      // 300 pts
      [
        { q:'O que significa "Breakfast is complimentary"?', s:'Breakfast is complimentary.', opts:['O café da manhã é cortesia (grátis)','O café é pago à parte','O café acabou','O café é servido no quarto'], ans:'O café da manhã é cortesia (grátis)', exp:'"Complimentary" = gratuito em hotéis e voos.', hint:'Não tem custo extra na diária.' },
        { q:'O que significa "Follow up"?', s:'I am writing to follow up.', opts:['Dar retorno / Acompanhar','Cancelar pedido','Pedir demissão','Encaminhar anexo'], ans:'Dar retorno / Acompanhar', exp:'Retomar um assunto para checar status.', hint:'Muito usado em e-mails depois de uma reunião.' },
        { q:'O que é "Chemical drift"?', s:'Chemical drift', opts:['Deriva do produto pelo vento','Entupimento de bico','Falta de água','Plantio atrasado'], ans:'Deriva do produto pelo vento', exp:'Risco quando o vento está muito forte na pulverização.', hint:'Quando gotículas saem do alvo por causa do vento.' },
        { q:'O que é "Guidance line"?', s:'Guidance line', opts:['Linha de guia (A-B) do piloto','Cabo da bateria','Linha de combustível','Cerca elétrica'], ans:'Linha de guia (A-B) do piloto', exp:'Linha de referência no monitor GPS.', hint:'"Guidance" vem de guiar / orientar a trajetória.' },
        { q:'O que significa "Shortness of breath"?', s:'Shortness of breath', opts:['Falta de ar','Dor de ouvido','Alergia leve','Cansaço muscular'], ans:'Falta de ar', exp:'Sintoma respiratório importante.', hint:'"Breath" = respiração.' }
      ],
      // 400 pts
      [
        { q:'O que significa "Layover"?', s:'We have a two-hour layover.', opts:['Tempo de conexão entre voos','Atraso de bagagem','Upgrade de cabine','Voo direto'], ans:'Tempo de conexão entre voos', exp:'Espera no aeroporto entre dois trechos.', hint:'Você espera no aeroporto antes de pegar o segundo avião.' },
        { q:'O que significa "You\'re breaking up"?', s:"Sorry, you're breaking up.", opts:['Seu áudio está picotando','Você está falando alto','Você mudou de assunto','A tela congelou'], ans:'Seu áudio está picotando', exp:'Comum quando a internet oscila em calls.', hint:'Fala-se quando o sinal falha e a voz chega cortada.' },
        { q:'O que significa "No-till farming"?', s:'No-till farming', opts:['Plantio direto','Colheita noturna','Irrigação por gotejo','Pasto rotacionado'], ans:'Plantio direto', exp:'Plantar sobre a palhada sem revolver o solo.', hint:'"No-till" = sem arar / sem revolver a terra.' },
        { q:'O que é "Headland"?', s:'Headland', opts:['Cabeceira do talhão (manobra)','Teto da cabine','Base RTK','Caixa de relés'], ans:'Cabeceira do talhão (manobra)', exp:'Onde o trator faz a volta no fim das linhas.', hint:'É a faixa na ponta do campo usada para manobrar.' },
        { q:'O que significa "Fasting" antes de um exame?', s:'Eight hours of fasting', opts:['Jejum','Repouso','Curativo','Internação'], ans:'Jejum', exp:'Ficar sem comer por X horas antes do exame.', hint:'Você não pode tomar café da manhã antes de colher sangue.' }
      ],
      // 500 pts
      [
        { q:'O que significa "Within walking distance"?', s:'Within walking distance', opts:['Perto o bastante para ir a pé','A 1 hora de táxi','Fora do centro','Acesso restrito'], ans:'Perto o bastante para ir a pé', exp:'Ótima pergunta para fazer na recepção do hotel!', hint:'"Walking" = caminhando.' },
        { q:'O que é um "Bottleneck" em um projeto?', s:'Biggest bottleneck', opts:['Gargalo que trava o fluxo','Recurso extra','Prazo folgado','Lucro recorde'], ans:'Gargalo que trava o fluxo', exp:'Ponto que limita a velocidade da operação.', hint:'Literalmente o "gargalo" de uma garrafa.' },
        { q:'O que significa "Soybean yield"?', s:'Soybean yield', opts:['Produtividade da soja','Preço da saca','Umidade do grão','Tipo de semente'], ans:'Produtividade da soja', exp:'"Yield" = rendimento agrícola.', hint:'Mede quantas sacas por hectare foram colhidas.' },
        { q:'Para que serve o "120-ohm terminating resistor"?', s:'Terminating resistor', opts:['Fechar a impedância da rede CAN','Carregar a bateria','Medir combustível','Aquecer o motor'], ans:'Fechar a impedância da rede CAN', exp:'Dois resistores de 120 Ω em paralelo mantêm a rede CAN em 60 Ω.', hint:'Evita reflexão de sinal nos cabos de comunicação.' },
        { q:'O que é medicamento "Over-the-counter" (OTC)?', s:'Over the counter', opts:['Vendido sem receita médica','Uso exclusivamente hospitalar','Receita controlada','Manipulado'], ans:'Vendido sem receita médica', exp:'Remédios livres vendidos direto no balcão da farmácia.', hint:'"Counter" = balcão da farmácia.' }
      ]
    ]
  },

  b3: {
    id: 'b3',
    aud: 'adult',
    label: 'Tabuleiro 3: Cultura Pop, Comidas & Mundo',
    cats: ['🎬 Filmes & Séries', '🎵 Música & Gírias', '🍕 Comidas & Restaurantes', '🌍 Mundo & Viagens', '💡 Expressões Nativas'],
    rows: [
      // 100 pts
      [
        { q:'O que significa "Subtitles"?', s:'Turn on the subtitles.', opts:['Legendas','Dublagem','Trilha sonora','Trailers'], ans:'Legendas', exp:'"Subtitles" = legendas; dublado = "dubbed".', hint:'Texto embaixo da tela durante um filme ou série.' },
        { q:'O que significa a gíria "Catchy"?', s:'That song is so catchy!', opts:['Chiclete / Fácil de lembrar','Triste / Lenta','Antiga','Muito alta'], ans:'Chiclete / Fácil de lembrar', exp:'Música "catchy" é aquela que não sai da cabeça!', hint:'Você escuta uma vez e fica o dia todo cantarolando.' },
        { q:'Como se pede a conta em um restaurante nos EUA?', s:'Could we get the check?', opts:['Check, please!','Receipt now!','Price card!','Account here!'], ans:'Check, please!', exp:'Nos EUA dizemos "check" e no Reino Unido "bill".', hint:'Lembra a palavra usada para checar o valor final.' },
        { q:'Qual país fala inglês e tem o canguru como símbolo?', s:'Australia', opts:['Australia','Ireland','Scotland','Canada'], ans:'Australia', exp:'A Austrália é famosa pelos cangurus e coalas!', hint:'Fica no hemisfério sul e sua capital é Canberra.' },
        { q:'O que significa "Piece of cake"?', s:'The test was a piece of cake!', opts:['Super fácil / Mamão com açúcar','Uma festa de aniversário','Muito doce','Um erro bobo'], ans:'Super fácil / Mamão com açúcar', exp:'Expressão clássica para algo muito simples de fazer.', hint:'No Brasil também usamos uma expressão com comida!' }
      ],
      // 200 pts
      [
        { q:'O que significa "Binge-watch"?', s:'I binge-watched the whole season.', opts:['Maratonar uma série','Assistir no cinema','Pular os episódios','Gravar um filme'], ans:'Maratonar uma série', exp:'Assistir a vários episódios seguidos sem parar!', hint:'O que todo mundo faz no domingo chuvoso com Netflix.' },
        { q:'O que significa "G.O.A.T." em inglês?', s:'Greatest of All Time', opts:['O melhor de todos os tempos','Um bom amigo','Hora de sair','Fã número um'], ans:'O melhor de todos os tempos', exp:'Sigla de "Greatest Of All Time" — muito usada em música e esportes.', hint:'São as iniciais de quatro palavras sobre ser lendário.' },
        { q:'O que é "Appetizer" no cardápio?', s:'Order an appetizer', opts:['Entrada / Petisco','Sobremesa','Prato principal','Bebida gelada'], ans:'Entrada / Petisco', exp:'Nos EUA = "appetizer"; no Reino Unido = "starter".', hint:'Chega à mesa antes do prato principal.' },
        { q:'O que significa "Sightseeing"?', s:'Let us go sightseeing!', opts:['Fazer turismo / Visitar pontos turísticos','Dormir até tarde','Fazer compras no shopping','Procurar restaurante'], ans:'Fazer turismo / Visitar pontos turísticos', exp:'"Sight" = vista; "seeing" = ver.', hint:'Tirar fotos nos monumentos e pontos famosos da cidade.' },
        { q:'O que significa "Break a leg!" antes de um show?', s:'Break a leg!', opts:['Boa sorte!','Cuidado com a escada!','Corra rápido!','Descanse bem!'], ans:'Boa sorte!', exp:'Superstição do teatro — dizer "boa sorte" dava azar, então falam isso!', hint:'É um desejo positivo para quem vai subir ao palco.' }
      ],
      // 300 pts
      [
        { q:'O que significa "Plot twist"?', s:'What a crazy plot twist!', opts:['Reviravolta na história','Final feliz','Cena pós-créditos','Erro de continuidade'], ans:'Reviravolta na história', exp:'Quando o roteiro muda de repente e surpreende todo mundo!', hint:'Aquele momento em que você descobre que o vilão era outro.' },
        { q:'O que significa "Chill out"?', s:'Just chill out and enjoy the music.', opts:['Relaxar / Ficar tranquilo','Aumentar o som','Sair de casa','Comprar gelo'], ans:'Relaxar / Ficar tranquilo', exp:'Ótima expressão informal para dizer "fica de boa".', hint:'"Chill" lembra fresquinho / calmo.' },
        { q:'Se você pede "Sparkling water", o que vem?', s:'Sparkling water', opts:['Água com gás','Água de coco','Água morna','Água saborizada'], ans:'Água com gás', exp:'Água sem gás = "still water" ou "flat water".', hint:'"Sparkling" lembra bolhinhas brilhantes.' },
        { q:'O que significa "Jet lag"?', s:'I still have jet lag.', opts:['Cansaço pelo fuso horário','Medo de voar','Perda de bagagem','Atraso no portão'], ans:'Cansaço pelo fuso horário', exp:'Acontece depois de voos longos atravessando vários fusos.', hint:'Quando seu relógio biológico está confuso após viajar.' },
        { q:'O que significa "Hit the road"?', s:"It's late, let's hit the road.", opts:['Pegar a estrada / Ir embora','Bater no carro','Fazer caminhada','Voltar a dormir'], ans:'Pegar a estrada / Ir embora', exp:'Usada tanto para viajar quanto para ir embora de um lugar.', hint:'"Road" significa estrada.' }
      ],
      // 400 pts
      [
        { q:'O que significa "Cliffhanger" no final de um episódio?', s:'That ending was a cliffhanger!', opts:['Final em suspense para o próximo episódio','Cena cortada','Resumo da temporada','Personagem secundário'], ans:'Final em suspense para o próximo episódio', exp:'Deixa o público morrendo de curiosidade pelo próximo capítulo!', hint:'Literalmente "pendurado no penhasco".' },
        { q:'O que significa "No cap" nas redes sociais?', s:'No cap, that was the best show!', opts:['Sem mentira / Falando sério','Sem boné','Sem limite','Sem dinheiro'], ans:'Sem mentira / Falando sério', exp:'Gíria muito popular no TikTok e em músicas atuais ("for real").', hint:'Equivale ao nosso "sem zoeira" ou "papo reto".' },
        { q:'O que significa "Doggy bag" nos restaurantes americanos?', s:'Can I have a doggy bag?', opts:['Embalagem para levar as sobras','Ração para cachorro','Sacola de compras','Cardápio infantil'], ans:'Embalagem para levar as sobras', exp:'Hoje também se diz "to-go box" ou "leftover box".', hint:'Você pede quando não aguentou comer o prato todo.' },
        { q:'O que significa "Off the beaten path"?', s:'We prefer places off the beaten path.', opts:['Fora do roteiro turístico comum','Perto da praia','Muito caro','No centro da capital'], ans:'Fora do roteiro turístico comum', exp:'Lugares autênticos e menos lotados de turistas.', hint:'"Beaten path" é o caminho que todo mundo já conhece.' },
        { q:'O que significa "Once in a blue moon"?', s:'I eat fast food once in a blue moon.', opts:['Muito raramente','Toda semana','Em noites de lua cheia','Nunca mais'], ans:'Muito raramente', exp:'Usada para hábitos que quase nunca acontecem.', hint:'Uma "lua azul" não aparece quase nunca no céu!' }
      ],
      // 500 pts
      [
        { q:'O que significa "Underrated"?', s:'That movie is so underrated.', opts:['Subestimado (melhor do que falam)','Superestimado','Proibido','Sem legendas'], ans:'Subestimado (melhor do que falam)', exp:'O oposto de "overrated" (superestimado).', hint:'"Under" = abaixo; recebe menos crédito do que merece.' },
        { q:'O que significa "Read between the lines"?', s:'Try to read between the lines.', opts:['Entender o que não foi dito diretamente','Ler em voz alta','Pular parágrafos','Decorar o texto'], ans:'Entender o que não foi dito diretamente', exp:'Perceber o significado oculto por trás das palavras.', hint:'No português existe exatamente a mesma expressão!' },
        { q:'O que é "Acquire a taste for something"?', s:'I acquired a taste for black coffee.', opts:['Passar a gostar aos poucos','Comprar ingredientes','Perder o apetite','Cozinhar rápido'], ans:'Passar a gostar aos poucos', exp:'Ex.: café sem açúcar ou comida apimentada que você aprende a curtir.', hint:'No começo estranha, mas depois vira favorito.' },
        { q:'O que significa "Travel on a shoestring"?', s:'We traveled Europe on a shoestring.', opts:['Viajar com orçamento bem apertado','Viajar de primeira classe','Viajar sem mala','Viajar a trabalho'], ans:'Viajar com orçamento bem apertado', exp:'"On a shoestring budget" = gastando o mínimo possível.', hint:'"Shoestring" = cadarço de sapato (fininho, apertado).' },
        { q:'O que significa "Spill the beans"?', s:'Come on, spill the beans!', opts:['Contar o segredo / fofoca','Derrubar a comida','Pedir desculpas','Sair da sala'], ans:'Contar o segredo / fofoca', exp:'Muito usada quando alguém está escondendo uma novidade!', hint:'É como "abrir o jogo" sobre algo secreto.' }
      ]
    ]
  },

  b4: {
    id: 'b4',
    aud: 'adult',
    label: 'Tabuleiro 4: Tempos Verbais & Entrevistas',
    cats: ['⏪ Passado & Histórias', '🔮 Futuro & Planos', '🎤 Entrevista de Emprego', '🔗 Conectivos & Condições', '🧠 Pegadinhas Clássicas'],
    rows: [
      // 100 pts
      [
        { q:'Complete: "Yesterday I ___ a great book."', s:'Yesterday I read a great book.', opts:['read','readed','reads','am reading'], ans:'read', exp:'O passado de "read" se escreve igual, mas pronuncia /rɛd/!', hint:'Mesma grafia, só muda o som (como a cor "red").' },
        { q:'Complete: "Tomorrow we ___ visit my aunt."', s:'Tomorrow we are going to visit my aunt.', opts:['are going to','going to','is going to','was going to'], ans:'are going to', exp:'Com "we", sempre usamos "are going to" para planos.', hint:'Não esqueça o auxiliar plural antes de "going to".' },
        { q:'O que significa "Tell me about yourself"?', s:'Tell me about yourself.', opts:['Fale sobre você','Qual é o seu salário?','Onde você mora?','Quando pode começar?'], ans:'Fale sobre você', exp:'Pergunta clássica de abertura em entrevistas!', hint:'Geralmente é a primeiríssima pergunta da entrevista.' },
        { q:'Complete: "I love coffee, ___ I hate tea."', s:'I love coffee, but I hate tea.', opts:['but','because','so','or'], ans:'but', exp:'"But" liga duas ideias opostas.', hint:'Você gosta de um e não gosta do outro — contraste.' },
        { q:'Qual frase está correta?', s:'She doesn\'t like sushi.', opts:["She doesn't like sushi.","She don't likes sushi.","She doesn't likes sushi.","She not like sushi."], ans:"She doesn't like sushi.", exp:'Com "doesn\'t", o verbo principal volta para a forma base sem -s.', hint:'O "-s" já está no auxiliar, então não repete no verbo!' }
      ],
      // 200 pts
      [
        { q:'Complete: "What ___ you do last weekend?"', s:'What did you do last weekend?', opts:['did','do','were','have'], ans:'did', exp:'Perguntas no passado simples usam o auxiliar "did".', hint:'Qual auxiliar marca perguntas no passado?' },
        { q:'Para uma promessa feita agora: "I ___ help you!"', s:"Don't worry, I will help you!", opts:['will','am going','did','would like'], ans:'will', exp:'Decisões e promessas espontâneas usam "will".', hint:'Forma curta: "I\'ll help you!"' },
        { q:'O que significa "What are your strengths?"', s:'What are your strengths?', opts:['Quais são seus pontos fortes?','Quais são seus defeitos?','Quanto você quer ganhar?','Onde você estudou?'], ans:'Quais são seus pontos fortes?', exp:'"Strengths" = forças/qualidades; "weaknesses" = pontos a melhorar.', hint:'"Strong" (forte) ajuda a lembrar!' },
        { q:'Complete: "If it rains, I ___ stay home."', s:'If it rains, I will stay home.', opts:['will','would','did','was'], ans:'will', exp:'1ª condicional: If + presente, will + verbo base.', hint:'Possibilidade real sobre o futuro usa "will".' },
        { q:'Qual opção traduz "Faz 2 anos que trabalho aqui"?', s:'I have worked here for two years.', opts:['I have worked here for two years.','I work here since two years.','I worked here for two years ago.','I am working here two years.'], ans:'I have worked here for two years.', exp:'Duração no tempo usa "for" (por 2 anos), nunca "since".', hint:'Lembre da diferença entre "for" (duração) e "since" (início).' }
      ],
      // 300 pts
      [
        { q:'Complete: "While I ___ dinner, the phone rang."', s:'While I was cooking dinner, the phone rang.', opts:['was cooking','cooked','cook','have cooked'], ans:'was cooking', exp:'Ação em progresso interrompida por outra usa "was/were + -ing".', hint:'"While" pede uma ação acontecendo naquele momento.' },
        { q:'Complete: "She ___ traveling to Lisbon next Friday."', s:'She is traveling to Lisbon next Friday.', opts:['is','are','do','will be to'], ans:'is', exp:'Plano já agendado pode usar "is/are + verbo-ing".', hint:'Qual forma de "be" combina com "she"?' },
        { q:'Em entrevista, o que é "Remote work"?', s:'Do you prefer remote work?', opts:['Trabalho remoto / Home office','Trabalho temporário','Hora extra','Turno da noite'], ans:'Trabalho remoto / Home office', exp:'"Hybrid" = híbrido; "on-site" = presencial.', hint:'Significa trabalhar de casa ou de qualquer lugar.' },
        { q:'Complete: "___ he was tired, he finished the project."', s:'Although he was tired, he finished the project.', opts:['Although','Despite','Because','Therefore'], ans:'Although', exp:'"Although" precede sujeito + verbo ("he was tired").', hint:'Logo depois vem uma oração completa (sujeito + verbo).' },
        { q:'Qual está correta para perguntar a idade?', s:'How old are you?', opts:['How old are you?','How many years do you have?','What age you have?','How years are you?'], ans:'How old are you?', exp:'Em inglês você É velho (to be), não TEM anos!', hint:'Nunca traduza "quantos anos você tem" ao pé da letra.' }
      ],
      // 400 pts
      [
        { q:'Complete: "When we arrived, the movie ___ started."', s:'When we arrived, the movie had already started.', opts:['had already','has already','already did','was already'], ans:'had already', exp:'Ação anterior a outra no passado usa "had + particípio".', hint:'Aconteceu ANTES de chegarmos no cinema.' },
        { q:'Complete: "By December, I ___ finished the course."', s:'By December, I will have finished the course.', opts:['will have','am going','would have','had'], ans:'will have', exp:'Ação concluída antes de um ponto no futuro: "will have + particípio".', hint:'"By December" = até dezembro.' },
        { q:'O que significa "I am a fast learner"?', s:'I am a fast learner.', opts:['Eu aprendo rápido','Eu chego cedo','Eu falo rápido','Eu trabalho sozinho'], ans:'Eu aprendo rápido', exp:'Frase poderosa para entrevistas quando você não sabe uma ferramenta ainda.', hint:'"Learner" vem de "learn" (aprender).' },
        { q:'Complete: "If I ___ you, I would take that job."', s:'If I were you, I would take that job.', opts:['were','am','will be','have been'], ans:'were', exp:'Na 2ª condicional, usamos "If I were you" para dar conselhos.', hint:'Frase fixa clássica para dar conselho.' },
        { q:'Qual é o certo: "___ me a favor" ou "___ a mistake"?', s:'Do me a favor / make a mistake', opts:['Do me a favor / make a mistake','Make me a favor / do a mistake','Do me a favor / do a mistake','Make me a favor / make a mistake'], ans:'Do me a favor / make a mistake', exp:'Colocações fixas: do a favor, make a mistake!', hint:'Erro se "fabrica" (make) e favor se "faz" (do).' }
      ],
      // 500 pts
      [
        { q:'O que significa "I used to live in Recife"?', s:'I used to live in Recife.', opts:['Eu costumava morar em Recife (não moro mais)','Estou acostumado a morar em Recife','Vou morar em Recife','Sempre morei em Recife'], ans:'Eu costumava morar em Recife (não moro mais)', exp:'"used to + verbo" indica hábito ou estado passado que mudou.', hint:'Sem "am/is/are" antes, fala de algo que acabou no passado.' },
        { q:'Complete: "This time next week, we ___ on the beach."', s:'This time next week, we will be relaxing on the beach.', opts:['will be relaxing','will relaxed','are relax','relaxing'], ans:'will be relaxing', exp:'Ação em andamento em um momento exato do futuro: "will be + -ing".', hint:'Imagina uma foto de você na semana que vem.' },
        { q:'O que significa "Track record" em uma vaga?', s:'Proven track record', opts:['Histórico comprovado de resultados','Local de trabalho','Lista de contatos','Tempo de almoço'], ans:'Histórico comprovado de resultados', exp:'Expressão muito valorizada em entrevistas B2/C1.', hint:'"Track" = trilha/trajetória; "record" = registro.' },
        { q:'Complete: "Had I known about the traffic, I ___ earlier."', s:'Had I known about the traffic, I would have left earlier.', opts:['would have left','will leave','would leave','left'], ans:'would have left', exp:'3ª condicional invertida: arrependimento de algo no passado.', hint:'Fala de uma decisão passada que já não pode mudar.' },
        { q:'Qual está correta: "Information" é contável?', s:'Good information', opts:['No — diga "some information"','Yes — diga "two informations"','Yes — diga "an information"','Yes — diga "many informations"'], ans:'No — diga "some information"', exp:'Information, advice e news são incontáveis em inglês!', hint:'Nunca coloque "-s" em "information" ou "advice".' }
      ]
    ]
  },

  b5: {
    id: 'b5',
    aud: 'adult',
    label: 'Tabuleiro 5: Tech, Dinheiro & Nível Milhão',
    cats: ['📱 Tech & Apps', '💳 Compras & Finanças', '🏃 Saúde & Hábitos', '🏠 Casa & Rotina', '🏆 Perguntas do Milhão'],
    rows: [
      // 100 pts
      [
        { q:'O que significa "Sign up"?', s:'Sign up for free!', opts:['Criar conta / Cadastrar-se','Sair da conta','Apagar senha','Atualizar app'], ans:'Criar conta / Cadastrar-se', exp:'"Sign up" = cadastrar; "Sign in" = entrar; "Sign out" = sair.', hint:'Você clica nisso na primeira vez que usa um site.' },
        { q:'O que significa "Discount"?', s:'Is there a discount?', opts:['Desconto','Imposto','Entrega','Troco'], ans:'Desconto', exp:'"20% off" também significa 20% de desconto!', hint:'Quando o preço fica mais barato numa promoção.' },
        { q:'O que significa "Work out"?', s:'I work out three times a week.', opts:['Treinar / Fazer exercício','Trabalhar em casa','Dormir cedo','Cozinhar'], ans:'Treinar / Fazer exercício', exp:'Também significa "dar certo" dependendo do contexto!', hint:'O que você faz na academia.' },
        { q:'Qual cômodo da casa é "Living room"?', s:'Living room', opts:['Sala de estar','Cozinha','Quarto','Banheiro'], ans:'Sala de estar', exp:'Onde ficam o sofá e a TV.', hint:'"Living" = conviver/estar.' },
        { q:'Quantos estados tem os Estados Unidos?', s:'Fifty states', opts:['50','48','52','45'], ans:'50', exp:'Cada estrela na bandeira americana representa um estado!', hint:'Conte as estrelas na bandeira dos EUA.' }
      ],
      // 200 pts
      [
        { q:'O que significa "Update the app"?', s:'Please update the app.', opts:['Atualizar o aplicativo','Desinstalar o aplicativo','Reiniciar o celular','Bloquear o usuário'], ans:'Atualizar o aplicativo', exp:'"Update" = atualizar; "Delete" = apagar.', hint:'Você faz isso para ganhar novos recursos e correções.' },
        { q:'O que significa "Refund"?', s:'I would like a refund.', opts:['Reembolso','Recibo','Garantia','Parcela'], ans:'Reembolso', exp:'Quando a loja devolve o seu dinheiro.', hint:'"Fund" vem de dinheiro/verba; "re-" = de volta.' },
        { q:'O que significa "Stay hydrated"?', s:'Remember to stay hydrated!', opts:['Manter-se hidratado(a)','Dormir 8 horas','Alongar as pernas','Evitar café'], ans:'Manter-se hidratado(a)', exp:'Dica de ouro em dias quentes!', hint:'Beba bastante água!' },
        { q:'O que significa "Do the laundry"?', s:'I have to do the laundry.', opts:['Lavar a roupa','Lavar a louça','Varrer o chão','Passar o aspirador'], ans:'Lavar a roupa', exp:'"Wash the dishes" é louça; "do the laundry" é roupa!', hint:'Usa sabão e máquina de lavar.' },
        { q:'Qual cidade é apelidada de "The Big Apple"?', s:'New York City', opts:['New York City','Chicago','Los Angeles','Boston'], ans:'New York City', exp:'Apelido clássico de Nova York desde os anos 1920!', hint:'É onde ficam a Estátua da Liberdade e a Times Square.' }
      ],
      // 300 pts
      [
        { q:'O que significa "Two-factor authentication"?', s:'Enable two-factor authentication.', opts:['Verificação em duas etapas','Login automático','Modo escuro','Compartilhar senha'], ans:'Verificação em duas etapas', exp:'Aumenta muito a segurança pedindo código extra no celular.', hint:'Além da senha, pede um código de segurança.' },
        { q:'O que significa "Out of stock"?', s:'Sorry, this item is out of stock.', opts:['Esgotado / Sem estoque','Em promoção','Recém-chegado','Frete grátis'], ans:'Esgotado / Sem estoque', exp:'O oposto de "in stock" (disponível).', hint:'Não sobrou nenhuma unidade na loja.' },
        { q:'O que significa "Balanced diet"?', s:'A balanced diet helps you focus.', opts:['Alimentação equilibrada','Dieta líquida','Jejum longo','Comida apimentada'], ans:'Alimentação equilibrada', exp:'Misturar proteínas, frutas, legumes e água.', hint:'"Balanced" = equilibrado.' },
        { q:'O que significa "Declutter"?', s:'I spent Sunday decluttering.', opts:['Destralhar / Organizar tirando excessos','Pintar a parede','Trocar o sofá','Mudar de bairro'], ans:'Destralhar / Organizar tirando excessos', exp:'"Clutter" = bagunça acumulada de coisas sem uso.', hint:'Famoso método de organização de armários e gavetas.' },
        { q:'Qual idioma tem mais falantes nativos no mundo?', s:'Mandarin Chinese', opts:['Mandarin Chinese','English','Spanish','Hindi'], ans:'Mandarin Chinese', exp:'Inglês vence em total (nativos + 2ª língua), mas mandarim vence em nativos!', hint:'É o principal idioma da China.' }
      ],
      // 400 pts
      [
        { q:'O que significa "Outage" em tecnologia?', s:'There is a power outage.', opts:['Queda / Interrupção de serviço','Nova versão','Backup concluído','Aumento de velocidade'], ans:'Queda / Interrupção de serviço', exp:'"Internet outage" = internet fora do ar.', hint:'Quando a luz ou o servidor cai de repente.' },
        { q:'O que significa "Break even"?', s:'The business broke even this month.', opts:['Empatar (sem lucro nem prejuízo)','Falir','Dobrar o lucro','Vender tudo'], ans:'Empatar (sem lucro nem prejuízo)', exp:'Quando a receita paga exatamente todos os custos.', hint:'"Even" significa igual/empatado.' },
        { q:'O que significa "Burnout"?', s:'Take breaks to avoid burnout.', opts:['Esgotamento físico e mental','Cãibra muscular','Frio intenso','Falta de apetite'], ans:'Esgotamento físico e mental', exp:'Causado por estresse contínuo sem descanso.', hint:'Literalmente "queimar até acabar a energia".' },
        { q:'O que significa "Landlord"?', s:'I need to call my landlord.', opts:['Proprietário(a) do imóvel alugado','Vizinho de porta','Síndico','Porteiro'], ans:'Proprietário(a) do imóvel alugado', exp:'Quem aluga a casa/apartamento paga o aluguel ("rent") para o landlord.', hint:'"Land" = propriedade; "lord" = dono.' },
        { q:'Em que ano surgiu o famoso feriado "Black Friday" com esse nome?', s:'1960s Philadelphia', opts:['Década de 1960 (Filadélfia)','Década de 1990 (Nova York)','Década de 1940 (Londres)','Anos 2000 (Chicago)'], ans:'Década de 1960 (Filadélfia)', exp:'A polícia da Filadélfia usou o termo pelo trânsito intenso pós-Thanksgiving!', hint:'Nasceu depois do Dia de Ação de Graças nos EUA.' }
      ],
      // 500 pts
      [
        { q:'O que significa "Bandwidth" em um sentido figurado no trabalho?', s:"I don't have the bandwidth this week.", opts:['Tempo / Capacidade mental disponível','Senha do roteador','Plano de celular','Orçamento anual'], ans:'Tempo / Capacidade mental disponível', exp:'Muito usada em empresas globais para dizer "estou sem agenda".', hint:'Em tecnologia é largura de banda; nas pessoas, é tempo livre!' },
        { q:'O que significa "Compound interest"?', s:'Compound interest grows over time.', opts:['Juros compostos','Taxa fixa','Desconto à vista','Parcela zero'], ans:'Juros compostos', exp:'Os famosos "juros sobre juros" nos investimentos.', hint:'Quando os ganhos rendem mais ganhos todo mês.' },
        { q:'O que significa "Build a sustainable habit"?', s:'Build a sustainable habit.', opts:['Criar um hábito que dá para manter','Treinar 5 horas por dia','Mudar tudo de uma vez','Parar de descansar'], ans:'Criar um hábito que dá para manter', exp:'Consistência diária vence intensidade passageira!', hint:'"Sustainable" = sustentável a longo prazo.' },
        { q:'O que significa "Curb appeal" no mercado imobiliário?', s:'Fresh paint adds curb appeal.', opts:['Boa aparência vista da rua','Tamanho da cozinha','Valor do condomínio','Segurança interna'], ans:'Boa aparência vista da rua', exp:'A primeira impressão de uma casa vista da calçada ("curb").', hint:'"Curb" = meio-fio / calçada em frente à casa.' },
        { q:'Qual é a única palavra em inglês que tem as vogais A-E-I-O-U em ordem?', s:'Facetious', opts:['Facetious','Education','Beautiful','Automatic'], ans:'Facetious', exp:'F-A-C-E-T-I-O-U-S (significa brincalhão/irônico)!', hint:'Atenção: "education" tem E antes de A.' }
      ]
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 🎈 VERSÃO KIDS — 3 tabuleiros divertidos (75 perguntas)
  // ═══════════════════════════════════════════════════════════════════════════
  k1: {
    id: 'k1',
    aud: 'kids',
    label: 'Kids 1: Animais, Cores & Comidas',
    cats: ['🦁 Animais', '🌈 Cores & Formas', '🍓 Frutas & Doces', '🔢 Números 1–20', '🏠 Minha Casa'],
    rows: [
      // 100 pts
      [
        { q:'Como se diz "Cachorro" em inglês? 🐶', s:'Dog', opts:['Dog','Cat','Fish','Duck'], ans:'Dog', exp:'Dog = cachorro! Cat = gato.', hint:'Faz "woof woof"!' },
        { q:'Que cor é "Red"? ❤️', s:'Red', opts:['Vermelho','Azul','Verde','Amarelo'], ans:'Vermelho', exp:'Red = vermelho, a cor da maçã e do morango!', hint:'É a cor da maçã e do coração!' },
        { q:'Qual fruta é "Apple"? 🍎', s:'Apple', opts:['Maçã','Banana','Uva','Laranja'], ans:'Maçã', exp:'Apple = maçã!', hint:'Pode ser vermelha ou verde e bem crocante.' },
        { q:'Que número é "Five"? ✋', s:'Five', opts:['5','3','7','10'], ans:'5', exp:'One, two, three, four, FIVE (5)!', hint:'Quantos dedos você tem em uma mão?' },
        { q:'O que é "Bed"? 🛏️', s:'Bed', opts:['Cama','Cadeira','Mesa','Porta'], ans:'Cama', exp:'Bed = cama! Hora de dormir!', hint:'Você dorme nela toda noite.' }
      ],
      // 200 pts
      [
        { q:'Como se diz "Coelho" em inglês? 🐰', s:'Rabbit', opts:['Rabbit','Bear','Frog','Cow'], ans:'Rabbit', exp:'Rabbit = coelho (e "bunny" é coelhinho!).', hint:'Adora cenouras e tem orelhas grandes!' },
        { q:'Que cor é "Yellow"? ☀️', s:'Yellow', opts:['Amarelo','Rosa','Roxo','Preto'], ans:'Amarelo', exp:'Yellow = amarelo, a cor do sol e da banana!', hint:'É a cor do sol brilhando no céu!' },
        { q:'O que significa "Ice cream"? 🍦', s:'Ice cream', opts:['Sorvete','Bolo','Suco','Pizza'], ans:'Sorvete', exp:'Ice cream = sorvete! "Ice" significa gelo.', hint:'É docinho, gelado e derrete no calor!' },
        { q:'Quanto é "Two + Three"? ➕', s:'Two plus three equals five.', opts:['Five (5)','Four (4)','Six (6)','Seven (7)'], ans:'Five (5)', exp:'2 + 3 = 5 (Five)!', hint:'Conte nos dedos: 2 e depois mais 3.' },
        { q:'Onde a gente toma banho? 🛁', s:'Bathroom', opts:['Bathroom','Kitchen','Garden','Garage'], ans:'Bathroom', exp:'Bathroom = banheiro!', hint:'Começa com "bath" (banho).' }
      ],
      // 300 pts
      [
        { q:'Qual animal é "Elephant"? 🐘', s:'Elephant', opts:['Elefante','Girafa','Tigre','Macaco'], ans:'Elefante', exp:'Elephant = elefante, grandão e com tromba!', hint:'Tem orelhas enormes e uma tromba!' },
        { q:'Que forma geométrica é "Circle"? ⭕', s:'Circle', opts:['Círculo','Quadrado','Triângulo','Estrela'], ans:'Círculo', exp:'Circle = círculo (redondo como uma bola!).', hint:'É redondinho igual a uma bola de futebol!' },
        { q:'Como se diz "Morango" em inglês? 🍓', s:'Strawberry', opts:['Strawberry','Watermelon','Pineapple','Mango'], ans:'Strawberry', exp:'Strawberry = morango!', hint:'Frutinha vermelha com pintinhas!' },
        { q:'Que número é "Twelve"?', s:'Twelve', opts:['12','10','15','20'], ans:'12', exp:'Twelve = 12 (uma dúzia!).', hint:'É o número de meses que tem em 1 ano!' },
        { q:'Qual cômodo é "Kitchen"? 🍳', s:'Kitchen', opts:['Cozinha','Quarto','Sala','Banheiro'], ans:'Cozinha', exp:'Kitchen = cozinha, onde saem comidas gostosas!', hint:'É onde ficam a geladeira e o fogão.' }
      ],
      // 400 pts
      [
        { q:'Qual bicho tem pescoço bem comprido? 🦒', s:'Giraffe', opts:['Giraffe','Monkey','Panda','Lion'], ans:'Giraffe', exp:'Giraffe = girafa!', hint:'Come folhinhas no alto das árvores.' },
        { q:'Qual cor você cria misturando "Blue + Yellow"?', s:'Blue and yellow make green.', opts:['Green (Verde)','Purple (Roxo)','Orange (Laranja)','Pink (Rosa)'], ans:'Green (Verde)', exp:'Azul + Amarelo = Verde (Green)!', hint:'É a cor da grama e das árvores.' },
        { q:'Como se diz "Melancia" em inglês? 🍉', s:'Watermelon', opts:['Watermelon','Grape','Peach','Coconut'], ans:'Watermelon', exp:'Watermelon = melancia (água + melão)!', hint:'Fruta grande, verde por fora e vermelha por dentro!' },
        { q:'Que número é "Fifteen"?', s:'Fifteen', opts:['15','5','14','50'], ans:'15', exp:'Fifteen = 15 (14 = fourteen, 16 = sixteen).', hint:'É 10 + 5!' },
        { q:'Onde fica o "Pillow"? 🛏️', s:'Pillow', opts:['No quarto (travesseiro)','Na cozinha (prato)','No banheiro (toalha)','No jardim (flor)'], ans:'No quarto (travesseiro)', exp:'Pillow = travesseiro macio!', hint:'Você encosta a cabeça nele pra dormir.' }
      ],
      // 500 pts
      [
        { q:'Qual frase significa "O leão está dormindo"? 🦁', s:'The lion is sleeping.', opts:['The lion is sleeping.','The lion is jumping.','The dog is sleeping.','The lion is eating.'], ans:'The lion is sleeping.', exp:'Sleeping = dormindo! Que soninho!', hint:'"Lion" = leão e "sleeping" = dormindo.' },
        { q:'O que significa "A purple star"? 💜⭐', s:'A purple star', opts:['Uma estrela roxa','Uma lua azul','Um sol verde','Uma nuvem rosa'], ans:'Uma estrela roxa', exp:'Em inglês a cor vem antes do objeto: purple star!', hint:'"Purple" é a cor e "star" é o formato!' },
        { q:'Qual frase diz "Eu amo bolo de chocolate"? 🍫', s:'I love chocolate cake!', opts:['I love chocolate cake!','I like ice cream!','I have a red apple!','I want cold water!'], ans:'I love chocolate cake!', exp:'"Cake" = bolo; "love" = amar!', hint:'Procure a palavra "cake" (bolo).' },
        { q:'Quanto é "Ten + Ten"?', s:'Ten plus ten is twenty.', opts:['Twenty (20)','Twelve (12)','Fifteen (15)','Eighteen (18)'], ans:'Twenty (20)', exp:'10 + 10 = 20 (Twenty)!', hint:'São dois números dez juntinhos!' },
        { q:'O que significa "Welcome to my house!"? 🏡', s:'Welcome to my house!', opts:['Bem-vindo(a) à minha casa!','Onde fica a minha casa?','Vou sair de casa!','Minha casa é azul!'], ans:'Bem-vindo(a) à minha casa!', exp:'"Welcome" = bem-vindo(a)! Muito educado!', hint:'Você fala isso quando um amigo chega para brincar!' }
      ]
    ]
  },

  k2: {
    id: 'k2',
    aud: 'kids',
    label: 'Kids 2: Escola, Brinquedos & Corpo',
    cats: ['🎒 Na Escola', '🧸 Brinquedos & Jogos', '👋 Partes do Corpo', '👕 Roupas', '⚽ Esportes & Lazer'],
    rows: [
      // 100 pts
      [
        { q:'O que é "Book"? 📚', s:'Book', opts:['Livro','Lápis','Borracha','Mochila'], ans:'Livro', exp:'Book = livro!', hint:'Você abre para ler histórias incríveis.' },
        { q:'Como se diz "Bola" em inglês? ⚽', s:'Ball', opts:['Ball','Doll','Kite','Toy'], ans:'Ball', exp:'Ball = bola!', hint:'É redonda e dá pra chutar ou quicar!' },
        { q:'O que são "Eyes"? 👀', s:'Eyes', opts:['Olhos','Orelhas','Mãos','Pés'], ans:'Olhos', exp:'Eyes = olhos!', hint:'Você usa eles para enxergar!' },
        { q:'Como se diz "Chapéu" em inglês? 🎩', s:'Hat', opts:['Hat','Sock','Shoe','Shirt'], ans:'Hat', exp:'Hat = chapéu!', hint:'A gente coloca na cabeça!' },
        { q:'Qual esporte é "Soccer"? ⚽', s:'Soccer', opts:['Futebol','Natação','Tênis','Basquete'], ans:'Futebol', exp:'Soccer = futebol!', hint:'Tem gol, bola no pé e torcida!' }
      ],
      // 200 pts
      [
        { q:'O que é "Pencil"? ✏️', s:'Pencil', opts:['Lápis','Caneta','Régua','Caderno'], ans:'Lápis', exp:'Pencil = lápis! Caneta = pen.', hint:'Você usa para desenhar e dá pra apagar!' },
        { q:'O que é "Teddy bear"? 🧸', s:'Teddy bear', opts:['Ursinho de pelúcia','Boneca','Carrinho','Robô'], ans:'Ursinho de pelúcia', exp:'Teddy bear = ursinho fofinho!', hint:'"Bear" significa urso!' },
        { q:'O que é "Nose"? 👃', s:'Nose', opts:['Nariz','Boca','Cabeça','Braço'], ans:'Nariz', exp:'Nose = nariz! Serve para sentir cheiros!', hint:'Fica bem no meio do rosto!' },
        { q:'Como se diz "Sapatos" em inglês? 👟', s:'Shoes', opts:['Shoes','Pants','Dress','Gloves'], ans:'Shoes', exp:'Shoes = sapatos!', hint:'Você calça nos pés antes de sair.' },
        { q:'O que significa "Swimming"? 🏊', s:'Swimming', opts:['Natação / Nadar','Corrida / Correr','Pular corda','Dançar'], ans:'Natação / Nadar', exp:'Swimming = nadar na piscina ou no mar!', hint:'Você faz isso dentro da água!' }
      ],
      // 300 pts
      [
        { q:'Como se diz "Borracha" em inglês?', s:'Eraser', opts:['Eraser','Ruler','Glue','Notebook'], ans:'Eraser', exp:'Eraser = borracha para apagar o lápis!', hint:'Salva a gente quando erra no caderno!' },
        { q:'O que é "Kite"? 🪁', s:'Kite', opts:['Pipa','Skate','Ioiô','Quebra-cabeça'], ans:'Pipa', exp:'Kite = pipa! Voa com o vento no céu!', hint:'Precisa de vento e linha para subir alto!' },
        { q:'Qual parte do corpo é "Hands"? 🤲', s:'Hands', opts:['Mãos','Pernas','Dentes','Joelho'], ans:'Mãos', exp:'"Clap your hands!" = bata palmas!', hint:'Você usa para bater palmas e acenar!' },
        { q:'O que é "Pajamas"?', s:'Pajamas', opts:['Pijama','Jaqueta','Meias','Boné'], ans:'Pijama', exp:'Pajamas = roupa quentinha de dormir!', hint:'A palavra é quase igual em português!' },
        { q:'Qual frase significa "Eu sei andar de bicicleta"? 🚲', s:'I can ride a bike.', opts:['I can ride a bike.','I can play soccer.','I can fly a kite.','I can swim fast.'], ans:'I can ride a bike.', exp:'"Bike" = bicicleta; "ride" = andar!', hint:'Procure a palavra "bike"!' }
      ],
      // 400 pts
      [
        { q:'O que significa "Backpack"? 🎒', s:'Backpack', opts:['Mochila','Lancheira','Estojo','Agenda'], ans:'Mochila', exp:'Backpack = mochila ("back" = costas)!', hint:'Você leva nas costas para a escola!' },
        { q:'O que significa "Puzzle"? 🧩', s:'Puzzle', opts:['Quebra-cabeça','Bolinha de gude','Balanço','Patinete'], ans:'Quebra-cabeça', exp:'Puzzle = quebra-cabeça cheio de pecinhas!', hint:'Você encaixa as peças para formar um desenho!' },
        { q:'Qual comando significa "Toque a sua cabeça!"?', s:'Touch your head!', opts:['Touch your head!','Touch your nose!','Touch your feet!','Clap your hands!'], ans:'Touch your head!', exp:'Head = cabeça! Igual à música "Head, shoulders, knees and toes"!', hint:'"Head" significa cabeça.' },
        { q:'O que são "Socks"? 🧦', s:'Socks', opts:['Meias','Luvas','Botas','Camisetas'], ans:'Meias', exp:'Socks = meias (para colocar antes do tênis!).', hint:'O Papai Noel também pendura uma na lareira!' },
        { q:'Qual é a ação de "Jump rope"?', s:'Jump rope', opts:['Pular corda','Jogar vôlei','Fazer gol','Correr rápido'], ans:'Pular corda', exp:'"Jump" = pular; "rope" = corda!', hint:'Brincadeira em que você pula sem tropeçar!' }
      ],
      // 500 pts
      [
        { q:'Qual frase pede ajuda à professora: "Posso ir ao banheiro?"', s:'Can I go to the bathroom, please?', opts:['Can I go to the bathroom, please?','Open your book, please!','Where is my pencil?','I like my school!'], ans:'Can I go to the bathroom, please?', exp:'Frase super útil para usar na aula de inglês!', hint:'Tem "bathroom" e "please"!' },
        { q:'O que significa "Let\'s share our toys!"?', s:"Let's share our toys!", opts:['Vamos dividir nossos brinquedos!','Vamos guardar os livros!','Vamos comprar um robô!','Vamos correr no parque!'], ans:'Vamos dividir nossos brinquedos!', exp:'"Share" = dividir/compartilhar com os amigos!', hint:'"Toys" = brinquedos.' },
        { q:'Complete a música: "Head, shoulders, ___ and toes!"', s:'Head, shoulders, knees and toes!', opts:['knees','eyes','hands','ears'], ans:'knees', exp:'Cabeça, ombros, JOELHOS e dedos do pé!', hint:'É a parte da perna que dobra!' },
        { q:'O que significa "Put on your jacket, it is cold!"?', s:"Put on your jacket, it's cold!", opts:['Coloque sua jaqueta, está frio!','Tire seu boné, está sol!','Pegue seu livro, vamos ler!','Lave suas mãos, hora do lanche!'], ans:'Coloque sua jaqueta, está frio!', exp:'"Put on" = vestir/colocar; "cold" = frio!', hint:'"Jacket" e "cold" entregam a dica!' },
        { q:'O que significa "Good job, team!" após o jogo?', s:'Good job, team!', opts:['Bom trabalho, equipe!','Hora de dormir, pessoal!','Vamos estudar agora!','Quem perdeu a bola?'], ans:'Bom trabalho, equipe!', exp:'Elogio super animado para dar depois de uma brincadeira!', hint:'É um parabéns bem legal para todo mundo!' }
      ]
    ]
  },

  k3: {
    id: 'k3',
    aud: 'kids',
    label: 'Kids 3: Natureza, Família & Aventuras',
    cats: ['🌦️ Clima & Natureza', '👨‍👩‍👧‍👦 Família & Amigos', '🚗 Veículos', '🐳 Fazenda & Mar', '⭐ Frases Fáceis'],
    rows: [
      // 100 pts
      [
        { q:'O que é "Sun"? ☀️', s:'Sun', opts:['Sol','Lua','Estrela','Nuvem'], ans:'Sol', exp:'Sun = sol! E "sunny" = ensolarado!', hint:'Brilha forte durante o dia!' },
        { q:'Como se diz "Mãe" em inglês? 👩', s:'Mom', opts:['Mom','Dad','Sister','Brother'], ans:'Mom', exp:'Mom = mamãe (ou "Mother"!).', hint:'Começa com M igual em português!' },
        { q:'Qual veículo é "Car"? 🚗', s:'Car', opts:['Carro','Ônibus','Avião','Barco'], ans:'Carro', exp:'Car = carro!', hint:'Tem quatro rodas e leva a família!' },
        { q:'Qual bicho é "Cow"? 🐮', s:'Cow', opts:['Vaca','Porco','Pato','Cavalo'], ans:'Vaca', exp:'Cow = vaca! Faz "moo"!', hint:'Dá leitinho lá na fazenda!' },
        { q:'O que significa "Thank you!"? 💖', s:'Thank you!', opts:['Obrigado(a)!','Desculpa!','Bom dia!','Tchau!'], ans:'Obrigado(a)!', exp:'Palavrinha mágica de educação!', hint:'Você diz quando ganha um presente!' }
      ],
      // 200 pts
      [
        { q:'O que significa "Rainy"? 🌧️', s:'Rainy', opts:['Chuvoso','Quente','Nevando','Ventando'], ans:'Chuvoso', exp:'"Rain" = chuva; "rainy" = dia de chuva!', hint:'Dia de abrir o guarda-chuva!' },
        { q:'Quem é o "Brother"? 👦', s:'Brother', opts:['Irmão','Irmã','Tio','Avô'], ans:'Irmão', exp:'Brother = irmão; Sister = irmã!', hint:'É o menino que mora com você!' },
        { q:'Como se diz "Ônibus" em inglês? 🚌', s:'Bus', opts:['Bus','Train','Bike','Truck'], ans:'Bus', exp:'Bus = ônibus (ex.: school bus)!', hint:'A palavra bem curtinha de 3 letras!' },
        { q:'Qual bicho vive no mar e tem 8 braços? 🐙', s:'Octopus', opts:['Octopus (Polvo)','Shark (Tubarão)','Whale (Baleia)','Crab (Caranguejo)'], ans:'Octopus (Polvo)', exp:'Octopus = polvo! "Octo" significa 8!', hint:'O nome começa com "Octo" (oito)!' },
        { q:'O que significa "Good morning!"? 🌅', s:'Good morning!', opts:['Bom dia!','Boa tarde!','Boa noite!','Até logo!'], ans:'Bom dia!', exp:'Falamos logo quando acordamos!', hint:'Você diz quando o sol acabou de nascer.' }
      ],
      // 300 pts
      [
        { q:'O que é "Rainbow"? 🌈', s:'Rainbow', opts:['Arco-íris','Cachoeira','Montanha','Árvore'], ans:'Arco-íris', exp:'"Rain" (chuva) + "bow" (arco) = arco-íris!', hint:'Aparece colorido no céu depois da chuva!' },
        { q:'Quem são "Grandma" e "Grandpa"? 👵👴', s:'Grandma and Grandpa', opts:['Avó e Avô','Tia e Tio','Prima e Primo','Mãe e Pai'], ans:'Avó e Avô', exp:'Grandma = vovó; Grandpa = vovô!', hint:'Contam histórias legais e fazem doces gostosos!' },
        { q:'Como se diz "Avião" em inglês? ✈️', s:'Airplane', opts:['Airplane','Submarine','Tractor','Helicopter'], ans:'Airplane', exp:'Airplane = avião! Voa alto nas nuvens!', hint:'Tem asas e "air" (ar) no nome!' },
        { q:'Qual bicho da fazenda faz "Oink, oink"? 🐷', s:'Pig', opts:['Pig (Porco)','Duck (Pato)','Sheep (Ovelha)','Horse (Cavalo)'], ans:'Pig (Porco)', exp:'Pig = porco (e "piglet" é leitãozinho)!', hint:'É cor-de-rosa e adora lama!' },
        { q:'O que significa "I am happy today!"? 😊', s:'I am happy today!', opts:['Estou feliz hoje!','Estou com sono hoje!','Estou com fome hoje!','Estou na escola hoje!'], ans:'Estou feliz hoje!', exp:'Happy = feliz! Igual a "Happy Birthday"!', hint:'Pense na música "Happy Birthday"!' }
      ],
      // 400 pts
      [
        { q:'Como se diz "Boneco de neve" em inglês? ⛄', s:'Snowman', opts:['Snowman','Fireman','Superman','Spiderman'], ans:'Snowman', exp:'Snow (neve) + man (homem) = snowman!', hint:'Junta a palavra "snow" (neve) com "man"!' },
        { q:'Quem é a sua "Best friend"? 🤝', s:'Best friend', opts:['Melhor amigo(a)','Vizinho(a)','Professor(a)','Colega'], ans:'Melhor amigo(a)', exp:'BFF = Best Friends Forever (Melhores Amigos Para Sempre)!', hint:'"Best" = melhor; "friend" = amigo!' },
        { q:'Qual veículo tem luz vermelha e apaga fogo? 🚒', s:'Fire truck', opts:['Fire truck','Police car','Taxi','Scooter'], ans:'Fire truck', exp:'Fire truck = caminhão de bombeiro!', hint:'"Fire" significa fogo!' },
        { q:'Qual animal do mar é super inteligente e pula nas ondas? 🐬', s:'Dolphin', opts:['Dolphin (Golfinho)','Turtle (Tartaruga)','Starfish (Estrela-do-mar)','Jellyfish (Água-viva)'], ans:'Dolphin (Golfinho)', exp:'Dolphin = golfinho!', hint:'Adora brincar e dar saltos no oceano!' },
        { q:'Como você diz "Eu tenho 8 anos" em inglês?', s:'I am eight years old.', opts:['I am eight years old.','I have eight years.','I do eight years.','I play eight years.'], ans:'I am eight years old.', exp:'Em inglês usamos "I am ___ years old."!', hint:'Sempre começa com "I am..."!' }
      ],
      // 500 pts
      [
        { q:'O que significa "Look at the stars in the sky!"? ✨', s:'Look at the stars in the sky!', opts:['Olhe para as estrelas no céu!','Olhe para os peixes no mar!','Olhe para as flores no jardim!','Olhe para o carro na rua!'], ans:'Olhe para as estrelas no céu!', exp:'"Stars" = estrelas; "sky" = céu!', hint:'Você vê elas brilhando à noite lá no alto!' },
        { q:'Qual frase significa "Minha família é incrível"?', s:'My family is amazing!', opts:['My family is amazing!','My dog is sleeping!','My friend is funny!','My room is big!'], ans:'My family is amazing!', exp:'"Amazing" = incrível / maravilhosa!', hint:'Procure "family" e "amazing"!' },
        { q:'O que significa "Let\'s go to the zoo on Saturday!"? 🦁', s:"Let's go to the zoo on Saturday!", opts:['Vamos ao zoológico no sábado!','Vamos à praia no domingo!','Vamos ao parque na sexta!','Vamos à escola na segunda!'], ans:'Vamos ao zoológico no sábado!', exp:'"Zoo" = zoológico; "Saturday" = sábado!', hint:'É o lugar cheio de animais no fim de semana!' },
        { q:'Qual animal da fazenda faz "Quack, quack" e adora nadar? 🦆', s:'Duck', opts:['Duck (Pato)','Horse (Cavalo)','Rooster (Galo)','Goat (Cabra)'], ans:'Duck (Pato)', exp:'Duck = pato (e "duckling" é patinho)!', hint:'A gente canta "Five Little Ducks"!' },
        { q:'O que significa "See you tomorrow!"? 👋', s:'See you tomorrow!', opts:['Vejo você amanhã!','Bom apetite!','Feliz aniversário!','Prazer em conhecer!'], ans:'Vejo você amanhã!', exp:'"See you" = te vejo; "tomorrow" = amanhã!', hint:'Ótima frase para dar tchau para os amigos!' }
      ]
    ]
  }
};
