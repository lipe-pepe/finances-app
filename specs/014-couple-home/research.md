# Research: Home do casal

Nenhum item do Technical Context ficou como NEEDS CLARIFICATION. As decisões abaixo resolvem o
"como" do que a spec deixou em aberto. Antes de implementar actions, `revalidatePath` e Server
Components, ler os guias em `node_modules/next/dist/docs/` (AGENTS.md): esta versão do Next.js tem
mudanças em relação ao conhecimento prévio.

## R1. Onde guardar os gastos do casal

- **Decision**: tabela nova `couple_actual_expenses`, com `couple_id`, `user_id` (quem registrou),
  nome, valor, categoria, `spent_on` e `part` (`present_part`). Ela é separada de
  `actual_expenses`.
- **Rationale**: FR-022 pede gastos separados dos individuais. Uma coluna `couple_id` em
  `actual_expenses` obrigaria todas as consultas individuais (Controle, Home e as políticas RLS
  `*_own`) a excluir os gastos do casal, com risco de vazar valores para a aba Individual. A tabela
  própria segue o padrão de `couple_expenses` (planejado) da spec 012.
- **Alternatives considered**: coluna `couple_id` em `actual_expenses` (rejeitada pelo motivo
  acima); guardar só no casal, sem `user_id` (rejeitada porque o gasto precisa contar para quem
  registrou, FR-015).

## R2. Regra do limite e arredondamento

- **Decision**: função pura `getCoupleLimits({ first, second, plannedCents })` em
  `lib/couple-limits.ts`. O `plannedCents` é a soma dos gastos essenciais e livres do planejamento
  do casal no mês (sem metas, conforme a clarificação). Para a renda total maior que zero, a função
  reaproveita `splitCouplePlanning` (spec 012): fatia de quem convidou arredondada pela metade para
  cima e sobra para quem aceitou, porcentagens inteiras que somam 100. Para a renda total zero,
  50% para cada um, com a parte de quem convidou igual a `floor(planned/2)` e a sobra para quem
  aceitou. A mesma função devolve os avisos: `spent > limit` gera aviso com `spent − limit`.
- **Rationale**: as partes somam exatamente o limite de Juntos (SC-002), e os dois membros veem os
  mesmos números, qualquer que seja quem está logado. A regra de 50% na renda zero vem das
  premissas da spec. `splitCouplePlanning` devolve zero nesse caso, por isso o tratamento fica na
  função nova, sem mudar a Revisão da spec 012.
- **Alternatives considered**: calcular no componente (rejeitada: difícil de testar e duplicaria a
  regra).

## R3. Renda e planejamento usados no mês

- **Decision**: a renda de cada pessoa é a soma das linhas de `incomes` dela com `month` igual ao mês
  escolhido, a mesma que a Revisão da spec 012 usa. Os gastos planejados vêm de `couple_expenses`
  do `couple_plannings` daquele mês. O mês só conta como planejado quando `confirmed_at` não é
  nulo (FR-016).
- **Rationale**: é a mesma fonte do fluxo do casal, então a Home e a Revisão nunca discordam.
- **Alternatives considered**: guardar os limites ao confirmar (rejeitada: a spec pede que mudanças
  de renda ou de planejamento apareçam ao reabrir a tela).

## R4. Select do mês compartilhado

- **Decision**: um Client Component novo, `HomeShell`, guarda o mês escolhido, a aba e o cache dos
  meses já buscados. Ele mostra a linha do topo (select e selo FECHADO à esquerda, abas à direita)
  e passa os dados do mês para `HomeView` (Individual) ou `CoupleHomeView` (Casal). A action
  `loadHomeMonth(month)` passa a devolver `{ individual, couple }` numa ida só. A lista do select vem
  de `getHomeMonths`, que passa a considerar também o primeiro planejamento do casal confirmado.
- **Rationale**: o mês tem de sobreviver à troca de aba (FR-002), então o estado precisa ficar
  acima das abas. Uma ida ao servidor por mês evita uma segunda espera ao trocar de aba.
- **Alternatives considered**: mês no endereço (rejeitada: a spec 009 decidiu que o mês não vai para
  o endereço); uma action por aba (rejeitada: duas esperas e mais estado de carregamento).

## R5. Painel genérico por série

