# Research: Jornada de planejamento

**Feature**: `015-planning-journey` | **Date**: 2026-11-22

O Technical Context não tem itens em aberto. As decisões abaixo resolvem como encaixar a spec no
código atual (specs 009 a 014).

## R1. Onde guardar o "planejamento individual confirmado"

- **Decision**: uma tabela nova, `personal_plannings` (modelo `PersonalPlanning`), com uma linha por
  usuário e mês e os mesmos carimbos de `couple_plannings`: `income_saved_at`, `expenses_saved_at` e
  `confirmed_at`. A chave é `(user_id, month)`. `confirmed_at` nunca volta a nulo.
- **Rationale**: o fluxo individual precisa dos três carimbos para abrir as etapas (como o do casal,
  spec 012, R9), e a confirmação vale também para quem confirma pela página Planejamento (FR-004a).
  Com os mesmos nomes, a regra das etapas (`couple-planning-step.ts`) vira genérica sem mudar nada.
- **Alternatives considered**:
  - Coluna `confirmed_at` em `allocations`: a linha só existe depois de mexer no slider, e misturaria
    a divisão com o estado do fluxo.
  - Continuar com "ao menos um ganho": quebra o aviso do US3 (a renda é compartilhada com o casal,
    então o mês já ficaria planejado ao salvar a Receita do casal).

## R2. O que passa a significar "mês planejado" no individual

- **Decision**: `hasPlanning` (em `getPlanningData` e `getMonthLimits`) e `getPlanningMonths` passam a
  ler `personal_plannings.confirmed_at`. Os limites (receita × porcentagem) continuam calculados com
  os ganhos do mês, confirmado ou não. A migração preenche a tabela com um mês confirmado para cada
  `(user_id, month)` distinto de `incomes` (FR-004).
- **Rationale**: o estado da Home (`open`, `unplanned`, `closed`, `closedUnplanned`), o aviso da página
  Planejamento e o select de meses passam a obedecer à mesma regra. Com o backfill, nenhum mês muda
  de estado no dia da migração. O Controle continua registrando e calculando limites sem
  planejamento, como na spec 010 (FR-008).
- **Alternatives considered**: calcular "confirmado OU tem ganho". Isso mantém o problema do R1.

## R3. Rotas do fluxo individual e da página do casal

- **Decision**:
  - Fluxo individual: `/[lang]/personal-planning` (entrada) e as etapas `/personal-planning/income`,
    `/personal-planning/expenses` e `/personal-planning/review`, espelhando `/couple-planning`.
  - Página livre do casal: `/[lang]/planning/couple`, uma rota aninhada em `/planning`. Não há
    `layout.tsx` em `/planning`, então nada é compartilhado com a página individual.
  - Os caminhos ficam em `lib/app-routes.ts` (`PERSONAL_PLANNING_PATH`,
    `PERSONAL_PLANNING_STEP_PATHS`, `COUPLE_PLAN_PAGE_PATH`, mais as rotas para `revalidatePath`).
- **Rationale**: as duas páginas livres ficam sob "Planejamento", e os dois fluxos têm a mesma forma.
- **Alternatives considered**: `/couple-planning/edit`. Ficaria sob o layout do fluxo e herdaria as
  regras dele, o que inverte o que a spec pede.

## R4. Onde fica a proteção "fluxo fechado depois de confirmado"

- **Decision**: uma função de servidor por fluxo, chamada no começo de **cada página** (entrada e as
  três etapas), e não no layout. Ela recebe o estado do mês e redireciona:
  - Individual (`guardPersonalFlow`): com casal → `/couple-planning`; confirmado → `/planning`.
  - Casal (`guardCoupleFlow`): sem casal → aba Casal da Home (como hoje); confirmado →
    `/planning/couple`.
  - A regra pura fica em `lib/planning-flow.ts`: `resolveFlowRedirect(state)` devolve
    `"free-page" | "other-flow" | "home" | null`. Assim ela pode ter testes unitários.
