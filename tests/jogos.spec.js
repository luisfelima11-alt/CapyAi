// Jogos do pavilhão e da lição: placar, fim de jogo e XP pago uma vez só.
// Cada teste nasceu de um bug real (ver BUGS-APRENDIDOS.md, caça de 20/nov/2026).
const { test, expect } = require('playwright/test');

const ALUNA = { id: 'aluna-jogos', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };

async function entrarComoAluna(page) {
  await page.addInitScript(aluna => localStorage.setItem('capySession', JSON.stringify(aluna)), ALUNA);
  await page.route('**/api/**', route => {
    const caminho = new URL(route.request().url()).pathname;
    if (caminho === '/api/auth/session') return route.fulfill({ status: 200, json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } });
    if (caminho === '/api/profile') return route.fulfill({ status: 200, json: { onboarding_complete: true } });
    return route.fulfill({ status: 200, json: {} });
  });
}

const xpDaAluna = page => page.evaluate(() => window.Store.state.xp);

test.describe('Grammar Lab (grammar_lab.html)', () => {
  test('clicar numa alternativa responde a pergunta (a explicação tem aspas)', async ({ page }) => {
    const erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await entrarComoAluna(page);
    await page.goto('/grammar_lab.html');
    await page.click('text=Praticar Agora!');
    await page.locator('.q-opt').first().click();
    await expect(page.locator('#q-feedback')).toBeVisible();
    await expect(page.locator('#next-btn')).toBeVisible();
    expect(erros).toEqual([]);
  });

  test('a explicação do erro aparece inteira, com as aspas', async ({ page }) => {
    await entrarComoAluna(page);
    await page.goto('/grammar_lab.html');
    await page.click('text=Praticar Agora!');
    const certa = await page.evaluate(() => LESSONS[currentLesson].questions[0].correct);
    const exp = await page.evaluate(() => LESSONS[currentLesson].questions[0].exp);
    await page.locator('.q-opt', { hasNotText: new RegExp(`^\\s*${certa}\\s*$`) }).first().click();
    await expect(page.locator('#fb-text')).toHaveText(exp);
  });
});

test.describe('Jogos da lição (lessons.html): trocar de aba logo depois de responder', () => {
  async function abrirLicao(page) {
    await entrarComoAluna(page);
    await page.goto('/lessons.html?lesson=1');
    await page.waitForFunction(() => typeof currentLesson !== 'undefined' && currentLesson
      && currentLesson.quiz && currentLesson.quiz.length > 1 && currentLesson.vocab && currentLesson.vocab.length > 3
      && window.Store);
  }

  test('Quiz: errar a última, ir aos Flashcards e voltar não deixa responder de novo nem paga 2x', async ({ page }) => {
    await abrirLicao(page);
    await page.click('.tool-tab[data-tool="quiz"]');
    await page.evaluate(() => {
      const qs = shuffledQuiz.length ? shuffledQuiz : currentLesson.quiz;
      quizIdx = qs.length - 1; quizScore = 3; quizDone = false;
      renderQuiz();
    });
    const certa = await page.evaluate(() => (shuffledQuiz.length ? shuffledQuiz : currentLesson.quiz)[quizIdx].a);
    const antes = await xpDaAluna(page);
    const exato = new RegExp('^\\s*' + certa.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$');
    await page.locator('#quiz-opts button').filter({ hasNotText: exato }).first().click();
    await page.click('.tool-tab[data-tool="vocab"]');
    await page.click('.tool-tab[data-tool="quiz"]');
    const abertas = page.locator('#quiz-opts button:not([disabled])');
    if (await abertas.count()) await abertas.filter({ hasText: exato }).click();
    await page.waitForTimeout(3500);
    await expect(page.locator('#panel-quiz')).toContainText('Quiz Concluído!');
    expect(await xpDaAluna(page) - antes).toBe(3 * 5);
  });

  test('Speed: responder e trocar de aba não deixa o relógio correndo escondido', async ({ page }) => {
    await abrirLicao(page);
    await page.click('.tool-tab[data-tool="speed"]');
    await page.locator('#speed-opts button[data-correct="true"]').click();
    await page.click('.tool-tab[data-tool="vocab"]');
    await page.waitForTimeout(9000);
    expect(await page.evaluate(() => ({ idx: speedIdx, relogio: !!speedTimer })))
      .toEqual({ idx: 1, relogio: false });
  });

  test('Scramble: acertar, trocar de aba e voltar não paga a mesma palavra de novo', async ({ page }) => {
    await abrirLicao(page);
    await page.click('.tool-tab[data-tool="scramble"]');
    const montar = () => page.evaluate(() => {
      const palavra = getScrambleWords()[scrambleIdx].en;
      const usadas = new Set();
      for (const letra of palavra) {
        const t = [...document.querySelectorAll('.scramble-tile')].find(b => b.dataset.letter === letra && !usadas.has(b.id));
        usadas.add(t.id);
        t.click();
      }
    });
    const primeira = await page.evaluate(() => getScrambleWords()[0].en);
    await montar();
    await page.waitForTimeout(600);   // o auto-check confere e paga
    const pago = await page.evaluate(() => getLessonProgress(currentLesson.id).xpEarned);
    await page.click('.tool-tab[data-tool="vocab"]');
    await page.click('.tool-tab[data-tool="scramble"]');
    const naTela = await page.evaluate(() => getScrambleWords()[scrambleIdx].en);
    if (naTela === primeira) { await montar(); await page.waitForTimeout(600); }
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => scrambleIdx)).toBe(1);
    expect(await page.evaluate(() => getLessonProgress(currentLesson.id).xpEarned)).toBe(pago);
  });
});

