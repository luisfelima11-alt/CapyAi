# ElevenLabs: áudio fixo para a trilha de inglês

- Primeiro faça o inventário, sem conta e sem tirar créditos:
  `node scripts/elevenlabs-trilha.js --aulas 1,2,3,4,5`.
- Para o piloto, selecione o vocabulário da lição 1 (`--aulas 1 --grupo vocab`). Compare a voz escolhida com a atual. Use uma voz padrão licenciada para o projeto e sem multiplicador de créditos; confirme o saldo no painel antes e depois do teste.
- Configure `ELEVENLABS_API_KEY2` (o mesmo nome da produção; `ELEVENLABS_API_KEY` vale como reserva; chave restrita só para conversão, com limite de uso se disponível) e `ELEVENLABS_VOICE_ID` no ambiente privado. Nunca cole a chave no chat, no repositório ou no navegador do aluno.
- Execute com `--gerar --max-creditos 200` somente quando houver saldo e uma voz definida. A reserva é conservadora para uma voz sem multiplicador, não representa o saldo real. Se o serviço falhar, confira o painel antes de retomar; não há retentativa de cobrança automática.
- O lote salva MP3 e um `manifest.json` (que acumula os lotes: gerar uma aula nova não apaga as anteriores) em `assets/audio/trilha-elevenlabs/`. A mesma voz, modelo, formato e texto reutilizam o arquivo. Revise pronúncia, duração e volume; guarde uma cópia fora do histórico do ElevenLabs.
- O player **ainda não foi alterado**. Depois de aprovar o piloto, ligar o mapa de textos ao player com preferência para MP3 local e fallback atual para o que não estiver gravado. Testar o início/avanço e a conclusão da reprodução em Safari/iPhone, além de Chromium.
- A conversa em tempo real, respostas do chat e exercícios variáveis não fazem parte deste lote.

Referências: [API Text to Speech](https://elevenlabs.io/docs/api-reference/text-to-speech/convert/) · [Uso após fim da assinatura](https://elevenlabs.io/docs/overview/administration/account).
