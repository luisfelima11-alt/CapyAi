// ══════════════════════════════════════════════════════════════════════════════
// Preparação de aula — conteúdo escrito à mão para o Agro English (aulas 11 a 15 e 20 a 26)
// ══════════════════════════════════════════════════════════════════════════════
// O resto (diálogo, palavras, frases para repetir) sai dos dados da própria aula
// (scripts/agroNN-dialogo.json e agroNN-conteudo.json). Aqui fica só o que a
// aula não tem:
//   compreensao — 3 perguntas sobre o diálogo, para responder SÓ OUVINDO as
//                 falas principais (as `extra` não tocam na Preparação);
//                 a certa é sempre a primeira; a página embaralha;
//   perceber    — 2 "noticing": um trecho de uma fala principal para o aluno
//                 reparar (o build acha a fala pelo trecho);
//   pergunta    — a pergunta que o professor faz na aula, para o aluno
//                 responder em voz antes (en, pt e um exemplo de resposta).
// Regra: nada das palavras "gramática"/"grammar" para o aluno. O build confere.
// Aula nova na Preparação? Acrescente o número aqui e rode:
//   node scripts/build-preparacao.mjs && node scripts/build-agro-aula.mjs NN
// ══════════════════════════════════════════════════════════════════════════════

export const AGRO_PREPARACAO = {
  11: {
    compreensao: [
      { q: 'O que o Luan está fazendo agora?', opts: ['Verificando a lavoura de soja', 'Dirigindo o trator', 'Consertando o pivô'] },
      { q: 'Quem está dirigindo o trator?', opts: ['O Tiago', 'O Pedro', 'O Jack'] },
      { q: 'Por que eles não estão usando o drone hoje?', opts: ['A bateria está carregando', 'Está chovendo', 'O drone quebrou'] },
    ],
    perceber: [
      { trecho: "I'm checking", pergunta: 'O Luan fala do que está fazendo neste momento. Como ele monta a frase?',
        opts: ["I'm + verbo com -ing", 'I + verbo sem mudar nada', 'I will + verbo'],
        explica: "Para o que está acontecendo agora, o inglês usa am / is / are + verbo com -ing: I'm checking, he's fixing, we're waiting." },
      { trecho: "No, we aren't", pergunta: 'O Jack pergunta "Are you using the drone today?". Como o Luan responde "não" do jeito curto?',
        opts: ["No, we aren't.", "No, we don't.", 'No, we not.'],
        explica: "A resposta curta repete o começo da pergunta: Are you…? No, we aren't. Is Pedro…? Yes, he is." },
    ],
    pergunta: { en: 'What are you doing now?', pt: 'O que você está fazendo agora?', exemplo: "I'm studying English. My brother is working on the farm." },
  },
  12: {
    compreensao: [
      { q: 'Quando eles colheram a soja?', opts: ['No sábado', 'No domingo', 'Na segunda-feira'] },
      { q: 'Quantos caminhões eles carregaram?', opts: ['Seis', 'Dois', 'Dez'] },
      { q: 'Que problema a colheitadeira teve?', opts: ['Uma correia quebrou', 'Acabou o combustível', 'O pneu furou'] },
    ],
    perceber: [
      { trecho: 'We harvested', pergunta: 'O Luan conta o que já aconteceu. O que muda no verbo harvest?',
        opts: ['Ganha -ed no final: harvested', 'Ganha -ing no final: harvesting', 'Não muda nada: harvest'],
        explica: 'Para contar o que já aconteceu, a maioria dos verbos ganha -ed: harvested, finished, loaded, cleaned.' },
      { trecho: 'Did you finish', pergunta: 'Na pergunta sobre o passado, o Jack diz "Did you finish…?". Como fica o verbo depois de did?',
        opts: ['Na forma simples: finish', 'Com -ed: finished', 'Com -ing: finishing'],
        explica: 'Na pergunta, quem mostra o passado é o did. O verbo volta à forma simples: Did you finish? Yes, we did.' },
    ],
    pergunta: { en: 'What did you do last weekend?', pt: 'O que você fez no último fim de semana?', exemplo: 'I worked on Saturday. On Sunday I visited my family.' },
  },
  13: {
    compreensao: [
      { q: 'De qual trator o Luan gosta?', opts: ['Do verde', 'Do vermelho', 'Do azul'] },
      { q: 'Qual trator é mais barato?', opts: ['O vermelho', 'O verde', 'Os dois custam igual'] },
      { q: 'No fim, qual eles acham o melhor para a fazenda?', opts: ['O verde, o melhor para talhões grandes', 'O vermelho, porque é mais barato', 'Nenhum dos dois'] },
    ],
    perceber: [
      { trecho: 'bigger than', pergunta: 'Para comparar os dois tratores, que palavrinha vem depois de bigger?',
        opts: ['than', 'that', 'of'],
        explica: 'Na comparação, depois de bigger, stronger ou cheaper vem than: bigger than the red one (maior do que o vermelho).' },
      { trecho: 'more expensive', pergunta: 'Com big, o inglês diz bigger. E com uma palavra comprida, como expensive?',
        opts: ['more expensive', 'expensiver', 'expensive more'],
        explica: 'Palavra curta ganha -er: bigger, cheaper. Palavra comprida usa more antes: more expensive, more comfortable.' },
    ],
    pergunta: { en: 'Which is better for a farm: a big tractor or a small tractor? Why?', pt: 'O que é melhor para uma fazenda: um trator grande ou um pequeno? Por quê?', exemplo: "A big tractor is better. It's stronger than a small one." },
  },
  14: {
    compreensao: [
      { q: 'Qual é o problema no curral?', opts: ['Uma vaca está doente', 'Uma vaca fugiu', 'Acabou a água'] },
      { q: 'Quem o Jack manda chamar?', opts: ['O veterinário', 'O mecânico', 'O fornecedor'] },
      { q: 'O Luan deve dar remédio para a vaca?', opts: ['Não, deve esperar o veterinário', 'Sim, agora mesmo', 'Sim, depois do almoço'] },
    ],
    perceber: [
      { trecho: 'What should I do', pergunta: 'O Luan quer um conselho. Que palavra ele usa para perguntar o que deve fazer?',
        opts: ['should', 'do', 'will'],
        explica: "Should serve para pedir e dar conselho: What should I do? (o que eu devo fazer?). You shouldn't give her medicine (você não deve dar remédio)." },
      { trecho: 'Call the vet', pergunta: 'O Jack dá uma ordem direta: "Call the vet right now". Como a frase começa?',
        opts: ['Direto com o verbo: Call…', 'Com You: You call…', 'Com To: To call…'],
        explica: 'Para dizer a alguém o que fazer, a frase começa direto com o verbo: Call the vet. Keep her away. Wait for the vet.' },
    ],
    pergunta: { en: 'Your animal is sick. What should you do?', pt: 'O seu animal está doente. O que você deve fazer?', exemplo: 'I should call the vet. I should give the animal water and shade.' },
  },
  15: {
    compreensao: [
      { q: 'O que eles vão plantar no talhão A?', opts: ['Soja', 'Milho', 'Algodão'] },
      { q: 'Quando eles vão começar a plantar?', opts: ['Em outubro, quando a chuva começar', 'Em janeiro', 'Na semana que vem'] },
      { q: 'Como o Luan vai mandar o plano para o Jack?', opts: ['Por e-mail, hoje', 'Por telefone, amanhã', 'Pessoalmente, no mês que vem'] },
    ],
    perceber: [
      { trecho: "We're going to plant", pergunta: 'O plantio da soja já está decidido. Como o Jack fala desse plano?',
        opts: ["We're going to plant", 'We plant', 'We planted'],
        explica: "Plano já decidido: am / is / are + going to + verbo. We're going to plant soy (vamos plantar soja)." },
      { trecho: "I'll call", pergunta: 'O Jack diz que faltam sementes e adubo, e o Luan decide na hora: "I\'ll call the supplier". O que é I\'ll?',
        opts: ['I will: decisão tomada agora', 'I am: algo acontecendo agora', 'I did: algo que já aconteceu'],
        explica: "I'll é I will. Serve para o que você decide na hora da conversa: I'll call the supplier, I'll send it by email." },
    ],
    pergunta: { en: 'What are you going to do next season?', pt: 'O que você vai fazer na próxima safra?', exemplo: "Next season I'm going to plant corn. I'll buy new seeds." },
  },
  20: {
    compreensao: [
      { q: 'O que o Luan tem que usar, segundo o Jack?', opts: ['Luvas e óculos de proteção', 'Um chapéu e botas novas', 'Só protetor solar'] },
      { q: 'O que o Luan tem que fazer antes de mexer no trator?', opts: ['Desligar o motor', 'Ligar o motor', 'Chamar o mecânico'] },
      { q: 'Onde ele nunca pode ficar?', opts: ['Atrás de uma máquina trabalhando', 'Na oficina', 'Perto do galpão'] },
    ],
    perceber: [
      { trecho: 'you must wear', pergunta: 'O Jack diz que usar luvas é obrigatório. Como ele fala?',
        opts: ['You must wear', 'You can wear', 'You wore'],
        explica: 'Regra obrigatória: must + verbo. You must wear gloves (você tem que usar luvas).' },
      { trecho: "You mustn't touch", pergunta: 'Mexer na máquina com o motor ligado é proibido. Como o Jack diz isso?',
        opts: ["You mustn't touch", "You don't have to touch", 'You should touch'],
        explica: "Proibição: mustn't (must not) + verbo. Não confunda com don't have to, que quer dizer \"não precisa\"." },
    ],
    pergunta: { en: 'What safety rules do you have at work?', pt: 'Que regras de segurança você tem no trabalho?', exemplo: "We must wear boots. We mustn't smoke near the fuel." },
  },
  21: {
    compreensao: [
      { q: 'O Luan já dirigiu uma colheitadeira?', opts: ['Não, só tratores', 'Sim, muitas vezes', 'Sim, uma vez no Texas'] },
      { q: 'Para que o Jack já usou um drone?', opts: ['Para pulverizar', 'Para tirar fotos da festa', 'Para levar peças'] },
      { q: 'Quantas vezes o Luan já trabalhou à noite?', opts: ['Uma vez', 'Nunca', 'Muitas vezes'] },
    ],
    perceber: [
      { trecho: 'have you ever driven', pergunta: 'O Jack quer saber se o Luan já dirigiu uma colheitadeira alguma vez na vida. Como ele pergunta?',
        opts: ['Have you ever driven', 'Did you drive yesterday', 'Do you drive'],
        explica: 'Experiência, sem dizer quando: Have you ever + particípio (driven, used, been).' },
      { trecho: "I've never used", pergunta: 'O Luan conta que nunca usou um drone. Qual é a frase?',
        opts: ["I've never used", "I don't use", "I didn't used"],
        explica: "I've never + particípio: I've never used a drone (eu nunca usei um drone)." },
    ],
    pergunta: { en: 'Have you ever driven a big machine?', pt: 'Você já dirigiu uma máquina grande?', exemplo: "Yes, I have. I've driven a tractor many times." },
  },
  22: {
    compreensao: [
      { q: 'Qual é o primeiro problema do pulverizador?', opts: ['Está vazando embaixo do tanque', 'O pneu está furado', 'A tela não liga'] },
      { q: 'O que o Jack manda o Luan fazer primeiro?', opts: ['Desligar a máquina e verificar as mangueiras', 'Comprar um pulverizador novo', 'Limpar o bico com a boca'] },
      { q: 'Com o que o Luan deve limpar o bico entupido?', opts: ['Água e uma escova macia', 'Defensivo', 'Um pano seco'] },
    ],
    perceber: [
      { trecho: "It's leaking", pergunta: 'O Luan explica que sai água do tanque. Como ele descreve o problema?',
        opts: ["It's leaking", "It's broken glass", 'It leaked tomorrow'],
        explica: "Problema acontecendo agora: It's + verbo com -ing. It's leaking (está vazando)." },
      { trecho: 'You should turn it off', pergunta: 'O Jack dá um conselho. Que palavra ele usa?',
        opts: ['You should turn it off', 'You must to turn it off', 'You turned it off'],
        explica: 'Conselho: should + verbo. You should turn it off (você deveria desligar).' },
    ],
    pergunta: { en: 'What do you do when a machine is broken?', pt: 'O que você faz quando uma máquina quebra?', exemplo: 'I turn it off and I call the mechanic.' },
  },
  23: {
    compreensao: [
      { q: 'Com quem o Luan pede para falar?', opts: ['Com o setor de peças', 'Com o dono da empresa', 'Com o motorista'] },
      { q: 'O que ele pede?', opts: ['Dois bicos e uma mangueira', 'Um trator novo', 'Sementes de milho'] },
      { q: 'Quanto tempo leva a entrega até o Brasil?', opts: ['Mais ou menos cinco dias', 'Um mês', 'Um dia'] },
    ],
    perceber: [
      { trecho: 'Could I speak to', pergunta: 'O Luan quer falar com o setor de peças. Como ele pede com educação?',
        opts: ['Could I speak to', 'I want speak', 'Give me'],
        explica: 'Pedido educado ao telefone: Could I speak to + pessoa ou setor?' },
      { trecho: "I'm calling about", pergunta: 'Como o Luan diz o motivo da ligação?',
        opts: ["I'm calling about", 'I call for about', 'I called tomorrow'],
        explica: "I'm calling about… = estou ligando sobre… Diga logo o motivo, como o Luan." },
    ],
    pergunta: { en: 'How do you start a phone call with a supplier?', pt: 'Como você começa uma ligação com um fornecedor?', exemplo: "Hello, this is Ana. I'm calling about my order." },
  },
  24: {
    compreensao: [
      { q: 'Quantos hectares tem a fazenda?', opts: ['Seiscentos', 'Duzentos', 'Doze'] },
      { q: 'O que eles plantam no inverno?', opts: ['Milho', 'Soja', 'Algodão'] },
      { q: 'O que eles vão comprar na próxima safra?', opts: ['Um pulverizador novo', 'Um trator novo', 'Mais vacas'] },
    ],
    perceber: [
      { trecho: 'We grow soy', pergunta: 'O Luan fala do que eles plantam todo ano. Como ele diz?',
        opts: ['We grow soy', "We're growing soy now", 'We grew soy tomorrow'],
        explica: 'Rotina, o que vocês fazem sempre: verbo puro. We grow soy in summer.' },
      { trecho: "We're going to buy", pergunta: 'E o plano para a próxima safra?',
        opts: ["We're going to buy", 'We bought', 'We buy yesterday'],
        explica: "Plano: am / is / are + going to + verbo. We're going to buy a new sprayer." },
    ],
    pergunta: { en: 'Can you tell me about your farm or your work?', pt: 'Você pode me contar sobre a sua fazenda ou o seu trabalho?', exemplo: 'Our farm has two hundred hectares. We grow soy and corn.' },
  },
  25: {
    compreensao: [
      { q: 'Quem é o Carlos?', opts: ['O tratorista', 'O veterinário', 'O vizinho'] },
      { q: 'Como se chama o cavalo da Ana?', opts: ['Estrela', 'Rex', 'Bob'] },
      { q: 'De quem são as vacas que o Jack vê?', opts: ['Do Pedro e do Paulo', 'Do Luan', 'Da Ana'] },
    ],
    perceber: [
      { trecho: 'Her horse is Estrela', pergunta: 'O Luan fala do cavalo da Ana. Por que ele diz her, e não his?',
        opts: ['Porque a dona é a Ana, uma mulher', 'Porque o cavalo é fêmea', 'Porque her é para animais'],
        explica: 'Quem decide é o dono, não a coisa: Ana and her horse, Carlos and his wife.' },
      { trecho: 'Their farm is very big', pergunta: 'O Luan fala da fazenda do Pedro e do Paulo. Que palavra ele usa para "deles"?',
        opts: ['Their', 'There', 'They'],
        explica: 'Deles e delas = their: their farm, their dogs. There soa igual, mas quer dizer lá ou tem.' },
    ],
    pergunta: { en: 'Who works with you? Tell me about one person.', pt: 'Quem trabalha com você? Fale de uma pessoa.', exemplo: 'Carlos works with me. His truck is red.' },
  },
  26: {
    compreensao: [
      { q: 'Quantas sacas o Luan tem para vender?', opts: ['Três mil', 'Trezentas', 'Trinta mil'] },
      { q: 'Quanto custa a saca?', opts: ['Vinte e quatro dólares e cinquenta centavos', 'Catorze dólares e cinquenta centavos', 'Quarenta e dois dólares'] },
      { q: 'Quando o Luan pode entregar a soja?', opts: ['No dia quinze de março', 'No dia cinco de maio', 'No dia primeiro de março'] },
    ],
    perceber: [
      { trecho: 'three thousand bags', pergunta: 'O Luan diz quantas sacas tem. Como fica o thousand depois do three?',
        opts: ['Sem -s: three thousand', 'Com -s: three thousands', 'Com of: three thousand of'],
        explica: 'Depois de um número, hundred e thousand ficam sem -s: three thousand bags, two hundred cows.' },
      { trecho: 'could you repeat that', pergunta: 'O Luan não entendeu um número. Como ele pede para o Jack repetir?',
        opts: ['Could you repeat that, please?', 'You repeat that?', 'Repeat you that, please?'],
        explica: 'Pedido educado: Could you + verbo. Com número, sempre vale conferir: Could you repeat that, please?' },
    ],
    pergunta: { en: 'How much is a bag of soy in your region?', pt: 'Quanto custa uma saca de soja na sua região?', exemplo: "It's about twenty-two dollars a bag." },
  },
};
