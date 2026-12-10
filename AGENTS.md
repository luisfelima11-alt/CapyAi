# Instruções do projeto para agentes

Leia [CLAUDE.md](CLAUDE.md), especialmente **Sessão mestre: só ela revisa e publica**
e **Deployment and branches**. Essas regras valem também para o Codex e outros agentes neste repositório.

- Comece na `sync/estado-producao`, trabalhe em um ramo separado e abra PR para ela.
- Pare no PR. Não dê push ou merge em `sync/estado-producao` ou `main`, não execute
  `vercel --prod` ou `vercel promote` e não rode SQL em produção. A sessão mestre
  continua responsável pela publicação.
- Antes do promote, a sessão mestre usa o checklist em `CLAUDE.md`: verificar o
  destino do deploy e validar a trilha de inglês na prévia do commit exato que vai ao ar.
  Se faltar uma prova ou se algum ponto falhar, não promover. Um teste com
  áudio ou progresso simulado não comprova o comportamento na prévia.
