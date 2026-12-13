# Trilha diária de inglês: palavras em contexto

Decisão de 13/12/2026: usar vocabulário da própria aula em frases curtas e naturais. Nas novas aulas, a frase é o padrão do exercício, não a palavra isolada. Nas aulas existentes, migrar da Aula 1 em diante, em pequenos lotes e validar a prévia de cada lote. Revisão dos cursos é um fluxo separado.

## Typing no Dia 2

Use a chave opcional `typingCloze` no JSON da aula. Cada item contém `prompt` (frase em inglês com uma única lacuna `___`), `answer` (palavra ou expressão da aula) e `cue` (sentido completo em português). Exemplo:

```json
{"prompt":"I need ___ water.","answer":"more","cue":"Preciso de mais água."}
```

- Dê contexto suficiente para a resposta esperada e evite frases com vários sinônimos igualmente válidos.
- Prefira 15 itens curtos com palavras e expressões já ensinadas, sem exigir pontuação ou maiúsculas.
- Não altere XP, foguinho, etapas, cursos ou idiomas sem um pedido separado.
- Antes de avançar para o próximo lote, confira respostas, dica, conclusão e navegação ao passo seguinte. Preserve os exercícios atuais nas aulas ainda não migradas.
