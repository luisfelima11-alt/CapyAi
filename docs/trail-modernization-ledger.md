# 🚀 Ledger — Modernização Diária da Trilha Capy English

Arquivo de controle lido e atualizado pela automação **Modernização Diária da Trilha Capy** (todo dia às 14:00, `America/Cuiaba`) até 100% da **Trilha** estar modernizada no padrão **Liquid Glass "Meia-noite" + Cartões `.exa` azul-marinho de vidro**.

**Status Geral (Trilha):** `EM ANDAMENTO`

---

## 🔒 Regras Inegociáveis de Cada Execução Diária
1. **FOCO 100% NA TRILHA PRIMEIRO (Regra do Luis):** NÃO mexer em páginas de **Cursos** (`classes*.html`, `aula_*.html`, `*_aula_*.html`, `lesson-engine.js`, provas de cursos) enquanto houver qualquer bloco da **Trilha** pendente. Cursos só começam depois que toda a Trilha estiver `CONCLUÍDO 100%`.
2. **Sincronizar antes de editar:** rodar `git fetch origin` e verificar `origin/sync/estado-producao` e eventuais branches `origin/claude/*` para **nunca sobrescrever trabalho do Claude** (especialmente `6_Home_Forest_Expedition.html`, `4_Login_Capy_Yara_Welcomes_You.html`, `explorar.html`, `assets/js/pages/home-feed.js`).
3. **Nunca commitar** `scripts/_trail_snapshot.json` nem os 12 stickers de capivara descartados (`assets/img/yara/yara-*.png`) enquanto não forem refeitos e aprovados — usar sempre `yara-avatar.png?v=4` e os 6 elementos 3D aprovados (`assets/img/elements/*.png`).
4. **Zero palavras proibidas visíveis ao aluno:** nunca usar `gramática`, `gramatica`, `grammar`, `gramatical`, `chunk` ou `chunks` em texto visível.
5. **Respeitar contratos de teste:** preservar seletores críticos (`data-certa="1"`, `data-correct="true"`, `#qopt-0..3` texto puro, `0 <img>` em `#boss-messages`, zero `#yw-fab` em `learn*.html`, zero `<a href="mini_prova.html">` ou `fr_aula_*.html` em `<main>` dos mapas).
6. **Deploy condicionado a 100% de aprovação:** só commitar, dar push em `origin HEAD:sync/estado-producao` e promover via Vercel MCP (`prj_cOSXDGVhyrY3Ov5hAR3qmZbcraFo` / `team_TYptyZjuzdrBLnLf1EGmwY5E`) se **todos** os testes unitários e Playwright passarem sem erros e com `0` overflow em 320px/390px/1280px.

---

## 📋 Fila de Modernização — FASE 1: 100% TRILHA (1 bloco por dia até concluir toda a Trilha)

- [x] **Bloco 0 (Concluído e publicado no Bloco 1):**
  - `lessons.html`: Header guiado (ícones reais + ordem correta), Sentence Builder, Speak, Speed Round, Scramble, AI Chat, Jogo Turco, Revisão SRS (bug de texto invisível corrigido), Boss Mode, Flashcards, Expressões + Jogo de Pares, Padrões e telas finais `.exa-fim`.
  - `mini_prova.html`: Liquid Glass + `.exa` + timer urgente + modal real em `confirmFinishEarly()`.
  - `learn.html`: Liquid Glass + correção do bug de todos os nós rosa + contraste + link `learn_fr.html`.
  - 6 trilhas temáticas (`learn_intermediate.html`, `learn_agro.html`, `learn_gpstronic.html`, `learn_med.html`, `learn_interview.html`, `learn_fr.html`): Liquid Glass + paletas próprias + correção `🌱→🩺` + checkpoints `miniExamAfter`.
