# Bugs aprendidos — Capy Yara English

## 2026-12-26 — Aperta a Letra!: teclado abrindo e fechando, letra que não respondia, voz atrasada

**Sintoma (Luis, no iPhone):** contra a Yara o teclado fechava a cada jogada e cobria as letras; às vezes a letra não
respondia; o "Jogar" ficava por cima das opções; a voz e os bipes falhavam.

**Causa raiz:**
- O campo de texto sumia (`hidden`) na vez da Yara. No iPhone isso fecha o teclado, e `focus()` fora de um toque não o reabre.
- Todas as letras eram refeitas (`replaceChildren`) a cada vez: se o relógio ou a Yara mudasse a vez entre encostar e
  soltar o dedo, o botão tocado já não existia e o clique se perdia. E letra desligada (`disabled`) não dizia nada.
- "Jogar" era `position: sticky` sobre a lista.
- O contexto dos bipes nascia fora de um toque (dentro do relógio), e o iPhone o deixa suspenso. A voz só era pedida ao
  servidor na hora de falar (1 a 2 s), com o tempo do aluno já correndo.
- Dois toques rápidos em "Travei" tiravam também o próximo jogador, e um toque no instante em que o tempo acabava valia para ele.

**Correção:** partida em tela cheia, sem rolar e sem teclado; os botões das letras duram a rodada inteira e respondem no
`pointerdown`, sempre; o áudio acorda a cada toque; a voz é buscada antes, e o tempo começa quando a Yara termina.

**Como pegar isso de novo:** `tests/letter-rush.spec.js`. O primeiro teste passou com tudo isso quebrado porque só usava
`click()` devagar, num Chromium sem teclado. **Jogo de toque se testa com o dedo:** encostar e soltar com a tela mudando
no meio, toque duplo, tela pequena, e cada botão sem nada por cima (`elementFromPoint`).

---

## 2026-12-24 — Alunos particulares: uma falha do banco podia apagar a lista inteira (achado antes de acontecer)

**Causa raiz:** `sb()` devolve `null` quando a leitura falha, e `lerParticulares` transformava isso em `{}`. O
`POST /api/admin/particular` lia, somava um aluno e regravava a lista toda: com a leitura falhando, sobrava só ele.

**Correção:** quem vai regravar lê com `lerParticulares({ paraGravar: true })`, que responde 503 em vez de `{}`.

**Como pegar isso de novo:** `tests/admin-calendario.test.js` ("com o banco fora do ar nada é regravado"). Leitura que
vira gravação da linha inteira nunca pode tratar falha como "vazio".

---

## 2026-12-23 — Lembrete diário: o Resend recusava alguns e-mails com 429

**Sintoma:** `[send-reminders] Resend 429 Too many requests` nos erros da Vercel, 7 vezes de 14 a 22/dez. Cada um era
um aluno sem o lembrete do dia.

**Causa raiz:** o cron manda um e-mail atrás do outro, sem intervalo. Com o Resend respondendo rápido, passava de 10 por
segundo, e a recusa não era repetida.

**Correção:** `enviarEmSerie` (`api/index.js`): 150 ms entre os envios; no 429 de ritmo espera o `Retry-After` e tenta de
novo, até 3 vezes; cota estourada (`daily_quota_exceeded`, também 429) para os envios. Todo envio em laço usa essa função.

**Como pegar isso de novo:** `tests/lembrete-streak.test.js` e `get_runtime_errors` na Vercel.

---

## 2026-12-23 — Flashcards: foto que não era da palavra, e "Já sei" na revisão não valia

**Sintoma:** "Angry" mostrava um abajur, "Ear" uma van, "Foot" um livro; 12 das 61 fotos davam 404 (caíam no
ícone). Uma palavra marcada como difícil nunca saía da lista: "Já sei" na revisão não fazia nada no baralho.
Traduzir um cartão gastava um uso de IA do aluno.

**Causa raiz:** os endereços do Unsplash foram escritos sem ninguém olhar a foto. A chave da nota era montada com o
baralho **aberto** (`review_food:Bread`), não com o de origem do cartão. O cartão não tinha tradução.

**Correção:** cada cartão carrega a chave dele (`card.k`), a tradução e uma frase; foto só onde mostra a palavra, senão
emoji. Os 5 temas em 5 línguas moram em `flashcards-temas.js`.

**Como pegar isso de novo:** `tests/flashcards-temas.test.js` (cartão completo, frase com a palavra, foto que existe) e
`node --test tests/flashcards-layout.e2e.js`. Foto nova de fora: abra e olhe antes de colar o endereço.

---

## 2026-12-22 — Trilha: aspas, barra invertida ou "<" no conteúdo travavam botões de quase todos os exercícios

**Sintoma:** com uma aspa reta no texto da lição, botões paravam de responder, com `pageerror: Invalid or
unexpected token` no console: o "✓ Verificar" do Build (as frases da lição 109 têm aspas retas), os 🔊 do Vocab,
das Expressions, dos Patterns, do Speak e do Scramble, o 🎤 do Speak, as letras do Scramble, as opções da Revisão
e o atalho de palavra do chat do Dia 4. Na Revisão, uma palavra com `<b>` (vinda de outro aparelho ou da extensão)
virava HTML.

**Causa raiz:** os `render*()` de `lessons.html` montavam o texto dentro do atributo:
`onclick="buildCheck('${sent.replace(/'/g,"\\'")}',${i})"`, `speakWord('${safeEn}',…)`, `answerReview(this,'${o}',…)`,
`scramblePressLetter(${i},'${l}')`, `toggleMic('${safePhrase}')`. Escapar só o apóstrofo não basta: a aspa dupla
fecha o `onclick="…"`, a barra invertida quebra a string do JS. A Revisão ainda punha `${item.en}` e as opções
no `innerHTML` sem escape.

**Correção:** nenhum handler inline recebe texto. Os botões levam só `data-i`/`data-ouvir`/`data-verificar`/
`data-concluir`, e um `addEventListener` logo depois do `innerHTML` chama a função com o valor da variável (mesmo
padrão do Speed/Typing de 21/dez, idêntico ao da `claude/trilha-81-108-conteudo`). Onde o valor já estava num
`data-*` escapado, o handler lê dele (`exprSelectLeft(this,this.dataset.val)`, `scramblePressLetter(i,this.dataset.letter)`).
Revisão e chips do chat passaram a mostrar o texto com `exEsc`. O "🐢 Devagar" do Vocab e do Speak virou
`falarDevagar(texto, lang)`.