- **Rationale**: a doc do Next (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md`)
  diz que layouts não re-renderizam na navegação. Uma proteção no layout falharia ao navegar entre
  etapas do lado do cliente. As páginas já leem o estado do mês, então a checagem não custa uma
  consulta a mais.
- As Server Actions de salvar etapa também recusam um mês já confirmado, com o código novo
  `ALREADY_CONFIRMED`. O cliente trata esse código levando à página livre (borda "o outro confirmou
  enquanto eu editava"). `confirmCouplePlanning` continua idempotente.
- **Alternatives considered**: `middleware`/`proxy`. Exigiria consultar o banco a cada requisição só
  para essas rotas.

## R5. Valor do item "Gastos do Casal"

- **Decision**: uma função pura nova, `getCoupleShare` em `lib/couple-share.ts`. Para cada balde
  (gastos essenciais, gastos livres e metas do casal), ela chama `getCoupleLimits` (spec 014), que já
  usa a divisão da spec 012 e o 50/50 com renda zero, e devolve a parte de `first` e de `second`. A
  consulta `getCoupleShareOfMonth(userId, month)` (em `couple-planning/queries.ts`) devolve a parte
  do usuário logado, ou `null` sem casal ou sem `expenses_saved_at` no mês (clarificação: aparece
  assim que a etapa é salva).
- **Rationale**: cada balde arredonda sozinho, então as partes das duas pessoas somam exatamente o
  total do casal em cada parte e momento (SC-004). Reaproveitar `getCoupleLimits` mantém uma única
  regra de arredondamento e de renda zero no projeto.
- **Alternatives considered**: dividir o total do Momento Presente e depois repartir entre as
  partes. Os centavos poderiam não fechar por parte.

## R6. Como o item bloqueado entra no Planejamento individual

- **Decision**: `getPlanningData` ganha o campo `coupleShare: { essentialsCents, freeCents, goalsCents }
  | null`. `expensesTotalCents`, `expensesTotalCentsByPart` e `goalsTotalCents` passam a somar esses
  valores, então o `useOverBudget`, os resumos das abas e os alertas já os consideram sem mudar o
  cálculo. A lista mostra uma linha própria, `CoupleShareRow`, em cada parte com valor maior que
  zero e no Momento Futuro: nome "Gastos do Casal", ícone de cadeado e o texto "Vem do planejamento
  do casal", sem menu de editar ou apagar. A linha não é um `ExpenseItem` (não tem `id`) e nunca vai
  para o banco.
- **Rationale**: o valor é sempre recalculado na leitura (FR-021), e as Server Actions de gasto
  individual nem conseguem receber o item.
- **Alternatives considered**: gravar uma linha em `expenses` com uma flag. Exigiria sincronizar a
  cada mudança de renda ou do casal, e o valor poderia ficar velho.

## R7. Gastos do casal no Controle individual e na aba Individual

- **Decision**: `getActualExpensesOfMonth(userId, month)` passa a juntar `actual_expenses` e
  `couple_actual_expenses` com `user_id = userId` no mesmo intervalo de datas, ordenados por
  `spentOn desc, createdAt desc`. `ActualExpenseItem` ganha o campo `source: "personal" | "couple"`.
  Como a Home individual, a troca de mês da Home e o Controle já usam essa função, todas as métricas
  (barras, disponível, usado, gráfico) incluem os gastos do casal pelo valor integral (FR-025).
- Na lista (`actual-expense-list.tsx`), um item `source = "couple"` mostra o ícone `Heart` preenchido
  com o token da marca e o rótulo "Gasto do casal", sem os botões de editar e apagar.
- `updateActualExpense`/`deleteActualExpense` só procuram em `actual_expenses` do usuário, então um id
  de gasto do casal já dá `NOT_FOUND`. Um teste de integração garante isso.
- `createCoupleActualExpense` (couple-home) passa a revalidar também `CONTROL_ROUTE`.
- **Rationale**: um único ponto de leitura mantém Home e Controle iguais (clarificação "nos dois").
- **Alternatives considered**: somar os gastos do casal só no cálculo das métricas. A lista e o
  gráfico ficariam divergentes.

## R8. Aba inicial e destino do botão Planejar

- **Decision**:
  - `parseHomeView(value, hasCouple)`: um `?view=` válido vale; sem ele, `couple` quando há casal e
    `individual` quando não há.
  - A função pura `resolveIndividualPlanHref({ hasCouple, coupleConfirmed })` devolve
    `/personal-planning`, `/couple-planning` ou `/planning` (FR-003). A página da Home calcula o
    destino no servidor e o passa ao `HomeShell`, que o repassa ao `UnplannedMonthCard`.
  - Na aba Casal, o **Planejar** continua indo ao fluxo do casal, e "Acessar planejamento" passa a ir
    a `/planning/couple` (FR-015f). Sem confirmação, essa página redireciona ao fluxo.
- **Rationale**: as decisões ficam no servidor e em funções testáveis; o cliente só recebe `href`.

## R9. Aviso de planejamento individual pendente na aba Casal

- **Decision**: `CoupleHomeMonthData` ganha `personalPlanningPending: boolean`, verdadeiro só no mês
  atual, com o casal confirmado e `personal_plannings.confirmed_at` nulo para o usuário logado. Um
  componente novo, `PersonalPlanningNotice`, mostra o texto e o botão que leva a `/planning`. A troca
  de mês da Home (`home/actions.ts`) já devolve esse campo, porque usa a mesma consulta.
- **Rationale**: cada membro vê só o próprio aviso, porque o campo é calculado para quem está logado
  (FR-017).

## R10. Confirmar pela página Planejamento

- **Decision**: a Server Action `confirmPersonalPlanning({ month })` vale para o fluxo e para a página.
  Ela exige o mês atual e renda do mês maior que zero (lida do banco), e grava `confirmed_at` (e os
  dois carimbos de etapa, se estiverem nulos) com um upsert. Na página Planejamento, o botão
  `ConfirmPersonalPlanningButton` (cliente) fica ao lado do aviso `PlanMonthNotice` e só aparece
  com `hasPlanning = false`. Ao confirmar, a action revalida Planejamento e Home, e o aviso some.
- **Rationale**: um único ponto grava a confirmação. Confirmar de novo não muda nada (idempotente).

## R11. Componentes do fluxo individual

- **Decision**: uma pasta nova, `src/features/personal-planning/`, com `queries.ts`, `actions.ts`,
  `schemas.ts` e os componentes `PersonalIncomeStep`, `PersonalReviewStep` e
  `PersonalAllocationFields`.
  - Os componentes genéricos do fluxo do casal são reaproveitados sem duplicar: `PlanningTitle`,
    `StepFooter`, `MomentCard`, `PlannedGroup`, `PlannedItemList`/`PlannedItemForm`,
    `CopyPreviousButton` e `UnsavedChangesDialog`.
  - O `PlanningStepper` e o `ExpensesStep` passam a receber por props os caminhos das etapas e a
    action de salvar, em vez de importá-los.
  - Os sliders (`AllocationSlider`, `PresentSplitSlider`) leem o `AllocationProvider`. O provider
    ganha `autoSave` (padrão `true`) e `onChange`. Na página Planejamento nada muda; no fluxo, o
    provider usa `autoSave={false}`, e o `onChange` grava os valores no React Hook Form da etapa,
    que vão no **Salvar** (FR-006, FR-008).
- **Rationale**: o fluxo individual é "igual ao do casal" (spec), então compartilhar os componentes
  evita que os dois fluxos divirjam.
- Antes de mexer nos sliders, confirmar no código atual que eles não dependem de estado global além
  do provider.

## R12. Revisão individual

- **Decision**: a função pura `getPersonalReview` em `lib/personal-review.ts` recebe a receita, as
  porcentagens e os totais por grupo. Ela devolve, para o Momento Presente, cada parte e o Momento
  Futuro: o reservado (`calculatePlannedCents`/`getPartCents` da spec 006), o planejado, o restante
  (que pode ser negativo) e o excedente. A consulta `getPersonalReviewData` lê os dados do mês e
  chama a função.
- **Rationale**: os números da Revisão são os mesmos do Planejamento, porque usam as mesmas funções.
  Sem casal (FR-005), a Revisão nunca tem o item "Gastos do Casal".

## R13. Página livre do casal: salvar por item

- **Decision**: Server Actions novas por item em `couple-planning/actions.ts`: `createCouplePlannedItem`,
  `updateCouplePlannedItem` e `deleteCouplePlannedItem`, para gasto essencial, livre ou meta. Elas
  exigem casal formado e planejamento do mês confirmado. Um item novo entra com
  `position = max + 1` no grupo, e a edição muda só nome e valor (como no fluxo). Depois de gravar,
  revalidam `/planning/couple`, `/planning` (a parte do casal muda) e a Home. Vale o último que
  salvar (spec 012).
- Os componentes da página reaproveitam `MomentCard`, `PlannedItemForm` e `PlannedItemList` num modo
  "salva na hora", que chama a action a cada ação. As abas usam o mesmo `SummaryTabCard` da página
  Planejamento, só com Momento Presente e Momento Futuro.
- `saveCouplePlannedExpenses` passa a revalidar também `PLANNING_ROUTE`, porque o item "Gastos do
  Casal" muda.
- **Rationale**: a página livre funciona como a página Planejamento, salvando cada mudança (decisão
  registrada na clarificação).

## R14. Fora do escopo

- **Casal desfeito**: não existe ação para desfazer um casal no app. A borda da spec fica registrada,
  mas nada é implementado. Observação para o futuro: `couple_actual_expenses` tem
  `ON DELETE CASCADE` a partir de `couples`, então apagar um casal hoje apagaria esses gastos, e a
  borda "continuam no Controle" exigiria mudar isso.
- **Editar ou apagar gastos do casal**: continua fora do escopo (spec 014, FR-021).