- **Decision**: extrair de `PartUsageBar` e `SpendingChart` os componentes `SeriesUsageBar` e
  `SeriesChart`. Eles recebem uma lista de séries com chave, rótulo, classes e cor (token), limite,
  gasto e porcentagem da legenda. A série "todos" (Juntos) é opcional e corresponde à barra inteira.
  `MonthOverview` (partes) e `CoupleMonthOverview` (pessoas + Juntos) só montam as séries. O cálculo
  das séries acumuladas fica em `lib/spending-series.ts` (por chave), e `buildPartSeries` passa a
  usá-lo.
- **Rationale**: o design pede o mesmo painel e o mesmo estilo nas duas abas, e o Controle já usa
  esses componentes. Duplicar o código faria as duas versões se separarem com o tempo.
- **Alternatives considered**: cópia dos componentes para o casal (rejeitada pelo motivo acima).

## R6. Cor de Juntos

- **Decision**: token novo `--couple-together`, um cinza-ardósia médio com valor nos dois temas e
  contraste ≥ 3:1 contra o fundo e o card. Ele também tem as classes de borda, fundo e traço. Sempre
  vem acompanhado do texto "Juntos".
- **Rationale**: as 11 cores de pessoa cobrem o espectro, incluindo o roxo do canvas. Um neutro
  nunca coincide com a cor de uma pessoa. A divergência do design fica registrada no plano.
- **Alternatives considered**: o roxo do canvas (rejeitada porque coincide com a cor `purple`);
  a cor da marca (rejeitada porque o rosa é reservado à marca).

## R7. Formulário do casal

- **Decision**: `ActualExpenseForm` e `ActualExpenseSheetProvider` ganham a prop
  `target: "individual" | "couple"`. Ela escolhe a action (`createActualExpense` ou
  `createCoupleActualExpense`) e o título ("Registrar gasto" ou "Registrar gasto do casal"). O schema
  `createActualExpenseSchema` é o mesmo. `createCoupleActualExpense` exige casal formado
  (`NOT_FOUND` sem casal), grava `user_id` = usuário autenticado e revalida a Home.
- **Rationale**: FR-014 pede o mesmo formulário, com as mesmas regras e mensagens.
- **Alternatives considered**: formulário próprio (rejeitada: duplicaria o RHF e as mensagens).

## R8. Saída de Educação (migração)

- **Decision**: uma única migração Prisma com SQL manual, nesta ordem:
  1. `UPDATE expenses SET part = 'essentials' WHERE part = 'education'`, e o mesmo em
     `actual_expenses`.
  2. Remover o CHECK `allocations_present_parts_check`, apagar a coluna `education_percentage` e
     criar o CHECK `free_percentage BETWEEN 0 AND essential_percentage`. Como Gastos Essenciais é
     derivado (`essential_percentage − free_percentage`), apagar a coluna soma a porcentagem de
     Educação em Essenciais sem mudar o total do Momento Presente.
  3. Recriar o enum: renomear `present_part` para `present_part_old`, criar `present_part`
     (`essentials`, `free`), converter `expenses.part` e `actual_expenses.part` com `USING
     part::text::present_part`, recolocar o DEFAULT e apagar o enum antigo.
  4. Criar `couple_actual_expenses` com a parte no enum novo.
- **Rationale**: o Postgres não remove valores de enum. A conversão só é segura depois de os dados
  saírem de `education`. O teste de migração confere os totais por mês antes e depois (SC-008).
- **Alternatives considered**: manter `education` no enum sem usar (rejeitada porque deixaria um
  estado inválido possível); migrar a porcentagem para Livre (rejeitada pela clarificação).

## R9. Slider de divisão com duas partes

- **Decision**: o `PresentSplitSlider` passa a ter um ponto só (fim de Essenciais). `savePresentSplit`
  recebe só `freePercentage` e valida `0 ≤ free ≤ Momento Presente`. `toPartPercentages(present,
  free)`, `splitFromThumbs`, `thumbsFromSplit`, `rescaleParts` e `getPartCents` ficam com duas
  partes. Essenciais é arredondado e Livre fica com a diferença.
- **Rationale**: FR-026. É a mesma regra derivada de hoje, sem a parte do meio.

## R10. Segurança e RLS

- **Decision**: RLS habilitado em `couple_actual_expenses`, com a política de leitura
  `couple_id = public.my_couple_id()` e sem políticas de escrita (a escrita é só pelo servidor, via
  Prisma, como nas tabelas do casal da spec 012). Toda consulta Prisma resolve o casal pelo usuário
  autenticado (`getCoupleContext`) e filtra por `couple_id`. FK de `user_id` para `auth.users`, e
  `couple_id` com `ON DELETE CASCADE`.
- **Rationale**: Princípio V e FR-023.