**Como pegar isso de novo (5 s):** `node --test tests/onclick-sem-texto.test.js` (está no `test:security`): reprova
qualquer `on…="…"` de `lessons.html`/`quadro.html` com `${…}` entre aspas ou que não seja um número (índice). O teste
de navegador: `tests/aspas-trilha.spec.js` (os 4 dias, Vocab/Expressions/Patterns e a Revisão com `"`, `'`, `\` e `<b>`).

**Por que aconteceu:** o primeiro botão foi feito com `'${texto}'` e os outros copiaram. Texto em `onclick` precisa
de escape para HTML e para JS ao mesmo tempo; o jeito simples é não pôr texto ali (regra do CLAUDE.md).

---

## 2026-12-21 — Reading Room, Story Time, jogos novos e Holidays voltaram para a voz do navegador

**Sintoma:** o `tests/voz-capy.test.js` vermelho desde 16/dez, e ninguém viu. Na prática: a Reading Room e
a Story Time ilustradas tocavam o áudio por um `new Audio()` criado **depois** do `fetch('/api/tts')` (mudo
no iPhone, que só toca o elemento liberado no toque); 8 jogos de 16/dez (Hot Potato, Impostor, Mímica, Quem sou
eu, Sem dizer, Stop, Jogo da velha, Trivia Show) falavam pelo `CapyTTS` antigo (outro endereço no CDN:
`&lang=en`, crédito da ElevenLabs gasto de novo para a mesma frase, e o cache `capy-tts-v1` com a voz de antes
de 12/dez); o Capy Noel Gift Rush e as 3 aulas do Holidays só tinham a voz robótica do navegador, e o Holidays
nem carregava o `vocab-focus.js` (sem tela cheia e sem "Ouvir todas as palavras").

**Causa raiz:** páginas reescritas ou criadas fora do caminho de 14/dez (`voz-capy.js` / `CapyVoz.falar`)
copiaram o player de áudio de outra página, e o CI não roda `node --test tests/*.test.js` inteiro, então o
teste que denunciava isso ficou vermelho por dias.

**Correção:** `speakNeural`/`speakNeuralClip` da Reading Room e da Story Time chamam `CapyVoz.falar` (e
`stopSpeech` chama `CapyVoz.parar`); os 9 jogos e o `holidays-lesson.js` falam primeiro pela `CapyVoz`; o
Holidays carrega `voz-capy.js` e `vocab-focus.js`. O `voz-capy.js` ganhou o alemão (`de-DE`, que a Reading
Room e a Story Time oferecem e o `/api/tts` já falava): `vc2` → `vc3`, `hol1` → `hol2`.

**Como pegar isso de novo (5 s):**
`node --test tests/voz-capy.test.js` e
`grep -ln "new Audio(" reading_room.html story_time.html *_game.html` (página de estudo não cria `Audio` depois de um `await`).

**Por que aconteceu:** página nova que fala em inglês tem que usar `CapyVoz.falar` (ou o `tts-en.js` nas aulas),
nunca um player próprio. E rode a suíte `node --test tests/*.test.js` inteira antes do PR, não só o `test:security`.

---

## 2026-12-21 — Trilha, Speed (Dia 2): uma aspa no vocabulário travava os 4 botões

**Sintoma:** na lição 96, quando a carta do Speed era "Knock-knock joke", nenhum dos 4 botões respondia: o
relógio zerava e a palavra contava como perdida, mesmo para quem tocou na certa. No console, `pageerror:
Invalid or unexpected token`. No Typing da 98, o "Ouvir" do enunciado `Vou (forma informal de "going to")` não
falava nada.

**Causa raiz:** `renderSpeed()` e `renderTyping()` (`lessons.html`) punham o texto da lição dentro do atributo:
`onclick="answerSpeed(this,true,'${safeEn}','${safePt}')"` e `onclick="speakWord('${safePrompt}',…)"`, escapando
só o apóstrofo. A tradução `Piada de "toc-toc"` tem aspas duplas, que fecham o `onclick="…"` no meio; uma barra
invertida também quebraria a string do JS.

**Correção:** os dois jogos montam os botões sem texto no `onclick` (`data-correct`, `data-ouvir`) e ligam um
`addEventListener` logo depois do `innerHTML`, com `card.en`/`card.pt`/`prompt` vindos da variável, não do HTML.
O enunciado do Typing passou a sair com `exEsc`. No conteúdo, as lições 81–108 usam aspas curvas (“ ”), e
`tests/trilha-conteudo-81-108.test.js` falha se voltar uma aspa reta como citação.

**Como pegar isso de novo (5 s):** `grep -n "onclick=\"[^\"]*'\${" lessons.html` lista todo `onclick` que ainda recebe
texto por `${…}` entre aspas simples (Revisão, Vocab, Build, Speak, Expressions, Patterns e Scramble ainda fazem
isso; o `buildCheck` do Build quebra com as frases da lição 109, que têm aspas retas). O teste de verdade: `tests/aspas-licao.spec.js` (Speed da 96 e Typing da 98 com um item que tem `"`,
`'` e `\`).

**Por que aconteceu:** escapar à mão um tipo de aspa dá a impressão de resolver; o atributo HTML usa a outra.
Texto em `onclick` precisa de escape para HTML **e** para JS ao mesmo tempo, e o jeito simples é não pôr texto ali
(regra de segurança do CLAUDE.md: listeners com índice ou `data-*`).

---

## 2026-12-21 — Typing PT → EN: "Perdoar" → "forgive" dava errado (lição 71, Dia 2)

**Sintoma:** no Typing (Dia 2 das lições 53, 56, 59... e a aba Typing de todas), o cartão "Perdoar"
pedia `To forgive`. Quem digitava só `forgive` via o cartão tremer e "💡 Quase". Na lição 71, 14 dos
30 itens são "To …"; num sorteio de 15, uns 7 cobravam o "to" sem avisar. Item longo passava
(`To meet halfway`), o que escondia o defeito.
**Causa raiz:** `checkTyping()` comparava o digitado com o `card.en` inteiro (`"to forgive"`). A distância
de `forgive` é 3, e a tolerância para 10 letras é 2.
**Correção:** no PT → EN do inglês, quando a resposta começa com `to `, o "to" sai dos dois lados antes do
Levenshtein: `forgive`, `to forgive` e `To Forgive` valem. O erro continua mostrando a resposta inteira
("💡 Quase — a resposta é To forgive"). EN → PT e francês não mudaram.
**Como pegar (5 s):** `grep -n "vale com e sem o \"to\"" lessons.html` (tem que achar o ramo no `checkTyping`)
e `tests/typing-to.spec.js` (lição 71, Dia 2).

---

## 2026-12-21 — Trilha: o dia recomeçava do passo 1, o outro aparelho não sabia de nada e dias feitos sumiam

**Sintomas (Luis):**
- (a) fechar a lição no meio de um dia e voltar recomeçava o dia do passo 1;
- (b) o celular não sabia o que foi feito no computador (mesma conta);
- (c) dias já feitos voltavam a aparecer como não feitos.

**Causa raiz:**
- **(a) e (b):** o passo dentro do dia só existia no `localStorage` (`capyGuidedStep_<lição>_<idioma>_m<dia>`), e
  só era gravado no toque em "Continue".
  - Quem terminava a atividade e fechava a lição voltava ao passo 1.
  - Outro aparelho, ou o app instalado no iPhone (que tem armazenamento próprio), nunca via o passo.
  - O "Continuar" da trilha (`capyLastMini_<idioma>`) também era só do aparelho.
- **(c):** a tela de login com e-mail copiava o estado do servidor por cima do `capyYaraState`.
  - Os dias feitos naquele aparelho que ainda não tinham subido sumiam. Isso acontece, por exemplo, com a sessão
    caída: o `capySession` é apagado no 401, e o `save()` deixa de postar.
  - O cadastro trocava o estado por `{playerName}` e apagava o que o visitante tinha feito.
- **Contas misturadas:** o `capyYaraState` era um só por aparelho.
  - A Bia, entrando pelo Google no computador da Ana, herdava os dias, os passos e o "Continuar" da Ana.
  - O merge ainda postava tudo na conta da Bia.

**Correção:**
- `passoTrilha {"5_2": {p, em}}` no estado.
  - Fica o mais recente de cada dia, no `_mesclar` e no `progressoQueSoSobe` (`juntarPassosDaTrilha`). O dia feito
    sai, e ficam no máximo 60.
  - O passo é gravado ao terminar a atividade.
  - O `lessons.html` espera o merge antes de escolher o passo. O `learn.html` e o `learn_fr.html` leem o passo e o
    último dia aberto da conta.
- O aparelho guarda o dono do estado (`capyYaraStateDono`).
  - Outra conta troca o estado (`_donoGarantir`), e a do dono vai para `capyYaraState_<id>`.
  - O `save()` não posta o estado de outro dono.
  - Os `capyLastMini` sem conta são apagados na troca.
- A tela de login não toca mais no estado. O cadastro só manda o nome.

**Como pegar (5 s):** `node --test tests/trilha-memoria.test.js`. O caminho no navegador (dois aparelhos, sessão
caída, visitante → cadastro, duas contas) está no `tests/trilha-memoria.spec.js`.
`grep -rn "setItem('capyYaraState'" --include=*.js --include=*.html . | grep -vE "node_modules|store.js|tests/"`
tem que sair vazio.

**Por que aconteceu:**
- O progresso da trilha nasceu no aparelho, e só os dias foram para a conta.
- "Entrar" foi escrito como "trocar o estado do aparelho pelo do servidor", o que só é seguro com um aparelho, uma
  conta e sem nada pendente.

---

## 2026-12-21 — Cursos: aula feita sem ✓ no hub, ou só num aparelho (depois do #186)

**Sintoma:** o Luis terminava uma aula de curso e o `classes_<curso>.html` não marcava, ou marcava no celular e
não no tablet. Medido com Playwright (iPhone 13), aula por aula, entregando o Homework como o aluno:
Business 0/15, Travel 0/15, Advanced 1/10, Intermediate 13/28 e Starter 0/44 marcavam. Agro, GPS, Medical,
Interview, Diplomacy e Français marcavam (eles gravam a lista no Homework).

**Causa raiz (cinco):**
1. O #186 só via a aula feita pela lista do curso ou por TODAS as seções contadas (`sectionsDone >= TOTAL_SECTIONS`).
   Nos moldes de contador (Business, Travel, Advanced, Intermediate antigo) a entrega do Homework não fecha as
   outras seções: quem entregava sem tocar em cada "Mark as done" nunca via o ✓.
2. O Starter (`aula_XX.html`, sem prefixo) não era curso para o Store, e o `classes.html` contava os números de
   `completedLessons`, que são as lições da TRILHA. A aula 43/44 chamava `Store.get()`/`Store._save()`, que não
   existem: o erro parava o `submitHomework44` antes de desabilitar o botão.
3. O hub contava uma vez, ao abrir. O que vinha do servidor depois só aparecia com o `location.reload()` do #186,
   uma vez por aba (na 2ª aula, nada), e o "voltar" do Safari (cache da página) mostrava o hub antigo.
4. As listas do aparelho (`capyAgroCompleted`...) não têm dono: a Ana fazia a aula, o Bruno entrava no mesmo
   celular e via a aula feita, e o `_cursosSincronizar` a subia para a conta dele.
5. O POST da aula feita era um `fetch` comum: fechar o app logo depois da entrega o cancelava, e o outro aparelho
   só via quando este voltasse a abrir o site.

**Correção:** o `components.js` avisa `capyLicaoEntregue` quando a entrega do Homework vale (o botão
`submit…()` ficou desabilitado, a mesma regra do envio ao professor), e o `store.js` marca a aula. O lesson-engine
(`_sectionsDone/_totalSections`) também conta. `starter` entrou no `CAPY_CURSOS` ("starter:43" = `aula_43.html`).
Os hubs contam por `Store.cursoAulasFeitas()` e se redesenham por `Store.cursoHubAoMudar()` (`stateChanged`,
`storage`, `pageshow`). `capyCursosDono` + `state.cursosDono`: outra conta → as listas vão para
`capyCursosDe_<id>` e as do estado saem; visitante → conta leva as dele. A aula feita posta com `keepalive`.
`resetProgress` apaga as listas.

**Como pegar isso de novo:** `node --test tests/cursos-memoria.test.js` (duas contas, login por Google, visitante,
aparelho atrasado, hub que redesenha, Starter, keepalive) e `npx playwright test tests/cursos-memoria.spec.js`
(uma aula de cada família: entrega o Homework, hub neste celular e no outro).

**Por que aconteceu:** cada molde de aula diz "acabei" de um jeito, e o #186 tentou adivinhar pelas variáveis de
cada um. O único sinal comum a todos é a entrega do Homework. E chave solta no `localStorage` é do aparelho, não
de quem está logado.

---

## 2026-12-19 — `POST /api/track` respondendo 400 (3 seguidos ao abrir a home)

**Sintoma (produção, 18–19/dez):** muitos `POST /api/track 400` no log da Vercel, de alunos de verdade,
vários em sequência no carregamento da página. Nada aparecia para o aluno (o `capyTrack` é fogo e esquece),
mas as contagens desses eventos nunca chegavam ao `__analytics_<dia>`.

**Causa raiz:** o servidor só aceita eventos do `TRACK_EVENTS` (`api/index.js`) e responde
`400 invalid_event` para o resto. Sete eventos foram criados nas páginas sem entrar na lista:
- `feed_card_view` e `feed_card_action` (`assets/js/pages/home-feed.js`, home em feed de 09/dez). O
  `feed_card_view` dispara uma vez por cartão que aparece na tela: os "3 seguidos" ao abrir a home;
- `notebook_word_saved` (`components.js`) e `notebook_review_done` (`smart-notebook.js`), 01/dez;
- `preparacao_iniciada` e `preparacao_concluida` (`preparacao-pagina.js`), 09/nov;
- `apresentacao_whatsapp` (`assets/js/pages/apresentacao.js`), 08/dez.

Nenhum teste comparava o que o navegador manda com o que o servidor aceita. De quebra, `{"event":{"toString":1}}`
derrubava a rota com 500 (`String()` de um objeto sem `toString`).

**Correção:** os 7 entraram no `TRACK_EVENTS`. O recorte por evento (`byLesson`) agora sai de
`recorteDoEvento(meta)`: `lessonId` ou, nos eventos sem lição, `card` (cartão do feed) ou `aula` (preparação),
sempre um id curto (`/^[A-Za-z0-9_.-]{1,40}$/`), nunca texto livre. O `event` só vale se for string.
A lista continua fechada: nome desconhecido, com espaço, em maiúsculas, `__proto__`/`constructor` = 400.
Nenhum arquivo do navegador mudou (sem troca de `?v=`).

**Como pegar isso de novo:**
```bash
node --test tests/track.test.js   # lê todo capyTrack('x')/medir('x')/rastrear('x') das páginas e exige x no TRACK_EVENTS
```

**Regra:** evento novo no `capyTrack` entra no `TRACK_EVENTS` no mesmo commit. Atalho novo que repassa para o
`capyTrack` (como `medir` ou `rastrear`) entra no regex `CHAMADA` do `tests/track.test.js`.

---

## 2026-12-21 — 🔥: o 🧊 punia quem sumia, o saldo brigava entre aparelhos e um 12 antigo ressuscitava

Quatro defeitos da sequência, achados juntos (proposta do foguinho, 19/dez). **Antes de mexer na sequência:**
`node scripts/foto-streaks.mjs` (foto) e, 24 h depois do deploy, `--comparar` (o arquivo tinha sumido do
repositório e foi recriado; ele lê a API de produção, então quem roda é a sessão mestre).

1. **O 🧊 cobria um dia só.** Quem tinha 2 🧊 e sumia 2 dias perdia a sequência, e quem *abria* o site todo dia
   sem estudar gastava um por dia e se salvava. **Causa:** `resolverStreak` só aceitava `gap === 2`.
   **Correção:** N 🧊 cobrem N dias que já passaram (nunca hoje), abrindo o site ou não, e só se cobrirem o
   buraco inteiro. Os dias cobertos ficam em `freezeUsos` e a semana da home mostra 🧊 neles.
2. **Saldo de 🧊 por aparelho.** `streakFreezes` ficava fora do merge, o último aparelho que salvava vencia: 🧊
   comprado sumia, 🧊 gasto voltava. **Correção:** livro-caixa `freezeIds` (cada compra um id, união; os
   antigos viram `leg-1…` com `leg-0` marcando a migração, e os `leg-` entram por **interseção**, para o aparelho
   atrasado não devolver um gasto) + `freezeUsos` ("dia|id", união). O saldo é recontado no store e no servidor
   (`mesclarSequencia`, `saldoDeFreezes`); o número mandado pelo navegador não vale.
3. **Um 12 antigo grudava em hoje.** O `_mesclar` do store levava `streakDays` pelo MAIOR, separado da data:
   quem recomeçou em 1 hoje e recebia (05/dez, 12) do servidor ficava com 12 hoje. **Correção:** o par
   `streakDays` + `lastPracticeDate` também no store, igual ao servidor desde 12/dez; e nos dois lados, um dia
   seguido de outro já salvo (ou só com 🧊/recuperados no meio) soma em vez de recomeçar.
4. **Conversar com a Yara não contava**, e o ranking prometia "+5 XP / mensagem". Chat respondido e ligação de
   30 s+ chamam `Store.activateStreak()`; o texto do ranking virou "Conta no 🔥 do dia" (dar XP por mensagem
   deixaria subir no ranking público mandando "oi" e gastaria IA).

Junto: o Desafio do Dia dizia "N-day streak" contando o **total** de dias jogados e dava Week Warrior no 7º dia
jogado, seguido ou não (`desafiosSeguidos`).

**Como pegar isso de novo:** `tests/streak-recuperar.test.js` (no `test:security`: 🧊 abrir × sumir, compras em dois
aparelhos com o `api/index.js` de verdade, missão de recuperação, chat/voz, desafio) e `tests/streak-vivo.spec.js`.
`TZ=Asia/Tokyo npm run test:streak` continua valendo.

**Por que aconteceu:** saldo gastável e número derivado salvos como se fossem fatos. O que sincroniza tem que ser
fato que só cresce (ids, dias), e o número sai deles na hora.

---

## 2026-12-19 — Cursos: "0 de 24 aulas concluídas" depois de fazer várias aulas

**Sintoma:** o aluno fazia aulas de um curso (Agro, Business, Intermediário...) no tablet, abria o curso no
celular ou no computador e via "0 de N aulas concluídas", com todas as aulas em "✨ Começar". Em Business,
Travel, Holidays (às vezes), boa parte do Advanced e do Intermediário, o contador não subia nem no mesmo aparelho.

**Causa raiz:** o hub (`classes_<curso>.html`) conta pela lista do aparelho (`capyAgroCompleted`,
`capyBizCompleted`...), que nunca ia para o servidor: o `user_state` não tinha nenhuma chave de curso. E as
páginas de aula de vários moldes nunca gravavam essa lista (só somavam XP por seção).

**Correção:** o `store.js` guarda na conta `cursosConcluidos` ("agro:5", por união, também no
`LISTAS_QUE_SO_CRESCEM` do servidor) e `cursoUltimaAula`. As duas listas se completam ao abrir qualquer página e
depois do merge. Na página da aula, cada `addXP` confere se a página fechou a aula (a lista do curso, ou
`sectionsDone >= TOTAL_SECTIONS`, ou a `ROTA` toda creditada). O hub ganha "Continuar de onde parou: aula N".

**Como pegar isso de novo:** `tests/cursos-progresso.test.js` (tablet → conta → celular, Business por seções,
Agro pelo Homework, retomada, e o servidor que não deixa a lista descer).

**Por que aconteceu:** cada curso nasceu com a sua chave no `localStorage`, copiada de página em página, fora do
`store.js`. Progresso que o aluno espera ver em outro aparelho mora no estado sincronizado, nunca numa chave solta.

---

## 2026-12-18 — Trilha (lições 20-50): 10 bugs de código achados na auditoria

Todos com teste em `tests/trilha-codigo.spec.js` (falha antes, passa depois). Rodar um só:
`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers npx playwright test tests/trilha-codigo.spec.js -g "<nome>"`.

### Build (Dia 3): tocar "Verificar" de novo depois do acerto pulava frases e pagava XP outra vez

**Sintoma:** 3 toques em "✓ Verificar" no 1,2 s depois do acerto: `buildSentIdx` ia de 0 para 3 e o XP subia +15 (lição 25).
**Causa raiz:** `buildCheck()` agendava um `setTimeout(buildSentIdx++)` a cada acerto, sem trava (o mesmo do Phrase Path e do Word Scramble, 20/nov).
**Correção:** `buildTravado` liga no acerto e desliga quando a próxima frase aparece; `buildCheck` também ignora um `idx` que não é a frase atual.
**Como pegar (5 s):** `grep -n "buildTravado" lessons.html` (tem que ter a trava no `buildCheck`) e o teste "Build (Dia 3)".

### Typing (Dia 2): acerto e erro só pela cor das letras

**Sintoma:** nenhum texto dizia "certo" ou "a resposta é…" (regra "Confirmação de acerto e de erro"); o daltônico não sabia o que aconteceu.
**Causa raiz:** `checkTyping()` só pintava `#type-feedback-chars` (hit/miss).
**Correção:** `#type-feedback` (`role="status"`, `textContent`): "✅ Isso!" ou "💡 Quase — a resposta é <resposta inteira>".
**Como pegar (5 s):** `grep -c "id = 'type-feedback'" lessons.html` → 1.

### Typing EN → PT recusava "retorno" para "Retorno (opinião sobre o trabalho)"

**Sintoma:** com as traduções esclarecidas pelo conteúdo ("Cronograma/horários", "Att. (fecho neutro)"), digitar só a palavra dava erro.
**Causa raiz:** o modo EN → PT comparava com o `card.pt` inteiro (só o francês tirava parênteses, em `frenchTypingTarget`).
**Correção:** no EN → PT (não francês) valem o texto inteiro, o texto sem `(…)` e cada alternativa separada por "/" ou ", ", cada uma com a tolerância de sempre. A resposta mostrada no erro é o `card.pt` inteiro. PT → EN não mudou.
**Como pegar:** teste "Typing EN → PT".

### Scramble (Dia 2): nunca revelava a palavra

**Sintoma:** depois de 4 erros só aparecia "🔄 Tente novamente!"; o aluno ficava preso (o Build revela na 3ª).
**Correção:** `scrambleTentativas['<lição>:<palavra>']`; na 3ª tentativa errada entra `#scramble-revela` "💡 A palavra é: X", que fica na tela enquanto ele monta (o `#scramble-feedback` some no próximo toque).
**Como pegar (5 s):** `grep -c "scramble-revela" lessons.html` → 2 ou mais.

### Speed (Dia 2) pagava ~360 XP, contra ~120 do Typing e do Scramble

**Causa raiz:** 10 XP × combo de até 3× por acerto, e o Dia 2 sorteia o jogo por `id % 3`.
**Correção:** 8 XP por acerto, sem multiplicar (o 🔥 da sequência continua na tela). Vale também fora da trilha.
**Como pegar (5 s):** `grep -n "const xp = 10 \* speedMultiplier" lessons.html` tem que vir vazio.

### Fim do dia pagava 13 XP, e a trilha prometia de 8 a 32 (e refazer pagava de novo)

**Sintoma:** `learn.html` mostra "🏆 Earn N XP" com `N = Math.ceil(TRAIL.xp / 4)` (lição 36: 23). O `guidedLessonComplete` pagava `Math.ceil((currentLesson.xp || 50) / 4)` = 13, porque nenhum `data/lessons/<id>.json` tem `xp`. Refazer um dia pagava o XP do dia de novo.
**Correção:** `scripts/build-trilha-xp.js` copia o `xp` do TRAIL (mais o turco e o catálogo es/it) para `data/trilha-xp.json`; o `lessons.html` lê esse arquivo (`XP_DA_TRILHA`). Só paga o dia que passou de "não feito" para "feito" nesta visita (`diasConcluidosAgora`, gravado em `completeGuidedMini`); no refazer, o resumo mostra "✓ XP deste dia já ganho".
**Como pegar (5 s):** `node scripts/build-trilha-xp.js && git diff --stat data/trilha-xp.json` (vazio = em dia) e o teste "data/trilha-xp.json é a cópia exata". Mudou o `xp` do TRAIL? Regere e troque o `?v=txp…` do fetch.

### Quiz de IA pedia A1 para toda lição até a 60

**Causa raiz:** `nivelDaLicao()` devolvia `id > 60 ? 'B1' : 'A1'` no inglês base, inclusive no capítulo "Intermediate" (17-24).
**Correção:** nível pelo capítulo: 1-5 A1, 6-16 A2, 17-24 B1, 25-39 A2, 40-100 B1, 101-112 B2. Cache `capyAIQuiz_v3` → `v4` (as perguntas guardadas hoje vieram no nível errado).
**Como pegar (5 s):** teste "quiz de IA da trilha pede o nível do capítulo da lição".

### Desafio da Yara: com a IA fora, o selo ficava "Turno 1 / 6"

**Causa raiz:** o `catch` do `sendBossMessage` devolvia o turno (`bossTurns--`) e não redesenhava `#boss-turn-pill` e `#boss-prog-bar`.
**Correção:** o `catch` reescreve os dois com o turno que vale.
**Como pegar:** teste "Desafio da Yara".

### Matching Pairs não comemorava o fim da partida

**Causa raiz:** o `MAPA` do `game-celebra.js` apontava `showRoundEnd`, que não existe; a página termina em `finishGame()`. `__capyGameCelebra` = `{instalado:false}`.
**Correção:** `matching_pairs_game: { fn: 'finishGame' }` (etiqueta `gc2`).
**Como pegar (5 s):** no console do `matching_pairs_game.html`, `__capyGameCelebra.instalado` → `true`.

### Hangman e Spelling Bee rolavam para o lado no iPhone

**Sintoma:** iPhone 13 (390 px): Hangman com 413 px de largura (avatar do topo cortado), Spelling Bee com 393; a 320 px, 377 e 358.
**Causa raiz:** a fileira Q…P do teclado (10 teclas de 38 px / mínimo 34 px + 9 espaços) é mais larga que a tela, e a fileira (item de um flex em coluna com `items-center`) não encolhia.
**Correção:** `#keyboard > div { max-width: 100% }` e teclas que encolhem (`flex: 0 1 …; min-width: 0`; no Spelling Bee só até 480 px).
**Como pegar:** teste "celular de 390px/320px › … não rola para o lado" (`scrollWidth === innerWidth`).

---

## 2026-12-18 — Login caído no celular, e o site seguia com cara de logado

**Sintoma (produção):** o celular de um aluno tinha perdido o login (log da Vercel: todo `/api/auth/session`
→ 401, sem cookie), mas o topo continuava com o avatar e a sequência. As Configurações diziam "Você está como
visitante…", a jornada (`capy-ranks.js`) pedia "Confirme sua sessão e atualize a página" e a skin do
Guarda-Roupa não salvava. Nada mandava entrar de novo.

**Causa raiz:** o avatar e a sequência do topo vêm do `localStorage` (`capySession` e o Store). No 401, o
`refreshSession()` só apagava o cache, em silêncio: a página já desenhada seguia igual, e as páginas seguintes,
sem o cache, tratavam o aluno como visitante. Nenhum código distinguia "a sessão desta conta caiu" de
"nunca entrou".

**Correção:** o `auth-secure.js` compara o cache de antes com a resposta. Se havia uma conta (não visitante) e
veio 401, ou veio um visitante que ninguém escolheu, ele marca `capySessaoExpirou` no `sessionStorage`
(`Auth.sessaoExpirou`) e dispara `capy:sessao-expirou` uma vez por página. A marca some com sessão de verdade,
login, cadastro, "Entrar como visitante" ou sair. O `components.js` mostra a faixa "Sua sessão expirou. Entre de
novo para salvar seu progresso." com **Entrar** (`next` só da lista fechada do login), em todas as páginas
menos o login. A jornada, as Configurações (lembretes) e o Guarda-Roupa (`Auth.saveAvatar`, erro
`sessao_expirou`) dizem o mesmo.

**Como pegar isso de novo:**
```bash
node --test tests/sessao-expirou.test.js
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers npx playwright test tests/sessao-expirou.spec.js --trace off
```

**Regra:** quando o servidor diz que a sessão de uma conta acabou, o aluno precisa ler isso e ter um botão para
entrar. Cache apagado em silêncio vira "visitante" nas páginas seguintes.

---

## 2026-12-18 — Botões cobertos no celular: menu do topo, Yara/quadro e Natal

**Sintoma (produção, 500 px):** na aula, "← Classes" e "Next →" ficavam meio embaixo do menu do topo; na
trilha, a rolagem até a primeira aula deixava a troca de idioma atrás do menu e o toque caía nele; a Yara e o
quadro (📝) ficavam por cima de Trilha e Explorar; o pop-up de Natal abria por cima da trilha e de cada aula
e depois o botão "🎄 Especial de Natal" ficava em cima do conteúdo.

**Causa raiz:** o menu do topo é fixo (~63 px) e o topo das aulas tem `py-12` (48 px). O `yara-widget.js`
media a barra de baixo exigindo que ela encostasse na borda; a cápsula do Liquid Glass flutua 12 px acima,
então a medida dava 0. O `natal-popup.js` abria o modal em toda página de aluno.

**Correção:** `Components.afastarDoMenu()` dá ao primeiro bloco do `<main>` o padding que falta para nada
tocável começar embaixo do menu, e `scroll-padding-top` desconta o menu. A trilha para a rolagem antes de
esconder a troca de idioma. A Yara mede a cápsula (folga de até 48 px) e o fim da página ganha espaço para
o último botão subir acima dela. O #179 já tirou o pop-up de Natal das telas de estudo; aqui o botão do
Início e o aviso de Cursos passam a medir a cápsula e ficam acima dela.

**Como pegar isso de novo:** `npx playwright test tests/celular.spec.js` (5 testes "botões cobertos").

**Regra:** elemento fixo novo mede o que existe (menu do topo, cápsula de baixo) em vez de chutar `bottom`;
pop-up de campanha não abre em página de estudo.

---

## 2026-12-18 — Guarda-Roupa: a skin "não salva e não troca"

**Sintoma (produção):** o Luis, no iPhone, escolhia uma skin no Guarda-Roupa (`shop.html`, aberto pelo
pop-up de Natal, pelo Ranking e pela medalha "Estilista da Yara"), tocava "Usar como Meu Avatar", via
"🎉 … agora é o seu avatar em todo o site!" e, na página seguinte, a capivara antiga voltava.

**Causa raiz:** a Boutique em Liquid Glass (`0825340`, 17/dez) gravava a skin só no `localStorage` e mandava
ao servidor com `Auth.apiFetch('/api/profile')`, dentro de `if (typeof Auth.apiFetch === 'function')`. Essa
função não existe no `auth-secure.js`, então o pedido nunca saía, sem erro nenhum. Em qualquer página
seguinte o `Auth.ready()` lê `/api/auth/session` e regrava o `capySession` com a skin da conta, desfazendo a
troca. (O endereço certo é `POST /api/account/avatar`; `/api/profile` nem tem o campo `avatar`.)

**Correção:** o `equipPreviewSkin()` usa `await Auth.saveAvatar(skin.id)`, o mesmo caminho das Configurações
(conta: `POST /api/account/avatar`; visitante: `capyGuestSkin:<id>` neste navegador). O avatar só troca
depois que a gravação deu certo; se falhar, a mensagem de erro aparece e a skin anterior fica. O provador
também escuta `capy:session` para mostrar a skin da conta quando a sessão confirmada chega.

**Como pegar isso de novo:**
```bash
grep -rn "Auth.apiFetch" --include=*.html --include=*.js . | grep -v node_modules   # tem que voltar vazio
node --test tests/skin-provador.test.js
```

**Regra:** gravação da conta passa por uma função que existe no `auth-secure.js` e é esperada com `await`.
Nunca `if (typeof X === 'function')` em volta de uma gravação: se X não existe, a gravação some calada.
Mensagem de sucesso só depois da resposta do servidor.

---

## 2026-12-17 — Microfone da trilha no iPhone: fala certa, "Você disse: Sous-titres réalisés para la communauté d'Amara.org"

**Sintoma (produção):** o Luis, no iPhone, na fala da trilha de francês (frase 2/8). Falava certo e levava
"Quase! Tente novamente", com "Você disse: Sous-titres réalisés para la communauté d'Amara.org" e
"Faltou:" com todas as palavras. Log da Vercel: `POST /api/transcribe 200`, nenhum erro.

**Causa raiz:** duas camadas.
1. O áudio chegava **mudo**. O `CapyAudio` (`components.js`) põe `navigator.audioSession.type = 'playback'`
   para a voz do "Ouvir exemplo" tocar com a chave de silencioso, e só volta a `'auto'` no `ended`/`error`.
   No iOS a sessão `playback` não grava. Quem tocava o exemplo e logo o microfone (voz ainda tocando, ou
   pausada pelo sistema, que dispara `pause` e nunca `ended`) gravava silêncio. Também valia ao contrário:
   o `CapyTTS` terminava o fetch depois do toque no mic e trocava a sessão para `playback` no meio da gravação.
   (Inferido do código e do sintoma; não reproduzido num iPhone de verdade.)
2. Com silêncio, o Whisper não devolve vazio: inventa crédito de legenda de vídeo. O servidor repassava o
   texto, e a trilha o comparava com a frase-alvo como se fosse a fala do aluno.

**Correção:** `CapyMic.start` para a voz (`CapyAudio.stop`) e grava com a sessão em `play-and-record`,
devolvendo `auto` no fim; `CapyAudio.prepare` não troca para `playback` enquanto grava; `pause` também
solta a sessão. O `/api/transcribe` pede `verbose_json`, corta trecho que o próprio Whisper marca como
silêncio (`no_speech_prob > 0.6` e `avg_logprob < -1`) e créditos de legenda conhecidos (Amara.org etc.),
e devolve `{ text: '', semVoz: true }`. O `CapyMic` trata isso (e gravação de menos de 0,35s) como
`empty`, e a trilha mostra "Não ouvi sua voz", sem "Quase!", sem "Faltou:" e sem marcar palavra fraca.
O log da rota agora mostra `bytes`, `mime`, `segundos` e `semVoz` (nunca o texto falado).

**Como pegar isso de novo:**
```bash
node --test tests/fala-sem-voz.test.js
npx playwright test tests/mic-iphone.spec.js
# no log da Vercel: muitos "[transcribe] ... semVoz:true" do mesmo aparelho = mic gravando mudo de novo
```

**Regra:** quem abre o microfone devolve a sessão de áudio para gravação; voz nunca troca a sessão no meio
de uma gravação. E texto do Whisper nunca é tratado como fala sem passar pelo filtro de silêncio.

---

## 2026-12-17 — Quiz do Dia 1 da trilha com pergunta de adivinhar ("What do they want?")

**Sintoma (produção):** o Luis fez o Dia 1 da lição 1 (To Have, Want, Need, Like) e o quiz perguntava
"What do they want?" com opções como Water/Food/Coffee: nada na pergunta dizia qual era a certa.

**Causa raiz:** no modo trilha o quiz do Dia 1 vem da IA (`/api/lesson-quiz`), e o prompt não exigia pergunta
que se responde lendo só ela nem uma única opção certa. O quiz fixo das lições 1 a 5 (o reserva) também tinha
perguntas com mais de uma certa ("We ___ more time": have/want/need) e inglês errado ("She says the story").
Além disso a resposta da IA podia chegar no meio do quiz e trocar o conjunto de perguntas.

**Correção:** lições 1 a 5 com quiz revisado (`quizRevisado: true` no JSON, verbo entre parênteses ou a frase
em português, explicação em `why`); lição revisada não chama a IA na trilha. Perguntas da IA passam por
`perguntaDaIAValida` (resposta entre as opções, opções diferentes, lacuna ou contexto); com menos de 4 boas,
fica o quiz da lição. `questoesDoQuiz()` trava a fonte no começo do quiz. Prompt do `/api/lesson-quiz` pede
pergunta autocontida e uma só certa. Para revisar mais lições: reescreva o `quiz` e marque `quizRevisado`.

**Como pegar isso de novo:**
```bash
node --test tests/quiz-trilha.test.js
```

---
## 2026-12-12 — Conta Super via "Limite diário do plano grátis atingido. Assine Pro" na fala da aula

**Sintoma (produção):** o Luis (plano Super até 2036) fazia a aula 6 de francês no celular. Na 4ª fala, o
microfone mostrou "⚠️ Não deu para ouvir — Limite diário do plano grátis atingido. Assine Pro". A página
continuava mostrando a conta dele como logada.

**Causa raiz:** duas coisas juntas.
1. `signOut` (`api/security.js`) chamava `/auth/v1/logout` sem `scope`. O padrão do GoTrue é `global`: sair
   da conta em um aparelho derrubava a sessão em **todos** (log do Supabase: logout às 18:13 UTC; às 19:04 a
   renovação do celular voltou `refresh_token_not_found`).
2. Com a sessão morta, o servidor trata o pedido como anônimo (`actor=anonymous` no log da Vercel; balde
   `ip:…|transcribe`, 3 por dia), e o aviso de limite falava em "plano grátis / Assine Pro" para quem paga.

**Correção:** `signOut` usa `?scope=local` (sai só deste aparelho). `getAuthenticatedSession` marca
`req._capySessaoCaiu` quando havia cookie de sessão e ela não vale mais; `checkRateLimit` leva isso ao
`rateLimitedResponse`, que responde "Sua sessão expirou. Entre de novo…" com `relogin: true`.

**Como pegar isso de novo:**
```bash
node --test tests/sessao-caida.test.js
```

---

## 2026-12-11 — Cadastro com e-mail não entrava: a conta esperava uma confirmação que quase nunca chegava

**Sintoma (produção):** 51 de 63 contas criadas pelo cadastro com e-mail nunca entraram. Quem repetia o cadastro
com o mesmo e-mail recebia 202 "confira seu e-mail" e nenhum e-mail saía: beco sem saída.

**Causa raiz:** o `POST /api/auth/signup` chamava o signup público do Supabase (`/auth/v1/signup`), e o projeto
exige confirmar o e-mail antes de entrar (`mailer_autoconfirm: false`). A sessão só vinha depois do clique no
e-mail de confirmação, que o Supabase quase nunca entregava. E-mail repetido também caía no 202 (o Supabase
responde igual para não revelar contas).

**Correção:**
- a conta nasce pela API de admin (`POST /auth/v1/admin/users`, `email_confirm: true`) e o login com senha sai
  na hora: `201` com cookies; e-mail já existente (no Auth ou numa conta antiga) dá `409 email_em_uso`;
- como `email_confirmed_at` passou a valer para todos, a posse do e-mail é `emailComprovado(user)`
  (`app_metadata.email_comprovado`, gravado pelo callback do link por e-mail/Google, ou conta Google). Ela
  protege a ligação grátis de voz e a reivindicação de conta antiga por e-mail.
- conta que nasce confirmada abre a porta para alguém cadastrar com senha o e-mail de outra pessoa. Por isso o
  cadastro grava `senha_sem_prova`, e a primeira prova do e-mail troca a senha e derruba as outras sessões (`provarEmail`).

**Como pegar isso de novo (5 s):**
```bash
grep -n "auth/v1/signup\|signUpWithPassword\|\.email_confirmed_at" api/index.js api/security.js   # tem que vir vazio
node --test tests/cadastro-na-hora.test.js
```

**Lição:** fluxo que depende de um e-mail chegar precisa de um número medido na produção (quantas contas
confirmaram). Um "confira seu e-mail" sem envio garantido é uma porta fechada.

---

## 2026-12-10 — Sair de um dia da Trilha diária de francês abria a navegação do curso

**Sintoma:** a Trilha diária em `learn.html?lang=fr` abria a lição guiada compartilhada, mas o retorno caía na antiga prática francesa, com a aba Cursos ativa e botões levando ao curso e às aulas. O cartão de retomada também não aparecia na trilha diária de francês.

**Correção:** lições francesas retornam à trilha diária pelo endereço canônico `learn.html?lang=fr`, tanto no cabeçalho como no resumo. A trilha diária mostra a retomada também em francês. O endereço antigo mantém os mesmos exercícios, chaves e progresso, mas não apresenta os links do curso. Na trilha concluída, o botão troca de idioma na própria trilha.

**Como pegar isso de novo:** `tests/trilha-dias.spec.js` cobre entrar, voltar sem concluir, terminar o Dia 4, avançar e voltar, verificar o progresso no francês e conferir que o inglês não foi alterado. Um segundo teste cobre o endereço legado.

## 2026-12-08 — Quem entrava pelo link de acesso caía no teste de nível (e conta não ligada virava JSON)

**Sintoma (achado na revisão antes de mandar o link ao Jadson):**
1. O aluno com conta que entra pelo link chega à trilha num navegador "novo" (o do WhatsApp, por exemplo) e é mandado para o teste de nível, como se fosse visitante.
2. Se a ligação da conta falhasse (o mesmo e-mail em duas contas, ou conta ligada a outro login), ele via um JSON técnico e ficava com meia sessão.

**Causa raiz:**
1. `learn.html` (`conferirOnboardingETeste`) decidia "visitante?" pelo cache do aparelho (`Auth.getSession()`), lido antes de o `Auth.ready()` conferir o cookie. O callback do link é no servidor e não grava o cache.
2. `/api/auth/callback` gravava os cookies e só depois chamava o `ensureAppAccount`.

**Correção:**
1. A trilha espera o `Auth.ready()`, e o cache só vale se a rede falhar.
2. O callback liga a conta antes dos cookies. Se a ligação falhar, mostra a página "Sua conta precisa de um ajuste".

**Como pegar isso de novo:**
- `tests/trilha-teste-de-nivel.spec.js` › aluno que acabou de entrar pelo link (sem cache), nos casos com e sem onboarding;
- `tests/magic-link-auth.test.js` › conta que não liga: página em português, sem cookies.

**Por que aconteceu:** os testes da trilha sempre gravavam o cache `capySession` antes de abrir a página, e nunca simularam um aparelho novo.

---

## 2026-12-08 — Botão "Entrar" do link de acesso dava {"error":"invalid_origin"}

**Sintoma:** depois do #84, ao tocar em Entrar na página "Quase lá!", o aluno via `{"error":"invalid_origin","message":"Request origin is not allowed."}`.

**Causa raiz:** o site manda `Referrer-Policy: no-referrer`. Com essa política, o navegador envia `Origin: null` no POST de um `<form>`, e a trava global de origem (`assertOrigin`) recusa. Os testes de unidade simulavam a origem certa, e nenhum teste clicava no botão num navegador de verdade.

**Correção:**
- a página do botão tem `<meta name="referrer" content="same-origin">`, então o navegador manda a origem verdadeira;
- só nessa rota (POST `/api/auth/callback`), `Origin: null` é aceito quando o próprio navegador garante que o pedido saiu de uma página nossa (`Sec-Fetch-Site: same-origin`);
- um iframe sandbox de outro site (também `null`, mas `cross-site`) continua recusado.

**Como pegar isso de novo:**
- `tests/security.spec.js` › link de acesso: tocar em Entrar no navegador (Chromium de verdade);
- `tests/magic-link-auth.test.js` › Origin null same-origin entra; cross-site e sem header recusados; a meta referrer existe.

**Lição:** formulário HTML num site com `no-referrer` precisa de teste clicando no navegador, não só de unidade com cabeçalho inventado.

---

## 2026-12-07 — Link de acesso: abrir o endereço gastava o token, e o link vencido mostrava um JSON

**Sintoma:** o aluno Jadson não conseguia entrar. O professor gerou o link de acesso no admin e mandou
pelo WhatsApp na hora (21h43), mas o aluno só tocou no link no dia seguinte (16h29). O Supabase
recusou (`/auth/v1/verify` → 403 `otp_expired`), e o aluno viu um JSON técnico, sem saber que bastava
pedir outro link.

**Causa raiz (duas):**
1. O `GET /api/auth/callback?token_hash=…` chamava o `verifyEmailToken` na hora. Qualquer GET gastava o
   token de uso único: um robô de prévia de link (WhatsApp, Gmail, antivírus) podia gastá-lo antes do
   aluno. Neste caso não foi isso, porque o token ainda estava em `auth.one_time_tokens`, mas o risco era real.
2. O erro do callback subia como `HttpError` e virava JSON. Para quem abre um link, isso é uma tela
   quebrada.

**Correção:** o GET com `token_hash` só mostra a página "Quase lá!" com o botão **Entrar** (um `<form>`
POST, sem script, `Cache-Control: no-store`). O POST verifica o token e redireciona com 303. Link
vencido, já usado, cortado ou sem token mostra a página "Este link venceu", com o que fazer. O fluxo PKCE
(`?code=`) continua no GET, porque sem o cookie do verificador nenhum robô troca o code. Para aluno que
demora a abrir a mensagem, o caminho é a senha (`/api/admin/set-password`): ela não vence.

**Como pegar isso de novo:** `node --test tests/magic-link-auth.test.js` (agora no `test:security`):
o GET do link não pode chamar `/auth/v1/verify`, e o link vencido tem que responder HTML com
"Este link venceu".

**Como diagnosticar um aluno que não entra (só leitura, só a conta dele):** em `auth.users`, veja o
`last_sign_in_at` e o `updated_at`, e em `auth.one_time_tokens`, se o token ainda existe (se existe, ninguém o
gastou). Nos logs do Supabase (`auth_logs`), procure `/verify` com `otp_expired`. A Vercel do plano
Hobby guarda só 1 hora de log.

---

## 2026-12-07 — Teste "como aluno no iPhone": visitante com 401 em toda página, "Mais" desalinhado e Agro rolando para o lado

**Como achei:** roteiro automático (`scripts/teste-aluno/rodar.sh`) num iPhone 13 emulado, com Supabase falso: visitante, cadastro, onboarding, login com e-mail, barra de baixo, Dia 1 da trilha até o fim, voltar e atualizar.

**Sintomas e causas:**
1. **Visitante:** `GET /api/me` e `GET /api/memory` davam 401 a cada página.
   - `Store.syncPlanFromServer` só pulava `session.id === 'guest'`, mas o visitante assinado tem id `guest_<...>` (role `guest`).
   - O Plano de hoje (`plano-hoje.js`) pedia as duas rotas de conta sem olhar a sessão.
2. **"Mais" do celular:** "🃏 Flashcards" quebrava em duas linhas (o emoji repetia o ícone) e o quadrado ficava mais alto que os vizinhos. "🖊️ Quadro" também repetia o ícone.
3. **`classes_agro.html`:** rolava 1 px para o lado em 390 px, porque o título longo e os selos "Disponível/Concluída" estavam numa linha sem quebra.

**Correção:**
1. O Store pula `role === 'guest'`; o Plano de hoje só pede `/api/memory` e `/api/me` com conta (`capySession` com id e sem role de visitante).
2. Os rótulos ficaram só com texto.
3. A linha do título ganhou `flex-wrap gap-3`.
- Etiquetas: `store.js?v=st6`, `components.js?v=seg5`, `plano-hoje.js?v=ph3`.

**Como pegar isso de novo:**
- `tests/plano-hoje.test.js` › visitante não pede as rotas de conta; Store com visitante assinado;
- `tests/celular.spec.js` › classes_agro sem rolagem lateral; rótulos do "Mais";
- rodar `bash scripts/teste-aluno/rodar.sh` depois de mudanças grandes.

**Por que aconteceu:** o visitante assinado (`guest_<...>`) chegou depois do código do Store, e nenhum teste olhava o menu "Mais" nem as páginas de curso inteiras a 390 px.

---

## 2026-12-08 — "Ligar para a Yara" no iPhone: a conversa parava sozinha e não fluía

**Sintoma:** na ligação de voz pelo iPhone (Safari), a Yara era cortada no meio da fala, a conversa parava e a transcrição sumia.

**Causa raiz:**
1. `conversa-core.js` encerrava a chamada em **qualquer** evento `error` da OpenAI. Numa conversa com interrupção, a OpenAI manda avisos de rotina (`response_cancel_not_active`, `conversation_already_has_active_response`), e cada um derrubava a ligação.
2. O corte de vez por silêncio de 700 ms (`server_vad`) cortava a Yara quando o microfone do viva-voz ouvia a própria voz dela, e isso gerava os avisos do item 1.
3. O `<audio>` da voz era criado depois do microfone e do token, fora do toque em Ligar, que é o que o Safari exige para tocar som.

**Correção:**
- Só erro fatal encerra a chamada. Os avisos de rotina são ignorados.
- Os códigos de erro vão no uso da chamada, e o servidor registra `[voz] erros da OpenAI na chamada: ...` no log de erros da Vercel, só com os códigos.
- A sessão usa `semantic_vad` com `eagerness: 'low'` e `noise_reduction: far_field`.
- O `<audio>` nasce no toque.
- Etiquetas: `conversa-core.js?v=vt2`, `yara-widget.js?v=yw10`.

**Não foi a OpenRouter:** a variável `OPENROUTER_API_KEY` não existe na Vercel, e a voz sempre foi OpenAI Realtime direto.

**Como pegar isso de novo:** `tests/realtime-voice.test.js` › aviso de rotina não derruba; erro fatal encerra; áudio nasce no toque; token com `semantic_vad` e `noise_reduction`. Na Vercel, `get_runtime_errors` mostra os códigos de cada chamada que teve erro.

---

## 2026-12-07 — Login: "Entrar com link no e-mail" era, na verdade, a recuperação de senha

**Sintoma:** na tela de login, o link ao lado de "Senha" dizia "Entrar com link no e-mail", mas chamava `forgotPassword()`. Quem só queria entrar não entendia que era o mesmo envio de link usado para quem esqueceu a senha, e o aviso mandava "usar a aba Criar conta" (a aba deixou de existir na tela nova).

**Causa raiz:** o texto foi trocado em set/2026, quando o link mágico virou o caminho de recuperação, e ninguém conferiu o rótulo contra a função.

**Correção:** o rótulo virou "Esqueci a senha · receber link de acesso por e-mail" e o aviso diz "toque em Criar conta grátis". Na tela nova (sem abas, Google em primeiro), o formulário de e-mail fica atrás de "Continuar com e-mail".

**Como pegar isso de novo:** `tests/login-tela.spec.js` › link de acesso por e-mail; `tests/login-oauth.test.js` › tela de login.

**Cuidado junto (OAuth):** quem cancela na tela do Google volta com `?error=` no callback. Sem tratar, o aluno veria um erro em JSON. O callback agora devolve à tela de login com `?reason=oauth_cancelado`, nunca com o texto do provedor.

---

## 2026-11-30 — Hangman de 8 trilhas: Enter duas vezes no fim pagava o XP em dobro

**Sintoma:** no Hangman novo (8 trilhas, 21/nov), quem apertava Enter duas vezes ao terminar uma palavra pulava a palavra seguinte; na última, o fim do jogo abria de novo e pagava o XP duas vezes.

**Causa raiz:** o botão "Próxima palavra" recebe o foco ao fim da rodada. O 1º Enter passa pelo ouvinte do teclado (que clica no botão); o 2º Enter ativa o botão focado direto. O clique fazia `roundIdx++` sem conferir se a rodada ainda estava encerrada.

**Correção:** o clique só avança com a rodada encerrada (`roundOver`) e a reabre na hora: um avanço por palavra.

**Como pegar isso de novo:** `tests/jogos.spec.js` › Hangman (Enter duas vezes paga o fim uma vez). Os testes de Phrase Path, Hangman e Word Scramble foram reescritos para as versões de 8 trilhas, com a mesma intenção da caça de 20/nov.

**Por que aconteceu:** os jogos foram reescritos no ramo `main` em paralelo à caça; as travas novas cobriam o toque duplo, mas não o foco do botão.

---

## 2026-11-20 — Hangman: digitar no teclado depois do fim da palavra contava erros e repetia o fim do jogo

**Sintoma:** no Hangman, quem joga pelo teclado do computador e continuava digitando depois de a palavra
acabar via erros sendo somados por trás do aviso, um "Oops!" abrindo por cima do "Correct!" e, na última
palavra, a tela de fim abrindo duas ou três vezes, com o XP do jogo pago a cada uma.

**Causa raiz:** o aviso de fim de palavra é uma camada sobre a tela, que bloqueia o mouse mas não o
teclado. O `keydown` só olhava se a tecla estava desabilitada; nada dizia que a palavra já tinha acabado.
Cada erro além do 6º disparava de novo o `roundResult`.

**Correção:** `roundOver`, ligado ao ganhar ou perder e desligado no `startRound`; `guess()` não aceita
letra com a palavra encerrada.

**Como pegar isso de novo:** `tests/jogos.spec.js` (Hangman): 8 letras erradas no teclado na última
palavra (uma tela de fim, XP uma vez) e letras depois de acertar (nenhum erro somado).

**Por que aconteceu:** camada por cima da tela foi tratada como trava, mas teclado não respeita camada.
Trava de jogo é estado no script, não um elemento na frente.

---

## 2026-11-20 — Lição: trocar de aba logo depois de responder repetia a pergunta e pagava 2x

**Sintoma:** no `lessons.html`, quem respondia no Quiz, Listen, Speed ou Scramble e trocava de aba antes
de a próxima pergunta aparecer (1 a 2,6 s), ao voltar via a MESMA pergunta liberada. Respondendo de novo,
ganhava o acerto duas vezes e a pergunta seguinte era pulada. Na última pergunta do Quiz, o XP da rodada
era pago duas vezes (15 XP viravam 40). No Speed era pior: o jogo continuava sozinho na aba escondida,
com o relógio correndo, e contava como erro cada palavra que o aluno nem viu.

**Causa raiz:** o índice da pergunta só andava dentro do `setTimeout` que mostra a próxima. Trocar de
aba e voltar redesenhava o painel com o índice velho (e o `renderScramble`/`startSpeedTimer` destravavam
a resposta). E o `setTimeout` redesenhava o painel mesmo com o aluno em outra aba, o que no Speed ligava
um relógio novo que ninguém desligava.

**Correção:** `avancarDepois()`: o índice anda na hora da resposta; o redesenho espera o tempo de leitura e
só acontece se o aluno continua na aba e nada redesenhou o painel (o `switchTool` invalida o avanço
pendente). O fim da rodada, que paga, roda uma vez em qualquer caso.

**Como pegar isso de novo:** `tests/jogos.spec.js` (Jogos da lição): Quiz (errar a última, sair e voltar),
Speed (responder e sair: o relógio não pode seguir) e Scramble (acertar, sair e voltar).

**Por que aconteceu:** o conserto de 13/nov (XP do Quiz/Listen) tirou o pagamento da tela de fim, mas o
estado "já respondi esta" continuava morando dentro de um `setTimeout`. Estado de jogo muda na hora do
evento; o tempo de espera é só para a tela.

---

## 2026-11-20 — Forest Puzzle: "Check" depois do acerto pagava em dobro e pulava palavra

**Sintoma:** no Forest Puzzle, ao montar a palavra e tocar em "Check", o aluno ganhava +15 duas vezes e a
palavra seguinte era pulada. Na última, a tela de fim abria duas vezes e o XP do jogo era pago em dobro.

**Causa raiz:** igual ao Word Scramble: a última peça já dispara o `submitAnswer()` sozinho, e o botão
"Check" conferia a mesma resposta de novo. Cada conferência fazia `round++` e marcava um `renderRound`.

**Correção:** `wordLocked`, destravado no `renderRound`; peças e Check não contam com a palavra resolvida.

**Como pegar isso de novo:** `tests/jogos.spec.js` (Forest Puzzle).

**Por que aconteceu:** jogo copiado do mesmo molde do Word Scramble, com a mesma falta de trava.

---

## 2026-11-20 — Phrase Path: dois toques em "Conferir frase" pagavam em dobro e pulavam frase

**Sintoma:** no Phrase Path, com a frase montada certa, um toque duplo (ou um segundo toque impaciente)
em "Conferir frase" somava +12 XP duas vezes e a frase seguinte sumia sem ser jogada. Na última frase, o
fim da trilha pagava o XP do jogo duas vezes.

**Causa raiz:** o acerto espera 0,9 s antes de avançar (`setTimeout(() => { step++; render() })`) e o
botão continuava valendo nesse intervalo. Cada toque somava pontos e marcava mais um `step++`.

**Correção:** `locked`: depois do acerto, conferir, escolher e tirar peças não fazem nada até a próxima
frase aparecer (`render` destrava).

**Como pegar isso de novo:** `tests/jogos.spec.js` (Phrase Path): toque duplo numa frase do meio e na
última (XP do fim uma vez).

**Por que aconteceu:** o mesmo do Word Scramble e do Forest Puzzle: espera antes de avançar sem trava.

---

## 2026-11-20 — Word Scramble: "Check" depois do acerto pagava em dobro e pulava palavra

**Sintoma:** no Word Scramble do pavilhão, o aluno montava a palavra e tocava em "Check ✓" (o gesto
natural). A palavra rendia pontos duas vezes e a seguinte era pulada sem aparecer. Na última palavra, a
tela de fim abria duas vezes, uma por cima da outra, e o XP do jogo era pago duas vezes. Dois toques em
"Skip →" também pulavam duas palavras.

**Causa raiz:** ao encher a última casa, o jogo já confere sozinho (300 ms depois). O botão "Check"
conferia de novo a mesma resposta, e cada conferência certa marcava um `nextWord()` para dali a 1,4 s.
Nada dizia "esta palavra já foi resolvida"; o `skipWord` tinha o mesmo problema.

**Correção:** `wordLocked`: depois de um acerto, dos corações acabarem ou de um Skip, peças, Check e Skip
não fazem nada até a próxima palavra carregar (`loadWord` destrava).

**Como pegar isso de novo:** `tests/jogos.spec.js` (Word Scramble): acerto + Check, acerto + Check na
última palavra (uma tela de fim, XP uma vez) e Skip duplo.

**Por que aconteceu:** resposta com espera (`setTimeout`) antes de avançar, sem trava. Todo jogo que mostra
o resultado por um tempo antes de seguir precisa ignorar novos toques nesse intervalo.

---

## 2026-11-20 — Grammar Lab: nenhuma alternativa respondia

**Sintoma:** no Grammar Lab (`grammar_lab.html`, aberto pelo pavilhão de jogos), o aluno tocava em
"Praticar Agora!", via a primeira pergunta e nenhuma alternativa fazia nada. O jogo inteiro (6 lições,
30 perguntas) ficava travado na pergunta 1, sem XP e sem missão do dia.

**Causa raiz:** cada botão levava a resposta e a explicação como texto dentro de
`onclick="answerQ(this,'…','…','…')"`. O código escapava o apóstrofo, mas não as aspas duplas, e todas
as 30 explicações têm aspas (`so we use "an".`). A primeira aspa fechava o atributo `onclick` no meio, o
JavaScript ficava cortado e o clique dava erro de sintaxe.

**Correção:** o botão passa só o número da alternativa (`answerQ(this, j)`); a resposta certa e a
explicação são lidas da pergunta atual no próprio script.

**Como pegar isso de novo:** `tests/jogos.spec.js` (Grammar Lab) clica numa alternativa e confere que a
explicação aparece inteira, com as aspas, sem erro na página.

**Por que aconteceu:** texto de conteúdo colado dentro de um atributo HTML com JavaScript. Escapar à mão
um caractere (o `'`) esquece o outro (o `"`). Passe um índice e leia o dado no script.

---

## 2026-11-20 — "Foco gramatical" na revisão final do GPS Tronic (lessons.html)

**Sintoma:** na lição "GPS Tronic Master Review" (id 524) do `lessons.html`, a tabela da seção de padrões tinha a coluna "Foco gramatical".

**Causa raiz:** o texto vem do `lessons_gps_data.js` (cabeçalho da tabela) e nenhum teste olhava os arquivos de dados das lições.

**Correção:** a coluna se chama "Padrão".

**Como pegar isso de novo:** `tests/aulas-sem-gramatica.test.js` também lê os `lessons_*data.js` (tirando as chaves internas `grammar:`).

**Por que aconteceu:** a troca de 12/out procurou nas páginas HTML, não nos dados que o JS transforma em tela.

---

## 2026-11-20 — Erro de CSP no console da página Minha conta

**Sintoma:** na produção, abrir `account.html` mostrava no console "Applying inline style violates the following Content Security Policy directive 'style-src-elem …'", e o "+XP"/confete dessa página ficava sem estilo.

**Causa raiz:** `account.html` tem CSP estrita no `vercel.json` (sem `'unsafe-inline'` em `style-src-elem`). O `CapyJuice.init()` (`components.js`) roda em toda página e criava um `<style>` com as animações; a CSP bloqueava. O dev-server não manda CSP, por isso só aparecia no ar.

**Correção:** as regras entram por uma folha construída pelo CSSOM (`new CSSStyleSheet()` + `document.adoptedStyleSheets`), que a CSP não bloqueia; navegador sem isso cai no `<style>` antigo. Etiqueta do `components.js` mantida (`seg1`).

**Como pegar isso de novo:** `tests/site-desktop.spec.js` abre `account.html` com a CSP tirada do `vercel.json` e falha em qualquer erro de CSP no console. Código novo que injeta `<style>` precisa passar por esse teste.

**Por que aconteceu:** a CSP estrita de account/login é posterior ao CapyJuice, e a varredura local não reproduz cabeçalhos da Vercel.

---

## 2026-11-20 — Aba "📐 Grammar" em ~100 aulas feitas à mão

**Sintoma:** nas aulas 01–44, Advanced, Business, Travel e Intermediate 01–18 o aluno via a aba "📐 Grammar", o botão "✓ Grammar understood!", títulos "Grammar: …", "Corrija o erro gramatical", a dica "grammar" ao passar o mouse na bolinha de progresso e até frases de diálogo e um cartão de vocabulário com a palavra.

**Causa raiz:** a troca para "🧩 Patterns" (regra de 12/out) entrou nos geradores (Agro, GPS, Intermediate 19+, francês) e no `aplicar-slides.mjs`, mas as aulas antigas feitas à mão nunca passaram por ela. Nenhum teste olhava essas páginas.

**Correção:** troca só do texto visível ("🧩 Patterns", "Entendi o padrão!", "Patterns: …", "Corrija a frase"; frases de diálogo reescritas sem a palavra). Os ids internos (`tab-grammar`, `'grammar'` nas listas de seções) ficaram. A bolinha de progresso mostra "patterns" na dica.

**Como pegar isso de novo:** `tests/aulas-sem-gramatica.test.js` (no `npm run test:security`) lê todas as aulas feitas à mão, tira os nomes internos e procura "gramática/gramatical/grammar/grammatical".

**Por que aconteceu:** a troca foi feita curso a curso, junto com o molde novo; as aulas que não mudaram de molde ficaram para trás. Ainda faltam `med_aula_*` e `interview_aula_*`: o gerador deles escreve "Entendi a gramática!" e não passa na própria validação de slides, então regerar hoje mudaria muito mais que o texto.

---

## 2026-11-20 — "Gramática"/"grammar" ainda na tela em páginas do site

**Sintoma:** fora das aulas, o aluno ainda via a palavra proibida: selo "Grammar Star" (pavilhões de jogos, progresso e aviso de selo), "grammar adventure" no Dialogue Expedition, "Domine a gramática avançada" e etiquetas "Grammar" no curso Advanced, "Expedição de gramática" no Verb Voyage e "Grammar Notes" no criador de aulas.

**Causa raiz:** a troca de 12/out (regra do Luis) foi feita página por página e os testes só olhavam a descrição SEO, o Laboratório de Padrões e as aulas no molde novo; textos montados em JS (selos, cartões) e páginas menos visitadas ficaram de fora.

**Correção:** "Grammar Star" vira "Pattern Star" (o id `grammar_star` fica), "dialogue adventure", "estruturas avançadas", etiqueta "Patterns", "Expedição dos verbos" e "🧩 Patterns" no criador.

**Como pegar isso de novo:** `tests/site-desktop.spec.js` abre cada página e procura a palavra no texto visível (inclusive o que o JS montou), no título e em title/placeholder/alt/aria-label.

**Por que aconteceu:** a busca da troca original olhou o HTML, não o texto que o JS escreve na tela.

---

## 2026-11-20 — Setas do menu lateral sem efeito no YouTube Lab

**Sintoma:** no computador, no `youtube_lab.html`, as setas ▲ ▼ do menu lateral não faziam nada; o console mostrava `ReferenceError: sideNavScroll is not defined`.

**Causa raiz:** a página montava o menu com `innerHTML = Components.renderSideNav(...)` em vez de `Components.mount('side-nav-placeholder', ...)`. Só o `mount` chama o `initSideNavScroll()`, que cria a função `sideNavScroll` usada pelos botões.

**Correção:** a página usa `Components.mount` com os ids padrão (`top-nav-placeholder`, `side-nav-placeholder`), como as outras.

**Como pegar isso de novo:** `tests/site-desktop.spec.js` (as setas existem e clicar não dá erro). Varredura: procurar `innerHTML = Components.render` nas páginas.

**Por que aconteceu:** a página é mais antiga que o `initSideNavScroll` e nunca foi migrada para o `mount`.

---

## 2026-11-20 — Aulas 43 e 44: o 🔊 ficava mudo no iPhone

**Sintoma:** nas aulas 43 ("Let's Make Plans!") e 44 ("Tell Me About Yourself"), os 🔊 do diálogo, das frases-chave e dos exemplos de resposta não faziam som no iPhone com a chave de silencioso ligada (e tinham a voz robótica nos outros aparelhos).

**Causa raiz:** `speakLine43/44`, `speakChunk43/44` e `speakEx44` chamavam `speechSynthesis` direto. As outras aulas passam pelo `tts-en.js`, que toca a voz da IA no elemento de áudio liberado pelo primeiro toque (`CapyAudio`, entrada de 18/out); estas cinco funções foram escritas à mão no modelo comunicativo e nunca foram ligadas a ele.

**Correção:** as cinco funções chamam `falar43/falar44`, que usa `window.speakEn` (tts-en.js, já carregado nas duas páginas) e só cai na voz do navegador se o tts-en.js não existir.

**Como pegar isso de novo:** `tests/celular.spec.js` toca em cada 🔊 no iPhone 13 e exige o pedido a `/api/tts`, sem fala do navegador antes. Para achar outras: procure `new SpeechSynthesisUtterance` fora de `speak()` em página que carrega `tts-en.js`.

**Por que aconteceu:** o `tts-en.js` só substitui `speak`/`speakRaw`; função com outro nome passa por fora sem ninguém notar no computador.

---

## 2026-11-20 — No celular, o Pavilhão de Jogos não abria o "Mais"

**Sintoma:** no Pavilhão de Jogos, no celular, tocar em "Mais" no menu de baixo subia a página até o topo em vez de abrir o menu.

**Causa raiz:** o botão rosa "voltar ao topo" é fixo em `bottom-8 right-8` (64 px). No celular ele ficava bem em cima do "Mais" do menu de baixo (82 px de altura), e por estar na frente recebia o toque.

**Correção:** no celular o botão fica acima do menu (`bottom-24 right-4`, 56 px); no computador continua onde estava.

**Como pegar isso de novo:** `tests/celular.spec.js` toca no meio do "Mais" no iPhone 13 e espera a folha subir.

**Por que aconteceu:** o botão foi posto antes do menu de baixo existir e nunca foi revisto no celular.

---

## 2026-11-20 — No celular, a página "Minha conta" não tinha caminho

**Sintoma:** no celular não havia como chegar a "Minha conta" (plano atual, "Atualizar status da assinatura", o que a Yara sabe do aluno). O link só existia no menu do avatar.

**Causa raiz:** o menu do avatar abre com `group-hover` (passar o mouse). No toque, o avatar é um link e leva direto para os Ajustes; o menu "Mais" do celular só tinha Progresso e Ajustes, e os Ajustes não apontam para a conta.

**Correção:** "Minha conta" entrou nos links de baixo do menu "Mais" (`components.js`, etiqueta `?v=` mantida). A fileira quebra linha em 320 px.

**Como pegar isso de novo:** `tests/celular.spec.js` abre o "Mais" no iPhone 13 e toca em "Minha conta".

**Por que aconteceu:** menu que depende de hover não existe no celular; ninguém conferiu se cada item dele tinha outro caminho no toque.

---

## 2026-11-20 — No celular, o Índice das aulas do molde escondia o "Homework"

**Sintoma:** nas aulas do molde novo (Agro, GPS 09+, Intermediate 19+, Entrevista, Medical), tocar em "Índice" no celular abria a lista dos 10 passos, mas o fim dela ficava embaixo do menu de baixo. Não dava para rolar até lá: o "Homework" (e às vezes o "Listening") não podia ser tocado.

**Causa raiz:** o Índice fica dentro da barra grudada no topo (`sticky top-0`). Uma área grudada não rola com a página, e a lista (~536 px) somada ao cabeçalho, à barra e ao menu de baixo passa dos 664 px do iPhone 13.

**Correção:** `aula-molde.js` (que todas essas aulas carregam) limita o `#rota-indice` à altura da tela menos 15rem e deixa a lista rolar por dentro. Corrige as 63 páginas sem gerar de novo.

**Como pegar isso de novo:** `tests/celular.spec.js` abre o Índice com a barra grudada e confere, passo a passo, que o dedo alcança cada item (`elementFromPoint`).

**Por que aconteceu:** o Índice foi desenhado no computador, onde a tela é alta e não há menu de baixo.

---

## 2026-11-20 — No celular, a Yara cobria o "Verificar" das lições

**Sintoma:** no celular, em `lessons.html` (Build, Quiz, Scramble, Speed), o último botão de cada ferramenta ficava metade embaixo dos botões flutuantes da Yara e da lousa, mesmo com a página rolada até o fim. O toque no "✓ Verificar" abria a Yara.

**Causa raiz:** é a única página com o widget da Yara que não tem o menu de baixo. Sem o menu, os botões flutuantes ficam a 16 px do fundo (~74 px de altura), e o `<main>` só tinha `py-8` (32 px) de folga embaixo.

**Correção:** `pb-28 md:pb-8` no `<main>` de `lessons.html`: no celular sobra espaço para rolar o último botão para cima dos flutuantes.

**Como pegar isso de novo:** `tests/celular.spec.js` (iPhone 13) mede, com a página rolada até o fim, quanto do botão fica embaixo de `#yw-fab`/`#yw-board`.

**Por que aconteceu:** as outras páginas com a Yara têm o menu de baixo e `pb-32`; a folga foi pensada para o menu, não para os flutuantes.

---

## 2026-11-16 — "Ouvir o diálogo" quebrado no Agro 11 a 15 e no GPS 15 a 27

**Sintoma:** nas aulas mais novas do Agro English e do GPS Tronic, o botão de ouvir o diálogo falava frases repetidas, uma por cima da outra, ou cortava no meio, tudo com a mesma voz.

**Causa raiz:** o gerador apontava cada fala para um mp3 gravado (`/assets/audio/<aula>/sNN.mp3`), mas esses arquivos só existem para Agro 1 a 10 e GPS 9 a 14. O 404 caía num plano B do tocador (na aula-molde, `gpstronic_aula_09.html`) que disparava duas vezes (`onerror` e `play().catch`) e andava a fila por um tempo fixo de 2,6 s.

**Correção:** o tocador usa o `speakEnEnd` (`tts-en.js`), que avisa quando a fala termina: arquivo gravado, depois a voz da IA na voz do personagem, depois a do navegador. O gerador só escreve `mp3` na fala se o arquivo existir e sempre escreve a voz do personagem. O `speakEnEnd` também ganhou guarda contra a falha em dobro. Etiqueta do `tts-en.js` trocada para `som2`.

**Como pegar isso de novo:** `tests/dialogo-audio.spec.js` (cada fala uma vez, em ordem, sem pedir mp3 que não existe). A validação dos geradores recusa aula sem áudio gravado que aponte para arquivo.

**Por que aconteceu:** as aulas novas foram geradas sem a chave da OpenAI para gravar o áudio, e o plano B nunca tinha sido testado com o arquivo faltando.

---

## 2026-11-13 — Quando a IA falhava, a resposta era "200 OK" e sem prazo

**Sintoma:** com a OpenAI fora do ar (ou sem crédito), as rotas de IA de texto (`/api/chat`, quiz, tradução,
história…) respondiam **200** com `{error:{…}}`. O widget da Yara guarda na conversa toda resposta 200: a
mensagem "A IA não respondeu agora" voltava para a IA no próximo pedido como se a Yara tivesse dito aquilo. E
com a OpenAI travada, sem responder, a função ficava pendurada até a Vercel matar.

**Causa raiz:** o `callOpenAI` respondia `res.status(200)` no erro do provedor e não passava `timeout` ao
`https.request` (o `chatComplete` sempre teve 45 s).

**Correção:** erro do provedor responde **502** (mesmo corpo, mesma mensagem genérica), e o pedido à IA tem
prazo de 45 s; vencido, o pedido é desfeito e o aluno recebe 502. As páginas já liam a mensagem do corpo em
qualquer status. A cota do dia continua gasta quando a IA falha (ver relatório da caça).

**Como pegar isso de novo:** `node --test tests/seguranca-api.test.js` (IA com 500 → resposta não é 200 e não
vaza o texto do provedor; IA travada → 502 quando o prazo vence).

**Por que aconteceu:** "não quebrar a tela" virou "dizer que deu certo". Erro precisa de status de erro: é
o que o navegador usa para decidir o que guardar.

---

## 2026-11-13 — O envio de lição de casa não tinha limite nenhum

**Sintoma:** um aluno logado (ou um script com a sessão dele) podia mandar `POST /api/homework` sem parar:
cada envio grava até 20 KB na `homework_submissions` e aparece na lista do professor, que só mostra as 500
mais recentes.

**Causa raiz:** o balde `homework` existia em `RATE_LIMITS` (20 por dia no grátis, 100 no Pro, 200 no Super),
mas a rota nunca chamava o `checkRateLimit`.

**Correção:** a rota consulta o balde `homework` (por aluno, depois de validar o pedido) e responde 429 quando
estoura. Na aula, o `components.js` já mostra "Tentar de novo" para qualquer erro que não seja de login.

**Como pegar isso de novo:** `node --test tests/seguranca-api.test.js` (balde estourado: 429 e nada gravado;
balde livre: 200, contado por aluno).

**Por que aconteceu:** criar o limite e ligar o limite na rota eram dois passos, e só o primeiro foi feito.
Balde em `RATE_LIMITS` que nenhuma rota usa é sinal de rota sem limite.

---

## 2026-11-13 — Um POST com XP inventado punha qualquer aluno no topo do ranking

**Sintoma:** um aluno logado mandava `POST /api/db` com `xp: 10000000` e aparecia em 1º no ranking público
(`leaderboard.html`) na hora. Nada limitava quantas vezes por dia.

**Causa raiz:** o estado do aluno inteiro vem do navegador. O servidor só cortava o XP em 10 milhões, e o
`public_leaderboard` lê esse número direto do `user_state`.

**Correção:** cada salvar sobe o XP no máximo 2.000 acima do que estava guardado (`XP_MAX_POR_SALVAR`), e o dia
inteiro no máximo 20.000 (`XP_MAX_POR_DIA`, somado na `atividade_diaria`). Descer continua livre (recomeçar o
progresso). Uma aula inteira dá ~300 XP. Quem passa do teto não perde nada no aparelho: o `store.js` mescla pelo
MAIOR e manda o total de novo; o servidor alcança aos poucos. Se o estado anterior não pôde ser lido, nada é
cortado. O cálculo do XP continua no navegador (ver relatório da caça).

**Como pegar isso de novo:** `node --test tests/seguranca-api.test.js` (um salvar com 10 milhões e 40
salvares seguidos no mesmo dia).

**Por que aconteceu:** número que o aluno controla e que todo mundo vê (ranking) precisa de teto no servidor.

---

## 2026-11-13 — Qualquer professor lia a lição de casa de todos os alunos do site

**Sintoma:** uma conta com papel `teacher` abria `teacher_homework.html` (ou chamava `GET /api/homework`) e
recebia as últimas 500 lições de casa do site inteiro: nome, id e respostas de alunos que nunca entraram na
turma dele. Com `?userId=<id>` lia qualquer aluno.

**Causa raiz:** a rota só conferia o papel (`requireRole(['admin','teacher'])`) e consultava a tabela com a
chave de serviço, sem filtro. O painel novo do professor (`/api/professor/*`, 19/out) recorta tudo pela
`turma_alunos`; esta rota mais antiga ficou de fora.

**Correção:** o admin continua vendo tudo. O professor vê só quem está na turma dele (`turma_alunos` com o
`professor_id` da sessão); pedir um `userId` de fora da turma devolve lista vazia.

**Como pegar isso de novo:** `node --test tests/seguranca-api.test.js` (professor com uma aluna na turma não
vê a outra, nem pedindo pelo id; admin vê as duas; aluno recebe 403).

**Por que aconteceu:** quando uma regra de acesso nova entra ("o servidor filtra sempre pela turma"), toda
rota que lê a mesma tabela precisa ser revista, não só as rotas novas.

---

## 2026-11-13 — A entrevista por voz gastava o dobro dos minutos do aluno

**Sintoma:** um aluno Super que fazia uma simulação de entrevista de 2 minutos (`entrevista.html`) perdia 4
minutos da cota do mês. O freio de gasto do site também via o dobro.

**Causa raiz:** ao desligar, a página manda o `/api/conversa-uso` (que liquida a reserva da ligação) e logo
depois pede a devolutiva em `/api/conversa-feedback` com o mesmo uso. A rota da devolutiva gravava o custo de
novo, numa linha nova (`gravarUsoVoz`). O comentário dizia "se o aluno ficou na página, esta é a via", mas a
página manda o relato em todo desligamento. De quebra, a devolutiva gravava o custo que o navegador mandasse,
mesmo sem ligação nenhuma.

**Correção:** a devolutiva não grava mais custo. Quem mede a ligação é só o `/api/conversa-uso`.

**Como pegar isso de novo:** `node --test tests/seguranca-api.test.js` (token, relato de 2 minutos e
devolutiva: a cota conta 2 minutos; devolutiva com custo inventado não grava nada).

**Por que aconteceu:** duas rotas gravando a mesma medição. Cada número precisa de um único caminho até o
banco.

---

## 2026-11-13 — Um relato de voz inventado desligava a voz do site inteiro

**Sintoma:** qualquer aluno logado (até do plano grátis, que nunca ligou) mandava um `POST /api/conversa-uso`
dizendo ter gasto 5 milhões de tokens de cada tipo. O servidor gravava US$ 166 de custo, o freio mensal do
site (`VOZ_TETO_USD_MES`, US$ 50) disparava e todo aluno Super recebia "A voz está temporariamente
indisponível" até o mês seguinte.

**Causa raiz:** os tokens e a duração da ligação vêm do navegador. O `liquidarReservaVoz` usava
`Math.max(custo do navegador, piso)` sem teto, e os segundos do navegador (até 2 h) passavam por cima da
reserva. Sem reserva aberta, o relato era gravado do jeito que veio (`gravarUsoVoz`), mesmo que nenhum token
tivesse sido emitido.

**Correção:** a liquidação nunca passa do tempo reservado, e o custo do navegador conta até
`VOZ_USD_POR_MIN_TETO` (padrão US$ 1 por minuto reservado, 50 vezes o piso). Relato sem reserva aberta só é
gravado para o admin (o único que liga sem reserva). Assim, a ligação de teste de 3 minutos vale no máximo
US$ 3.

**Como pegar isso de novo:** `node --test tests/seguranca-api.test.js` (relato forjado sem ligação e com
reserva de 3 minutos; depois a aluna Super ainda consegue o token).

**Por que aconteceu:** número que vem do navegador e entra numa conta que trava o site inteiro precisa de
teto no servidor, não só de piso. O piso protegia contra quem informa pouco; ninguém pensou em quem informa
demais.

---

## 2026-11-13 — As letras de música pulavam o limite com uma barra no fim do endereço

**Sintoma:** `GET /api/lyrics-search/?q=…` (com barra) ou `/api/lyricsX?…` respondia 200 e chamava o
lyrics.ovh quantas vezes alguém quisesse, mesmo com o limite do dia estourado.

**Causa raiz:** o portão de limite procura a rota pelo endereço EXATO (`AI_ROUTE_KEYS.get(url)`), mas as
duas rotas de letra casavam com `url.startsWith('/api/lyrics-search')` e `url.startsWith('/api/lyrics')`.
Qualquer endereço que só começasse igual passava pelo handler sem passar pelo portão.

**Correção:** as duas rotas comparam o endereço exato (`url === '/api/lyrics-search'`, `url === '/api/lyrics'`).
O Music Lab já chamava exatamente esses endereços.

**Como pegar isso de novo:** `node --test tests/seguranca-api.test.js` (com todo balde estourado, nenhuma
variante do endereço chega ao lyrics.ovh).

**Por que aconteceu:** rota com limite e o portão de limite precisam casar o endereço do mesmo jeito. Rota que
custa (IA ou serviço de fora) nunca usa `startsWith`.

---

## 2026-11-13 — Story Time: palavra digitada com apóstrofo ou HTML quebrava a tela

**Sintoma:** no Story Time, o aluno digitava "don't" em "Add your own word": a palavra aparecia, mas o ✕
não a tirava mais (erro de JavaScript no clique). Digitando `<b>oi</b>` ou uma tag de imagem, o HTML
entrava na página, na lista escolhida e na linha "palavras usadas" da história.

**Causa raiz:** `updateSelectedDisplay()` e `showStory()` montavam o `innerHTML` com a palavra crua, e o
✕ era `onclick="toggleWord('${w}')"`: o apóstrofo fechava a string do onclick.

**Correção:** a palavra passa por `escStory()` antes do `innerHTML`, e o ✕ remove pela posição
(`toggleWord(selectedWords[i])`), sem colocar o texto do aluno dentro do atributo.

**Como pegar isso de novo:** `tests/story-time.spec.js` adiciona "don't" e tira pelo ✕, e adiciona HTML
e confere que nenhuma tag nasce na escolha nem na história.

**Por que aconteceu:** o padrão `onclick="fn('${texto}')"` foi copiado de onde o texto era fixo (as
palavras sugeridas) para onde o texto vem do aluno. Texto do aluno ou da IA nunca vai cru para
`innerHTML` nem para dentro de um atributo `onclick`: use o índice ou `data-*` escapado.

---

## 2026-11-13 — A Preparação só deixava gravar 3 vezes por dia no plano grátis

**Sintoma:** na página de Preparação, o aluno do plano grátis gravava 3 frases e, na 4ª gravação do
dia, recebia "Muitas mensagens seguidas" / "Limite diário do plano grátis atingido". O PR #41 prometia
40 gravações por dia. Quem paga gastava duas cotas por gravação.

**Causa raiz:** o portão de IA (o bloco do `api/index.js` que conta o uso antes de toda rota de IA)
contava o `/api/transcribe` no balde `transcribe` (grátis: 3/dia), sem ler o corpo. Depois o handler lia
`uso: 'preparacao'` e contava de novo, no balde `transcribe-prep` (grátis: 40). O `checkRateLimit` só
evita contar duas vezes quando o nome do balde é o mesmo; aqui eram dois nomes. O teste do PR #41
só conferia o texto do código com regex, então não viu o portão.

**Correção:** o portão continua conferindo CSRF e identidade no `/api/transcribe`, mas não conta: quem
conta é o handler, que já sabe o `uso`. A Preparação gasta só o `transcribe-prep`; as outras gravações,
só o `transcribe`.

**Como pegar isso de novo:** `tests/cota-da-ia.test.js` roda o `api/index.js` com um Supabase falso que
conta os baldes de verdade: 4 gravações da Preparação passam e só o `transcribe-prep` é gasto; quem paga
gasta uma cota; a 4ª gravação comum ainda recebe 429.

**Por que aconteceu:** o portão foi posto depois dos handlers e supõe que cada rota usa o mesmo balde
que ele. Toda rota cujo handler escolhe outro balde (pelo corpo ou por conta própria) gasta em dobro.
Rota nova com balde próprio: confira o `AI_ROUTE_KEYS` e teste com contagem de verdade, não com regex.

---

## 2026-11-13 — O Dia 2 da trilha (Game) não fechava em inglês, francês e nos cursos

**Sintoma:** no Dia 2 de uma lição da Trilha (fora do turco), o aluno jogava o jogo da lição (Speed, Scramble ou
Typing) até o fim e ficava preso na tela de resultado: só havia "Refazer", o botão para outro jogo e "Learning
Path". O "✅ Continue to Next Step" nunca aparecia, o Dia 2 nunca era gravado e, com a regra dos 4 dias, nenhuma
lição de inglês, francês ou dos cursos podia ser concluída pela trilha.

**Causa raiz:** desde que o Game passou a usar o vocabulário da lição (`showGameStep`), o passo do dia se chama
`game`, mas o jogo avisa o fim com o nome dele (`markToolDone(id, 'speed')`). O `markToolDone` só mostrava o
"Continue" quando os dois nomes eram iguais. O turco não tinha o problema porque o jogo dele chama
`guidedGameDone()`. Antes de 12/nov o Dia 4 sozinho fechava a lição, e isso escondia o buraco.

**Correção:** no modo guiado, quando o passo é `game` e termina um dos jogos da lição (speed, scramble, typing), o
`markToolDone` marca o game como feito e mostra o "Continue", como nos outros passos.

**Como pegar isso de novo:** `tests/trilha-dias.spec.js` (joga o Speed do Dia 2 da lição 3 até o fim e fecha o dia).

**Por que aconteceu:** o passo e a ferramenta que o executa deixaram de ter o mesmo nome, e não havia teste que
fizesse um dia da trilha do começo ao fim.

---

## 2026-11-13 — O "Plano de hoje" mandava refazer lições que a Trilha já dava como feitas

**Sintoma:** quem terminou lições no formato antigo (a lição inteira de uma vez, antes das minilições) via na home
e no `study_plan.html` "Trilha: mini-lição 1 · Aula 1", enquanto a Trilha (`learn.html`) mostrava essas lições
concluídas e retomava na primeira pendente.

**Causa raiz:** o `proximaMini` do `plano-hoje.js` só olhava a lista `completedMinis`. Lição terminada no formato
antigo não tem os dias gravados, só o `completedLessons`, e a regra da trilha (`Store.isTrailLessonDone`) conta
essas lições como feitas.

**Correção:** o `proximaMini` recebe a regra da trilha (`Store.isTrailLessonDone(id, 'en')`) e pula a lição que a
trilha dá como concluída. Sem o `Store` na página, continua como era.

**Como pegar isso de novo:** `tests/plano-hoje.test.js` (roda o `store.js` e o `plano-hoje.js` de verdade com um
aluno do formato antigo; está no `npm run test:security`).

**Por que aconteceu:** a "próxima lição" é calculada em três lugares (trilha, cartão "Continue" e plano da home), e
só a trilha foi atualizada quando a regra dos 4 dias entrou. Quem calcula progresso pergunta ao `store.js`.

---

## 2026-11-13 — Desafio da Yara colava como HTML o que o aluno e a IA escreviam

**Sintoma:** no Desafio da Yara (o chefe no fim de cada capítulo da Trilha, `lessons.html?boss=…`), uma mensagem
com `<img src=x onerror=…>` virava uma imagem de verdade e o código rodava. O mesmo valia para a resposta da IA
e para o texto final de avaliação ("Capítulo dominado!" / "Quase lá!").

**Causa raiz:** o `appendBossMsg` montava o balão com `innerHTML` e `${text}` cru, e o `finishBossChallenge`
fazia o mesmo com o `feedback` da IA. O chat do Dia 4 (`appendChatMsg`) já usava `textContent`; o do chefe ficou
de fora.

**Correção:** os balões e o texto da avaliação entram por `textContent`. O HTML fixo (ícone, classes) continua igual.

**Como pegar isso de novo:** `tests/trilha-dias.spec.js` (manda `<img onerror>` como aluno e como IA, até a
avaliação final, e confere que nada vira HTML).

**Por que aconteceu:** cada chat da página tinha a sua função de balão, e a regra "texto do usuário ou da IA
nunca vai cru para `innerHTML`" foi aplicada em uma e esquecida na outra.

---

## 2026-11-13 — Trilhas de curso ignoravam a regra dos 4 dias

**Sintoma:** nas trilhas de curso (Agro, GPS Tronic, Intermediário, Entrevista e Medicina), quem tinha feito só
o Dia 4 de uma lição antes de 12/nov via os 4 dias com ✓, a barra contava 4 dias e o "Começar" pulava para a
lição seguinte. Na trilha de inglês (`learn.html`) e na de francês, a mesma lição aparecia com só o Dia 4 feito.

**Causa raiz:** o `miniDone` dessas 5 páginas olhava a lista crua `completedLessons` antes dos dias. Até 12/nov,
o Dia 4 sozinho gravava a lição nessa lista. A regra dos 4 dias entrou no `store.js` (`isTrailLessonDone`)
e no `learn.html`/`learn_fr.html`, mas as páginas de curso ficaram com a lógica antiga.

**Correção:** o `miniDone` das 5 páginas usa `Store.isTrailLessonDone(id) || Store.isMiniDone(id, dia)`, igual
ao `learn_fr.html`. Quem terminou a lição no formato antigo (sem nenhum dia gravado) continua com os 4 dias feitos.

**Como pegar isso de novo:** `tests/trilha-dias.spec.js` (abre as 5 trilhas com o registro antigo do Dia 4).

**Por que aconteceu:** a mesma regra estava copiada em 7 páginas. Regra de progresso mora num lugar só
(`store.js`) e as páginas só perguntam a ele.

---

## 2026-11-13 — Fazer só o Dia 1 da trilha fechava a lição inteira

**Sintoma:** o aluno fazia o Dia 1 (Listen & Quiz) de uma lição da Trilha, acertava 60% ou mais do quiz e via
"🏆 Lesson Complete!" no lugar de "Day 1 Complete". De volta à trilha, os Dias 2, 3 e 4 apareciam feitos, a
lição contava como concluída e a retomada pulava para a lição seguinte.

**Causa raiz:** o `renderQuizFinish` do `lessons.html` chamava `Store.completeLesson` sempre que o quiz passava
de 60%, também no modo guiado. Logo depois, o `guidedLessonComplete` chamava `Store.completeMini(id, 1)`. Como
ainda não havia nenhum dia gravado, o `isTrailLessonDone` caía no marcador antigo (`completedLessons`), achava
que era uma lição terminada no formato antigo e o `completeMini` gravava os 4 dias de uma vez.

**Correção:** no modo guiado o quiz não marca mais a lição (nem mostra "Lição concluída!"): quem fecha a lição
é o `guidedLessonComplete`, com os 4 dias. O modo livre (sem `guided=1`) continua como era.

**Como pegar isso de novo:** `tests/trilha-dias.spec.js` (faz o Dia 1 no modo guiado e volta para a trilha).

**Por que aconteceu:** a regra dos 4 dias entrou no `store.js` com uma ponte para o progresso antigo
("sem nenhum dia gravado, vale o `completedLessons`"), mas o quiz continuava escrevendo esse mesmo marcador.
Marcador de compatibilidade não pode continuar sendo escrito pelo fluxo novo.

---

## 2026-11-13 — O lembrete diário prometia salvar uma sequência que já tinha acabado

**Sintoma:** aluna que parou de estudar há duas semanas com 12 dias seguidos recebia todo dia, às 19h, o
e-mail "🔥 Sua streak está em perigo! (streak de 12 dias!) … Sua streak de 12 dias expira à meia-noite!".
Quando voltava ao app, a sequência estava em 0.

**Causa raiz:** a sequência só é recalculada no navegador (`resolverStreak` no `store.js`). O banco guarda o
`streakDays` do último dia em que o aluno abriu o app. O `/api/send-reminders` lia esse número cru, sem olhar
a data da última prática, e ainda sorteava mensagens que falam de streak para quem não tem mais nenhuma.

**Correção:** `sequenciaParaSalvarHoje(d, hoje)` aplica no servidor as regras do `resolverStreak` (última
prática ou dia coberto ontem; com um dia de falta, só com 🧊). O assunto e a frase "expira à meia-noite" usam
esse número. Quem já perdeu a sequência recebe só a mensagem que não fala de streak.

**Como pegar isso de novo:** `tests/lembrete-streak.test.js` roda o cron com relógio falso e quatro alunas
(sumida, praticou ontem, faltou com 🧊, faltou sem 🧊), em várias rodadas por causa do sorteio.

**Por que aconteceu:** número derivado (a sequência) salvo como se fosse fato. Quem lê o `streakDays` do banco
precisa reavaliá-lo contra a data, do mesmo jeito que o navegador faz ao abrir.

---

## 2026-11-13 — Quem usava a IA à noite ficava bloqueado na manhã seguinte

**Sintoma:** o visitante usava os 3 usos de IA às 22h. Na manhã seguinte o app mostrava "3 chats left today",
mas toda mensagem para a Yara falhava ("A conversa está indisponível") até as 21h.

**Causa raiz:** dois relógios para o mesmo limite. O navegador zera o contador (`aiUsageToday`) à meia-noite
de Brasília (`capyHojeBR`). O servidor (`checkRateLimit` no `api/index.js`) montava o balde com o dia UTC,
que vira às 21h de Brasília: os usos das 21h às 24h caíam no balde do dia seguinte.

**Correção:** o balde do servidor usa `diaBrasil()`, o mesmo dia do navegador. O tempo de espera do contador
em memória (`retryAfter`) passou a contar até a meia-noite de Brasília. **Mudança de regra:** o limite do
servidor renova à meia-noite de Brasília, não mais às 21h.

**Como pegar isso de novo:** `tests/limite-ia-dia-br.test.js` (relógio falso: uso às 22h e volta de manhã;
21h30 ainda é o mesmo dia; tempo de espera até a meia-noite).

**Por que aconteceu:** `toISOString().slice(0, 10)` é o dia de Greenwich. Todo "dia" que o aluno sente
(limite, sequência, desafio do dia) tem que ser o dia de Brasília, nos dois lados.

---

## 2026-11-13 — Com a página aberta na virada do dia, o freeze não protegia a sequência

**Sintoma:** aluno com 🧊 Streak Freeze (80 🫐) faltou um dia, deixou a página aberta desde a noite anterior e
estudou depois da meia-noite: a sequência recomeçou em 1 e o freeze continuou no bolso, sem uso.

**Causa raiz:** o freeze só é conferido no `resolverStreak`, que roda ao ABRIR o app (`checkDailyReset`). O
`activateStreak` olhava o buraco entre a última prática e hoje e, com dois dias de distância, recomeçava em 1
sem passar pelo freeze.

**Correção:** o `activateStreak` chama o `resolverStreak` (que é idempotente) antes de contar o dia. Com
freeze, a sequência continua; sem freeze, recomeça em 1 como antes.

**Como pegar isso de novo:** `tests/sequencia-xp.test.js` ("página aberta na virada do dia"), com o relógio
falso avançando no meio do teste.

**Por que aconteceu:** regra de "virada do dia" amarrada ao carregamento da página. Quem estuda à noite deixa
a aba aberta; toda regra que depende do dia tem que valer também no momento da ação.

---

## 2026-11-13 — Relógio adiantado zerava a sequência de quem estudou

**Sintoma:** aluno com o celular alguns minutos adiantado estudava às 23h55. O celular gravava a prática
como "amanhã". Quando o relógio voltava ao certo, ou quando o estado chegava ao computador (que está com a
hora certa), a sequência de dias ia a zero, e praticar de novo recomeçava em 1.

**Causa raiz:** `resolverStreak` tratava data de prática no futuro (`gap < 0`) como dado inválido e zerava
`streakDays`. O `activateStreak` também recomeçava em 1 nesse caso. O merge entre aparelhos leva a data mais
recente, então a data do futuro se espalhava para os outros aparelhos do aluno.

**Correção:** `trazerDatasParaHoje(hoje)`, chamado no `resolverStreak` e no `activateStreak`: data de prática
(ou de freeze) depois de hoje vira hoje. A prática aconteceu de verdade, no máximo agora, então conta como
"praticou hoje". A migração antiga já fazia o mesmo com o rótulo UTC.

**Como pegar isso de novo:** `tests/sequencia-xp.test.js` (3 testes de relógio adiantado, com o `store.js`
real e relógio falso).

**Por que aconteceu:** data que vem do relógio do aparelho não é confiável. Toda conta de "quantos dias
desde" precisa decidir o que fazer com uma data no futuro em vez de tratá-la como erro e apagar progresso.

---

## 2026-11-13 — Trocar de aba na lição pagava o XP do Quiz e do Listen de novo

**Sintoma:** no `lessons.html`, depois de terminar o Quiz (ou o Listen), bastava clicar em outra aba e
voltar: a tela "Quiz Concluído!" aparecia de novo e o XP da rodada era somado outra vez, a cada clique.
Três idas e voltas transformavam 20 XP em 80. Dava para subir de nível sem responder nada.

**Causa raiz:** quem pagava o XP era a função que DESENHA a tela de fim (`renderQuizFinish`,
`renderListenFinish`). Trocar de aba chama `renderQuiz()`/`renderListen()`, que, com a rodada já
terminada, redesenham a tela de fim, e com ela o pagamento.

**Correção:** as duas telas de fim recebem `concluiuAgora`. Só o momento em que a última resposta é dada
passa `true` e paga (XP, `markToolDone`, streak, lição concluída, comemoração). Redesenhar só mostra.
O "🔄 Refazer" continua pagando a nova rodada, porque é prática de verdade.

**Como pegar isso de novo:** `tests/xp-uma-vez.spec.js` termina o Quiz e o Listen e troca de aba três
vezes, conferindo que o XP não muda.

**Por que aconteceu:** função de desenhar com efeito colateral. Tela que pode ser redesenhada (troca de
aba, voltar, atualizar) não pode pagar nada; o pagamento fica no evento que só acontece uma vez.

---

## 2026-11-14 — "Zerar progresso" não zerava (e, para quem tem conta, voltava)

**Sintoma:** em Configurações, o pai respondia a conta, confirmava "All XP, badges, and streaks will be lost",
via "Progress reset!" e o XP continuava lá. Na página de Progresso, quem tem conta zerava e, ao recarregar,
tudo voltava (às vezes sim, às vezes não).

**Causa raiz:** as duas páginas só apagavam `capyYaraState` do aparelho. O `settings.html` chamava
`Store.init()` em seguida, e o `init()` sem estado salvo regravava o estado que ainda estava na memória: não
zerava nada. No `progress.html`, o recarregar postava um estado zerado ao mesmo tempo em que o merge lia o
servidor; se a leitura chegasse antes, o merge trazia tudo de volta. Com o servidor agora recusando baixar o
progresso sem pedido explícito, nem essa corrida sobraria.

**Correção:** `Store.resetProgress()` zera a memória e o aparelho e manda `reset: true` ao servidor (o único
jeito de baixar o progresso salvo); as duas páginas usam ela e avisam o aluno se o servidor não confirmar.

**Como pegar isso de novo:** `node --test tests/sincronizacao.test.js` ("zerar progresso de quem tem conta"),
no `npm run test:security`.

**Por que aconteceu:** "zerar" foi escrito como "apagar a chave do localStorage", que só funcionava quando o
progresso morava apenas no aparelho. Com servidor no meio, zerar é uma operação do servidor.

---

## 2026-11-13 — Abrir o app num aparelho novo podia zerar o progresso salvo na conta

**Sintoma:** o aluno com conta abria o site num aparelho novo (ou depois de limpar o navegador) e o XP, as
frutinhas, os freezes e as aulas criadas por ele voltavam ao começo, inclusive nos outros aparelhos.

**Causa raiz:** o `store.js` postava o estado inteiro antes de ler o servidor. Sem estado salvo, o `init()`
chamava `save()` com envio ligado e mandava o estado zerado; o `syncPlanFromServer()` também chamava `save()`
assim que o `/api/me` respondia, muitas vezes antes do `GET /api/db` do merge. O merge depois só recuperava o
que entra por MAIOR/UNIÃO; frutinhas gastas, freezes, aulas criadas e metas ficavam zerados. Só escapava
quando o CSRF da aba ainda não tinha carregado (o POST levava 403).

**Correção:** até o merge terminar, o `save()` grava só no aparelho e marca `_postPendente`; o merge espera o
`Auth.ready()` (sessão verificada e CSRF da aba), lê o servidor e só então posta. Aparelho sem estado próprio
usa o estado do servidor como base (o plano continua vindo do `/api/me`). Se o merge falhar, o próximo
`save()` tenta de novo (no máximo a cada 15 s). Visitante não posta mais (o servidor respondia 401).

**Como pegar isso de novo:** `node --test tests/sincronizacao.test.js` ("aparelho sem estado salvo não manda
um estado zerado"), no `npm run test:security`.

**Por que aconteceu:** o `postar:false` foi colocado no reset diário e na migração, mas o `init()` e o
`syncPlanFromServer()` continuaram postando. Regra: com estado inteiro, ninguém escreve antes de ler.

---

## 2026-11-13 — Uma aba velha ou um aparelho atrasado apagava aulas e XP no servidor

**Sintoma:** o aluno estudava no celular e, depois de abrir o computador (ou uma aba esquecida aberta havia
dias), as aulas feitas no celular sumiam e o XP voltava atrás. Às vezes voltavam sozinhas no aparelho certo,
às vezes não voltavam mais.

**Causa raiz:** o `POST /api/db` grava o estado **inteiro** que o navegador manda, sem conferir versão. Quem
postasse por último ganhava: uma aba aberta com o estado de ontem, um aparelho que ainda não tinha lido o
servidor, ou dois POSTs que chegavam fora de ordem.

**Correção:** o servidor junta o que chega com o que já estava (`progressoQueSoSobe`): XP fica com o maior; as
aulas, mini-aulas, medalhas, chefes vencidos, baús e itens comprados ficam com a união. O resto continua "o
último vale" (frutinhas são saldo; a sequência pode zerar). Zerar o progresso de propósito manda `reset: true`.

**Como pegar isso de novo:** `node --test tests/sincronizacao.test.js` ("aparelho atrasado não apaga", "estado
zerado não apaga"), no `npm run test:security`.

**Por que aconteceu:** "o último vale" só é seguro com um aparelho e uma aba. O merge do navegador protegia a
leitura, mas a escrita continuava trocando tudo. Junção sem trava ainda pode perder um item se dois POSTs
chegarem no mesmo instante (ler e gravar não é atômico); para fechar isso de vez é preciso uma função no banco.

---

## 2026-11-13 — Da aula 26 em diante, o progresso da trilha não chegava ao servidor

**Sintoma:** quem fez mais de 25 aulas da trilha (100 mini-aulas) continuava vendo tudo no próprio aparelho,
mas noutro aparelho, ou depois de entrar de novo, as aulas novas tinham sumido. O painel do professor também
parava de mostrar a atividade desse aluno.

**Causa raiz:** o `POST /api/db` passa o estado pelo `sanitizeStoredJson`, que cortava **toda** lista em 100
itens e todo objeto em 100 chaves. As mini-aulas novas entram no fim do `completedMinis`, então eram justamente
elas que caíam. O aparelho não percebia: o merge junta o que o servidor tem com o que ele já tinha.

**Correção:** o `sanitizeStoredJson` ganhou um limite (`maxItens`, padrão 100 para formulários); o estado do
aluno usa 5000 (a trilha tem 319 aulas × 4 mini-aulas; o corpo já é limitado a 256 KB).

**Como pegar isso de novo:** `node --test tests/sincronizacao.test.js` ("lista de progresso com mais de 100
itens"), no `npm run test:security`.

**Por que aconteceu:** o limite foi pensado para texto de formulário e aplicado ao estado inteiro. Corte
silencioso de dado do aluno precisa de teste com um aluno avançado, não só com um aluno novo.

---

## 2026-11-07 — O chat da lousa nunca usou a resposta da IA

**Sintoma:** no `quadro.html`, o professor pedia "5 frases sobre viagem" e recebia sempre as mesmas
frases (as "VIAGEM 1, 2, 3…"), qualquer que fosse o pedido. Elas ainda eram coladas no quadro como se
fossem a resposta.

**Causa raiz:** desde que o chat entrou (18/out), a rota `/api/quadro-ai` respondia pelo `callOpenAI`,
que devolve o envelope antigo `{candidates:[{content:{parts:[{text}]}}]}`. A lousa procura `cards` e
`reply` no corpo; como não achava, caía no `generateLocalFallbackCards()` em silêncio. O fallback
escondia o erro: na tela, "funcionava".

**Correção:** a rota usa o `chatComplete` (modo JSON), confere o que o modelo mandou
(`cartoesDaLousa`: até 12 cartões, só texto) e responde `{ reply, cards }`. Se a IA falha, responde
502 com uma mensagem. A lousa mostra as frases prontas com um aviso e não cola sozinha. O texto da IA
no chat entra por `textContent`. Testes: `tests/quadro-ai.test.js` e `tests/quadro-chat.spec.js`.

**Regra:** rota que o navegador lê como JSON próprio não pode usar o `callOpenAI` (ele só serve a quem
lê o envelope `candidates`). E fallback silencioso precisa de aviso na tela: senão o erro nunca aparece.

---

## 2026-11-13 — A trilha mandava quem tem conta de volta para o teste de nível em outro aparelho

**Sintoma:** o aluno se cadastrava e fazia o onboarding no computador; ao abrir a Trilha (`learn.html`) no
celular, caía no teste de nível, toda vez, até refazer ou pular o teste (e aí o selo virava "Starter").
Quem acabava de criar a conta e ainda não tinha feito o onboarding também caía no teste, e não no onboarding.

**Causa raiz:** o `learn.html` decidia "já fez o teste?" só pelo `localStorage.capyPlacementDone`, que é do
aparelho, e decidia na hora, antes de o `Auth.checkOnboarding()` (assíncrono) responder. O perfil no
servidor (`onboarding_complete`, `english_level`) nunca entrava na conta.

**Correção:** visitante sem o teste continua indo direto para o teste. Quem tem conta espera o
`checkOnboarding()`: sem onboarding, vai para o onboarding; com onboarding, o perfil vale pelo teste. A
página marca o `capyPlacementDone` e, se o aparelho não tiver nível, usa o `english_level` do perfil para o selo.

**Como pegar isso de novo:** `tests/trilha-teste-de-nivel.spec.js` (aparelho novo com conta, nível já
salvo no aparelho, visitante, convidado antigo, conta sem onboarding).

**Por que aconteceu:** marca de "já fiz" guardada no `localStorage` vale por aparelho, não por pessoa. Toda
marca dessas que bloqueia uma página precisa olhar também o que o servidor sabe do aluno.

---

## 2026-11-13 — Provas finais do GPS e do Agro abriam sem estilo nenhum

**Sintoma:** `gpstronic_prova.html` e `agro_prova.html` abriam como texto cru, sem cores, sem layout e com
quadradinhos no lugar dos ícones. Na mesma varredura: a foto da Yara na barra lateral do `lessons.html` dava 404.

**Causa raiz:** as duas provas pediam `assets/css/tailwind.css`, arquivo que nunca existiu (entrou assim
em 3d71819), e o Font Awesome do cdnjs, que a CSP bloqueia (`style-src` só aceita o próprio site e o Google
Fonts). O `lessons.html` apontava para `capy Yara teacher generated pic.png`, que saiu do repositório na
sincronização com a produção (565f43a). Nada no build nem nos testes conferia se o arquivo pedido existe.

**Correção:** Tailwind do CDN, como as outras páginas; Font Awesome 6.4.0 servido pelo próprio site em
`assets/vendor/` (CSS + as duas fontes usadas); `assets/**/*.woff2` no `builds` do `vercel.json`, senão as
fontes não subiriam (mesma armadilha do favicon); a foto virou `yara-quadrado-v1.jpg`.

**Como pegar isso de novo:** `tests/arquivos-do-deploy.test.js` (no `npm run test:security`, roda no CI)
confere que todo `src`/`href` local das páginas e todo `url()` dos CSS existe **e** entra na lista branca
do `vercel.json`.

**Por que aconteceu:** um arquivo que falta não quebra nada na hora; a página só fica feia. E a varredura da
produção (`page.on('requestfailed')` + respostas 4xx) só roda quando alguém lembra.

---

## 2026-11-09 — Typing da lição cobrava outra palavra

**Sintoma:** no Typing da lição 1 (`lessons.html`), a tela pedia "Informação". O aluno digitava
"information" e levava erro; as letras da correção mostravam "w-a-t-e-r". O 💡 Hint também dava as
letras de outra palavra.

**Causa raiz:** o `renderTyping()` mostra os cartões embaralhados (`shuffledVocab`, até 15), mas o
`checkTyping()` e o `useTypeHint()` liam `currentLesson.vocab[typeIdx]`, na ordem original. Com
qualquer embaralhamento, a palavra da tela e a palavra cobrada eram diferentes. O fim do Typing
também usava a lista inteira: numa lição com mais de 15 palavras, ele tentaria um 16º cartão que não
existe. Estava assim desde o código original. Ouvir, Speed e Vocab já usavam a mesma lista para
mostrar e conferir.

**Correção:** `typingVocab()` é a lista única do Typing (mostrar, conferir, dica e fim).
`tests/typing.spec.js` embaralha de propósito e confere os três pontos. Os testes falham no código
antigo.

**Regra:** exercício que embaralha precisa ler a mesma lista em tudo: mostrar, conferir, dica e fim.

---

## 2026-11-07 — Toda aula gerada do GPS e do Agro pedia a escrita da aula 09

**Sintoma:** no homework da Agro 13 (comparativos), a última tarefa pedia "Escreva 5 passos para o
cliente reiniciar o monitor", e a Parte 2 do treino falava em "forma certa do imperativo". O mesmo
texto aparecia nas 33 aulas montadas pelos geradores (GPS 10–27, Agro 01–15).

**Causa raiz:** os dois geradores copiam o molde (`gpstronic_aula_09.html`) e trocam só o que conhecem.
O título da Parte 2, a dica e a tarefa de escrita eram textos fixos da aula 09 que nenhum passo trocava,
e a validação não olhava o texto do homework.

**Correção:** `scripts/lib/homework-plus.mjs` troca esses textos em todas as aulas (escrita da própria
aula ou um pedido neutro com os padrões dela) e o `validar()` dos dois geradores falha se o texto da
aula 09 voltar. `tests/homework-plus.test.js` confere as 33 aulas.

**Regra:** texto que vem do molde e não passa por nenhuma troca precisa de uma checagem no validador.

---

## 2026-11-02 — Os cabeçalhos de segurança do `vercel.json` nunca chegaram às páginas

**Sintoma:** depois de publicar o PR #1 (CSP estrita nas páginas de login, conta, admin e professor),
`curl -sD - https://www.capyenglish.com.br/account.html` não trazia CSP, `X-Frame-Options` nem
`nosniff`. Só o `/` trazia.

**Causa raiz:** o `vercel.json` usa `builds` + `routes`, o formato antigo. Nesse formato a Vercel
ignora o bloco `headers` sem avisar: o deploy passa e os cabeçalhos simplesmente não saem. O `/` tinha
os cabeçalhos porque a rota dele (`^/$` → `landing.html`) já os levava. Os testes liam o `headers` e
ficavam verdes; ninguém tinha olhado a resposta de verdade.

**Correção:**
- `npm run headers` (`scripts/cabecalhos-para-routes.js`) copia cada regra do `headers` para uma rota
  `continue: true` no começo de `routes`;
- um teste falha se as rotas ficarem desatualizadas;
- antes de ligar, as 259 páginas foram abertas no Chromium com a CSP que vão receber.

**Como pegar isso de novo:**
```bash
curl -s -D - -o /dev/null https://www.capyenglish.com.br/account.html | grep -iE 'content-security|x-frame'
npm run headers -- --check
```

**Regra:** cabeçalho de segurança só conta depois de visto na resposta da produção (ou do Preview),
não no arquivo de configuração.

---

## 2026-10-19 — Curso de francês: pronúncia escrita em todo canto e voz do navegador

**Sintoma:** as aulas de francês mostravam a pronúncia entre colchetes ("Bonjour [bon-JUR]") e a voz
variava de aparelho para aparelho (e ficava muda no iPhone com a chave de silencioso).

**Causa raiz:** a pronúncia estava em **cinco lugares** ao mesmo tempo: o campo `phon` (vocabulário e Speak),
colchetes dentro de textos (verbos, expressões, quizzes, padrões), uma coluna inteira da tabela de horas da
trilha, o texto fixo dos padrões e as folhas em PDF. A voz vinha do `tts-fr.js`, que usava a voz do navegador.
Quizzes de "como se pronuncia?" tinham a pronúncia escrita como alternativa.

**Correção:** `scripts/fr-sem-pronuncia.mjs` roda nos dois geradores e a geração falha se sobrar colchete.
O `tts-fr.js` usa a voz da OpenAI (`lang=fr`) e pula o que está entre parênteses.

**Armadilhas que me pegaram ao limpar (ficam aqui para a próxima vez):**
- Tirar colchete de texto **sem olhar a estrutura**: `WO1_DATA[si]` virou `WO1_DATA` e quebrou o JavaScript.
  O limpador só mexe em dados e em texto fixo, nunca em código.
- Limpar a resposta certa (`a`) e **esquecer as alternativas** (`opts`, uma lista de textos): o quiz ficava sem
  resposta certa. `confere()` valida resposta dentro das alternativas e alternativa vazia.
- Arrumar a pontuação junto: em francês o espaço antes de `?` e `!` é o correto, e não pode sumir.
- A trilha lê `data/lessons/<id>.json`, e não o `lessons_fr_data.js`: sem rodar `build-lesson-data.js` nada muda.

**Como pegar isso de novo:**
```bash
node --test tests/frances-sem-pronuncia.test.js
grep -rEc '\[[^]]*[A-ZÉ]{2,}[^]]*\]' data/lessons/20[1-9].json data/lessons/21[0-2].json   # só serve de olho; o teste é o juiz
```


---

## 2026-10-19 — `aulas-contexto.json` "desatualizado" só com a máquina carregada

**Sintoma:** com a CPU cheia, o teste `o api/aulas-contexto.json esta em dia com
as paginas das aulas` (`tests/aula-contexto.test.js`) falhou uma vez com
"rode `npm run aulas:contexto`", sem ninguém ter mexido em aula nenhuma.

**Causa raiz:** `scripts/gera-contexto-aulas.js` avalia cada array das páginas
com `vm.runInNewContext(..., { timeout: 200 })` e um `catch { continue; }` que
engolia **qualquer** erro. Estourar o tempo era tratado igual a "o array
referencia outra coisa, não é conteúdo": o array sumia em silêncio e o
catálogo gerado saía menor que o commitado. Com 200ms e a máquina ocupada, os
arrays grandes estouravam.

**Correção:** timeout de 5s (só protege de laço infinito) e estouro vira
**erro**, nunca saída menor.

**Como pegar isso de novo:**
```bash
# Com timeout de 1ms a saída muda — prova que tempo influencia o resultado:
sed 's/timeout: 5000 }/timeout: 1 }/' scripts/gera-contexto-aulas.js > scripts/_t.js && node -e "const g=require('./scripts/_t.js');try{g.gerar();console.log('nao estourou')}catch(e){console.log('erro alto, ok:',e.message)}"; rm scripts/_t.js
```

**Por que aconteceu:** `catch` genérico em gerador determinístico. Timeout é
falha de ambiente, não dado; não pode virar "pula este item".

---

## 2026-10-19 — Teste da trilha francesa no CapyMic falhava às vezes com `['en']`

**Sintoma:** o teste `trilha (lessons.html): a trava de 15s leva a fala para a
correção, no idioma da trilha` (`tests/capy-mic.test.js`) falhava de vez em
quando na suíte inteira com `expected ['fr'], actual ['en']`. Sozinho, passava
sempre.

**Causa raiz:** o teste abria `lessons.html` (lição 1, inglês), esperava só o
`window.CapyMic` existir e então escrevia `CUR_TTS_LANG = 'fr-FR'` na mão. Mas a
página ainda estava iniciando: o `DOMContentLoaded` da `lessons.html` é
`async`, espera `carregarIndice()` e `garantirLicao(1)` (dois `fetch`) e só
então chama `loadLesson(1)`, que **sobrescreve** `CUR_TTS_LANG = 'en-US'`. O
evento `load` não espera esses `fetch`. Com a máquina folgada, o init acabava
antes do teste escrever `fr-FR`; com a suíte inteira rodando, o init terminava
**depois**, entre o `fr-FR` do teste e a trava de 15s, e o `toggleMic` lia `en`.
Não era vazamento de estado: cada teste tem navegador e contexto próprios.

**Correção:** o teste abre a trilha francesa de verdade
(`lessons.html?lesson=201`) e espera a condição real,
`currentLesson.id === 201 && CUR_TTS_LANG === 'fr-FR'`, antes de tocar no
microfone. Sem `sleep`, e o teste agora cobre também o caminho
lição → idioma do `loadLesson`, que antes era pulado.

**Como pegar isso de novo:**
```bash
# Teste de página que mexe em global sem esperar o init async acabar:
grep -nE "^\s+[A-Z_]{4,} = " tests/*.test.js
# Prova determinística: segure o init até depois do ajuste manual, ex. esperar
# currentLesson antes de page.clock.runFor(15_000) — o teste antigo falha 100%.
```

**Por que aconteceu:** `waitUntil: 'load'` + "a lib carregou" não quer dizer
"a página terminou de iniciar". Se a página tem init `async` que escreve no
mesmo estado que o teste, espere o **resultado** do init (a lição carregada),
não um sinal vizinho.

---

## 2026-10-18 — "Traduzir palavras para" sempre voltava para Spanish

**Sintoma:** em Configurações, o Luis escolhia o idioma da tradução dos flashcards,
saía da página e, ao voltar, estava 🇪🇸 Spanish de novo. Em todos os usuários.

**Causa raiz:** o `<select id="lang-select">` da `settings.html` não tinha `onchange`.
O idioma só era gravado dentro de `saveAll()`, que é o botão "Salvar" **da skin**, e
esse botão ainda saía mais cedo se o `Auth.saveAvatar()` falhasse. O padrão era
`'Spanish'` (na `settings.html` e no `translateWord()` do flashcard), então todo
aparelho novo começava em espanhol. O mesmo valia para "Efeitos sonoros", "Leitura
em voz alta", "Recursos de IA" e a dificuldade: só o modo escuro gravava na hora.

**Correção:** `salvarConfig()` grava o `capySettings` no momento da troca (idioma,
interruptores e dificuldade) e mostra "✅ Ajustes salvos!". O padrão virou
`'Portuguese'`, que é a primeira opção da lista. O `saveAll()` grava as configurações
antes da skin.

**Como pegar isso de novo:**
```bash
grep -n 'onchange="setLang' settings.html          # o seletor grava na troca
grep -n "translateLang || 'Spanish'" *.html         # tem que voltar vazio
```

**Regra:** toda configuração grava na hora em que muda. Um botão "Salvar" de outra
seção não pode ser o único caminho para gravar nada.

**Fica para depois:** as configurações vivem só no `localStorage`. O
`GET /api/db?type=settings` devolve `null` em produção, então elas não acompanham a
conta entre aparelhos.

---

## 2026-10-18 — No iPhone, logado, nenhuma aula tinha som (computador e tablet sim)

**Sintoma:** o Luis e outro aluno, logados, no iPhone: o 🔊 não fazia som nenhum.
No computador e no tablet saía voz (a robótica do navegador, não a Nova).

**Causa raiz (duas camadas):**
1. O mesmo 403 `invalid_origin` de 28/09: a correção estava no PR do hotfix, mas
   nunca chegou à produção. Toda voz Nova falhava para quem tinha cookie.
2. A voz reserva (`speechSynthesis`) e o `CapyTTS` tocavam **depois** de esperar
   a rede, fora do toque. O iOS Safari só deixa tocar som que começa dentro de um
   toque, e silencia a voz do navegador com a chave de silencioso ligada. Por isso
   o iPhone ficava mudo e os outros aparelhos não.

**Correção:** além do portão do servidor, `CapyAudio` (`components.js`) libera um
único elemento de áudio no primeiro toque da página (clipe mudo + fala vazia) e
todas as vozes passam a usar esse elemento (`tts-en.js`, `CapyTTS`,
`listening-lab.js`). Antes de tocar, `navigator.audioSession.type = 'playback'`
faz a voz soar mesmo com a chave de silencioso.

**Como pegar isso de novo:** testar no iPhone de verdade, logado, com a chave de
silencioso ligada. Chromium/Playwright não reproduz a regra de toque do iOS.

**Regra:** som que depende de rede toca num elemento já liberado por toque, nunca
num `new Audio()` criado depois de um `await`.

---

## 2026-09-30 — O chat da lição (`/api/lesson-chat`) respondia 500 no PR #1 (não chegou à produção)

**Sintoma:** qualquer mensagem no chat de uma lição dava 500. Apareceu ao escrever o primeiro teste
que chama a rota de verdade, antes de a branch ser publicada.

**Causa raiz:** a rota montava o aluno com `nivelDoAluno()`. No merge com a produção (27/set), essa
função saiu, porque a produção já lia o aluno com `perfilDoAluno()`. Só que a chamada ficou.
`ReferenceError` dentro do handler, e daí o 500. O teste que existia só procurava o nome
`nivelDoAluno(` no código-fonte, então passava.

**Correção:** a rota usa `perfilDoAluno(appUserId, conta)`, igual ao `/api/chat`. Um teste chama a
rota inteira num processo separado e espera o 503 de "sem chave de IA", não o 500.

**Como pegar isso de novo:**
```bash
node --test --test-name-pattern="lesson chat runs end to end" tests/security.test.js
# e, para qualquer nome que um merge deixou sem definição:
npx eslint --no-config-lookup --rule '{"no-undef":"error"}' --global require,module,process,Buffer,__dirname,console,setTimeout,clearTimeout,setImmediate,URL,fetch,AbortController api/index.js api/security.js
```

**Por que aconteceu:** um teste que lê o código-fonte confere que o texto existe, não que ele roda.
Rota nova ou refeita ganha pelo menos um teste que a executa. Depois de um merge grande, rode o
`no-undef`.

---

## 2026-09-29 — Com a página aberta há mais de ~1 h, todo envio dava 403 "CSRF validation failed"

**Sintoma:** na fala da trilha (`lessons.html`, francês), o microfone mostrava "⚠️ Não deu para
ouvir — CSRF validation failed." Com a página aberta tempo suficiente, **todo POST** falhava: o
microfone, as rotas de IA e, em silêncio, o `POST /api/db` (XP e progresso, porque o `store.js`
engole o erro). Recarregar a página resolvia até a próxima hora.

**Causa raiz:** o access token dura cerca de 1 h. A primeira requisição depois disso (por exemplo,
"Ouvir exemplo", `GET /api/tts`) renova a sessão em `getAuthenticatedSession`, e o
`setSessionCookies` gerava ali um cookie `__Host-capy-csrf` **novo**. A aba tinha lido o token uma
vez só, ao abrir (`Auth.ready()` → `/api/auth/session` → `sessionStorage.capyCsrf`), e o
`auth-secure.js` continuou mandando o antigo. Cookie novo e cabeçalho velho: `assertCsrf` → 403.

**Correção:** na renovação silenciosa, `setSessionCookies(res, sessao, { keepCsrf })` regrava o
**mesmo** token que o navegador já tem. Login, cadastro, MFA e link de e-mail continuam gerando um
token novo: eles devolvem o token à página ou recarregam a página.

**Como pegar isso de novo:**
```bash
node --test --test-name-pattern="silent session refresh" tests/security.test.js
```

**Por que aconteceu:** a correção antiga "CSRF renovado acompanha os novos cookies" (entrada de
setembro sobre a tela de entrada) só entregava o token novo ao `/api/auth/session`, que a página
chama uma vez. Qualquer outra rota renovava a sessão e trocava o cookie sem a página saber. Quem
mexer na renovação de sessão tem que testar uma página que **continua aberta** depois dela.

---

## 2026-09-28 — No Preview da Vercel, login e "Entrar como visitante" davam 403

**Sintoma:** no Preview de um PR (`*.vercel.app`), o login e o botão de visitante
respondiam 403 `invalid_origin`. Nenhum PR podia ser testado logado antes de ir ao ar.

**Causa raiz:** o Preview roda em modo produção (`VERCEL=1`), e o `isAllowedOrigin`
(`api/security.js`) só aceitava o `APP_ORIGIN`, que é o domínio de produção. A página
do Preview manda `Origin: https://<preview>.vercel.app`.

**Correcao:** só quando `VERCEL_ENV=preview`, as URLs do próprio deploy (`VERCEL_URL`
e `VERCEL_BRANCH_URL`) também contam como origem do site (`PREVIEW_ORIGINS`). A
produção continua aceitando só o `APP_ORIGIN`. No Preview, entre com senha: o link
mágico e os e-mails levam ao `APP_ORIGIN`.

**Como pegar isso de novo:**
```bash
npm run test:security   # "a Vercel Preview accepts sign-in from its own URLs…"
```

---

## 2026-09-28 — Logado, o Music Lab dizia "Nenhuma música encontrada" para tudo

**Sintoma:** o Luis entrou com a conta dele e nenhuma busca achava música. O
mesmo defeito, sem ninguém notar: o Desafio Diário caía em erro, e a voz Nova
(TTS) virava a voz robótica do navegador para quem estava logado ou era visitante.

**Causa raiz:** o portão das rotas de IA (`AI_ROUTE_KEYS`, em `api/index.js`)
chamava `assertCsrf` em TODA rota quando havia cookie de sessão, inclusive nas
de GET (`/api/lyrics-search`, `/api/lyrics`, `/api/tts`, `/api/daily-challenge`,
`/api/word-of-day`). O `assertCsrf` começa pelo `assertOrigin`, e em produção
`isAllowedOrigin('')` é `false`. Só que o navegador **não manda `Origin` num GET
da mesma origem**, e o `auth-secure.js` só põe o token CSRF em escrita. Resultado:
403 `invalid_origin` para todo aluno com cookie. Sem cookie (anônimo) funcionava,
e nos testes também: fora de produção o `Origin` vazio passa.

**Correcao:** escrita continua exigindo CSRF. Leitura (GET/HEAD) com cookie passa
pelo `Sec-Fetch-Site` que o navegador manda sempre: `same-origin` ou `none` passam,
outro site leva 403. A página agora separa "o serviço não respondeu" de "nenhuma
música encontrada", e os proxies de letra ganharam prazo (7 s) e resposta validada.

**Como pegar isso de novo:** teste em modo produção, porque é lá que o `Origin`
vazio é recusado:
```bash
npm run test:security   # "in production, reads from our own pages pass the AI gate…"
# à mão: NODE_ENV=production node -e "…" chamando uma rota GET de IA com cookie e sem Origin
```

**Por que aconteceu:** a regra de CSRF foi escrita pensando em escrita, e ninguém
testou uma rota GET com cookie em modo produção. E a página transformava qualquer
falha em "Nenhuma música encontrada", o que escondeu o 403 por dias: **mensagem de
"não existe" só quando a resposta veio vazia de verdade.**

---

## 2026-09-20 — `\uXXXX` dentro de CSS vira `u00E7` na tela

**Sintoma:** a legenda vazia do palco de voz mostrava
*"A transcriu00E7u00E3o aparece aqui enquanto vocu00EAs falam."*

**Causa raiz:** o texto foi escrito por um script Node como `\u00E7` para nao
depender da codificacao do terminal. Isso funciona em **string de JavaScript**,
mas o valor caiu num `content:` de **CSS** — e CSS usa outra sintaxe de escape
(`\e7`, hexadecimal cru). O CSS comeu a barra invertida e imprimiu o resto
literalmente. O mesmo vale para **atributo HTML** (`alt="...v\u00EDdeo"`), que
nao interpreta escape nenhum.

**Correcao:** caractere acentuado literal no CSS e no HTML. O arquivo e UTF-8;
o escape so existia para proteger do shell, e so e valido dentro de `<script>`.

**Como pegar isso de novo:**
```bash
# escape \uXXXX so pode sobrar DENTRO de <script>. Fora dele e texto quebrado.
node -e "const t=require('fs').readFileSync('entrevista.html','utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/g,''); console.log((t.match(/\\\\u00[0-9A-Fa-f]{2}/g)||[]).join(' ')||'limpo')"
```

**Por que aconteceu:** o gerador nao sabe em que linguagem o texto vai cair.
Escapar “por seguranca” so e seguro quando o destino e JavaScript.

---

## 2026-09-20 — `.passos b` pegava o `<b>` de enfase dentro do `<span>`

**Sintoma:** no passo 3 do “Como funciona” da `entrevista.html`, as palavras
**nao corrige** apareciam espremidas dentro de uma bolinha laranja, quebrando a
linha no meio da frase.

**Causa raiz:** o seletor `.passos b` estiliza **todo** `<b>` descendente como
a bolinha numerada do passo. O markup e
`<li><b>3</b><span>Ele <b>nao corrige</b> ...</span></li>` — o segundo `<b>`,
que e enfase de texto, herdava `width:26px;border-radius:50%`.

**Correcao:** `.passos > li > b` para a bolinha, mais `.passos span b` para a
enfase. Descendente virou filho direto.

**Como pegar isso de novo:** seletor de componente que mira uma tag generica
(`b`, `i`, `span`, `small`) precisa de `>`. A tag vai reaparecer dentro do
proprio componente mais cedo ou mais tarde.

**Por que aconteceu:** quando o CSS foi escrito, o passo 3 ainda nao tinha
enfase. O seletor nunca foi revisto quando o texto ganhou negrito.

---

## 2026-09-19 — O CSP bloqueava a OpenAI: a ligacao por voz nunca funcionou

**Sintoma:** o aluno clicava em ligar, autorizava o microfone, e recebia
*"Nao consegui conectar. Verifique sua internet."* — uma mensagem que culpa a
internet dele por um defeito de configuracao nosso.

**Causa raiz:** o `connect-src` do CSP global no `vercel.json` nao listava
`https://api.openai.com`. O token efemero era emitido normalmente (POST
same-origin, 200 com token real) — o que falhava era o passo SEGUINTE, o
`fetch` para `api.openai.com/v1/realtime/calls` que monta o WebRTC. O navegador
bloqueia antes de sair, e o try/catch engolia a violacao.

**Por que passou tanto tempo despercebido:** o endpoint respondia 200. Quem
testasse a API concluiria que estava tudo certo. O erro so existe no navegador,
no passo que a API nao ve.

**Como provei:**
```js
// no console da propria pagina em producao:
try { await fetch('https://api.openai.com/v1/realtime/calls', {method:'POST',body:'v=0'}); }
catch (e) { console.log(e.name, e.message); }   // TypeError: Failed to fetch
```
E o header: `curl -sSI <url> | grep -o "connect-src[^;]*"`.

⚠️ **Armadilha ao consertar:** `connect-src` aparece **3 vezes** no
`vercel.json` — no bloco de login/admin, no bloco global `/(.*)` e no header
inline da rota `^/ (landing). So a global precisa mudar. Editar por
`String.replace` sem contexto unico cai na errada.

**Consequencia que ninguem tinha ligado:** o custo por minuto da ligacao "nunca
foi medido" nao era desleixo — era impossivel. Nenhuma ligacao jamais aconteceu.

---
## 2026-09-18 — Login: cache antigo, retorno de e-mail e renovação

**Causas:** a tela de entrada confiava no cache local antes de validar a sessão; convidados eram confundidos com alunos; o endpoint de sessão rejeitava visitantes assinados; renovar tokens devolvia o CSRF antigo; a resposta inicial da sessão podia competir com uma nova entrada. O fallback de e-mail não usava PKCE e a ausência do Resend não acionava fallback.

**Correções:** redirecionamento aguarda o servidor; visitantes podem acessar o login e restauram apenas sua identidade limitada; rotas privadas continuam exigindo usuário cadastrado. CSRF renovado acompanha os novos cookies, autenticação aguarda a consulta inicial e atualiza ready(). Fallback de e-mail usa PKCE com cookie HttpOnly. Novo segredo de assinatura configurado somente na produção, sem baixar segredos existentes. Versões dos scripts de autenticação atualizadas.

**Verificação:** testes de navegador com APIs simuladas, sessão de convidado assinada e testes de e-mail/renovação com upstream simulado. Não alterar usuários ou templates para contornar erro sem prova. Fallback PKCE exige abrir o link no mesmo navegador; entrega real de e-mail e entrada de uma conta humana precisam de confirmação do usuário.

---

## 2026-09-17 — Ligação: CSP, motor duplicado e microfone após falhas

**Causas:** o chat ainda mostrava 'em breve'; a CSP não permitia o endpoint HTTPS da OpenAI; conversa.html tinha outro motor de voz, separado de conversa-core.js; falhas de oferta/SDP ou cancelamento durante a permissão não garantiam liberar o microfone. O servidor verificava CHAT_KEY (que pode ser OpenRouter), embora voz exija OPENAI_API_KEY, e não solicitava transcrição de entrada.

**Correção:** atalho de chamada real, domínio oficial permitido na conexão, motor compartilhado com recursos por tentativa e cancelamento, timeout, silenciar e limpeza de áudio. Servidor valida chave específica, usa transcrição e prazo de resposta; cotas existentes preservadas. Nenhum teste automatizado usa microfone real.

**Como pegar de novo:** `node --test tests/realtime-voice.test.js` e `node --test tests/security.test.js`. Validar conversa/entrevista com mídia simulada e conferir encerramento de todas as faixas de áudio. Produção ainda exige publicação e teste humano para confirmar áudio e latência reais.

---

## 2026-09-14 — A ligacao por voz estava morta em producao (as duas paginas)

**Sintoma:** a simulacao de entrevista por voz (`entrevista.html`) abria, mostrava
a tela, e a ligacao nunca comecava. O console acumulava 403. A `conversa.html`, que
existe ha mais tempo, tinha **exatamente** o mesmo problema — entao nao era defeito
da pagina nova.

**Causa raiz:** nenhuma das duas carregava o `auth-secure.js`. E o `auth-secure.js`
que remenda o `window.fetch` para mandar o header `X-CSRF-Token`. Sem ele,
`POST /api/realtime-token` cai no `assertCsrf` e devolve **403 invalid_csrf** — e o
token efemero da OpenAI nunca e emitido.

**Como provei antes de mexer:** no console da propria pagina, li o cookie
`__Host-capy-csrf` e refiz a chamada mandando o header a mao. O mesmo endpoint
respondeu **200** com o token. So depois disso toquei no HTML.

**Correcao:** `<script src="auth-secure.js?v=seg1"></script>` antes do
`conversa-core.js` em `conversa.html` e `entrevista.html`.

**Como pegar de novo:**
```bash
# em aba LIMPA (aba suja acumula 403 dos seus proprios testes e engana):
# abrir a pagina, esperar o boot, e conferir no console:
#   window.fetch.toString().includes("native code")  -> se TRUE, o remendo nao entrou
```

**Por que aconteceu:** e a mesma familia do bug que quebrou os links de cortesia.
Uma blindagem de seguranca (CSRF) entrou depois que as paginas ja existiam, e
ninguem procurou quem dependia do comportamento antigo. **Guard novo exige varrer
quem chama.** Pagina que faz POST para /api sem carregar o auth-secure.js esta
quebrada, e quebra em silencio — a tela abre normal.

**Achado vizinho, NAO corrigido:** `GET /api/realtime-config` chama
`assertOrigin(req)`, que exige o header `Origin`. Navegador **nao manda Origin em
GET same-origin**, entao esse endpoint responde 403 para sempre. **CORRIGIDO em 19/set: o que eu escrevi aqui estava errado.** Eu disse que
"ninguem o chama" depois de verificar so as 3 paginas de voz. O `quadro.html:339`
chama — e o quadro branco compartilhado estava com 403 permanente em producao
desde que essa linha foi escrita. **Verificar 3 arquivos nao e verificar o
projeto.** O certo era um grep no repositorio inteiro, que leva o mesmo tempo.
Conserto: `assertOrigin` passou a validar o Origin apenas quando o header vem.

---
## 2026-09-13 — PNG da OpenAI pesa 2MB e o `.jpg` nem estava na lista branca

**Sintoma:** nenhum — e é esse o problema. As 9 imagens de diálogo geradas pelo
`gpt-image-1` saíram com **~2MB cada, 18MB no total**, e cada uma é a PRIMEIRA coisa
que carrega numa aula (`loading="eager"`). Num 4G ruim, a aula não abre.
**Causa raiz:** a textura granulada do estilo arruína a compressão PNG. Medido em
`interview03`:

| formato | tamanho |
|---|---|
| PNG original 1536×1024 | 2668KB |
| PNG reduzido para 1200 | **2044KB** — reduzir não resolve |
| JPEG 1200 q92 | **229KB** |
| JPEG 1200 q85 | 153KB |

**Correção:** `scripts/otimiza-dialogo-img.js` converte para JPEG 1200/q92 usando o
Playwright que já estava no `package.json` (nenhuma dependência nova), e move o master
PNG para `scripts/masters/` — pasta que **nenhum padrão do `builds` do vercel.json
alcança**, então o master fica no repositório sem ser servido. 18MB → 1,5MB.
**A pegadinha que quase passou:** `assets/**/*.jpg` **não existia** na lista branca do
`vercel.json` (havia `*.jpg` só na raiz e `assets/**/*.png`). Sem acrescentar a
entrada, as imagens simplesmente não seriam servidas — em silêncio, com 200 e HTML no
corpo. **Trocar a extensão de um ativo obriga a conferir o `builds`.**
**Como pegar de novo:**
```bash
curl -s -o /dev/null -w "%{http_code} %{content_type}
" https://www.capyenglish.com.br/assets/img/interview01-dialogue.jpg
# tem que responder "200 image/jpeg". Se vier text/html, a extensão não está na lista branca.
```
**Não confie em preview deployment para isso:** os previews estão atrás da proteção do
Vercel e respondem **302 → vercel.com/sso-api** em TODA URL, inclusive em arquivos que
existem. O `-L` do curl segue o redirect e devolve 200 com a tela de login — parece que
o arquivo está lá. Confira o `content-type`, não só o status.

---

## 2026-09-13 — Todo link de acesso de cortesia estava quebrado (verify.html é código morto)

**Sintoma:** o `/api/admin/grant-plan` devolvia um `loginUrl` apontando para
`verify.html?token=...`. O endpoint respondia **200** e o link parecia bom. Só que ao
clicar, o aluno via *"Não foi possível entrar"*. Provavelmente **todas** as cortesias
concedidas desde a blindagem de segurança entregaram um link morto.
**Causa raiz:** `verify.html` faz `POST /api/auth/verify`, e esse endpoint foi
**aposentado** — hoje responde `410 legacy_auth_retired` (`api/index.js`, procure
`legacy_auth_retired`). A tabela `magic_link_tokens` e o `verify.html` são do sistema
de login ANTIGO. Quem aposentou o endpoint não procurou quem ainda dependia dele, e o
`grant-plan` continuou gerando token para uma porta que não abre mais.
**Correção:** tanto o `grant-plan` quanto o novo `POST /api/admin/login-link` passaram
a usar o caminho vivo — `authRequest('/auth/v1/admin/generate_link')` do Supabase, que
devolve um `hashed_token`, montando
`/api/auth/callback?token_hash=...&type=magiclink&next=/learn.html`.
**Como pegar isso de novo:**
```bash
# gera um link e ABRE. Conferir só o status do POST nao pega nada: ele sempre deu 200.
node scripts/link-acesso.mjs <email-de-um-aluno>
```
Depois abra o link no navegador e confirme que `localStorage.capySession` existe com o
e-mail certo. Confirmado assim em 13/set: entrou como `luisfelima11@gmail.com`.
**Por que aconteceu:** o endpoint devolvia 200 com um link bem-formado; a falha só
acontecia no clique, do lado do aluno, dias depois. **Endpoint que MONTA uma URL não
está testado até alguém ABRIR a URL** — foi exatamente assim que eu mesmo entreguei um
link quebrado para uma aluna antes de testar.

**Cheiro relacionado, ainda não limpo:** `magic_link_tokens` continua sendo escrita em
outros pontos do `api/index.js` e o `verify.html` continua no ar. Enquanto existirem,
alguém vai reusá-los achando que funcionam.

---


## 2026-09-08 — A streak zerava às 21h de Brasília, não à meia-noite

**Sintoma:** aluno estudava segunda de manhã e terça às 22h, e na quarta a streak
estava zerada — tendo praticado dois dias seguidos. Ninguém no site sustentava uma
sequência: a foto antes da correção mostrava **8 alunos, ZERO com streak viva**.
**Causa raiz:** `store.js` datava o dia com `new Date().toISOString().slice(0,10)`,
que é **UTC**. Para UTC−3 o dia do aluno virava às 21h. Noite é justamente quando o
adulto brasileiro estuda — o app punia quem mais o usava. Pior: o servidor já datava
certo (`toLocaleDateString('en-CA', {timeZone:'America/Sao_Paulo'})`), então cliente e
servidor discordavam da data entre 21h e meia-noite.

**Segundo defeito, entrelaçado:** `lastQuestDate` era gravado por MERA VISITA. Mas o
Streak Freeze exigia que ele fosse "anteontem" — condição inalcançável para quem abre
o app. **O aluno pagava 80 🫐 por uma proteção que só valia se ele não abrisse o site.**

**Correção:** três helpers globais (`capyHojeBR`, `capyDiaBR`, `capyDiasEntre`) no topo
do `store.js` e do `components.js`, e 17 pontos trocados em 9 arquivos. Campos novos:
`lastPracticeDate` (praticou de verdade), `streakCoveredThrough` (dia coberto por
freeze), `streakSchema` (portão da migração). `checkDailyReset` passou a cuidar só da
rotação do dia; `resolverStreak()` nova e idempotente decide vida/morte/freeze.

**Como pegar isso de novo:**
```bash
npm run test:streak                                  # 16 casos, rode em 3 fusos
TZ=Asia/Tokyo npm run test:streak                    # prova que nao depende da maquina
node scripts/foto-streaks.mjs                        # antes de mexer em streak
node scripts/foto-streaks.mjs --comparar             # 24h depois; sai 1 se houver queda suspeita
grep -rn "toISOString()\.slice(0, *10)" *.html *.js  # deve dar 0 fora do capyDiaBR
```
**Por que aconteceu:** `toISOString()` PARECE certo quando você testa à tarde, na
máquina do dev, em BRT — o rótulo bate. Só quebra depois das 21h. É por isso que o
teste roda em `TZ=UTC`, `TZ=America/Sao_Paulo` e `TZ=Asia/Tokyo`: um teste que só
roda no fuso do dev nunca teria pego.

**Armadilha que quase invalidou tudo:** os helpers foram escritos como
`window.capyHojeBR`. Isso quebrou `tests/turkish-course.test.js`, cujo sandbox não
aliasa `window` para o global. Em navegador funcionaria — mas depender de
`window === globalThis` é frágil. Trocado por `globalThis`.

---


## 2026-09-07 — `/api/admin/stats` respondia 200 sem nenhuma autenticação

**Sintoma:** `curl http://.../api/admin/stats` sem qualquer header de sessão ou Bearer
devolvia `200` com as métricas de uso/erro por endpoint (`api_metrics_daily`, sem PII).
Qualquer visitante que descobrisse a URL via o dashboard de métricas.
**Causa raiz:** dos 13 endpoints `/api/admin/*` em `api/index.js`, os outros 12 começam
com `if (!(await isAdminReq(req, res))) { res.status(401).json({ error: 'unauthorized' }); return; }`
logo na primeira linha do handler. O de `/api/admin/stats` (linha ~3291) tinha só um
**comentário** dizendo "admin session + MFA only" acima do `if` da rota — a chamada real
a `isAdminReq()` nunca foi escrita. Comentário documentando uma intenção que o código
não cumpre.
**Correção:** `api/index.js:3292` — adicionada a mesma guarda usada nos outros 12
endpoints, antes de qualquer leitura do Supabase:
```js
if (!(await isAdminReq(req, res))) { res.status(401).json({ error: 'unauthorized' }); return; }
```
Confirmado ao vivo contra `node scripts/dev-server.js`: `GET /api/admin/stats` sem auth
agora responde `401 {"error":"unauthorized"}`, igual a `overview` e `students`.
**Como pegar isso de novo:** roda contra TODOS os endpoints `/api/admin/*` de uma vez —
não só o que já tem relatório — porque é assim que este bug foi achado num vizinho que
ninguém tinha suspeitado ainda:
```bash
node -e "
const src = require('fs').readFileSync('api/index.js','utf8');
const re = /(?:req\.method === '(GET|POST)'|\(req\.method === 'GET' \|\| req\.method === 'POST'.*?\)) && url === '(\/api\/admin\/[a-zA-Z0-9_\-\/]*)'/g;
const routes = []; let m;
while ((m = re.exec(src))) routes.push({method: m[1]||'GET', path: m[2]});
(async () => {
  const bad = [];
  for (const r of routes) {
    const resp = await fetch('http://127.0.0.1:8765' + r.path, { method: r.method,
      headers: r.method==='POST' ? {'Content-Type':'application/json'} : {},
      body: r.method==='POST' ? '{}' : undefined });
    if (resp.status >= 200 && resp.status < 300) bad.push(r.method+' '+r.path+' -> '+resp.status);
  }
  console.log(bad.length ? 'FALHOU (200 sem auth!): '+bad.join(', ') : 'OK: nenhum dos '+routes.length+' endpoints admin responde 2xx sem auth');
})();"
```
Rode com `node scripts/dev-server.js` ativo em `127.0.0.1:8765`. Aceita 401 (sem sessão
admin) ou 403 (CSRF barra antes do auth em rotas POST como `grant-plan`) como corretos —
só um `2xx` é falha. **Estado esperado: `OK: nenhum dos 13 endpoints admin responde 2xx
sem auth`.** Se o número de rotas cair abaixo de 13 ou aparecer um `FALHOU`, pare e
investigue — pode ser uma rota nova sem a guarda, igual a esta.
**Por que aconteceu:** o comentário acima do handler ("admin session + MFA only") deu a
falsa sensação de que a proteção já existia — quem lia o código por cima via a intenção
documentada e seguia em frente, sem notar que a chamada de fato nunca foi escrita.
Comentário sobre segurança sem o código correspondente é pior que não ter comentário
nenhum: ele engana quem revisa. A verificação anterior de "13 endpoints, 12 protegidos"
nunca existia como script — dependia de alguém contar na mão, e não é assim que se
audita uma superfície de 13 rotas.

---

## 2026-09-06 — Entrar desaparecia na landing em celulares

**Causa raiz:** o link `nav-session-link` usava `hidden sm:block`, ocultando o acesso abaixo de 640px. Além disso, a personalização de sessão substituía esse mesmo link por um destino de trilha, inclusive para visitantes com sessão guest.

**Correção:** manter o acesso de conta separado do CTA de estudo e visível em todas as larguras. A personalização deve atuar apenas no CTA de continuar os estudos.

**Como pegar isso de novo:** executar `node --test tests/landing-page.test.js` e verificar a visibilidade e o destino de Entrar em 320px, 390px, 768px e desktop, com e sem sessão.

---

Escrito pelo **capy-fixer** a cada correção. O **capy-bughunter** e o **capy-debugger**
leem isto ANTES de investigar. Mais novo primeiro.

O campo que importa é **"Como pegar isso de novo"**: um comando executável, não um
conselho. É o que transforma um bug consertado em um bug que não volta.

---

## 2026-09-03 — Domínio não verificado no Resend: TODO e-mail transacional falha em silêncio

**Sintoma:** aluno pede link de acesso por e-mail (login sem senha, único método do
site) e nunca chega. `/api/auth/magic-link` sempre responde `200 {"ok":true}` de
propósito — para não revelar quais e-mails têm conta — então a tela mostra "verifique
seu e-mail" mesmo quando o envio falhou por completo.
**Causa raiz:** o Resend recusa o envio com 403 porque `capyenglish.com.br` não está
verificado (SPF/DKIM). NÃO é bug de código — o `POST` para a API do Resend está
correto; é configuração de DNS que falta no domínio.
**Confirmado ao vivo:**
```
[magic-link] Resend error: 403 {"statusCode":403,"message":"The capyenglish.com.br
domain is not verified. Please, add and verify your domain on https://resend.com/domains"}
```
**Alcance:** todo `fetch('https://api.resend.com/emails', ...)` do projeto usa o mesmo
domínio remetente, então isto derruba TRÊS features, não uma: `/api/auth/magic-link`
(login), a rota legada de magic-link (`api/index.js:1819`, código mostrado inatingível
mas com o mesmo problema se algum dia virar o ativo), e `/api/send-reminders` (o
lembrete diário por e-mail de quem não tem push). O `/api/admin/grant-plan` sobrevive
porque tem um workaround deliberado: devolve o `loginUrl` direto na resposta da API em
vez de depender do e-mail (comentário no código já dizia "útil enquanto o Resend não
envia pra terceiros" — ou seja, isto já era sabido, só não tinha sido consertado).
**Correção:** fora do alcance de código. Luis precisa: entrar em resend.com/domains,
pegar os registros DNS (SPF/DKIM) do domínio `capyenglish.com.br`, adicionar no painel
de DNS onde o domínio é gerenciado, e verificar no Resend.
**Como pegar isso de novo:**
```bash
# dispara um envio real e lê o log de produção no mesmo minuto — só assim aparece o
# motivo. O endpoint SEMPRE responde 200, então testar só o status code nunca pega isto.
D=$(mktemp -d)
(timeout 25 npx vercel logs www.capyenglish.com.br --json > "$D/logs.json" 2>&1 &)
sleep 6
curl -s -X POST https://www.capyenglish.com.br/api/auth/magic-link \
  -H "Content-Type: application/json" -H "Origin: https://www.capyenglish.com.br" \
  -d '{"email":"algum@email.com"}' -o /dev/null
sleep 14
grep -i "resend" "$D/logs.json"
```
**Por que aconteceu:** o design "sempre responde 200" existe por boa razão (anti-
enumeração de e-mails cadastrados), mas tem o efeito colateral de esconder falha real
de infraestrutura do próprio time também, não só de um atacante.

---

## 2026-09-09 — O XP nunca foi creditado em 36 páginas: `window.Store` não existe

**Sintoma:** o aluno terminava uma lição da trilha ou um jogo, via a animação de
comemoração com "+50 XP" na tela, e o XP não subia. Nada no console, nada de erro.
**Causa raiz:** `store.js` declara `const Store = {...}` no topo de um script clássico.
`const`/`let` no topo de script criam binding **lexical** global — a variável existe,
mas **não é propriedade de `window`**. As 36 páginas guardavam as chamadas assim:

```js
if (window.Store) Store.addXP(amount);   // window.Store === undefined → morto
```

O "+50 XP" que aparecia era só o rótulo passado para a animação, não XP de verdade.
**Alcance:** 36 páginas — a trilha diária (`lessons.html`, 15 guardas), os 21 jogos,
`alphabet.html`, `grammar_lab.html`, `learn*.html`, `daily_challenge.html`. As outras
130 páginas usam `Store.x` direto, sem guarda, e sempre funcionaram — foi isso que
mascarou o problema.
**Correção:** uma linha no fim do `store.js`, antes do `Store.init()`:
```js
window.Store = Store;
```
Não trocar os 36 arquivos para usar `Store` direto: são ~90 pontos de chamada e uma
página esquecida volta a falhar em silêncio.
**Como pegar isso de novo:**
```bash
# no navegador, em QUALQUER pagina do site:
#   typeof Store          -> 'object'
#   typeof window.Store   -> tem que ser 'object' tambem
node -e "const t=require('fs').readFileSync('store.js','utf8');console.log(/window\.Store\s*=/.test(t)?'exposto ok':'NAO EXPOSTO — os guardas morrem');"
```
Medido em produção antes e depois: com o remendo, `if (window.Store) Store.addXP(8)`
passou a creditar 8 onde creditava 0. Testado na trilha e no hangman, com o XP
persistindo entre as páginas (8 → 16 → 56).
**Por que aconteceu:** `const` no escopo de script parece global e se comporta como
global em quase tudo — menos em `window.X`. O padrão defensivo `if (window.X)` foi
copiado de página em página assumindo que era equivalente a `if (X)`, e como falhar
significava "não faz nada" em vez de "quebra", ninguém percebeu. **Guarda defensiva que
falha em silêncio é pior que nenhuma guarda**: um `Store.addXP()` direto teria estourado
`ReferenceError` no console no primeiro teste.

---

## 2026-09-09 — Cliente NOVO pagava e não recebia acesso (webhook do Kiwify, mesmo bug do `id`)

**Sintoma:** nenhum, e é esse o problema. Para o Kiwify a cobrança dava certo. O cliente
pagava, não recebia conta nem plano, e ninguém era avisado.
**Causa raiz:** o insert em `/accounts` dentro do webhook não mandava o campo `id` —
**terceira ocorrência do mesmo defeito**, depois de `grant-plan` (corrigido em 03/09) e
de um `magic-link` que nunca teve o bug. `accounts.id` não tem default, o `sb()` estoura
`502 database_error`, o catch externo marca `webhook_events.status='failed'` e responde
502. A execução morre no insert: nunca chega no upsert de `user_profiles`.
**Não se cura sozinho:** `claim_webhook_event` permite reprocessar evento `failed`, então
o reenvio do Kiwify cai no mesmo insert e falha de novo, para sempre.
**Pior ainda:** se o cliente depois pedir link de acesso, o `magic-link` não acha o e-mail
em `accounts` e **cria uma conta nova com plano `free`** — ele pagou e vira usuário grátis.
**Correção:** `api/index.js`, bloco do webhook — gera
`userId = 'kiwify-' + crypto.randomBytes(8).toString('hex')` e manda no insert. Também
trocado `userId = created?.[0]?.id` por `... || userId`, senão uma resposta sem
representação zeraria o id e o upsert do plano gravaria em ninguém.
**Como pegar isso de novo:**
```bash
# todo insert em /accounts tem que mandar id — a coluna nao tem default
node -e "const t=require('fs').readFileSync('api/index.js','utf8');let i=-1,n=0;while((i=t.indexOf(\"sb('/accounts',\",i+1))>=0){n++;const c=t.slice(Math.max(0,i-700),i+700);console.log(n, /\bid:\s*(userId|authUser\.id)/.test(c)?'ok':'SEM ID');}"
```
Hoje são 4 inserts e os 4 passam. Qualquer `SEM ID` no futuro é um caminho que cria conta
sem id — e se for o do webhook, é dinheiro entrando sem entregar acesso.
**Por que aconteceu:** a correção de 03/09 consertou **um** lugar em vez de varrer a
tabela inteira. É literalmente a lição escrita na entrada dos 20 jogos — "sempre que a
correção for adicionar algo que outro depende, varra o arquivo inteiro" — e ela não foi
aplicada seis dias depois, no caminho do dinheiro. Ao consertar um insert, conferir
TODOS os inserts da mesma tabela no mesmo commit.

---

## 2026-09-03 — Conceder cortesia para e-mail NOVO sempre falhou (502 database_error)

**Sintoma:** `POST /api/admin/grant-plan` com um e-mail que ainda não tem conta devolvia
`502 {"error":"database_error"}`. Para quem já tinha conta, funcionava. Ou seja: dava
para promover aluno existente, mas **nunca** para convidar alguém novo.
**Causa raiz:** o insert em `/accounts` não mandava o campo `id`, e `accounts.id` não
tem default no banco. O comentário do endpoint dizia "mesmo fluxo do magic-link", mas o
magic-link gera `id: 'magic-' + hex` — essa parte não foi copiada. Pior: o `sb()`
converte qualquer falha de escrita em `HttpError(502,'database_error')`, escondendo a
mensagem real do PostgREST, então o erro não dizia qual coluna faltava.
**Correção:** no bloco do `grant-plan` em `api/index.js`, gerar
`userId = 'grant-' + crypto.randomBytes(8).toString('hex')` e mandar no insert.
Confirmado em produção: `aluna@exemplo.com → super (conta CRIADA agora)`.
**Como pegar isso de novo:**
```bash
node scripts/cortesias.mjs                         # lista, nao escreve
node scripts/cortesias.mjs --conceder <email-novo>  # o caminho que estava quebrado
```
O script relê do servidor depois de escrever e sai com código 1 se o plano não virou
super — não confia na resposta do POST.
**Por que aconteceu:** "mesmo fluxo do X" escrito em comentário sem ser o mesmo código.
E o `sb()` engolindo a mensagem do banco: um 502 genérico transformou "falta a coluna
id" em meia hora de adivinhação. Quando um insert falhar aqui, compare campo a campo
com outro insert na MESMA tabela que funciona — foi o que resolveu.

---

## 2026-09-01 — Os 20 jogos (`*_game.html`) não salvavam XP: mesmo 403 invalid_csrf, segunda família de arquivos

**Sintoma:** o aluno via "+N XP" na tela em qualquer um dos 20 jogos
(`word_match_game.html`, `hangman_game.html`, `flappy_yara_game.html` etc.), mas o
progresso sumia ao recarregar a página.
**Causa raiz:** exatamente o defeito já registrado abaixo ("Trilha diária não salvava:
403 invalid_csrf"), numa família de arquivos diferente. `POST /api/db` exige o header
`X-CSRF-Token`, que só é injetado pelo remendo em `window.fetch` dentro de
`auth-secure.js`. Os 20 `*_game.html` carregavam `store.js` mas nunca carregavam
`auth-secure.js` — todo save caía em 403, e o `.catch(e => {})` de `store.js` engolia
o erro em silêncio.
**Correção:** inserida `<script src="auth-secure.js?v=seg1"></script>` imediatamente
antes da tag de `store.js` nos 20 `*_game.html` (mesma versão que `lessons.html` já
usava). Feito por script node, idempotente — 20 alterados, 0 pulados (nenhum já tinha).
**Como pegar isso de novo:**
```bash
grep -L "auth-secure.js" $(grep -l "store.js" *.html)
```
Rode contra `*.html`, **não** só contra `*_game.html`. Qualquer arquivo na saída tem
o mesmo defeito latente até alguém tocar em `store.js` de novo.
**Por que aconteceu:** a correção original (ver entrada seguinte) consertou apenas
`lessons.html`, a página onde o sintoma tinha sido visto. Ninguém perguntou "que
outras páginas carregam `store.js` sem `auth-secure.js`?" — então o mesmo buraco
ficou aberto em 20 arquivos irmãos por semanas. A lição não é "conserte o
`invalid_csrf`", é "sempre que a correção for adicionar um script que outro depende,
varra `*.html` inteiro por essa dependência, não só o arquivo do relatório".

**⚠️ Leva 3, a que quase escapou: 5 páginas tinham o script na ORDEM ERRADA.**
`account.html`, `ai_chat.html`, `music_lab.html`, `settings.html`, `study_plan.html`
já carregavam o `auth-secure.js` — mas **depois** do `store.js`. O remendo em
`window.fetch` ainda não existe quando o `store.js` roda o `init()`.

Nenhuma varredura pegou, porque o comando de detecção pergunta *"tem o script?"* e a
resposta era sim. **Presença não é ordem.** O verificador correto compara posição:

```bash
node -e '
const fs=require("fs");
const ruim=fs.readdirSync(".").filter(f=>f.endsWith(".html"))
 .filter(f=>{const t=fs.readFileSync(f,"utf8");
   if(!t.includes("store.js")) return false;
   const a=t.indexOf("auth-secure.js"), s=t.indexOf("store.js");
   return a===-1 || a>s;});
console.log(ruim.length? "QUEBRADAS: "+ruim.join(", ") : "todas ok");'
```
Estado final esperado: **`todas ok`**. Qualquer outra saída é regressão.

**✅ Varredura de hoje (2026-09-01) encontrou uma TERCEIRA família quebrada, corrigida
em duas levas. Ambas concluídas — ver estado final logo abaixo.**

**Leva 1 — CORRIGIDA (2026-09-01):** as 18 páginas avulsas abaixo receberam
`<script src="auth-secure.js?v=seg1"></script>` imediatamente antes de `store.js`,
mesmo padrão dos 20 jogos:
`shop.html`, `daily_challenge.html`, `progress.html`, `pronun_practice.html`,
`story_time.html`, `grammar_lab.html`, `reading_room.html`, `number_quest.html`,
`alphabet.html`, `ai_quiz.html`, `historyline.html`, `newsline.html`,
`lesson_creator.html`, `lesson_runner.html`,
`2_Flashcard_Journey_Expedition_Edition.html`,
`3_Dialogue_Expedition_Yara_Turn.html`, `5_Game_Pavilion_Forest_Edition.html`,
`9_Game_Pavilion_Yaras_Expedition.html`. Atenção especial a `shop.html`: é a página
que gasta moeda do aluno (`Store.spendBerries` seguido de `Store.unlockItem`) — a
ordem `auth-secure.js` antes de `store.js` foi confirmada nesse arquivo
especificamente.

**Leva 2 — CORRIGIDA (2026-09-01):** os 139 arquivos restantes que a varredura
`grep -L "auth-secure.js" $(grep -l "store.js" *.html)` ainda devolvia — as 124 aulas
de curso (`aula_*.html`, `advanced_aula_*.html`, `business_aula_*.html`,
`intermediate_aula_*.html`, `travel_aula_*.html`, `fr_aula_*.html`,
`gpstronic_aula_*.html`), as 8 páginas `classes*.html` (`classes.html`,
`classes_advanced.html`, `classes_business.html`, `classes_fr.html`,
`classes_gpstronic.html`, `classes_intermediate.html`, `classes_tr.html`,
`classes_travel.html`), `learn_fr.html`, `learn_gpstronic.html`,
`learn_intermediate.html`, e três páginas que o debugger tinha classificado como
"só leem" — `leaderboard.html`, `termos.html`, `privacidade.html` — receberam a
mesma linha, injetada por script node antes da tag de `store.js`. Antes de escrever,
o script listou os formatos distintos da tag `store.js` no lote: só existia um,
`<script src="store.js?v=boss2"></script>`, em todos os 139 arquivos — sem variação
de aspas/atributos/`?v=` para se preocupar desta vez. 139 alterados, 0 pulados,
bate com o tamanho da lista.

**Estado final esperado (2026-09-01, as duas levas somadas):**
```bash
grep -L "auth-secure.js" $(grep -l "store.js" *.html)
```
Deve devolver **vazio**. Qualquer saída não-vazia no futuro é regressão — uma página
nova que carrega `store.js` sem copiar o `<script src="auth-secure.js...">` que vem
antes dela nos moldes existentes.

---

## 2026-09-01 — Badges de contagem de aulas desatualizados (Advanced e GPS Tronic)

**Sintoma:** o card "Advanced" no hub (`classes.html`) dizia "6 aulas" com 10
publicadas; o card "GPS Tronic" dizia "1 aula" com 8 publicadas, e o hero da própria
página do curso (`classes_gpstronic.html`) também dizia "1 aula" — enquanto o `<nav>`
SEO e o array `LESSONS` da mesma página já diziam 8. Também sobrava um comentário
morto em `learn.html` afirmando "22 lessons" num array de 122+ entradas.
**Causa raiz:** contagens de aulas escritas como texto estático em badges/heros, sem
nenhuma derivação de `LESSONS.length` ou da contagem real de arquivos. Cada curso
novo exige lembrar de atualizar N lugares na mão; ninguém lembrou.
**Correção:** `classes.html:187` (`6 aulas` → `10 aulas`), `classes.html:240`
(`1 aula` → `8 aulas`), `classes_gpstronic.html:75` (hero `1 aula` → `8 aulas`).
`classes_gpstronic.html:80` (`progress-label`) **não foi tocado** — é sobrescrito em
runtime por `LESSONS.length` (linha 189-192), então já estava correto de fato.
`learn.html:208` — comentário trocado para não carregar mais um número que desatualiza.
**Como pegar isso de novo:**
```bash
node scripts/checa-badges.mjs    # sai com código 1 se algum badge divergir
```
Rode antes de publicar sempre que criar ou remover aula. Testado reintroduzindo o
bug de propósito: acusa `FALTA Advanced 10 aulas reais` + `BADGE SEM CURSO: 6`.

Duas armadilhas que esse script já contorna, e que derrubaram a primeira versão dele:
- **Türkçe não tem arquivos.** As 36 lições vivem no array de `lessons_tr_data.js`.
  Contar por `ls turkce_aula_*` devolve 0 e o script diz "ok" achando que não há curso.
- **Francês é `fr_aula_*`, não `frances_aula_*`.** Prefixo errado = contagem 0 = falso
  "tudo certo". Um verificador que erra o prefixo é pior que não ter verificador:
  ele responde "limpo" com convicção.
**Por que aconteceu:** número escrito em texto solto em vez de derivado de uma fonte
única (array `LESSONS` ou contagem de arquivo). O bughunter original relatou os três
achados como estando em `learn.html` — proximidade de linha entre um `grep -n "aula"`
e o texto do relatório, sem confirmar o arquivo — quando na verdade eram
`classes.html` e `classes_gpstronic.html`; `learn.html` nem tem a palavra "aula".

---

## 2026-09-01 — Ícone do app congelado pelo service worker

**Sintoma:** trocamos o ícone do app, publicamos, e quem já tinha instalado continuava
vendo o ícone antigo — para sempre.
**Causa raiz:** o `sw.js` faz cache-first de imagens partindo do princípio de que
"imagem muda de nome quando muda". O `/icon-192.png` é a exceção: tem nome fixo e está
no `PRECACHE`. O `?v=` do HTML não alcança o service worker.
**Correção:** `sw.js:12` — `CACHE` de `capy-v2` para `capy-v3`.
**Como pegar isso de novo:**
```bash
grep -n "PRECACHE" sw.js          # todo arquivo aqui precisa de bump do CACHE ao mudar
curl -s https://www.capyenglish.com.br/sw.js | grep -o "capy-v[0-9]"
```
**Por que aconteceu:** o comentário no topo do `sw.js` afirma que imagens são seguras
porque mudam de nome. O `PRECACHE` logo abaixo contradiz isso e ninguém releu.

---

## 2026-09-01 — Foto de perfil usada como ícone tinha cantos pretos

**Sintoma:** o PNG parecia ter cantos arredondados transparentes, mas era `rgb24`:
os cantos eram preto sólido. Como iOS e Android arredondam o ícone por conta própria,
cada canto viraria uma cunha preta.
**Causa raiz:** arte exportada sem canal alfa.
**Correção:** máscara extraída por preenchimento a partir dos quatro cantos (só o preto
**ligado à borda** é fundo — assim as pupilas escuras não são tocadas), cantos
repintados com o degradê ajustado por mínimos quadrados.
**Como pegar isso de novo:**
```bash
ffprobe -v error -show_entries stream=pix_fmt -of csv qualquer-icone.png   # rgb24 = sem alfa
```
**Por que aconteceu:** confiei na aparência da miniatura. Fundo do visualizador de
imagem e canto preto da arte são indistinguíveis a olho.

---

## 2026-09-01 — Trilha diária não salvava: 403 invalid_csrf

**Sintoma:** aluno concluía atividade na lição e o progresso não chegava ao servidor.
Silencioso — o `.catch(e => {})` em `store.js` engolia o erro.
**Causa raiz:** `POST /api/db` exige `X-CSRF-Token`. Esse header só é injetado pelo
remendo em `window.fetch` dentro do `auth-secure.js`, e o `lessons.html` **não carregava
o `auth-secure.js`** (apenas 15 de 201 páginas carregam; 0 das 124 aulas de curso).
**Correção:** `<script src="auth-secure.js?v=seg1">` antes do `store.js` em
`lessons.html`, mais `Store.mergeFromServer()` para não retroceder progresso.
**Como pegar isso de novo:**
```bash
# toda pagina que chama Store.save() precisa carregar auth-secure.js antes
grep -L "auth-secure.js" $(grep -l "store.js" *.html)
```
**Por que aconteceu:** a proteção CSRF foi adicionada no servidor sem inventariar quais
páginas carregavam o cliente que a satisfaz.

---

## 2026-09-01 — `favicon.ico` e `.svg` davam 404 em produção

**Sintoma:** 198 páginas referenciavam `/favicon.ico`; todas davam 404. Funcionava local.
**Causa raiz:** o `vercel.json` usa `builds` legado, que é **lista branca de extensões**.
`.ico` e `.svg` não estavam lá, então os arquivos nunca subiam — **sem erro de build**.
**Correção:** entradas `favicon.ico` e `*.svg` no array `builds`.
**Como pegar isso de novo:**
```bash
# qualquer 404 em producao que funciona local: conferir a lista branca primeiro
node -e "console.log(require('./vercel.json').builds.map(b=>b.src).join('\n'))"
```
**Por que aconteceu:** falha silenciosa. Nada no build avisa que um arquivo foi ignorado.

## 2026-12-06 — O fim da atividade tirava o aluno da trilha (refaz o PR #32)

- **Sintoma:** no modo trilha, a tela final do quiz/listening/jogos mostrava "Build →", "Typing →"… e levava para outra aba, fora do passo a passo. Quem saía da página antes do "Continue" ficava com o dia sem marca.
- **Causa raiz:** as telas finais (`renderQuizFinish`, `renderListenFinish`, `renderTypingFinish`, `renderSpeedFinish`, `renderScrambleFinish` e o fim do Build) tinham `switchTool(...)` fixo; `Store.completeMini` só rodava em `guidedLessonComplete`.
- **Correção:** `botaoSeguir(atual, proxima, rotulo)` mostra "Continuar na trilha →" quando a atividade é o passo atual da trilha (fora dela, o botão de antes); `markToolDone` marca o dia ao terminar o último passo (o XP do dia continua no Continue; `completeMini` é idempotente).
- **Denuncia:** `tests/trilha-dias.spec.js` ("último passo do dia…" e "fora da trilha…").

## Admin: a aba anterior ainda pede o código após validar em outra aba (13/dez/2026)

- **Causa:** o formulário continuava no estado inicial mesmo após outra aba do mesmo navegador validar a sessão.
- **Correção:** ao voltar a uma aba aguardando código, consultar o estado no servidor. Apenas com aal2 e o mesmo fator verificado, recarregar o Admin para refazer todas as verificações normais. Não há confiança local, exceção para novos acessos nem mudança na duração das sessões.
- **Denuncia:** `node --test tests/admin-retorno-mfa.test.js` com Chromium disponível (duas abas, API fictícia).

## 2026-12-19 — "Reiniciar Todo o Progresso" em progress.html pulava a verificação dos pais

- **Sintoma:** em Progresso, uma criança apagava XP, medalhas e sequência (no aparelho e no servidor) com um único OK. Em Ajustes o mesmo reset pede a conta dos pais.
- **Causa raiz:** o reset foi copiado para progress.html sem o `openParentGate`, que só existe em settings.html.
- **Correção:** o botão de progress.html leva para `settings.html#reset`; a função duplicada saiu.
- **Denuncia:** `node --test tests/perfil-varredura.test.js`.

---

## 2026-12-19 — Plano de hoje e Plano de Estudos tratavam o aluno logado como visitante

- **Sintoma:** num aparelho novo (link de acesso, navegador do WhatsApp), o "Seu plano de hoje" mostrava a Yara como "usa 1 crédito" e sem as palavras do Smart Notebook; o "Seu Plano de Estudos" dizia "Faça login" e gerava o plano como `guest`. Recarregar resolvia.
- **Causa raiz:** a mesma do learn.html (08/dez): `plano-hoje.js` e `study_plan.html` liam só o cache `capySession`, antes do `Auth.ready()` gravar a sessão que veio do servidor.
- **Correção:** `await Auth.ready()` antes de ler o cache.
- **Denuncia:** `node --test tests/plano-hoje.test.js` ("aluno logado com cache vazio…").

---

## 2026-12-19 — Number Quest congelava a aba; Entrega de Presentes jogava escondida depois do Sair

- **Sintoma:** em ~10% das aberturas o Number Quest (que também entra na trilha) parava de responder. No Capy Noel, tocar "✕ Sair" logo depois de uma resposta abria sozinho o resultado e pagava XP.
- **Causa raiz:** no modo Count, para n = 1 as alternativas `Math.max(1, n + rand(-2..2))` só davam {1,2,3}, e o `while (opts.size < 4)` nunca terminava. Nos dois jogos, o `setTimeout` da próxima pergunta/rodada não era cancelado ao trocar de modo ou sair.
- **Correção:** intervalo -3..+3 (sempre 4 valores); `pendingTimer` guardado e cancelado em `setMode`, no Sair e no `startGame`.
- **Denuncia:** `node --test tests/jogos-timers.test.js`.
