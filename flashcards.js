// ── Baralhos ──────────────────────────────────────────────────────────────────
// Os 5 temas em 5 línguas (comida, móveis, escola, esportes, clima) vêm do
// flashcards-temas.js. Estes aqui são os outros baralhos, só em inglês.
// Cartão: [palavra, pronúncia, português, frase, frase em português, emoji, foto].
// A tradução mora no cartão: traduzir não gasta IA. Foto só quando mostra mesmo
// a palavra: até 23/dez "Angry" era um abajur, "Ear" uma van, e 12 nem abriam.
const FOTO = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80&w=400&h=400`;
const EM_INGLES = {
    forest: ['Natureza', '🌿', 'explorer', [
        ['Apple', '/ˈæp.əl/', 'maçã', 'I eat an apple every day.', 'Como uma maçã todo dia.', '🍎'],
        ['River', '/ˈrɪv.ɚ/', 'rio', 'The river is calm today.', 'O rio está calmo hoje.', '🏞️', FOTO('1437482078695-73f5ca6c96e2')],
        ['Mountain', '/ˈmaʊn.tən/', 'montanha', 'You can see the mountain from here.', 'Dá para ver a montanha daqui.', '⛰️', FOTO('1464822759023-fed622ff2c3b')],
        ['Bird', '/bɝːd/', 'pássaro', 'A bird woke me up.', 'Um pássaro me acordou.', '🐦', FOTO('1444464666168-49d633b86797')],
        ['Tree', '/triː/', 'árvore', 'There is a big tree in front of the house.', 'Tem uma árvore grande na frente da casa.', '🌳', FOTO('1502082553048-f009c37129b9')],
        ['Water', '/ˈwɔː.tɚ/', 'água', 'Can I have some water, please?', 'Pode me dar água, por favor?', '💧'],
        ['Flower', '/ˈflaʊ.ɚ/', 'flor', 'She loves yellow flowers.', 'Ela adora flores amarelas.', '🌸'],
        ['Star', '/stɑːr/', 'estrela', 'I saw a star in the sky.', 'Vi uma estrela no céu.', '⭐'],
        ['Beach', '/biːtʃ/', 'praia', 'We walked on the beach.', 'Caminhamos na praia.', '🏖️'],
        ['Moon', '/muːn/', 'lua', 'The moon is full tonight.', 'A lua está cheia hoje à noite.', '🌕'],
    ]],
    animals: ['Animais', '🐾', 'explorer', [
        ['Dog', '/dɔːɡ/', 'cachorro', 'My dog is very friendly.', 'Meu cachorro é muito amigável.', '🐶', FOTO('1587300003388-59208cc962cb')],
        ['Cat', '/kæt/', 'gato', 'The cat is sleeping on my bed.', 'O gato está dormindo na minha cama.', '🐱', FOTO('1514888286974-6c03e2ca1dba')],
        ['Fish', '/fɪʃ/', 'peixe', 'He has three fish at home.', 'Ele tem três peixes em casa.', '🐠', FOTO('1524704654690-b56c05c78a00')],
        ['Bear', '/ber/', 'urso', 'We saw a bear in the park.', 'Vimos um urso no parque.', '🐻', FOTO('1530595467537-0b5996c41f2d')],
        ['Fox', '/fɑːks/', 'raposa', 'A fox crossed the road.', 'Uma raposa atravessou a estrada.', '🦊', FOTO('1474511320723-9a56873867b5')],
        ['Rabbit', '/ˈræb.ɪt/', 'coelho', 'The rabbit ran away.', 'O coelho fugiu.', '🐰', FOTO('1585110396000-c9ffd4e4b308')],
        ['Owl', '/aʊl/', 'coruja', 'You can hear an owl at night.', 'Dá para ouvir uma coruja à noite.', '🦉'],
        ['Turtle', '/ˈtɝː.təl/', 'tartaruga', 'Turtles live for many years.', 'As tartarugas vivem muitos anos.', '🐢', FOTO('1437622368342-7a3d73a34c8f')],
    ]],
    colors: ['Cores', '🎨', 'explorer', [
        ['Red', '/red/', 'vermelho', 'The red car is mine.', 'O carro vermelho é meu.', '🔴'],
        ['Blue', '/bluː/', 'azul', 'I like your blue shirt.', 'Gosto da sua camisa azul.', '🔵'],
        ['Green', '/ɡriːn/', 'verde', 'The light is green, you can go.', 'O sinal está verde, pode ir.', '🟢'],
        ['Yellow', '/ˈjel.oʊ/', 'amarelo', 'Take the yellow bus.', 'Pegue o ônibus amarelo.', '🟡'],
        ['Pink', '/pɪŋk/', 'rosa', 'She painted the wall pink.', 'Ela pintou a parede de rosa.', '🌸'],
        ['Purple', '/ˈpɝː.pəl/', 'roxo', 'He bought a purple bag.', 'Ele comprou uma bolsa roxa.', '🟣'],
        ['Orange', '/ˈɔːr.ɪndʒ/', 'laranja', 'The sky is orange this evening.', 'O céu está laranja neste fim de tarde.', '🟠'],
        ['Brown', '/braʊn/', 'marrom', 'I need brown shoes for work.', 'Preciso de sapatos marrons para o trabalho.', '🟤'],
    ]],
    numbers: ['Números de 1 a 10', '🔢', 'number_wizard', [
        ['One', '/wʌn/', 'um', 'One coffee, please.', 'Um café, por favor.', '1'],
        ['Two', '/tuː/', 'dois', 'A table for two, please.', 'Uma mesa para dois, por favor.', '2'],
        ['Three', '/θriː/', 'três', 'I have three meetings today.', 'Tenho três reuniões hoje.', '3'],
        ['Four', '/fɔːr/', 'quatro', 'The bus leaves at four.', 'O ônibus sai às quatro.', '4'],
        ['Five', '/faɪv/', 'cinco', 'Give me five minutes.', 'Me dá cinco minutos.', '5'],
        ['Six', '/sɪks/', 'seis', 'I wake up at six.', 'Acordo às seis.', '6'],
        ['Seven', '/ˈsev.ən/', 'sete', 'The store closes at seven.', 'A loja fecha às sete.', '7'],
        ['Eight', '/eɪt/', 'oito', 'I work eight hours a day.', 'Trabalho oito horas por dia.', '8'],
        ['Nine', '/naɪn/', 'nove', 'My daughter is nine.', 'Minha filha tem nove anos.', '9'],
        ['Ten', '/ten/', 'dez', 'It costs ten dollars.', 'Custa dez dólares.', '10'],
    ]],
    body: ['Corpo', '🧍', 'body_champ', [
        ['Head', '/hed/', 'cabeça', 'I hit my head on the door.', 'Bati a cabeça na porta.', '🙂'],
        ['Eyes', '/aɪz/', 'olhos', 'Close your eyes and relax.', 'Feche os olhos e relaxe.', '👀'],
        ['Nose', '/noʊz/', 'nariz', 'My nose is cold.', 'Meu nariz está gelado.', '👃'],
        ['Mouth', '/maʊθ/', 'boca', 'Open your mouth, please.', 'Abra a boca, por favor.', '👄'],
        ['Hand', '/hænd/', 'mão', 'Wash your hands before lunch.', 'Lave as mãos antes do almoço.', '✋'],
        ['Foot', '/fʊt/', 'pé', 'My foot hurts.', 'Meu pé está doendo.', '🦶'],
        ['Ear', '/ɪr/', 'orelha, ouvido', 'My left ear hurts.', 'Meu ouvido esquerdo está doendo.', '👂'],
        ['Hair', '/her/', 'cabelo', 'I like your hair.', 'Gosto do seu cabelo.', '💇'],
    ]],
    feelings: ['Emoções', '😊', 'emotion_star', [
        ['Happy', '/ˈhæp.i/', 'feliz', "I'm happy with my new job.", 'Estou feliz com meu trabalho novo.', '😄'],
        ['Sad', '/sæd/', 'triste', 'She was sad yesterday.', 'Ela estava triste ontem.', '😢'],
        ['Angry', '/ˈæŋ.ɡri/', 'com raiva', "Please don't be angry with me.", 'Por favor, não fique com raiva de mim.', '😠'],
        ['Scared', '/skerd/', 'com medo', "I'm scared of flying.", 'Tenho medo de avião.', '😨'],
        ['Excited', '/ɪkˈsaɪ.tɪd/', 'animado, empolgado', "I'm excited about the trip.", 'Estou empolgado com a viagem.', '🤩'],
        ['Tired', '/ˈtaɪ.ɚd/', 'cansado', "I'm tired, I worked all day.", 'Estou cansado, trabalhei o dia todo.', '😴'],
        ['Surprised', '/sɚˈpraɪzd/', 'surpreso', 'We were surprised by the price.', 'Ficamos surpresos com o preço.', '😲'],
        ['Brave', '/breɪv/', 'corajoso', 'You were very brave.', 'Você foi muito corajoso.', '💪'],
    ]],
    family: ['Família', '👨‍👩‍👧', 'explorer', [
        ['Mother', '/ˈmʌð.ɚ/', 'mãe', 'My mother lives in Recife.', 'Minha mãe mora em Recife.', '👩'],
        ['Father', '/ˈfɑː.ðɚ/', 'pai', 'His father is a driver.', 'O pai dele é motorista.', '👨'],
        ['Sister', '/ˈsɪs.tɚ/', 'irmã', 'I have one sister.', 'Tenho uma irmã.', '👧'],
        ['Brother', '/ˈbrʌð.ɚ/', 'irmão', 'My brother works with me.', 'Meu irmão trabalha comigo.', '👦'],
        ['Baby', '/ˈbeɪ.bi/', 'bebê', 'The baby is sleeping.', 'O bebê está dormindo.', '👶'],
        ['Grandmother', '/ˈɡræn.mʌð.ɚ/', 'avó', 'My grandmother cooks very well.', 'Minha avó cozinha muito bem.', '👵'],
        ['Grandfather', '/ˈɡræn.fɑː.ðɚ/', 'avô', 'Her grandfather is ninety.', 'O avô dela tem noventa anos.', '👴'],
        ['Family', '/ˈfæm.əl.i/', 'família', 'My family is from the south.', 'Minha família é do sul.', '👨‍👩‍👧'],
    ]],
    jobs: ['Profissões', '👷', 'explorer', [
        ['Doctor', '/ˈdɑːk.tɚ/', 'médico, médica', 'I need to see a doctor.', 'Preciso ir ao médico.', '🧑‍⚕️'],
        ['Teacher', '/ˈtiː.tʃɚ/', 'professor, professora', 'My teacher is very patient.', 'Meu professor é muito paciente.', '🧑‍🏫'],
        ['Farmer', '/ˈfɑːr.mɚ/', 'agricultor, agricultora', 'The farmer grows soybeans.', 'O agricultor planta soja.', '🧑‍🌾'],
        ['Chef', '/ʃef/', 'chef de cozinha', 'The chef changed the menu.', 'O chef mudou o cardápio.', '🧑‍🍳'],
        ['Pilot', '/ˈpaɪ.lət/', 'piloto', 'The pilot spoke to the passengers.', 'O piloto falou com os passageiros.', '🧑‍✈️'],
        ['Nurse', '/nɝːs/', 'enfermeiro, enfermeira', 'The nurse will help you.', 'A enfermeira vai ajudar você.', '💉'],
        ['Artist', '/ˈɑːr.tɪst/', 'artista', 'The artist sells his work online.', 'O artista vende o trabalho dele na internet.', '🧑‍🎨'],
        ['Firefighter', '/ˈfaɪrˌfaɪ.tɚ/', 'bombeiro, bombeira', 'The firefighter saved the cat.', 'O bombeiro salvou o gato.', '🧑‍🚒'],
    ]],
    home: ['Partes da casa', '🏠', 'explorer', [
        ['House', '/haʊs/', 'casa', 'They bought a house last year.', 'Eles compraram uma casa no ano passado.', '🏠'],
        ['Door', '/dɔːr/', 'porta', 'Lock the door before you go.', 'Tranque a porta antes de sair.', '🚪'],
        ['Window', '/ˈwɪn.doʊ/', 'janela', 'Can you open the window?', 'Você pode abrir a janela?', '🪟'],
        ['Key', '/kiː/', 'chave', "I can't find my key.", 'Não acho a minha chave.', '🔑'],
        ['Kitchen', '/ˈkɪtʃ.ən/', 'cozinha', 'She is in the kitchen.', 'Ela está na cozinha.', '🍳'],
        ['Bathroom', '/ˈbæθ.ruːm/', 'banheiro', 'Where is the bathroom?', 'Onde fica o banheiro?', '🚿'],
        ['Bedroom', '/ˈbed.ruːm/', 'quarto', 'The apartment has two bedrooms.', 'O apartamento tem dois quartos.', '🛏️'],
        ['Stairs', '/sterz/', 'escada', 'Take the stairs on the left.', 'Suba pela escada da esquerda.', '🪜'],
    ]],
    actions: ['Verbos de ação', '🏃', 'explorer', [
        ['Run', '/rʌn/', 'correr', 'I run in the park every morning.', 'Corro no parque toda manhã.', '🏃'],
        ['Jump', '/dʒʌmp/', 'pular', "Don't jump on the bed.", 'Não pule na cama.', '🤸'],
        ['Eat', '/iːt/', 'comer', 'We eat at noon.', 'A gente come ao meio-dia.', '🍽️'],
        ['Sleep', '/sliːp/', 'dormir', 'I sleep seven hours a night.', 'Durmo sete horas por noite.', '😴'],
        ['Read', '/riːd/', 'ler', 'I read the news on my phone.', 'Leio as notícias no celular.', '📖'],
        ['Write', '/raɪt/', 'escrever', 'Write your name here.', 'Escreva seu nome aqui.', '✍️'],
        ['Play', '/pleɪ/', 'jogar, brincar, tocar', 'They play cards after dinner.', 'Eles jogam cartas depois do jantar.', '🃏'],
        ['Swim', '/swɪm/', 'nadar', 'Can you swim?', 'Você sabe nadar?', '🏊'],
    ]],
    town: ['Na cidade', '🏙️', 'explorer', [
        ['City', '/ˈsɪt.i/', 'cidade', 'I live in a big city.', 'Moro numa cidade grande.', '🏙️'],
        ['Street', '/striːt/', 'rua', 'The hotel is on this street.', 'O hotel fica nesta rua.', '🛣️'],
        ['Park', '/pɑːrk/', 'parque', "Let's meet at the park.", 'Vamos nos encontrar no parque.', '🌳'],
        ['Store', '/stɔːr/', 'loja', 'The store opens at nine.', 'A loja abre às nove.', '🏪'],
        ['Market', '/ˈmɑːr.kɪt/', 'mercado, feira', 'I buy fruit at the market.', 'Compro fruta na feira.', '🧺'],
        ['Hospital', '/ˈhɑː.spɪ.təl/', 'hospital', 'The hospital is near the station.', 'O hospital fica perto da estação.', '🏥'],
        ['Library', '/ˈlaɪ.brer.i/', 'biblioteca', 'I study at the library.', 'Estudo na biblioteca.', '📚'],
        ['Bridge', '/brɪdʒ/', 'ponte', 'Cross the bridge and turn right.', 'Atravesse a ponte e vire à direita.', '🌉'],
    ]],
    time: ['Dias e horas', '🕐', 'explorer', [
        ['Day', '/deɪ/', 'dia', 'It was a long day.', 'Foi um dia longo.', '☀️'],
        ['Night', '/naɪt/', 'noite', 'I work at night.', 'Trabalho à noite.', '🌙'],
        ['Morning', '/ˈmɔːr.nɪŋ/', 'manhã', 'See you tomorrow morning.', 'Até amanhã de manhã.', '🌅'],
        ['Today', '/təˈdeɪ/', 'hoje', 'What are you doing today?', 'O que você vai fazer hoje?', '📅'],
        ['Tomorrow', '/təˈmɑːr.oʊ/', 'amanhã', 'Call me tomorrow.', 'Me liga amanhã.', '⏭️'],
        ['Week', '/wiːk/', 'semana', 'I have class twice a week.', 'Tenho aula duas vezes por semana.', '🗓️'],
        ['Month', '/mʌnθ/', 'mês', 'I start next month.', 'Começo no mês que vem.', '📆'],
        ['Year', '/jɪr/', 'ano', 'This year went by fast.', 'Este ano passou rápido.', '🎊'],
    ]],
    travel: ['Viagem', '✈️', 'explorer', [
        ['Passport', '/ˈpæs.pɔːrt/', 'passaporte', 'May I see your passport?', 'Posso ver seu passaporte?', '🛂'],
        ['Airport', '/ˈer.pɔːrt/', 'aeroporto', 'How far is the airport?', 'O aeroporto fica longe?', '🛫'],
        ['Ticket', '/ˈtɪk.ɪt/', 'passagem, ingresso', 'I bought the ticket online.', 'Comprei a passagem pela internet.', '🎫'],
        ['Suitcase', '/ˈsuːt.keɪs/', 'mala', 'My suitcase is too heavy.', 'Minha mala está pesada demais.', '🧳'],
        ['Hotel', '/hoʊˈtel/', 'hotel', 'The hotel includes breakfast.', 'O hotel inclui café da manhã.', '🏨'],
        ['Map', '/mæp/', 'mapa', 'Can you show me on the map?', 'Pode me mostrar no mapa?', '🗺️'],
        ['Train', '/treɪn/', 'trem', 'The train leaves at eight.', 'O trem sai às oito.', '🚆'],
        ['Flight', '/flaɪt/', 'voo', 'Our flight is on time.', 'Nosso voo está no horário.', '✈️'],
        ['Journey', '/ˈdʒɝː.ni/', 'viagem, trajeto', 'The journey took six hours.', 'A viagem durou seis horas.', '🧭'],
        ['Arrival', '/əˈraɪ.vəl/', 'chegada', 'Check the arrival time.', 'Confira o horário de chegada.', '🛬'],
    ]],
    classroom: ['Na aula', '🏫', 'explorer', [
        ['Classroom', '/ˈklæs.ruːm/', 'sala de aula', 'The classroom is on the second floor.', 'A sala de aula fica no segundo andar.', '🏫'],
        ['Homework', '/ˈhoʊm.wɝːk/', 'lição de casa', 'I finished my homework.', 'Terminei a lição de casa.', '📝'],
        ['Question', '/ˈkwes.tʃən/', 'pergunta', 'Can I ask a question?', 'Posso fazer uma pergunta?', '❓'],
        ['Answer', '/ˈæn.sɚ/', 'resposta', "I don't know the answer.", 'Não sei a resposta.', '✅'],
        ['Lesson', '/ˈles.ən/', 'aula, lição', 'The lesson starts at seven.', 'A aula começa às sete.', '📖'],
        ['Learn', '/lɝːn/', 'aprender', 'I want to learn English.', 'Quero aprender inglês.', '🧠'],
        ['Practice', '/ˈpræk.tɪs/', 'praticar, prática', 'I practice every day.', 'Pratico todo dia.', '🎯'],
        ['Test', '/test/', 'prova, teste', 'The test is on Friday.', 'A prova é na sexta.', '💯'],
    ]],
    conversation: ['Frases do dia a dia', '💬', 'chat_master', [
        ['Hello!', '/həˈloʊ/', 'olá!', 'Hello! Nice to meet you.', 'Olá! Prazer em conhecer você.', '👋'],
        ['Please', '/pliːz/', 'por favor', 'A glass of water, please.', 'Um copo de água, por favor.', '🙏'],
        ['Thank you', '/ˈθæŋk juː/', 'obrigado, obrigada', 'Thank you for your help.', 'Obrigado pela ajuda.', '🤝'],
        ['Excuse me', '/ɪkˈskjuːz mi/', 'com licença', 'Excuse me, is this seat taken?', 'Com licença, este lugar está ocupado?', '🙋'],
        ['How are you?', '/haʊ ˈɑːr juː/', 'como vai?', 'Hi, Ana! How are you?', 'Oi, Ana! Como vai?', '😊'],
        ["I'm fine", '/aɪm faɪn/', 'estou bem', "I'm fine, thanks. And you?", 'Estou bem, obrigado. E você?', '👍'],
        ['I need help', '/aɪ niːd help/', 'preciso de ajuda', 'I need help with my luggage.', 'Preciso de ajuda com a bagagem.', '🆘'],
        ['Where is it?', '/ˈwer ɪz ɪt/', 'onde fica?', 'The museum? Where is it?', 'O museu? Onde fica?', '📍'],
        ['See you soon', '/siː juː suːn/', 'até logo', 'I have to go. See you soon!', 'Preciso ir. Até logo!', '🚶'],
        ['Have a good day!', '/hæv ə ɡʊd deɪ/', 'tenha um bom dia!', 'Here is your change. Have a good day!', 'Aqui está o troco. Tenha um bom dia!', '☀️'],
    ]],
};

// ── Língua ────────────────────────────────────────────────────────────────────
// ?lang= vence; depois a última escolhida aqui; depois a trilha do aluno.
const LINGUAS = window.CapyFlashTemas.LINGUAS;
const linguaValida = l => (LINGUAS.some(x => x.id === l) ? l : '');
let lingua = (() => {
    let daqui = '', daTrilha = '';
    try { daqui = localStorage.getItem('capyFlashLang') || ''; daTrilha = localStorage.getItem('capyTrailLang') || ''; } catch (e) { /* sem armazenamento */ }
    return linguaValida(new URLSearchParams(location.search).get('lang')) || linguaValida(daqui) || linguaValida(daTrilha) || 'en';
})();

// Os baralhos da língua escolhida. Os temporários (sessão rápida, revisão,
// favoritos, IA) entram aqui durante o uso e somem ao trocar de língua.
let DECKS = {};
function montarBaralhos() {
    DECKS = {};
    for (const deck of window.CapyFlashTemas.baralhos(lingua)) DECKS[deck.id] = deck;
    if (lingua === 'en') {
        for (const [id, [label, emoji, badgeId, cartas]] of Object.entries(EM_INGLES)) {
            DECKS[id] = { id, label, emoji, badgeId, lang: 'en', cards: cartas.map(
                ([word, pronunciation, pt, example, ptFrase, aiEmoji, image]) => ({ word, pronunciation, pt, example, ptFrase, aiEmoji, image: image || '', icon: 'style' })) };
        }
    }
    for (const deck of Object.values(DECKS)) marcarChaves(deck);
}
// A chave da nota e do favorito é a do baralho de origem. Na revisão e na sessão
// rápida o cartão é o mesmo: "Já sei" ali tem que valer no baralho (até 23/dez
// ia para uma chave à parte e a palavra ficava difícil para sempre).
function marcarChaves(deck) {
    for (const card of deck.cards) if (!card.k) card.k = `${deck.id}:${card.word}`;
}
montarBaralhos();

function trocarLingua(nova) {
    if (!linguaValida(nova) || nova === lingua) return;
    lingua = nova;
    try { localStorage.setItem('capyFlashLang', nova); } catch (e) { /* sem armazenamento */ }
    if (window.CapyVoz) CapyVoz.parar();
    montarBaralhos();
    renderLinguas();
    switchDeck(Object.keys(DECKS)[0]);
}

function renderLinguas() {
    const linha = document.getElementById('fc-langs');
    if (!linha) return;
    const foco = linha.contains(document.activeElement);
    linha.replaceChildren(...LINGUAS.map(l => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'fc-chip';
        b.dataset.lang = l.id;
        b.setAttribute('aria-pressed', String(l.id === lingua));
        b.textContent = l.bandeira + ' ' + l.nome;
        b.addEventListener('click', () => trocarLingua(l.id));
        return b;
    }));
    if (foco) linha.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    // Os baralhos com IA só existem em inglês.
    const ia = document.querySelector('.fc-ai');
    if (ia) ia.hidden = lingua !== 'en';
}

// ── Web Speech ────────────────────────────────────────────────────────────────
let speechVersion = 0;
function speakWord(word) {
    const version = ++speechVersion;
    const status = document.getElementById('fc-audio-status');
    const failed = () => {
        if (status && version === speechVersion) status.textContent = 'Áudio indisponível. Tente ouvir de novo.';
    };
    // Voz da Capy (ElevenLabs, voz-capy.js); a do navegador fica de reserva lá dentro.
    if (window.CapyVoz) {
        if (status) status.textContent = '';
        CapyVoz.falar(word, { rate: 0.85, lang: getActiveDeck()?.lang || 'en' });
        return;
    }
    try {
        if (!window.speechSynthesis) return failed();
        if (status) status.textContent = '';
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(word);
        utt.lang = { en:'en-US', fr:'fr-FR', es:'es-ES', it:'it-IT', tr:'tr-TR' }[getActiveDeck()?.lang] || 'en-US';
        utt.rate = 0.85;
        utt.pitch = 1.1;
        utt.onerror = failed;
        window.speechSynthesis.speak(utt);
    } catch (_) { failed(); }
}

// ── Active deck state ─────────────────────────────────────────────────────────
let activeDeckId    = Object.keys(DECKS)[0];
let currentCardIndex = 0;

function getActiveDeck() {
    return DECKS[activeDeckId];
}

// ── Switch deck ───────────────────────────────────────────────────────────────
function switchDeck(deckId) {
    activeDeckId     = deckId;
    currentCardIndex = 0;
    updateFlashcard();
    updateDeckPicker();
}

// ── Card display ──────────────────────────────────────────────────────────────
function updateFlashcard() {
    stopReviewEntry();
    const deck = getActiveDeck();
    const card = deck.cards[currentCardIndex];

    if (typeof resetTranslation === 'function') resetTranslation();
    speechVersion++;
    const audioStatus = document.getElementById('fc-audio-status');
    if (audioStatus) audioStatus.textContent = '';
    const imgEl = document.getElementById('card-image');
    const placeholder = document.getElementById('card-emoji-placeholder');
    const fallback = () => {
        imgEl.style.display = 'none';
        placeholder.classList.toggle('material-symbols-outlined', !card.aiEmoji);
        placeholder.classList.toggle('fc-numero', /^\d+$/.test(card.aiEmoji || ''));
        placeholder.textContent = card.aiEmoji || card.icon || 'style';
        placeholder.style.display = '';
    };
    if (imgEl && placeholder) {
        // As nossas fotos aparecem inteiras: no computador o corte escondia o objeto.
        imgEl.classList.toggle('fc-foto-inteira', String(card.image || '').startsWith('assets/'));
        imgEl.onload = imgEl.onerror = null;
        imgEl.removeAttribute('src');
        fallback();
        if (card.image) {
            imgEl.onerror = fallback;
            imgEl.onload = () => {
                imgEl.style.display = '';
                placeholder.style.display = 'none';
            };
            imgEl.src = card.image;
        }
    }

    const icone = document.getElementById('card-icon');
    icone.classList.toggle('material-symbols-outlined', !card.aiEmoji);
    icone.textContent = card.aiEmoji || card.icon || 'style';
    icone.hidden = Boolean(card.image);   // com foto na frente, o emoji só confunde
    const palavra = document.getElementById('card-word');
    palavra.textContent = card.word;
    palavra.lang = deck.lang || 'en';
    const pron = document.getElementById('card-pron');
    pron.textContent = card.pronunciation || '';
    pron.hidden = !card.pronunciation;
    // A frase: tocar nela fala a frase inteira.
    const frase = document.getElementById('card-example');
    if (frase) {
        frase.hidden = !card.example;
        frase.querySelector('span:last-child').textContent = card.example || '';
        frase.lang = deck.lang || 'en';
        frase.setAttribute('aria-label', 'Ouvir a frase: ' + (card.example || ''));
    }

    // Deck label
    const deckLabelEl = document.getElementById('deck-label');
    if (deckLabelEl) deckLabelEl.textContent = deck.emoji + ' ' + deck.label;

    // Progress
    document.getElementById('progress-text').innerText =
        `${currentCardIndex + 1} / ${deck.cards.length} ${deck.cards.length === 1 ? 'cartão' : 'cartões'}`;
    const progressPercent = ((currentCardIndex + 1) / deck.cards.length) * 100;
    document.getElementById('progress-bar-fill').style.width = `${progressPercent}%`;

    // Reset flip
    const container = document.getElementById('card-container');
    if (container) container.classList.remove('flipped');
    updateFavoriteButton();
    pintarTelaCheia();
}

function nextCard() {
    const deck = getActiveDeck();
    if (currentCardIndex < deck.cards.length - 1) {
        currentCardIndex++;
        updateFlashcard();
    } else {
        finishDeck();
    }
}

function prevCard() {
    if (currentCardIndex === 0) return;
    currentCardIndex--;
    updateFlashcard();
}

// ── Tela cheia: só o cartão (pedido do Luis, 23/dez/2026) ─────────────────────
// O mesmo #card-container vai para uma camada por cima da página e volta para o
// lugar ao fechar: voz, frase e tradução continuam iguais. O iPhone não tem tela
// cheia de verdade para uma página, por isso a camada cobre tudo sozinha; onde
// existe a API, as barras do navegador também somem.
let telaCheia = null;
function abrirTelaCheia() {
    if (telaCheia) return;
    const cartao = document.getElementById('card-container');
    const lugar = document.createComment('cartão');
    cartao.before(lugar);
    const camada = document.createElement('div');
    camada.className = 'fc-cheia';
    camada.setAttribute('role', 'dialog');
    camada.setAttribute('aria-modal', 'true');
    camada.setAttribute('aria-label', 'Cartão em tela cheia');
    const botao = (classe, icone, rotulo, acao) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'fc-button ' + classe;
        b.setAttribute('aria-label', rotulo);
        const i = document.createElement('span');
        i.className = 'material-symbols-outlined fc-icon';
        i.setAttribute('aria-hidden', 'true');
        i.textContent = icone;
        b.appendChild(i);
        b.addEventListener('click', acao);
        return b;
    };
    const fechar = botao('fc-cheia-fechar', 'close', 'Sair da tela cheia', fecharTelaCheia);
    const antes = botao('fc-cheia-antes', 'chevron_left', 'Cartão anterior', prevCard);
    const depois = botao('fc-cheia-depois', 'chevron_right', 'Próximo cartão', nextCard);
    const conta = document.createElement('span');
    conta.className = 'fc-cheia-conta';
    conta.setAttribute('aria-live', 'polite');
    camada.append(fechar, cartao, antes, conta, depois);
    document.body.appendChild(camada);
    const fora = [...document.body.children].filter(e => e !== camada && !e.inert && !/^(SCRIPT|STYLE|LINK)$/.test(e.tagName));
    fora.forEach(e => { e.inert = true; });
    document.body.classList.add('fc-sem-rolar');
    telaCheia = { camada, cartao, lugar, fora, antes, conta, volta: document.activeElement };
    pintarTelaCheia();
    fechar.focus({ preventScroll: true });
    const esta = telaCheia;
    try {
        document.documentElement.requestFullscreen?.()?.then(() => {
            if (telaCheia === esta) esta.nativa = true;
            else if (!telaCheia) document.exitFullscreen()?.catch(() => {});   // fechou antes de abrir
        }).catch(() => {});
    } catch (e) { /* sem a API: a camada já cobre */ }

    // Arrastar para o lado troca de cartão; o toque simples continua virando.
    let x0 = null, y0 = 0;
    camada.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
    camada.addEventListener('touchend', e => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
        x0 = null;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        e.preventDefault();      // sem o clique que viraria o cartão
        if (dx < 0) nextCard(); else prevCard();
    });
}

function fecharTelaCheia() {
    if (!telaCheia) return;
    const t = telaCheia;
    telaCheia = null;
    t.lugar.replaceWith(t.cartao);
    t.camada.remove();
    t.fora.forEach(e => { e.inert = false; });
    document.body.classList.remove('fc-sem-rolar');
    if (document.fullscreenElement) { try { document.exitFullscreen()?.catch(() => {}); } catch (e) { /* já saiu */ } }
    document.getElementById('fc-abrir-cheia')?.focus({ preventScroll: true });
}

function pintarTelaCheia() {
    if (!telaCheia) return;
    telaCheia.conta.textContent = `${currentCardIndex + 1} / ${getActiveDeck().cards.length}`;
    telaCheia.antes.disabled = currentCardIndex === 0;
}

document.addEventListener('keydown', e => {
    if (!telaCheia || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') { e.preventDefault(); fecharTelaCheia(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); nextCard(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prevCard(); }
    else if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggleFlip(telaCheia.cartao); }
});
// Sair da tela cheia do navegador (Esc, gesto do celular) fecha a camada junto.
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && telaCheia?.nativa) fecharTelaCheia(); });

function flashcardKey(card) {
    return card.k || `${activeDeckId}:${card.word}`;
}

// Baralho temporário com cartões de outros: fica com a língua de quem veio.
function baralhoTemporario(id, label, emoji, cards, lang) {
    DECKS[id] = { id, label, emoji, badgeId:'explorer', lang: lang || 'en', cards, temporario:true };
    switchDeck(id);
}

function getFlashcardRatings() {
    try { return JSON.parse(localStorage.getItem('capyFlashcardRatings') || '{}'); }
    catch (e) { return {}; }
}

function getFavoriteCards() {
    try { return JSON.parse(localStorage.getItem('capyFlashcardFavorites') || '{}'); }
    catch (e) { return {}; }
}

function toggleFavoriteCard() {
    const card = getActiveDeck().cards[currentCardIndex];
    const favorites = getFavoriteCards();
    const key = flashcardKey(card);
    if (favorites[key]) delete favorites[key]; else favorites[key] = { deckId:key.split(':')[0], word:card.word };
    localStorage.setItem('capyFlashcardFavorites', JSON.stringify(favorites));
    updateFavoriteButton();
    updateMasterySummary();
}

function updateFavoriteButton() {
    const btn = document.getElementById('favorite-card-btn');
    if (!btn) return;
    const card = getActiveDeck().cards[currentCardIndex];
    const active = !!getFavoriteCards()[flashcardKey(card)];
    btn.textContent = active ? '★ Favoritado' : '☆ Favoritar';
    btn.setAttribute('aria-pressed', String(active));
}

function shuffleActiveDeck() {
    const deck = getActiveDeck();
    deck.cards = [...deck.cards].sort(() => Math.random() - .5);
    currentCardIndex = 0;
    updateFlashcard();
}

function startQuickSession() {
    const source = getActiveDeck();
    const cards = [...source.cards].sort(() => Math.random() - .5).slice(0, 5);
    const id = 'quick';
    baralhoTemporario(id, 'Sessão rápida', '⚡', cards, source.lang);
}

function reviewFavoriteCards() {
    const favorites = getFavoriteCards();
    const cards = [];
    Object.values(DECKS).filter(deck => !deck.temporario).forEach(deck => deck.cards.forEach(card => {
        if (favorites[card.k]) cards.push(card);
    }));
    if (!cards.length) return;
    baralhoTemporario('favorites', 'Favoritos', '⭐', cards, lingua);
}

function rateCard(status) {
    const card = getActiveDeck().cards[currentCardIndex];
    const ratings = getFlashcardRatings();
    ratings[flashcardKey(card)] = status;
    localStorage.setItem('capyFlashcardRatings', JSON.stringify(ratings));
    updateMasterySummary();
    nextCard();
}

// A temporary, inert surface grows from the tapped button. The real card
// never moves or loses its hit area, and changing cards cancels the effect.
let stopReviewEntry = () => {};
function enterReviewCard(from) {
    const target = document.getElementById('card-container');
    const flip = document.getElementById('fc-flip-button');
    if (!target || !flip) return;
    const bounds = target.getBoundingClientRect();
    if (bounds.top < 75 || flip.getBoundingClientRect().bottom > innerHeight - 75) {
        target.scrollIntoView({ block:'center', behavior:'instant' });
    }
    flip.focus({ preventScroll:true });
    if (!from?.width || !from.height || !target.animate ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = target.getBoundingClientRect();
    if (!to.width || !to.height) return;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const surface = document.createElement('span');
    surface.className = 'fc-review-entry';
    surface.setAttribute('aria-hidden', 'true');
    target.appendChild(surface);
    const motion = surface.animate([
        { transform:`translate(${dx}px, ${dy}px) scale(${from.width/to.width}, ${from.height/to.height})`, opacity:1 },
        { transform:'translate(0, 0) scale(1, 1)', opacity:0.88, offset:0.75 },
        { transform:'translate(0, 0) scale(1, 1)', opacity:0 }
    ], { duration:340, easing:'cubic-bezier(.22,.78,.32,1)' });
    const reveal = target.querySelector('.card-flip-inner').animate(
        [{ opacity:0 }, { opacity:0, offset:0.36 }, { opacity:1 }],
        { duration:340, easing:'ease-out' }
    );
    const cleanup = () => {
        if (stopReviewEntry !== cleanup) return;
        stopReviewEntry = () => {};
        motion.cancel();
        reveal.cancel();
        surface.remove();
        target.removeEventListener('pointerdown', cleanup);
        flip.removeEventListener('click', cleanup);
    };
    stopReviewEntry = cleanup;
    target.addEventListener('pointerdown', cleanup);
    flip.addEventListener('click', cleanup);
    motion.onfinish = motion.oncancel = cleanup;
}

function reviewLearningCards(source) {
    const ratings = getFlashcardRatings();
    const cards = getActiveDeck().cards.filter(card => ratings[flashcardKey(card)] === 'learning');
    if (!cards.length) return;
    const from = source?.getBoundingClientRect();
    const reviewId = 'review';
    baralhoTemporario(reviewId, 'Revisão de difíceis', '🧠', cards, getActiveDeck().lang);
    if (from) enterReviewCard(from);
}

function updateMasterySummary() {
    const el = document.getElementById('mastery-summary');
    if (!el) return;
    const ratings = getFlashcardRatings();
    const deck = getActiveDeck();
    const known = deck.cards.filter(card => ratings[flashcardKey(card)] === 'known').length;
    const learning = deck.cards.filter(card => ratings[flashcardKey(card)] === 'learning').length;
    // Só os favoritos que existem na língua de agora: são os que o botão abre.
    const favoritos = getFavoriteCards();
    const favoriteCount = new Set(Object.values(DECKS).filter(d => !d.temporario).flatMap(d => d.cards.map(c => c.k)).filter(k => favoritos[k])).size;
    el.innerHTML = `<span><strong>${known}</strong>Já sei</span><span><strong>${learning}</strong>Revisando</span><span><strong>${favoriteCount}</strong>Favoritos</span>`;
    const hint = document.getElementById('fc-review-hint');
    if (hint) hint.hidden = learning > 0 || favoriteCount > 0;
    const reviewBtn = document.getElementById('review-learning-btn');
    if (reviewBtn) reviewBtn.disabled = learning === 0;
    const reviewNow = document.getElementById('fc-review-now');
    if (reviewNow) {
        reviewNow.hidden = learning === 0 || Boolean(deck.temporario);
        document.getElementById('fc-review-now-label').textContent = learning === 1
            ? 'Revisar 1 cartão difícil'
            : `Revisar ${learning} cartões difíceis`;
    }
    const favoriteBtn = document.getElementById('review-favorites-btn');
    if (favoriteBtn) favoriteBtn.disabled = favoriteCount === 0;
}

function finishDeck() {
    fecharTelaCheia();
    const deck = getActiveDeck();
    if (window.Store) {
        Store.addXP(50);
        Store.activateStreak();
        Store.unlockBadge(deck.badgeId || 'explorer');
        Store.completeActivity('flashcards');
    }
    // Per-day flag read by the "Flashcards do Dia" node on the daily trail
    // (learn.html) to show its done state — same convention as newsline,
    // historyline and music_lab.
    try {
        const today = capyHojeBR();
        localStorage.setItem('capyFlashXpDone_' + today, '1');
    } catch (e) { /* storage unavailable — the deck still counts, just no badge on the trail */ }
    showDeckComplete();
}

function showDeckComplete() {
    const deck = getActiveDeck();
    const dialog = document.createElement('dialog');
    dialog.id = 'deck-complete-overlay';
    dialog.className = 'fc-done';
    dialog.setAttribute('aria-labelledby', 'fc-done-title');
    dialog.innerHTML = `
        <div id="deck-complete-card">
            <span class="material-symbols-outlined fc-award" aria-hidden="true">workspace_premium</span>
            <h2 id="fc-done-title">Sessão concluída!</h2>
            <p class="fc-xp">+50 XP</p>
            <p class="fc-finished-deck"></p>
            <div class="fc-finish-actions">
                <button type="button" class="fc-button fc-button-primary" id="fc-again" autofocus>
                    <span class="material-symbols-outlined fc-icon" aria-hidden="true">replay</span>Estudar de novo
                </button>
                <button type="button" class="fc-button" id="fc-quiz">
                    <span class="material-symbols-outlined fc-icon" aria-hidden="true">auto_awesome</span>Quiz com IA
                </button>
                <a class="fc-button fc-next" href="6_Home_Forest_Expedition.html">Voltar ao início</a>
            </div>
        </div>`;
    dialog.querySelector('.fc-finished-deck').textContent =
        `${deck.label} · ${deck.cards.length} ${deck.cards.length === 1 ? 'cartão' : 'cartões'}`;
    dialog.querySelector('#fc-again').onclick = () => dialog.close();
    // O quiz com IA só pergunta em inglês.
    dialog.querySelector('#fc-quiz').hidden = (deck.lang || 'en') !== 'en';
    dialog.querySelector('#fc-quiz').onclick = launchAIQuiz;
    dialog.addEventListener('close', () => {
        dialog.remove();
        currentCardIndex = 0;
        updateFlashcard();
        document.getElementById('fc-flip-button')?.focus();
    }, { once:true });
    document.body.appendChild(dialog);
    dialog.showModal();
}

// ── Launch AI Quiz ────────────────────────────────────────────────────────────
function launchAIQuiz() {
    const deck  = getActiveDeck();
    const words = deck.cards.map(c => c.word).join(',');
    const url   = `ai_quiz.html?deck=${deck.id}&label=${encodeURIComponent(deck.label)}&words=${encodeURIComponent(words)}`;
    window.location.href = url;
}

// ── Deck picker renderer ──────────────────────────────────────────────────────
function updatePaging() {
    const picker = document.getElementById('deck-picker');
    const back = document.getElementById('fc-back');
    const next = document.getElementById('fc-next');
    if (!picker || !back || !next) return;
    back.disabled = picker.scrollLeft <= 1;
    next.disabled = picker.scrollLeft + picker.clientWidth >= picker.scrollWidth - 1;
}

function updateDeckPicker() {
    const picker = document.getElementById('deck-picker');
    if (!picker) return;
    const restoreFocus = picker.contains(document.activeElement);
    picker.replaceChildren();
    Object.values(DECKS).forEach(deck => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'fc-chip';
        chip.setAttribute('aria-pressed', String(deck.id === activeDeckId));
        chip.textContent = deck.emoji + ' ' + deck.label;
        chip.onclick = () => switchDeck(deck.id);
        picker.appendChild(chip);
    });
    const active = picker.querySelector('[aria-pressed="true"]');
    if (active) {
        if (restoreFocus) active.focus({ preventScroll:true });
        const box = active.getBoundingClientRect();
        const bounds = picker.getBoundingClientRect();
        if (box.left < bounds.left || box.right > bounds.right) {
            picker.scrollLeft += box.left - bounds.left - 4;
        }
    }
    updatePaging();
    updateMasterySummary();
    syncAITopics();
}

// ── AI Topic Discovery ────────────────────────────────────────────────────────
const AI_TOPICS = [
    { id: 'transport', label: 'Transport', emoji: '🚗' },
    { id: 'space',     label: 'Space',     emoji: '🚀' },
    { id: 'clothes',   label: 'Clothes',   emoji: '👕' },
    { id: 'kitchen',   label: 'Kitchen',   emoji: '🍳' },
    { id: 'garden',    label: 'Garden',    emoji: '🌻' },
    { id: 'ocean',     label: 'Ocean',     emoji: '🌊' },
    { id: 'music',     label: 'Music',     emoji: '🎵' },
    { id: 'technology',label: 'Technology',emoji: '💻' },
    { id: 'travel',    label: 'Travel',    emoji: '✈️' },
    { id: 'health',    label: 'Health',    emoji: '🩺' },
    { id: 'shopping',  label: 'Shopping',  emoji: '🛒' },
    { id: 'birthday',  label: 'Birthday',  emoji: '🎂' },
    { id: 'camping',   label: 'Camping',   emoji: '⛺' },
    { id: 'farm',      label: 'Farm',      emoji: '🚜' },
    { id: 'restaurant',label: 'Restaurant',emoji: '🍽️' },
    { id: 'toys',      label: 'Toys',      emoji: '🧸' },
    { id: 'insects',   label: 'Insects',   emoji: '🐞' },
];

const topicNames = {
    transport:'Transporte', space:'Espaço', clothes:'Roupas', kitchen:'Cozinha', garden:'Jardim', ocean:'Oceano', music:'Música',
    technology:'Tecnologia', travel:'Viagem', health:'Saúde', shopping:'Compras', birthday:'Aniversário',
    camping:'Acampamento', farm:'Fazenda', restaurant:'Restaurante', toys:'Brinquedos', insects:'Insetos'
};
let aiDeckLoading = false;
function syncAITopics() {
    const container = document.getElementById('ai-topics-row');
    if (!container) return;
    container.querySelectorAll('[data-topic]').forEach(chip => {
        chip.disabled = aiDeckLoading;
        chip.setAttribute('aria-pressed', String('ai_' + chip.dataset.topic === activeDeckId));
    });
    const status = document.getElementById('ai-deck-status');
    if (status?.dataset.state === 'ready' && status.dataset.deck !== activeDeckId) {
        status.textContent = '';
        status.dataset.state = '';
        document.getElementById('fc-ai-start').hidden = true;
    }
}
function renderAITopics() {
    const container = document.getElementById('ai-topics-row');
    if (!container) return;
    container.innerHTML = `
        <div class="fc-topic-grid" role="group" aria-label="Temas dos baralhos com IA">
            ${AI_TOPICS.map(t => `
                <button type="button" id="ai-chip-${t.id}" class="fc-chip" data-topic="${t.id}">
                    <span aria-hidden="true">${t.emoji}</span>${topicNames[t.id]}
                </button>`).join('')}
        </div>
        <div id="ai-deck-status" role="status"></div>
        <button type="button" class="fc-button" id="fc-ai-retry" hidden>Tentar novamente</button>
        <button type="button" class="fc-button fc-button-primary" id="fc-ai-start" hidden>Ir para o baralho</button>`;
    container.querySelectorAll('[data-topic]').forEach(chip => {
        chip.onclick = () => loadAIDeck(chip.dataset.topic);
    });
    document.getElementById('fc-ai-start').onclick = () => {
        document.querySelector('.fc-study').scrollIntoView({ block:'center' });
        document.getElementById('fc-flip-button').focus({ preventScroll:true });
    };
    syncAITopics();
}
function validAICards(cards) {
    return Array.isArray(cards) && cards.length > 0 &&
        cards.every(c => typeof c?.word === 'string' && c.word.trim());
}
async function loadAIDeck(topicId) {
    if (aiDeckLoading) return;
    const topic = AI_TOPICS.find(t => t.id === topicId);
    if (!topic) return;
    const name = topicNames[topic.id];
    const cacheKey = `capyAIDeck_${topicId}_${capyHojeBR()}`;
    const status = document.getElementById('ai-deck-status');
    const retry = document.getElementById('fc-ai-retry');
    const start = document.getElementById('fc-ai-start');
    function setState(state, message) {
        status.dataset.state = state;
        status.dataset.deck = 'ai_' + topicId;
        status.textContent = message;
        retry.hidden = state !== 'error' && state !== 'empty';
        start.hidden = state !== 'ready';
        retry.onclick = () => loadAIDeck(topicId);
        if (state === 'loading') status.scrollIntoView({ block:'nearest' });
    }
    aiDeckLoading = true;
    syncAITopics();
    setState('loading', `Preparando o baralho: ${name}…`);
    try {
        let cards;
        try { cards = JSON.parse(localStorage.getItem(cacheKey) || 'null'); }
        catch (_) { /* invalid cache: fetch a fresh deck below */ }
        if (!validAICards(cards)) {
            const res = await fetch('/api/flashcard-deck', {
                method:'POST', headers:{ 'Content-Type':'application/json' },
                body:JSON.stringify({ topic:topic.label })
            });
            if (!res.ok) throw new Error('deck');
            const json = await res.json();
            if (json?.error) throw new Error('deck');
            const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
            cards = JSON.parse(raw.replace(/```json|```/gi, '').trim());
            if (!validAICards(cards)) {
                setState('empty', `Nenhum cartão disponível para ${name}. Escolha outro tema ou tente novamente.`);
                return;
            }
            try { localStorage.setItem(cacheKey, JSON.stringify(cards)); }
            catch (_) { /* keep this session usable without storage */ }
        }
        applyAIDeck(topic, cards);
        setState('ready', `${name} · ${cards.length} ${cards.length === 1 ? 'cartão pronto' : 'cartões prontos'}`);
    } catch (_) {
        setState('error', `Não foi possível carregar o baralho: ${name}.`);
    } finally {
        aiDeckLoading = false;
        syncAITopics();
    }
}

function applyAIDeck(topic, cards) {
    // Build deck object in the same shape as DECKS entries
    const deckId = `ai_${topic.id}`;
    DECKS[deckId] = {
        id:      deckId,
        label:   `${topicNames[topic.id]} (IA)`,
        emoji:   topic.emoji,
        badgeId: 'explorer',
        lang:    'en',
        cards:   cards.map(c => ({
            word:          c.word,
            pronunciation: c.pronunciation || '',
            icon:          'auto_awesome',
            image:         '',
            example:       c.example || '',
            aiEmoji:       c.emoji || topic.emoji,
        }))
    };
    marcarChaves(DECKS[deckId]);
    switchDeck(deckId);
}

// ── Boot ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    renderLinguas();
    document.getElementById('fc-abrir-cheia')?.addEventListener('click', abrirTelaCheia);
    updateDeckPicker();
    updateFlashcard();
    renderAITopics();
    const picker = document.getElementById('deck-picker');
    if (!picker) return;
    const page = dir => picker.scrollBy({ left:dir * picker.clientWidth * .8 });
    document.getElementById('fc-back')?.addEventListener('click', () => page(-1));
    document.getElementById('fc-next')?.addEventListener('click', () => page(1));
    picker.addEventListener('scroll', updatePaging, { passive:true });
    window.addEventListener('resize', updatePaging);
    document.fonts?.ready.then(updatePaging);
});