test.describe('Forest Puzzle (forest_puzzle_game.html)', () => {
  test('acertar e tocar em "Check" paga a palavra uma vez e não pula a próxima', async ({ page }) => {
    await entrarComoAluna(page);
    await page.goto('/forest_puzzle_game.html');
    await page.evaluate(() => {
      const usadas = new Set();
      for (const letra of currentWord) {
        const i = currentScramble.findIndex((l, k) => l === letra && !usadas.has(k));
        usadas.add(i);
        pickLetter(document.getElementById(`tile-${i}`));
      }
    });
    await page.click('button:has-text("Check")');
    await page.waitForTimeout(2500);
    expect(await page.evaluate(() => round)).toBe(1);
    expect(await page.evaluate(() => score)).toBe(15);
    await expect(page.locator('#round-display')).toContainText('Word 2 /');
  });
});


// ── Versões de 8 trilhas (21/nov/2026): os jogos foram reescritos, e as travas
// contra toque duplo (caça de 20/nov) continuam provadas aqui com os nomes novos.
// Conta quantas vezes o jogo paga o XP final (Store.addXP).
async function contarPagamentos(page) {
  await page.evaluate(() => {
    window.__pagamentos = 0;
    const original = Store.addXP.bind(Store);
    Store.addXP = n => { window.__pagamentos++; return original(n); };
  });
}

test.describe('Phrase Path (phrase_path_game.html)', () => {
  async function montarFrase(page) {
    await page.evaluate(() => {
      const usados = new Set();
      order[step].blocks.forEach(bloco => {
        const btn = [...document.querySelectorAll('#bank button')]
          .find(x => x.querySelector('span:last-child').textContent.trim() === bloco && !usados.has(x.dataset.i) && !x.disabled);
        usados.add(btn.dataset.i);
        btn.click();
      });
    });
  }

  test('dois toques em "Conferir" pagam a frase uma vez e não pulam a próxima', async ({ page }) => {
    await entrarComoAluna(page);
    await page.goto('/phrase_path_game.html');
    await page.waitForFunction(() => typeof order !== 'undefined' && order.length > 1);
    await montarFrase(page);
    await page.dblclick('#check');
    await page.waitForTimeout(2300);
    expect(await page.evaluate(() => step)).toBe(1);
    expect(await page.evaluate(() => historyLog.length)).toBe(1);
  });

  test('na última frase, dois toques terminam a trilha com o XP pago uma vez', async ({ page }) => {
    await entrarComoAluna(page);
    await page.goto('/phrase_path_game.html');
    await page.waitForFunction(() => typeof order !== 'undefined' && order.length > 1);
    await page.evaluate(() => { step = order.length - 1; render(); });
    await contarPagamentos(page);
    await montarFrase(page);
    await page.dblclick('#check');
    await page.waitForTimeout(2600);
    expect(await page.evaluate(() => window.__pagamentos)).toBe(1);
  });
});

