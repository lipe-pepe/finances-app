# Fluxo de novo planejamento — referência aprovada

Design aprovado em 2026-11-15 no canvas do Claude Design (privado), linha "Rodada 8 — Fluxo de novo
planejamento":
https://claude.ai/artifact/9CDXzFGVkqbMdR34A3ByUQ

Esta pasta guarda uma **cópia fixa** das telas aprovadas, para que a spec, o plano e os testes da
feature apontem para uma versão que não muda. O canvas continua sendo a referência viva.

Os arquivos em [`screens/`](screens/) são protótipos no formato `.dc.html` do canvas: servem como
referência visual e de estrutura e **não** são código para copiar (dependem do runtime do canvas).
Os dados neles são fictícios (Ana e Bruno, planejando dezembro com a renda de novembro). Tokens,
cores, ícones e regras gerais de visual são os de [`../redesign/README.md`](../redesign/README.md) e
do tema em `src/app/globals.css`. O casal e a Home do casal estão em
[`../home-couple/README.md`](../home-couple/README.md).

| Arquivo | Tela |
|---|---|
| `NewPlanning.dc.html` | Componente do fluxo inteiro (props `step`: `receita`, `gastos`, `revisao`; `scenario`: `preenchido`, `vazio`; `dialog`: `nenhuma`, `pendências`, `desejos`, `metas`; `dark`; `colorA` e `colorB`, a cor de cada pessoa). Aberto na etapa Receita |
| `NewPlanningExpenses.dc.html` | Etapa Gastos planejados |
| `NewPlanningPicker.dc.html` | Etapa Gastos planejados com a lista Pendências aberta (prop `dialog` troca a lista) |
| `NewPlanningReview.dc.html` | Etapa Revisão |
| `*Mobile.dc.html` | As três etapas em 390 px |

## Em todas as etapas

- **Cabeçalho**: o mesmo da Home (finances, idioma e avatar).
- **Título** no topo à esquerda: "Planejamento de <mês planejado>" (ex.: "Planejamento de dezembro").
- **Indicador de etapas (stepper)** abaixo do título: 1 Receita, 2 Gastos planejados, 3 Revisão.
  - Etapa atual com contorno rosa (marca) e número; etapas concluídas preenchidas com um check e
    clicáveis, para voltar; etapas futuras em cinza e não clicáveis.
  - Linha entre as etapas, rosa até a etapa atual.
- **Rodapé**: à esquerda, o aviso com ícone de informação; à direita, o botão da etapa.
  - Receita e Gastos planejados: "Não se preocupe, você poderá editar os dados depois." e o botão
    **Salvar**, que salva e avança para a próxima etapa.
  - Revisão: "Depois de confirmar, vocês ainda poderão editar o planejamento." e os botões
    **Voltar** (vai para Gastos planejados) e **Confirmar planejamento** (vai para a Home).
- **Formulários**: os campos de sempre do Planejamento, com o botão **Adicionar** na mesma linha dos
  campos (quebra de linha no celular).