- [x] **Bloco 1 — Publicar Lote 1 & 2 da Trilha + Elementos 3D aprovados:** *(Concluído em 2026-12-17)*
- [x] **Bloco 2 — Shell da Biblioteca Livre & Typing em `lessons.html`:** *(Concluído em 2026-12-17)*
  - `lessons.html` inteiro em Liquid Glass "Meia-noite" (`#lesson-sidebar` com busca rápida + avatar HD + XP 3D, `#lesson-header` livre, `#progress-dashboard`, `#tool-tabs`, `#paywall-modal` sem link placeholder quebrado, `renderTyping()` em `.exa`).
- [x] **Bloco 3 — Motor compartilhado (`lesson-engine.js`):** *(Concluído em 2026-12-17 antes do redirecionamento para foco exclusivo na Trilha)*
- [x] **Bloco 4 (Trilha) — Teste de Nivelamento da Trilha (`placement_test.html`):**
  - Modernizar a porta de entrada de nível da Trilha (`learn.html` → `placement_test.html`) para Liquid Glass "Meia-noite" (`body.lg-home` + `.lg-fundo`) + cartão `.exa` nas questões, progresso fluido, áudio normal + `🐢 Devagar`, tela de resultado com `crown-3d.png` e retorno direto para a Trilha. Validar com `tests/trilha-teste-de-nivel.spec.js` e `tests/diplomacy-placement.e2e.js`. *(Concluído em 2026-12-17)*
- [ ] **Bloco 5 (Trilha) — Detours da Trilha (`newsline.html` e `historyline.html`):**
  - Migrar ambos do tema claro antigo (`bg-slate-50`/`bg-amber-50`) para Liquid Glass "Meia-noite" + `.exa`, mantendo `?from=trail`, retorno limpo para `learn.html`, zero overflow em 320px/390px/1280px e zero palavras proibidas.
- [ ] **Bloco 6 (Trilha) — Jornada de Flashcards da Trilha (`2_Flashcard_Journey_Expedition_Edition.html`):**
  - Harmonizar para Liquid Glass "Meia-noite" + `.exa` (cards 3D grandes, botão `🐢 Devagar`, progresso claro, zero overflow 320px/390px/1280px) e validar com `tests/flashcards-layout.e2e.js` e `tests/games-flashcards.test.js`.
- [ ] **Bloco 7 (Trilha) — Prática de Pronúncia & Music Lab da Trilha (`pronun_practice.html` e `music_lab.html`):**
  - Migrar `music_lab.html` (ainda tema claro `bg-slate-50`) e harmonizar `pronun_practice.html` para Liquid Glass "Meia-noite" + `.exa` (orbe microfone pulsante, feedback seguro contra XSS, abas em vidro escuro, manter badges `pronun_ace` e `music_lover`, zero stickers descartados). Validar com `tests/music-lab.test.js` e `tests/capy-mic.test.js`.
- [ ] **Bloco 8 (Trilha) — Polimento Final das Atividades Extras & Auditoria 100% da Trilha:**
  - Harmonizar `daily_challenge.html`, `grammar_lab.html` (Laboratório de Padrões), `alphabet.html` e `number_quest.html` para Liquid Glass "Meia-noite" consistente, rodar varredura completa da Trilha (`tests/trilha-dias.spec.js`, `tests/xp-uma-vez.spec.js`, `tests/turkish.spec.js`, `tests/typing.spec.js`, `tests/trilha-teste-de-nivel.spec.js`, `tests/celular.spec.js`, `tests/aulas-sem-gramatica.test.js`, `tests/arquivos-do-deploy.test.js`) e marcar **Status Geral (Trilha): `CONCLUÍDO 100%`**!

---

## ⏸️ Fase 2 — Cursos (SOMENTE após 100% da Trilha concluída)
*(Não iniciar enquanto houver qualquer `- [ ]` na Fase 1 acima.)*
- Modernização das páginas de cursos (`classes.html`, `classes_fr.html`, aulas `aula_01..44`, cursos temáticos e provas `intermediate_prova.html` / `agro_prova.html`).