test.describe('Hangman (hangman_game.html)', () => {
  const letrasErradas = page => page.evaluate(() => {
    const palavra = shuffled[roundIdx].word;
    return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(l => !palavra.includes(l));
  });

  test('pelo teclado, continuar digitando depois do último erro não soma erro, e Enter duas vezes paga o fim uma vez', async ({ page }) => {
    await entrarComoAluna(page);
    await page.goto('/hangman_game.html');
    await page.waitForFunction(() => typeof shuffled !== 'undefined' && shuffled.length > 0);
    await page.evaluate(() => { roundIdx = shuffled.length - 1; startRound(); });
    await contarPagamentos(page);
    const erradas = await letrasErradas(page);
    for (const l of erradas.slice(0, 10)) await page.keyboard.press(l);
    expect(await page.evaluate(() => wrongCount)).toBe(await page.evaluate(() => MAX_WRONG));
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.__pagamentos)).toBe(1);
  });

  test('pelo teclado, digitar depois de acertar a palavra não conta como erro', async ({ page }) => {
    await entrarComoAluna(page);
    await page.goto('/hangman_game.html');
    await page.waitForFunction(() => typeof shuffled !== 'undefined' && shuffled.length > 0);
    const palavra = await page.evaluate(() => shuffled[roundIdx].word);
    for (const l of new Set(palavra)) await page.keyboard.press(l);
    const erradas = await letrasErradas(page);
    for (const l of erradas.slice(0, 6)) await page.keyboard.press(l);
    expect(await page.evaluate(() => wrongCount)).toBe(0);
    await expect(page.locator('#round-feedback')).toContainText('Acertou');
  });
});

test.describe('Word Scramble (word_scramble_game.html)', () => {
  async function montarPalavra(page) {
    await page.evaluate(() => {
      const palavra = shuffledWords[wordIdx].word;
      const usadas = new Set();
      for (const letra of palavra) {
        const peca = [...document.querySelectorAll('#tiles-row .tile')]
          .find(t => t.textContent === letra && !usadas.has(t.dataset.tile) && !t.classList.contains('used'));
        usadas.add(peca.dataset.tile);
        peca.click();
      }
    });
  }

  test('acertar e tocar em "Skip" logo depois paga a palavra uma vez e não pula a próxima', async ({ page }) => {
    await entrarComoAluna(page);
    await page.goto('/word_scramble_game.html');
    await page.waitForFunction(() => typeof shuffledWords !== 'undefined' && shuffledWords.length > 1);
    await montarPalavra(page);
    await page.waitForTimeout(400);           // o auto-check confere e trava
    await page.click('#btn-skip');
    await page.waitForTimeout(2300);
    expect(await page.evaluate(() => wordIdx)).toBe(1);
    expect(await page.evaluate(() => historyLog.length)).toBe(1);
    expect(await page.evaluate(() => solvedCount)).toBe(1);
  });

  test('"Skip" tocado duas vezes pula uma palavra só', async ({ page }) => {
    await entrarComoAluna(page);
    await page.goto('/word_scramble_game.html');
    await page.waitForFunction(() => typeof shuffledWords !== 'undefined' && shuffledWords.length > 1);
    await page.click('#btn-skip');
    await page.click('#btn-skip');
    await page.waitForTimeout(2400);
    expect(await page.evaluate(() => wordIdx)).toBe(1);
  });

  test('na última palavra, acertar e tocar em "Skip" termina o jogo com o XP pago uma vez', async ({ page }) => {
    await entrarComoAluna(page);
    await page.goto('/word_scramble_game.html');
    await page.waitForFunction(() => typeof shuffledWords !== 'undefined' && shuffledWords.length > 1);
    await page.evaluate(() => { wordIdx = shuffledWords.length - 1; loadWord(); });
    await contarPagamentos(page);
    await montarPalavra(page);
    await page.waitForTimeout(400);
    await page.click('#btn-skip');
    await page.waitForTimeout(2600);
    expect(await page.evaluate(() => window.__pagamentos)).toBe(1);
  });
});

