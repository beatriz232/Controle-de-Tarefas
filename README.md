# Controle de Tarefas

Um quadro Kanban simples e responsivo para organizar suas tarefas.

![Prévia do Controle de Tarefas](preview.png)

<details>
<summary>Ver no modo escuro 🌙</summary>

![Prévia do Controle de Tarefas no modo escuro](preview-escuro.png)

</details>

## Funcionalidades

- Organize tarefas em A Fazer, Em Andamento e Pronto.
- Mova cartões arrastando ou usando as setas, inclusive em telas de toque.
- Defina prazos e prioridades, com ordenação automática e indicação de atrasos.
- Acompanhe o progresso e desfaça uma exclusão pela notificação.
- Alterne entre modo claro e escuro, seguindo o tema do sistema na primeira visita.
- Salve tarefas e preferência de tema no navegador.
- Layout responsivo e acessível por teclado.

## Regras

| Regra | Comportamento |
| --- | --- |
| Nova tarefa | Sempre começa em A Fazer |
| A Fazer e Em Andamento | Urgentes primeiro; depois, prazo mais próximo; sem prazo no fim |
| Pronto | Ordenado pelo prazo; sem prazo no fim |
| Prazo | Exibe dia/mês no ano atual e inclui o ano nos demais |
| Exclusão | A tarefa pode ser desfeita durante 6 segundos |

## Tecnologias

HTML, CSS e JavaScript puro, com armazenamento no LocalStorage.

## Como rodar

Abra o arquivo `index.html` em um navegador.

## O que pratiquei

- Criar um quadro Kanban com HTML, CSS e JavaScript.
- Persistir dados com LocalStorage.
- Acessibilidade, responsividade e arrastar e soltar.
- Criar um tema escuro trocando só as variáveis CSS.

Feito por Beatriz Carvalho · https://github.com/beatriz232
