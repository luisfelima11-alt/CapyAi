# Revisão das aulas dos cursos

- As páginas `classes*.html` têm a seção **Revisão das aulas** antes da lista de aulas. A prática acontece em `course_review.html?course=...` e volta para o mesmo curso. A lista de revisões não abre nenhuma mini-lição da Trilha.
- Cada aula publicada tem prática de recordar, falar e adaptar um exemplo. A maior parte dos exemplos vem da própria aula. `scripts/lib/revisao-cursos.js` contém ajustes para as primeiras aulas de Diplomacia, Francês, Intermediário, Agro e conversações cujo HTML não tinha exemplos extraíveis.
- A marcação é local por navegador e curso. Não muda XP, foguinho, dados da Trilha nem conclusão da aula original. Ouvir um exemplo usa a voz do aparelho, quando disponível.
- Toda aula nova: atualize o hub do curso e rode `npm run aulas:contexto`, que atualiza também o catálogo de revisão. O catálogo copia apenas conteúdo pedagógico já publicado, nunca dados de contas nem o JSON inteiro de contextos. Para um curso novo, cadastre a família no mapa em `scripts/lib/revisao-cursos.js` e insira seu banner antes da lista. Os hubs de espanhol/italiano já geram o banner pelo gerador.
- Turco: o curso e a trilha usam hoje a mesma fonte pedagógica. A revisão copia apenas os textos no build e tem URL, navegação e estado próprios.
- Confira `npm run test:aulas` e, com Chromium do Playwright instalado, `node --test tests/course-review.e2e.js`.

A entrada para as trilhas temáticas fica em Trilha diária → Trilhas temáticas. Os endereços antigos e o progresso continuam válidos. Mini-provas, prova final e revisão pré-prova do curso continuam nos respectivos cursos; não são etapas da Trilha. A última aula de francês volta à revisão do curso.
