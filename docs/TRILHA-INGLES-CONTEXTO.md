# Trilha diária de inglês: palavras em contexto

Decisão de 13/12/2026: usar vocabulário da própria aula em frases curtas e naturais. Nas novas aulas, a frase é o padrão do exercício, não a palavra isolada. Nas aulas existentes, migrar da Aula 1 em diante, em pequenos lotes e validar a prévia de cada lote. Revisão dos cursos é um fluxo separado.

## Frase com opções no Dia 2

Use a chave opcional `typingCloze` no JSON da aula. Cada item contém `prompt` (frase em inglês com uma única lacuna `___`), `answer` (palavra ou expressão da aula), `cue` (sentido completo em português) e `choices` (três opções distintas, incluindo a resposta). Exemplo:

```json
{"prompt":"I need ___ water.","answer":"more","cue":"Preciso de mais água.","choices":["some","more","less"]}
```

- Dê contexto suficiente para a resposta esperada e evite frases com vários sinônimos igualmente válidos.
- Nas aulas 1, 2 e 3, use 20 itens curtos com palavras e expressões já ensinadas, com resposta por toque, sem precisar digitar. Varie a posição da resposta certa. Para os próximos lotes, confira se cada resposta faz parte do vocabulário da própria aula, sem repetir respostas no mesmo conjunto.
- Preserve XP já ganho, foguinho e etapas; não altere cursos ou outros idiomas sem um pedido separado.
- Antes de avançar para o próximo lote, confira as opções, a nova tentativa, a conclusão e navegação ao passo seguinte. Preserve os exercícios atuais nas aulas ainda não migradas.