---

## 📝 Registro de Execuções Diárias
*(Cada execução da automação adiciona uma linha abaixo com data, bloco concluído, testes e URL/commit do deploy.)*
- **2026-12-17 — Bloco 1 (Teste ao vivo da automação):** Publicados `lessons.html`, `mini_prova.html`, `learn.html`, 6 trilhas temáticas (`learn_intermediate`, `learn_agro`, `learn_gpstronic`, `learn_med`, `learn_interview`, `learn_fr`), 6 elementos 3D aprovados (`assets/img/elements/*.png`) e `docs/trail-modernization-ledger.md`. Etiqueta `capy-skins.js?v=skins2` unificada em `lessons.html`. Testes: `22/22` Playwright (`trilha-dias`, `xp-uma-vez`, `turkish`), `12/12` unitários (`mini-prova`, `aulas-sem-gramatica`, `trilha-fr-etre-avoir`), `7/7` (`arquivos-do-deploy`, `yara-widget`), 0 palavras proibidas, 0 stickers descartados. Próximo bloco: **Bloco 2**.
- **2026-12-17 — Bloco 2:** `lessons.html` migrado por completo para Liquid Glass "Meia-noite" (`body.lg-home` + `.lg-fundo`): `#lesson-sidebar` com busca rápida, avatar HD (`yara-avatar.png?v=4`) e barra XP 3D; `#lesson-header` livre, `#progress-dashboard` sincronizado com `switchTool()` e ícone `📐 Patterns`; `#tool-tabs` em vidro neon; `#paywall-modal` em `.exa` sem link placeholder quebrado (`landing.html#pricing`); `renderTyping()` e `renderTypingFinish()` em `.exa` com `🐢 Devagar` e `CapySound.correct()/wrong()`. Testes: `33/33` Playwright (`typing`, `trilha-dias`, `xp-uma-vez`, `turkish`, `celular`, `jogos`), `16/16` unitários, inspeção visual 1280px/390px com `0` overflow e `0` erros. Próximo bloco: **Bloco 3**.
- **2026-12-17 — Bloco 3:** `lesson-engine.js` modernizado com estilos `.le-exa` auto-injetados (upgrading automático nas 12 aulas `aula_20..aula_34`): flip cards 3D em vidro escuro (compatível com `vocab-focus.js` e selo `✓` via CSS), expressões e Speak com áudio OpenAI Nova (`window._SPEAK_DATA` corrigido) + `🐢 Devagar` + barra de progresso, Practice com contagem dinâmica (sem `/10` hardcoded), `CapySound.correct()/wrong()/fanfare()`, confete e guarda contra duplo XP. Testes: `23/23` unitários, `6/6` `ouvir-todas.spec.js`, auditoria interativa/visual em `aula_20` (1280px/390px), `aula_34`, `aula_01` e `aula_10` com `0` overflow e `0` erros. Próximo bloco (foco exclusivo na Trilha): **Bloco 4**.
- **2026-12-17 — Bloco 4 (Trilha):** `placement_test.html` redesenhado para Liquid Glass "Meia-noite" (`body.lg-home` + `.lg-fundo`) + cartão `.exa` nas 3 telas (boas-vindas com `yara-avatar.png?v=4` + `crown-3d.png`, quiz com A/B/C/D via CSS + `Ouvir`/`🐢` + confete/tremida + feedback sonoro Web Audio, e resultado com `Refazer teste` e retorno à Trilha). Removida a palavra proibida `"gramática"` da descrição do nível Pre-Intermediate e atualizada a etiqueta `capy-skins.js?v=skins2`. Testes: `7/7` `trilha-teste-de-nivel.spec.js`, `16/16` unitários, auditoria visual desktop/mobile (1280px/390px) com `0` overflow, `0` imagens quebradas e `0` erros JS. Próximo bloco (Trilha): **Bloco 5** (`newsline.html` e `historyline.html`).