- **Itens registrados**: em lista, cada um com **Editar** (edição no próprio item, com Nome e Valor,
  Cancelar e Salvar) e **Apagar**. Lista vazia mostra uma frase ("Nenhuma fonte de renda
  registrada.", "Nenhum gasto essencial registrado." etc.).
- **Copiar dados anteriores**: botão discreto (só texto e ícone, sem borda). **Substitui** a lista
  daquele bloco pelos dados do mês anterior; não soma aos itens que já estão lá.

## Etapa 1 — Receita

- Subtítulo: "Registre a renda que cada um recebeu em **novembro**" (o mês anterior ao planejado).
- Faixa verde de destaque: "É a renda do mês que passou: o dinheiro que entrou em novembro é o que
  paga os gastos de dezembro."
- **Um bloco por pessoa**, lado a lado no desktop (empilhados no celular), idênticos:
  - avatar com o **contorno na cor da pessoa** e o primeiro nome;
  - "Copiar dados anteriores" à direita do nome;
  - formulário de ganho: Nome do ganho, Valor (R$), Adicionar (botão verde da Receita);
  - lista das fontes de renda **sem ícones**, com Editar e Apagar;
  - "Receita total" da pessoa no fim.
- **Renda total do casal**, fora dos blocos, em card com borda verde: o valor em destaque, a frase
  "A proporção define quanto cada um contribui para os gastos do casal.", uma barra de proporção com
  um trecho por pessoa na cor dela e a legenda "Ana 60% · R$ 9.000,00", "Bruno 40% · R$ 6.000,00".

## Etapa 2 — Gastos planejados

- Subtítulo: "Registre os gastos planejados do casal para dezembro."
- **Momento Presente** (card com faixa laranja no topo): "Gastos essenciais e livres para o mês." e
  "Copiar dados anteriores" (copia os essenciais e os livres). Dois grupos:
  - **Gastos essenciais**: botão **Pendências** (abre a lista para escolher); formulário Nome do
    gasto, Valor, Categoria, Adicionar; lista com ícone da categoria; "Total dos gastos essenciais".
  - **Gastos livres**: botão **Lista de desejos**; o mesmo formulário e lista; "Total dos gastos
    livres".
- **Momento Futuro** (faixa azul): "Junte dinheiro neste mês para metas futuras." e "Copiar dados
  anteriores". Um grupo **Metas**: botão **Metas do casal**; formulário Nome da meta, Valor,
  Categoria (opcional), Adicionar; lista com ícones (metas sem categoria com o alvo cinza);
  "Total das metas".
- Cada grupo tem um ponto na cor da parte: essenciais laranja, livres roxo, metas azul.
- **Listas para escolher** (Pendências, Lista de desejos, Metas do casal):
  - o botão mostra quantos itens ainda podem ser escolhidos;
  - abre uma janela (diálogo) com título, uma frase ("Gastos que ficaram para depois. Marque os que
    entram em dezembro.", "O que vocês querem comprar ou fazer. Marque o que cabe em dezembro.",
    "Metas que vocês já criaram. Marque as que recebem dinheiro em dezembro.") e os itens com caixa
    de seleção, ícone, nome, categoria e valor;
  - "Adicionar N itens" (desativado sem nenhum marcado) e Cancelar; os itens escolhidos entram na
    lista do grupo e saem da janela;
  - tudo já escolhido: "Todos os itens desta lista já estão no planejamento.";
  - o **gerenciamento** dessas listas (criar, editar, apagar itens) está fora deste escopo.

## Etapa 3 — Revisão

- Subtítulo: "Revise o planejamento do casal antes de confirmar."
- Card **Renda de novembro** (com atalho Editar para a etapa 1): renda de cada pessoa (com avatar na
  cor dela) e a **Renda total do casal**.
- Card **Planejado para dezembro** (atalho Editar para a etapa 2): Gastos essenciais planejados,
  Gastos livres planejados, Metas planejadas e o **Total planejado**.
- **Divisão entre o casal**: "Cada um cobre a parte do total planejado proporcional à sua renda."
  Um card por pessoa (faixa na cor dela), com a porcentagem da renda, a **Parte de <nome> no
  planejado** e o **Restante da renda de <nome>**.
- **Alerta** "Planejado acima da renda" quando o total planejado passa da renda do casal, com o
  valor que excede. Restante negativo aparece em vermelho.

## Regra da divisão (não aparece na tela)

- Proporção da pessoa = renda da pessoa ÷ renda do casal.
- Parte da pessoa = proporção × total planejado; restante = renda da pessoa − parte.
- No exemplo: Ana R$ 9.000 e Bruno R$ 6.000 (60% e 40%); planejado R$ 10.820 (essenciais R$ 6.800,
  livres R$ 520, metas R$ 3.500) → Ana R$ 6.492 e restante R$ 2.508; Bruno R$ 4.328 e restante
  R$ 1.672.

## Cor de cada pessoa

- O contorno do avatar deixa de ser cinza: cada pessoa tem uma cor, escolhida nas configurações (a
  escolha está **fora deste escopo**).
- No design: turquesa `#0D9488` (Ana) e violeta `#7C3AED` (Bruno); opções também `#CA8A04` e
  `#DB2777`. No tema escuro, a mesma cor num tom mais claro (`#2DD4BF`, `#A78BFA`, `#FACC15`,
  `#F472B6`). Foram evitados o verde, o laranja e o azul das partes.
- A cor aparece no avatar, nos trechos da barra de proporção e nos cards da Revisão.

## Escolhas do design a confirmar na spec

- Nomes das listas: "Pendências", "Lista de desejos" e "Metas do casal".
- "Copiar dados anteriores" substitui a lista, não soma.
- Salvar avança de etapa; Confirmar planejamento leva para a Home.
- Editar um item edita só Nome e Valor (não a categoria).

## Em aberto para a spec

1. A parte **Educação** do Momento Presente (que existe no Planejamento individual) fica fora do
   planejamento do casal?
2. O fluxo **não tem a divisão em porcentagem** entre Momento Presente e Momento Futuro (o slider):
   os valores planejados valem por si?
3. "Dados anteriores" é sempre o mês imediatamente anterior? E se esse mês não tiver dados?
4. Arredondamento da divisão: quando a parte de cada um não fecha em centavos, quem fica com a sobra?
5. Quem faz o planejamento: qualquer um dos dois preenche as duas rendas? O que o outro vê enquanto o
   planejamento não foi confirmado?
6. O que acontece se a pessoa sair do fluxo no meio (o que foi salvo nas etapas fica guardado)?
7. Por onde se entra no fluxo (botão Planejar da Home do casal no mês sem planejamento?) e onde se
   editam os dados depois de confirmar.

## Divergências na implementação (feature 012)

O que foi construído difere do design nestes pontos (spec `specs/012-couple-new-planning`):

- **Cor das pessoas**: substituída pela feature 013 (`specs/013-user-colors`): avatares, trechos da
  barra de proporção e faixas dos cards da Revisão usam a cor que cada pessoa escolhe no perfil
  (11 tokens `--user-*`); o nome de cada pessoa está sempre escrito. Eram dois cinzas até então.
- **Sem listas do casal**: os botões "Pendências", "Lista de desejos" e "Metas do casal" e a janela
  de escolha não existem nesta versão; os itens são digitados em cada etapa.
- **Botão Voltar do navegador**: não é interceptado pelo aviso de dados não salvos (o App Router não
  permite); o aviso cobre links do app e o fechamento ou recarga da aba.