test.describe('Capy Bird: voo, treino e revisão em contexto', () => {
  const route = '/flappy_yara_game.html';
  async function open(page) {
    await entrarComoAluna(page);
    await page.addInitScript(() => {
      localStorage.setItem('capyConsent', 'no');
      if (!localStorage.getItem('flappyYaraBest')) localStorage.setItem('flappyYaraBest', '7');
      if (!localStorage.getItem('flappyQuizStreak')) localStorage.setItem('flappyQuizStreak', '2');
    });
    await page.goto(route);
    await expect(page.getByRole('heading', {name:'Capy Bird.'})).toBeVisible();
    await page.evaluate(() => {
      window.birdCalls = { xp:[], missions:[] };
      window.Store.addXP = n => window.birdCalls.xp.push(n);
      window.Store.completeActivity = n => window.birdCalls.missions.push(n);
    });
  }

  test('teclado, pausa, quiz só paga uma vez e recorde antigo reaparece', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await open(page);
    const stage = page.locator('#cb-stage');
    await expect(page.locator('#cb-best')).toHaveText('7');
    await page.keyboard.press('Space');
    await expect(stage).toHaveAttribute('data-state','flying');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('p');
    await expect(stage).toHaveAttribute('data-state','paused');
    await expect(page.getByRole('button',{name:'Continuar voo'})).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(stage).toHaveAttribute('data-state','flying');
    await expect(stage).toHaveAttribute('data-state','ended',{timeout:5500});
    const clue = (await page.locator('#cb-question').textContent()).match(/\(([^)]+)\)$/)[1];
    const terms = { voar:'fly', sobre:'above', árvore:'tree', 'de novo':'again', limpo:'clear', cachoeira:'waterfall', 'mais alto':'higher', 'à esquerda':'left', largo:'wide', escuro:'dark', vento:'wind', pousar:'land' };
    const answer = page.getByRole('button',{name:terms[clue],exact:true});
    await answer.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status').filter({hasText:'Certo!'})).toContainText('+7 XP');
    await expect(answer).toBeDisabled();
    await page.evaluate(() => [...document.querySelectorAll('#cb-choices button')].forEach(el => el.dispatchEvent(new MouseEvent('click'))));
    expect(await page.evaluate(() => window.birdCalls)).toEqual({xp:[7],missions:['games']});
    expect(await page.evaluate(() => localStorage.getItem('flappyQuizStreak'))).toBe('3');
    await page.reload();
    await expect(page.locator('#cb-best')).toHaveText('7');
    await expect(page.locator('#cb-score')).toHaveText('0');
    await expect(page.getByRole('link',{name:'Voltar'})).toHaveAttribute('href','5_Game_Pavilion_Forest_Edition.html');
    expect(errors).toEqual([]);
  });

  test('toque em 390px, treino não altera a conta e permite reiniciar', async ({ browser }) => {
    const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    try {
      const page = await context.newPage();
      await open(page);
      await page.getByRole('button',{name:/Treino/}).tap();
      await expect(page.getByRole('button',{name:/Treino/})).toHaveAttribute('aria-pressed','true');
      await page.getByRole('button',{name:/Decolar/}).tap();
      const stage = page.locator('#cb-stage');
      await expect(stage).toHaveAttribute('data-state','flying');
      const y = await page.evaluate(() => scrollY);
      await page.locator('#cb-canvas').tap({position:{x:100,y:120}});
      expect(await page.evaluate(() => scrollY)).toBe(y);
      await expect(stage).toHaveAttribute('data-state','ended',{timeout:5500});
      await expect(page.locator('#cb-quiz')).toBeHidden();
      expect(await page.evaluate(() => window.birdCalls)).toEqual({xp:[],missions:[]});
      await page.getByRole('button',{name:/Voar de novo/}).tap();
      await expect(stage).toHaveAttribute('data-state','flying');
      await expect(page.locator('#cb-score')).toHaveText('0');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    } finally { await context.close(); }
  });
});
