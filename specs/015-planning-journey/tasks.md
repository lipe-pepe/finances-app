---

description: "Task list for feature 015-planning-journey"
---

# Tasks: Jornada de planejamento

**Input**: Design documents from `/specs/015-planning-journey/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md,
contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II).
- Cada comportamento novo precisa de teste unitário.
- A spec precisa de um teste rastreável a ela (T065).
- Cada Server Action nova ou alterada precisa de teste de integração, incluindo o caso sem sessão.
- Escreva os testes antes e veja-os falhar.
- Os testes de integração só rodam com o Supabase local (Docker). Sem ele, registre isso no commit e
  no relatório.

**Organization**: tarefas agrupadas por história de usuário (US1–US6 da spec).
- A Phase 2 entrega a confirmação individual (FR-004/FR-004a). Ela vem antes de tudo porque muda o
  que "mês planejado" significa em todo o app.
- A US6 (fluxos fechados e página do casal) vem logo depois da US2, porque fecha o fluxo que a US2
  cria. As outras histórias P2 vêm na ordem da spec.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US6)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar
  `015-planning-journey`. Hoje a branch é `014-couple-home`: criar a nova a partir dela (T001).
- **Next.js**: antes de escrever Server Actions, Server Components, `redirect` ou `revalidatePath`, ler
  os guias correspondentes em `node_modules/next/dist/docs/` (AGENTS.md), porque esta versão tem
  mudanças. Layouts não re-renderizam na navegação, então toda proteção de rota vai no `page.tsx`
  (research R4).
- **Idioma e cliente**: identificadores em inglês, comentários em português. Todo texto vem dos
  dicionários (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com a mesma chave nos dois). Todo
  `"use client"` novo leva um comentário justificando (Princípio III).
- **Visual**: só tokens do tema, sem `#hex`, `bg-[...]` ou paleta bruta. Alvos ≥ 44 px, layout em
  360 px, temas claro e escuro, contraste AA. Ícone de cadeado ou coração sempre com texto.
- **Acesso a dados**: tudo parte do `userId` autenticado. Os dados do casal partem de
  `getCoupleContext(userId)`. O cliente nunca envia `userId` nem `coupleId` (exceto a lista de
  pessoas já existente em `saveCoupleIncomes`, que o servidor confere). Sem `service_role`.
- **Valores e ordem**: valores em centavos inteiros. Ordem do cálculo do casal: convidou (`first`) e
  aceitou (`second`). Ordem na tela: o usuário logado primeiro.
- **Mês**: "mês planejado no individual" é `personal_plannings.confirmed_at` não nulo, e "casal
  confirmado" é `couple_plannings.confirmed_at` não nulo, sempre no mês atual
  (`getCurrentPlanningMonth`).
- **Commits**: formato `tipo(escopo): descrição [T###]`, com os escopos `planning`,
  `personal-planning`, `couple-planning`, `couple-home`, `home`, `control`, `allocation`, `db`,
  `tests` e `docs`. Antes de cada commit, os testes afetados, `npx tsc --noEmit` e `npm run lint`
  precisam passar.

---

## Phase 1: Setup

**Purpose**: branch certa, linha de base e leitura dos guias

- [X] T001 Criar a branch `015-planning-journey` a partir da atual (`git switch -c 015-planning-journey`) e conferir com `git branch --show-current`. Rodar `npx vitest run tests/unit/components/home-shell.test.tsx tests/unit/components/expenses-step.test.tsx tests/unit/components/actual-expense-list.test.tsx tests/integration/couple-planning.actions.test.ts tests/integration/control.queries.test.ts` para registrar a linha de base. Ler em `node_modules/next/dist/docs/01-app/` os guias de Server Actions, `redirect`, `revalidatePath` e `03-api-reference/03-file-conventions/layout.md`

---

## Phase 2: Foundational (bloqueia todas as histórias)

**Purpose**: tabela `personal_plannings`, "mês planejado" = confirmado, confirmação pela página
Planejamento, regras puras compartilhadas, rotas e textos

**⚠️ CRITICAL**: nenhuma história começa antes desta fase

- [X] T002 Em `prisma/schema.prisma`, adicionar o `model PersonalPlanning` exatamente como em data-model.md: `userId` (`user_id`, uuid) e `month` (`@db.Date`, "sempre o dia 1 do mês") como `@@id([userId, month])`, `incomeSavedAt`/`expensesSavedAt`/`confirmedAt` timestamptz nulos, `createdAt` (`now()`), `updatedAt` (`@updatedAt`) e `@@map("personal_plannings")`. Comentário em português: "Planejamento individual de um mês (feature 015): carimbos do fluxo e a confirmação. confirmedAt é o que faz o mês contar como planejado no individual; nunca volta a nulo." Atualizar o comentário de `CoupleExpense` ("Não aparece no Planejamento individual nem no Controle"), que deixa de valer: agora a parte do casal aparece como "Gastos do Casal" (feature 015)
- [X] T003 Criar `prisma/migrations/20261122000000_personal_plannings/migration.sql` (gerar com `npx prisma migrate dev --create-only --name personal_plannings` e renomear a pasta, se preciso) e completar o SQL manual, comentado em português: (1) a tabela gerada; (2) a FK `"user_id"` → `auth.users(id) ON DELETE CASCADE`, como nas outras tabelas; (3) `ENABLE ROW LEVEL SECURITY` e a política `personal_plannings_select_own` (`FOR SELECT TO authenticated USING ("user_id" = auth.uid())`), sem políticas de escrita; (4) backfill (FR-004): `INSERT INTO "personal_plannings" ("user_id","month","income_saved_at","expenses_saved_at","confirmed_at","updated_at") SELECT DISTINCT "user_id","month",now(),now(),now(),now() FROM "incomes"`. Aplicar com `npx prisma migrate dev`
- [X] T004 [P] Escrever `tests/integration/personal-plannings.migration.test.ts` no padrão de `tests/integration/monthly-planning.migration.test.ts`. Com ganhos semeados em dois meses de um usuário e nenhum de outro, conferir depois do backfill: (a) uma linha confirmada por `(user_id, month)` com ganho; (b) nenhuma linha para quem não tem ganho; (c) nenhum mês muda de estado (SC do backfill). Se semear antes da migração não for viável, testar o SQL do passo 4 num schema temporário
- [X] T005 [P] Escrever `tests/integration/personal-plannings.rls.test.ts` no padrão de `tests/integration/couple-planning.rls.test.ts`: com a sessão de um usuário, `select` devolve só as linhas dele (nem as do parceiro); `insert`, `update` e `delete` pelo cliente autenticado são recusados
- [X] T006 [P] Escrever `tests/unit/lib/planning-step.test.ts` copiando os casos de `tests/unit/lib/couple-planning-step.test.ts` para `resolvePlanningStep`, `canOpenStep` e `stepStatus` com o tipo genérico `PlanningStepState`
- [X] T007 Criar `src/lib/planning-step.ts` com o conteúdo de `src/lib/couple-planning-step.ts`, renomeado para nomes genéricos (`PlanningStep`, `PlanningStepState`, `resolvePlanningStep`, `canOpenStep`, `stepStatus`), e reduzir `src/lib/couple-planning-step.ts` a reexportações com os nomes antigos (`CouplePlanningStep`, `CouplePlanningStepState`, `resolveCouplePlanningStep`), para não quebrar quem importa. Faz o T006 passar
- [X] T008 [P] Escrever `tests/unit/lib/planning-flow.test.ts` para `resolveFlowRedirect` (research R4, tabela de contracts/ui.md). Fluxo individual: `{ flow: "personal", hasCouple: true }` → `"other-flow"`; `{ flow: "personal", hasCouple: false, confirmed: true }` → `"free-page"`; `{ flow: "personal", hasCouple: false, confirmed: false }` → `null`. Fluxo do casal: `{ flow: "couple", hasCouple: false }` → `"home"`; `{ flow: "couple", hasCouple: true, confirmed: true }` → `"free-page"`; não confirmado → `null`. Página do casal: `{ flow: "couple-page", hasCouple: false }` → `"home"`; `{ flow: "couple-page", hasCouple: true, confirmed: false }` → `"other-flow"`; confirmado → `null`
- [X] T009 Criar `src/lib/planning-flow.ts` com `resolveFlowRedirect(input)` (função pura; tipo de retorno `"free-page" | "other-flow" | "home" | null`, com comentário dizendo o destino de cada caso por fluxo). Faz o T008 passar
- [X] T010 [P] Em `src/lib/app-routes.ts`, adicionar com comentários em português: `PERSONAL_PLANNING_PATH = "/personal-planning"`; `PERSONAL_PLANNING_STEP_PATHS = { income: "/personal-planning/income", expenses: "/personal-planning/expenses", review: "/personal-planning/review" }`; `PERSONAL_PLANNING_ROUTE = "/[lang]/personal-planning"`; `COUPLE_PLAN_PAGE_PATH = "/planning/couple"`; `COUPLE_PLAN_PAGE_ROUTE = "/[lang]/planning/couple"`; `HOME_INDIVIDUAL_SEARCH = "?view=individual"`
- [X] T011 [P] Adicionar aos dois dicionários (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`) todas as chaves de contracts/ui.md, seção "Textos": `personalPlanning.*` (subtítulos das três etapas, títulos dos cards da Revisão, rótulos de reservado, planejado e restante, alerta de excesso e `personalPlanning.errors.incomeRequired`); `couplePlanPage.*` (título "Planejamento do casal de {month}", abas); `planning.coupleShare.name` ("Gastos do Casal" / "Couple expenses"); `planning.coupleShare.locked` ("Vem do planejamento do casal" / "Comes from the couple plan"); `planning.confirmIndividual` ("Confirmar planejamento individual" / "Confirm individual plan"); `planning.confirmIndividualPending`; `home.personalPlanningPending` ("Falta o seu planejamento individual de {month}" / "Your individual plan for {month} is missing"); `home.personalPlanningPendingAction` ("Fazer planejamento individual" / "Make individual plan"); `control.coupleExpenseLabel` ("Gasto do casal" / "Couple expense"); `errors.ALREADY_CONFIRMED`; `errors.HAS_COUPLE`; `errors.INCOME_REQUIRED`. Seguir o padrão de nomes já usado nos dicionários e conferir a paridade em `tests/unit/i18n`
- [X] T012 Adicionar os códigos `ALREADY_CONFIRMED`, `HAS_COUPLE` e `INCOME_REQUIRED` ao tipo de erro de `src/lib/action-result.ts`, e o tratamento de cada um em `src/lib/handle-action-result.ts` (mensagem do dicionário), com teste em `tests/unit/lib/handle-action-result.test.ts`
- [X] T013 Escrever os casos novos em `tests/integration/planning.queries.test.ts` e `tests/integration/home.queries.test.ts`, que devem falhar antes do T014: (a) mês com ganho e sem `personal_plannings` confirmado → `getPlanningData().hasPlanning` e `getMonthLimits().hasPlanning` são `false`, mas `revenueCents` e os limites continuam calculados pela renda; (b) mês confirmado → `true`; (c) `getPlanningMonths` lista só os meses confirmados; (d) `getHomeMonthData` dá `unplanned` (mês atual) e `closedUnplanned` (mês anterior) para meses com ganho sem confirmação
- [X] T014 Em `src/features/planning/queries.ts`, nas três funções `getPlanningData`, `getMonthLimits` e `getPlanningMonths`, trocar a regra "tem ganho" por `prisma.personalPlanning` com `confirmedAt: { not: null }`, filtrando por `userId` e pelo mês (em `getPlanningMonths`, `distinct`/`orderBy month desc`). Atualizar os comentários ("O mês tem ao menos um ganho" → "O mês tem o planejamento individual confirmado (feature 015, FR-004)"). Faz o T013 passar. Conferir que `src/features/home/queries.ts` não precisa de outra mudança
- [X] T015 [P] Criar `src/features/personal-planning/schemas.ts` (research R11, data-model.md "Validação"). Reaproveitar `plannedItemSchema`, `coupleExpenseItemSchema`, `coupleGoalItemSchema` e `MAX_ITEMS_PER_LIST` de `src/features/couple-planning/schemas.ts` e o padrão de mês de lá (exportar o `monthSchema`, se preciso). Schemas: (a) `personalIncomeStepSchema` = `{ month, incomes: plannedItemSchema[] (máx. 100), presentPercentage, freePercentage }`, com os limites de `src/features/allocation/schemas.ts` e um `superRefine` que exige ao menos um ganho (mensagem `personalPlanning.errors.incomeRequired`); (b) `personalExpensesStepSchema` = `{ month, essentials[], free[] (categoria obrigatória), goals[] (categoria opcional) }`, máx. 100 cada, listas vazias aceitas; (c) `confirmPersonalPlanningSchema` = `{ month }`. Teste em `tests/unit/schemas/personal-planning.schemas.test.ts`
- [X] T016 Escrever `tests/integration/personal-planning.actions.test.ts`, primeiro só para `confirmPersonalPlanning` (contracts/server-actions.md): sem sessão → `UNAUTHENTICATED`; mês diferente do atual → `MONTH_CHANGED`; renda zero → `INCOME_REQUIRED`; com renda → grava `confirmed_at` e preenche os carimbos nulos; com casal formado também confirma; confirmar de novo não muda `confirmed_at` (idempotente)
- [X] T017 Criar `src/features/personal-planning/actions.ts` (`"use server"`) com `confirmPersonalPlanning(input)` usando `authenticatedAction`. A action: valida com `confirmPersonalPlanningSchema`; confere o mês atual; soma as `incomes` do usuário no mês (> 0, senão `INCOME_REQUIRED`); faz upsert de `personalPlanning` com `confirmedAt` só se nulo (`updateMany where confirmedAt: null` depois do upsert, como em `confirmCouplePlanning`) e `incomeSavedAt`/`expensesSavedAt` nulos → `new Date()`; revalida `PLANNING_ROUTE`, `HOME_ROUTE` e `PERSONAL_PLANNING_ROUTE` (layout). Faz o T016 passar
- [X] T018 [P] Escrever `tests/unit/components/confirm-personal-planning-button.test.tsx`: o botão "Confirmar planejamento individual" chama a action com o mês, fica em carregamento sem aceitar um segundo toque e mostra a mensagem de `INCOME_REQUIRED`
- [X] T019 Criar `src/features/planning/components/confirm-personal-planning-button.tsx` (Client Component, com `"use client"` justificado: estado de carregamento e clique) e usá-lo em `src/app/[lang]/planning/page.tsx` ao lado do `PlanMonthNotice` quando `!data.hasPlanning`. Atualizar o JSDoc de `src/features/planning/components/plan-month-notice.tsx` ("sem botão" deixa de valer: o botão de confirmar fica ao lado). Faz o T018 passar

**Checkpoint**: banco migrado, "mês planejado" = confirmado em todo o app e confirmação possível pela
página Planejamento. Nenhum usuário fica sem caminho para planejar.

---

## Phase 3: User Story 1 - Home abre no lugar certo e leva ao fluxo certo (Priority: P1) 🎯 MVP

**Goal**: aba inicial pela existência do casal e **Planejar** levando ao destino certo (FR-001 a
FR-003)

**Independent Test**: entrar com um usuário com casal e um sem casal, com e sem planejamento no mês,
e conferir a aba aberta e o destino de **Planejar** (quickstart, cenário 2)

### Tests for User Story 1

- [X] T020 [P] [US1] Em `tests/unit/lib/home-view.test.ts` (criar, se não existir): (a) `parseHomeView("couple", false)` → `"couple"`; (b) `parseHomeView("individual", true)` → `"individual"`; (c) `parseHomeView(undefined, true)` → `"couple"`; (d) `parseHomeView(undefined, false)` → `"individual"`; (e) valor inválido → padrão pela existência do casal. `resolveIndividualPlanHref`: `{ hasCouple: false }` → `PERSONAL_PLANNING_PATH`; `{ hasCouple: true, coupleConfirmed: false }` → `COUPLE_PLANNING_PATH`; `{ hasCouple: true, coupleConfirmed: true }` → `PLANNING_PATH`
- [X] T021 [P] [US1] Em `tests/unit/components/home-shell.test.tsx`: o `UnplannedMonthCard` da aba Individual usa o `individualPlanHref` recebido; o da aba Casal continua com `COUPLE_PLANNING_PATH`; a aba inicial vem de `initialView`

### Implementation for User Story 1

- [X] T022 [US1] Em `src/lib/home-view.ts`: mudar a assinatura para `parseHomeView(value: unknown, hasCouple: boolean)` (um `?view=` válido vale; sem ele, `couple` com casal) e criar `resolveIndividualPlanHref({ hasCouple, coupleConfirmed })` (FR-003), com comentários em português. Atualizar quem chama `parseHomeView` (`grep -rn parseHomeView src`). Faz o T020 passar
- [X] T023 [US1] Em `src/app/[lang]/page.tsx`, usar `parseHomeView(params[VIEW_PARAM], couple !== null)` e calcular `individualPlanHref` com `resolveIndividualPlanHref({ hasCouple: couple !== null, coupleConfirmed: <casal confirmado no mês atual> })`, lendo o status do casal já carregado (`coupleHome`/`getCouplePlanningStatus`). Passar `individualPlanHref` ao `HomeShell`
- [X] T024 [US1] Em `src/features/home/components/home-shell.tsx`, receber `individualPlanHref: string` e repassá-lo ao `UnplannedMonthCard` da aba Individual (`src/features/home/components/home-month-states.tsx` já aceita `href`). Faz o T021 passar

**Checkpoint**: a Home abre na aba certa e **Planejar** leva ao destino certo. Sem a US2, o destino
`/personal-planning` ainda não existe (404).

---

## Phase 4: User Story 2 - Planejar o mês sozinho, em etapas (Priority: P1)

**Goal**: fluxo individual em três etapas com sliders, gastos e Revisão individual (FR-005 a
FR-015)

**Independent Test**: com um usuário sem casal, percorrer as três etapas com os valores do
quickstart (cenário 3), confirmar e conferir a Home Individual e a página Planejamento

### Tests for User Story 2

- [X] T025 [P] [US2] Escrever `tests/unit/lib/personal-review.test.ts` para `getPersonalReview` (data-model.md): (a) receita 500000, `presentPercentage` 70, `freePercentage` 20, essenciais 200000, livres 50000, metas 100000 → Presente reservado 350000 / planejado 250000 / restante 100000; Essenciais 250000 / 200000 / 50000; Livre 100000 / 50000 / 50000; Futuro 150000 / 100000 / 50000; todos os excessos 0; (b) planejado acima do reservado → `remainingCents` negativo e `excessCents` = planejado − reservado; (c) receita zero → reservados 0. Usar `calculatePlannedCents` e `getPartCents` de `src/lib/planning.ts` e `src/lib/present-parts.ts` para os valores esperados
- [X] T026 [P] [US2] Completar `tests/integration/personal-planning.actions.test.ts` com `savePersonalIncome` e `savePersonalPlannedExpenses` (contracts/server-actions.md): sucesso (substitui `incomes`/`allocations`/`expenses`/`goals` do mês do usuário na ordem da tela e carimba a etapa); `UNAUTHENTICATED`; `VALIDATION` (renda zero, item inválido); `MONTH_CHANGED`; `HAS_COUPLE` (usuário com casal); `ALREADY_CONFIRMED` (mês confirmado); gastos sem Receita salva → `NOT_FOUND`; categoria inexistente → erro no campo `categoryId`; dados de outro usuário intocados
- [X] T027 [P] [US2] Escrever `tests/integration/personal-planning.queries.test.ts`: `getPersonalPlanningState` (carimbos como booleanos; tudo falso sem linha); `getPersonalIncomeStep` (ganhos do mês e do mês anterior, mais a divisão do mês ou o padrão); `getPersonalExpensesStep` (essenciais e livres separados por `part`, metas, as listas do mês anterior e as categorias); `getPersonalReviewData` (os números do T025 a partir do banco)
- [X] T028 [P] [US2] Escrever `tests/unit/components/personal-income-step.test.tsx`: um bloco de renda sem proporção nem renda do casal; os dois sliders mudam só a tela; **Salvar** envia `incomes`, `presentPercentage` e `freePercentage` e fica em carregamento; renda zero mostra o erro e não chama a action; `HAS_COUPLE` leva a `/couple-planning` e `ALREADY_CONFIRMED` a `/planning`; alteração não salva dispara o `UnsavedChangesDialog`
- [X] T029 [P] [US2] Escrever `tests/unit/components/personal-review-step.test.tsx`: os cards de renda, divisão e planejado com os valores do T025; alerta por momento ou parte acima do reservado; restante negativo com sinal de menos; sem nome de parceiro nem proporção; **Confirmar planejamento** leva a Home `?view=individual`
- [X] T030 [P] [US2] Em `tests/unit/components/allocation-slider.test.tsx` e `present-split-slider.test.tsx`: com `AllocationProvider autoSave={false}`, mover o slider chama `onChange` com `{ presentPercentage, freePercentage }` e não chama `saveAllocation`/`savePresentSplit`; sem a prop, o comportamento atual se mantém
- [X] T031 [P] [US2] Em `tests/unit/components/expenses-step.test.tsx` e `planning-stepper.test.tsx`: com as props novas (`onSave`, `stepPaths` e textos), o `ExpensesStep` chama a action recebida e o `PlanningStepper` usa os caminhos recebidos; os casos atuais do casal continuam passando

### Implementation for User Story 2

- [X] T032 [US2] Criar `src/lib/personal-review.ts` com `getPersonalReview(input)` e o tipo `PersonalReview` (data-model.md), função pura em centavos. Faz o T025 passar
- [X] T033 [US2] Em `src/features/allocation/components/allocation-provider.tsx`, adicionar as props opcionais `autoSave = true` e `onChange?: (values: { presentPercentage: number; freePercentage: number }) => void`, expostas no contexto. Em `allocation-slider.tsx` e `present-split-slider.tsx`, só chamar as actions de salvar quando `autoSave` for verdadeiro, e sempre avisar `onChange` (sem salvar a cada movimento no fluxo, FR-006/FR-008). Comentários em português. Faz o T030 passar
- [X] T034 [US2] Parametrizar `src/features/couple-planning/components/planning-stepper.tsx` (prop `stepPaths`, padrão `COUPLE_PLANNING_STEP_PATHS`, e o tipo `PlanningStepState` de `src/lib/planning-step.ts`) e `src/features/couple-planning/components/expenses-step.tsx` (props `onSave(input)`, `subtitle` e `nextPath`, com o padrão do casal), sem mudar o comportamento do fluxo do casal. Faz o T031 passar
- [X] T035 [US2] Criar `src/features/personal-planning/queries.ts` (`import "server-only"`): `getPersonalPlanningState(userId, month)` (`PlanningStepState` + `month`/`previousMonth`), `getPersonalIncomeStep(userId, month)`, `getPersonalExpensesStep(userId, month)` e `getPersonalReviewData(userId, month)` (usa `getPersonalReview`). Toda consulta filtra pelo `userId` e pelo mês, e os valores vêm em centavos. Faz o T027 passar
- [X] T036 [US2] Completar `src/features/personal-planning/actions.ts` com `savePersonalIncome` e `savePersonalPlannedExpenses` (contracts/server-actions.md). Regras, na ordem: schema; mês atual; `getCoupleContext(userId)` → `HAS_COUPLE`; mês confirmado → `ALREADY_CONFIRMED`. Gravação em transação: apagar e recriar `incomes` (com `createdAt` crescente na ordem da tela, como `saveCoupleIncomes`); upsert de `allocations` (`essentialPercentage` = `presentPercentage`, `freePercentage`); upsert de `personalPlanning.incomeSavedAt`. Na etapa de gastos, exigir `incomeSavedAt` (senão `NOT_FOUND`) e conferir as categorias; recriar `expenses` com `part` e `goals`; carimbar `expensesSavedAt`. Revalidações conforme o contrato. Faz o T026 passar
- [X] T037 [US2] Criar `src/features/personal-planning/components/personal-allocation-fields.tsx` (Client Component, com `"use client"` justificado): envolve `AllocationSlider` e `PresentSplitSlider` num `AllocationProvider autoSave={false}` e liga o `onChange` aos campos `presentPercentage`/`freePercentage` do formulário da etapa (React Hook Form, `setValue` com `shouldDirty: true`, para o alerta de dados não salvos)
- [X] T038 [US2] Criar `src/features/personal-planning/components/personal-income-step.tsx` (Client Component, com `"use client"` justificado). Reaproveitar `PlannedItemForm`/`PlannedItemList`, `CopyPreviousButton` (ganhos do mês anterior), `StepFooter` e `UnsavedChangesDialog` de `src/features/couple-planning/components/`, mais o `PersonalAllocationFields`. O formulário RHF + `personalIncomeStepSchema` chama `savePersonalIncome` e, com sucesso, vai a `PERSONAL_PLANNING_STEP_PATHS.expenses`; `HAS_COUPLE` → `COUPLE_PLANNING_PATH` e `ALREADY_CONFIRMED` → `PLANNING_PATH`. Faz o T028 passar
- [X] T039 [US2] Criar `src/features/personal-planning/components/personal-review-step.tsx` (cards de renda, divisão e planejado, alertas de excesso com `OverBudgetAlert` ou o padrão da Revisão do casal; **Editar** para as etapas 1 e 2, **Voltar** e **Confirmar planejamento** chamando `confirmPersonalPlanning` e indo à Home `?view=individual`). Client Component só onde houver clique, com justificativa. Faz o T029 passar
- [X] T040 [US2] Criar as rotas do fluxo em `src/app/[lang]/personal-planning/`, espelhando `src/app/[lang]/couple-planning/`: `layout.tsx` (cabeçalho e contêiner, sem proteção); `page.tsx` (entrada → `PERSONAL_PLANNING_STEP_PATHS[resolvePlanningStep(state)]`); `income/page.tsx`, `expenses/page.tsx` (com `ExpensesStep onSave={savePersonalPlannedExpenses}`, os caminhos individuais e o subtítulo individual) e `review/page.tsx`, cada uma com `PlanningTitle`, `PlanningStepper stepPaths={PERSONAL_PLANNING_STEP_PATHS}` e as regras de ordem `canOpenStep`. A proteção "fluxo fechado" entra na US6 (T046)
- [X] T041 [US2] Escrever `tests/unit/components/personal-planning-pages.test.tsx` no padrão de `tests/unit/components/couple-planning-pages.test.tsx`: a entrada redireciona para a etapa certa; Gastos e Revisão sem as etapas anteriores levam à primeira etapa não salva

**Checkpoint**: um usuário sem casal planeja o mês inteiro pelo fluxo; US1 + US2 formam o MVP

---

## Phase 5: User Story 6 - Depois de confirmado, o planejamento é editado na página livre (Priority: P2)

**Goal**: fluxos fechados depois de confirmados e página livre do casal sem Receita (FR-015a a
FR-015f)

**Independent Test**: quickstart, cenários 4 e 7

### Tests for User Story 6

- [X] T042 [P] [US6] Em `tests/unit/components/personal-planning-pages.test.tsx` e `couple-planning-pages.test.tsx`: cada página dos dois fluxos (entrada, income, expenses e review) redireciona conforme `resolveFlowRedirect`. Individual com casal → `/couple-planning`; individual confirmado → `/planning`; casal confirmado → `/planning/couple`; casal sem casal → Home `?view=couple`
- [X] T043 [P] [US6] Em `tests/integration/couple-planning.actions.test.ts`: `saveCoupleIncomes` e `saveCouplePlannedExpenses` com o mês confirmado → `ALREADY_CONFIRMED`, sem mudar nada; `saveCouplePlannedExpenses` continua salvando antes da confirmação
- [X] T044 [P] [US6] Escrever `tests/integration/couple-plan-page.actions.test.ts` para `createCouplePlannedItem`, `updateCouplePlannedItem` e `deleteCouplePlannedItem` (contracts/server-actions.md). Casos: sucesso nos três grupos (`essentials`, `free`, `goals`), com `position = max + 1` no grupo; `UNAUTHENTICATED`; `VALIDATION` (categoria obrigatória em essenciais e livres, opcional em metas); `MONTH_CHANGED`; sem casal → `NOT_FOUND`; casal não confirmado → `NOT_FOUND`; `id` de item de outro casal → `NOT_FOUND`; o parceiro vê a mudança
- [X] T045 [P] [US6] Escrever `tests/unit/components/couple-plan-page.test.tsx`: só as abas Momento Presente e Momento Futuro (sem Receita); grupos com formulário, lista e total; adicionar, editar (nome e valor) e apagar (com `DeleteConfirmDialog`) chamam as actions e mostram carregamento e erro

### Implementation for User Story 6

- [X] T046 [US6] Criar `guardPersonalFlow(userId, month)` em `src/features/personal-planning/queries.ts` e `guardCoupleFlow(userId, month)` e `guardCouplePlanPage(userId, month)` em `src/features/couple-planning/queries.ts`. Cada uma lê o estado, chama `resolveFlowRedirect` e faz `redirect(localizePath(...))` para o destino. Chamar a guarda no começo de cada `page.tsx` de `src/app/[lang]/personal-planning/` e `src/app/[lang]/couple-planning/` (entrada e três etapas), antes das regras de `canOpenStep`. Atualizar os comentários das páginas do casal ("abrir o fluxo confirmado leva à Revisão" deixa de valer). Faz o T042 passar
- [X] T047 [US6] Em `src/features/couple-planning/actions.ts`, recusar `saveCoupleIncomes` e `saveCouplePlannedExpenses` com `ALREADY_CONFIRMED` quando `confirmedAt` não for nulo, e fazer `saveCouplePlannedExpenses` revalidar também `PLANNING_ROUTE` (o item "Gastos do Casal" muda). Remover o comentário "não mexe no Planejamento individual" (FR-016b deixa de valer). Nos componentes `income-step.tsx` e `expenses-step.tsx`, tratar `ALREADY_CONFIRMED` levando a `COUPLE_PLAN_PAGE_PATH`. Faz o T043 passar
- [X] T048 [US6] Em `src/features/couple-planning/schemas.ts`, criar `couplePlannedItemCreateSchema` (`{ month, group: "essentials" | "free" | "goals", name, amountCents, categoryId }`, com categoria obrigatória quando `group` ≠ `goals`), `couplePlannedItemUpdateSchema` (`{ month, group, id, name, amountCents }`) e `couplePlannedItemDeleteSchema` (`{ month, group, id }`). Em `src/features/couple-planning/actions.ts`, criar as três actions (research R13). Elas exigem casal e planejamento do mês confirmado (senão `NOT_FOUND`); o `id` precisa pertencer ao `couplePlanningId` do casal do usuário; um item novo entra com `position = (max do grupo) + 1`. Revalidam `COUPLE_PLAN_PAGE_ROUTE`, `PLANNING_ROUTE` e `HOME_ROUTE`. Faz o T044 passar
- [X] T049 [US6] Criar `getCouplePlanPageData(userId, month)` em `src/features/couple-planning/queries.ts`, com as listas do mês (com `id` de cada item, para editar e apagar), os totais por grupo e as categorias, e os componentes em `src/features/couple-planning/components/couple-plan-page/`. São eles: `CouplePlanTabs` (Client Component com `SummaryTabCard` só para `present` e `future`, sem mudar o endereço além do `?tab=` existente) e `CouplePlanGroup` (Client Component que salva na hora: `PlannedItemForm` para adicionar, `PlannedItemList` com editar e apagar via `DeleteConfirmDialog`, chamando as actions do T048). Reaproveitar `MomentCard` (laranja e azul) e os rótulos e pontos de grupo do fluxo. `"use client"` justificado. Faz o T045 passar
- [X] T050 [US6] Criar `src/app/[lang]/planning/couple/page.tsx`: `requireUserId`, mês atual, `guardCouplePlanPage`, `AppHeader`, título `couplePlanPage.title` e os componentes do T049. Em `src/app/[lang]/page.tsx`, passar `planningHref={COUPLE_PLAN_PAGE_PATH}` aos `coupleShortcuts` (FR-015f) e atualizar o comentário de `src/features/home/components/home-shortcuts.tsx`, se ele citar o fluxo. Em `src/features/incomes/actions.ts`, revalidar também `COUPLE_PLAN_PAGE_ROUTE`

**Checkpoint**: nenhum fluxo confirmado abre, e o casal edita gastos e metas na página nova

---

## Phase 6: User Story 4 - A parte do casal dentro do Planejamento individual (Priority: P2)

**Goal**: "Gastos do Casal" bloqueado em Gastos Essenciais, Livre e Metas, contando nos totais
(FR-018 a FR-022)

**Independent Test**: quickstart, cenário 5 (Ana 4.080 / 312 / 2.100; Bruno 2.720 / 208 / 1.400)

### Tests for User Story 4

- [X] T051 [P] [US4] Escrever `tests/unit/lib/couple-share.test.ts` para `getCoupleShare` (data-model.md "Parte do casal"): (a) rendas 900000/600000, essenciais 680000, livres 52000, metas 350000 → `first` 408000/31200/210000, `second` 272000/20800/140000; (b) centavos que não fecham (ex.: rendas 100/200, baldes 1001, 7 e 5) → em cada balde, `first + second` = balde; (c) rendas zero → 50/50, com a sobra do centavo em `second`; (d) balde zero → 0 para os dois
- [X] T052 [P] [US4] Em `tests/integration/planning.queries.test.ts`: (a) casal com `expenses_saved_at` (não confirmado) → `getPlanningData` de cada membro traz `coupleShare` com a parte dele, e `expensesTotalCents`, `expensesTotalCentsByPart.essentials/free` e `goalsTotalCents` incluem esses valores; (b) sem casal, ou casal sem `expenses_saved_at` → `coupleShare` `null` e totais sem mudança; (c) mudar a renda de um membro muda a parte dos dois na leitura seguinte (FR-021)
- [X] T053 [P] [US4] Escrever `tests/unit/components/couple-share-row.test.tsx` e completar `tests/unit/components/planning-lists.test.tsx`: a linha mostra "Gastos do Casal", o valor, o cadeado e "Vem do planejamento do casal", sem botões de editar e apagar; aparece em Gastos Essenciais e em Livre só com valor > 0 e em Metas na aba Momento Futuro; não aparece com `coupleShare` `null`

### Implementation for User Story 4

- [X] T054 [US4] Criar `src/lib/couple-share.ts` com `getCoupleShare({ first, second, essentialsCents, freeCents, goalsCents })`, que chama `getCoupleLimits` de `src/lib/couple-limits.ts` para cada balde (research R5). Função pura, comentários em português. Faz o T051 passar
- [X] T055 [US4] Criar `getCoupleShareOfMonth(userId, month)` em `src/features/couple-planning/queries.ts`. Ela devolve `{ essentialsCents, freeCents, goalsCents }` do usuário logado, ou `null` sem casal ou sem `expensesSavedAt` no mês. Usa as rendas dos dois membros no mês, as somas por grupo de `readExpensesLists` e a ordem `first`/`second` de `getCoupleContext`. Em `src/features/planning/queries.ts`, `getPlanningData` passa a chamar essa consulta, expõe `coupleShare` em `PlanningData` e soma os valores em `expensesTotalCents`, `expensesTotalCentsByPart` e `goalsTotalCents`. Faz o T052 passar
- [X] T056 [US4] Criar `src/features/planning/components/couple-share-row.tsx` (Server Component: nome, valor com `CurrencyDisplay`/formatação existente, ícone `Lock` em `text-muted-foreground` e o texto `planning.coupleShare.locked`). Em `src/features/expenses/components/expense-list.tsx` (ou no painel da parte, `present-part-panel.tsx`), mostrar a linha em cada parte com valor > 0; em `src/features/goals/components/goal-list.tsx`, mostrar a linha de Metas. Passar `coupleShare` a partir de `src/app/[lang]/planning/page.tsx` → `ExpenseSection`/`GoalSection`. Conferir que o `useOverBudget` e os `SummaryTabCard` já usam os totais com a parte do casal. Faz o T053 passar

**Checkpoint**: o Planejamento de quem tem casal desconta a parte dele nos gastos do casal

---

## Phase 7: User Story 3 - Aviso de planejamento individual pendente (Priority: P2)

**Goal**: aviso na aba Casal para quem tem o casal confirmado e o individual não (FR-016, FR-017)

**Independent Test**: quickstart, cenário 6

### Tests for User Story 3

- [ ] T057 [P] [US3] Em `tests/integration/couple-home.queries.test.ts`: `personalPlanningPending` é `true` só com o mês atual, o casal confirmado e o usuário sem confirmação individual; é `false` em mês anterior, com o casal não confirmado ou com o individual confirmado; o parceiro confirmado vê `false` enquanto o usuário vê `true`. Em `tests/unit/components/couple-home-view.test.tsx` (ou um teste novo, `personal-planning-notice.test.tsx`): o aviso mostra "Falta o seu planejamento individual de <mês>" e o botão leva a `/planning`; sem pendência, nada aparece

### Implementation for User Story 3

- [ ] T058 [US3] Em `src/features/couple-home/queries.ts`, adicionar `personalPlanningPending: boolean` a `CoupleHomeMonthData`: verdadeiro só quando `month` é o mês atual, o casal está confirmado e `personalPlanning.confirmedAt` do `userId` é nulo. Conferir que `src/features/home/actions.ts` (troca de mês) já devolve o campo
- [ ] T059 [US3] Criar `src/features/couple-home/components/personal-planning-notice.tsx` (texto `home.personalPlanningPending` com o mês e o botão `home.personalPlanningPendingAction`, um `Link` para `localizedPath(PLANNING_PATH)`, com ícone e texto; tokens de aviso neutro, não de erro) e mostrá-lo em `src/features/couple-home/components/couple-home-view.tsx` acima dos avisos de limite, quando `personalPlanningPending` for verdadeiro. Faz o T057 passar

**Checkpoint**: quem tem casal é lembrado de fazer a própria parte

---

## Phase 8: User Story 5 - Gastos do casal no Controle individual (Priority: P2)

**Goal**: os gastos do casal do usuário na lista e nas métricas do Controle e da aba Individual, com
coração e sem edição (FR-023 a FR-025)

**Independent Test**: quickstart, cenário 8

### Tests for User Story 5

- [ ] T060 [P] [US5] Em `tests/integration/control.queries.test.ts`: `getActualExpensesOfMonth` traz os gastos individuais e os do casal registrados pelo usuário, com `source` certo, ordenados por `spentOn desc, createdAt desc`; os gastos do casal do parceiro não aparecem; `getHomeMonthData` e `getControlData` incluem os dois. Em `tests/integration/control.actions.test.ts`: `updateActualExpense` e `deleteActualExpense` com o `id` de um gasto do casal → `NOT_FOUND`, e o gasto continua lá. Em `tests/integration/couple-home.actions.test.ts`: registrar um gasto do casal revalida `CONTROL_ROUTE`
- [ ] T061 [P] [US5] Em `tests/unit/components/actual-expense-list.test.tsx`: um item `source: "couple"` mostra o coração e "Gasto do casal" junto da categoria, sem os botões de editar e apagar; um item `personal` continua igual. Em `tests/unit/components/month-overview.test.tsx` (ou `control-dashboard.test.tsx`): as somas da barra, disponível e usado incluem o gasto do casal

### Implementation for User Story 5

- [ ] T062 [US5] Em `src/features/control/queries.ts`, adicionar `source: "personal" | "couple"` a `ActualExpenseItem` e fazer `getActualExpensesOfMonth` ler também `prisma.coupleActualExpense` com `where: { userId, spentOn: { gte, lte } }` (inclusive `category`), juntar as duas listas e ordenar por `spentOn desc, createdAt desc` (research R7). Atualizar o comentário da função (Controle e Home incluem os gastos do casal de quem registrou, feature 015). Conferir em `src/features/couple-home/queries.ts` se o tipo é reaproveitado ali e ajustar. Faz a parte de consultas do T060 passar
- [ ] T063 [US5] Em `src/features/couple-home/actions.ts`, fazer a action de registrar gasto do casal revalidar também `CONTROL_ROUTE`. Faz o restante do T060 passar
- [ ] T064 [US5] Em `src/features/control/components/actual-expense-list.tsx`, para `source === "couple"`: mostrar o ícone `Heart` (lucide, preenchido, `text-brand`, `aria-hidden`) e o rótulo `control.coupleExpenseLabel` ao lado da categoria, e não renderizar editar e apagar nem abrir o `ActualExpenseSheet` ao tocar. Conferir em `src/features/control/components/actual-expense-sheet-context.ts` que um gasto do casal não pode ser editado por outro caminho. Faz o T061 passar

**Checkpoint**: o Controle e a aba Individual mostram tudo o que o usuário gastou

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T065 Escrever `tests/unit/specs/015-planning-journey.spec.test.ts` no padrão de `tests/unit/specs/014-couple-home.spec.test.ts`, rastreando à spec: FR-001 e FR-003 (`parseHomeView` e `resolveIndividualPlanHref`), FR-004 (regra de confirmação via `resolvePlanningStep`/estado), FR-012 e FR-013 (`getPersonalReview`), FR-015a e FR-015b (`resolveFlowRedirect`) e FR-018 (`getCoupleShare` com o exemplo do US4)
- [ ] T066 [P] Registrar nas specs anteriores, numa linha por item, o que a 015 mudou: `specs/010-monthly-planning/spec.md` FR-006 ("ao menos um ganho" → confirmação, spec 015 FR-004); `specs/012-couple-new-planning/spec.md` borda "Planejamento já confirmado" e FR-016b (spec 015 FR-015b e FR-018); `specs/014-couple-home/spec.md` FR-020 e FR-022 (spec 015 FR-015f e FR-025)
- [ ] T067 [P] Conferir a paridade de chaves dos dicionários e rodar `npx vitest run tests/unit/i18n`; procurar textos escritos à mão nos componentes novos (`grep -rn '"[A-Z][a-z]' src/features/personal-planning src/features/couple-planning/components/couple-plan-page`)
- [ ] T068 Rodar `npm run test`, `npx tsc --noEmit` e `npm run lint`, e corrigir o que falhar
- [ ] T069 Validar manualmente os cenários 1 a 9 de `specs/015-planning-journey/quickstart.md` (incluindo 360 px, temas claro e escuro e en-US) e registrar o resultado no relatório final, dizendo o que não pôde ser conferido

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências.
- **Foundational (Phase 2)**: depende do Setup e bloqueia todas as histórias. T003 depende de T002;
  T007 de T006; T009 de T008; T014 de T013; T017 de T015 e T016; T019 de T017 e T018.
- **US1 (Phase 3)**: depende da Phase 2.
- **US2 (Phase 4)**: depende da Phase 2. O destino de **Planejar** da US1 só funciona com ela.
- **US6 (Phase 5)**: depende da US2 (as guardas entram nas páginas criadas no T040). A página do casal
  depende só da Phase 2.
- **US4 (Phase 6)**: depende da Phase 2; é independente das outras histórias.
- **US3 (Phase 7)**: depende da Phase 2; é independente.
- **US5 (Phase 8)**: depende da Phase 2; é independente.
- **Polish (Phase 9)**: depende de todas as histórias desejadas.

### Within Each User Story

- Testes primeiro (vermelho), depois funções puras, consultas, actions, componentes e páginas.
- Cada tarefa de implementação diz qual teste ela faz passar.

### Parallel Opportunities

- Phase 2: T004, T005, T006, T008, T010, T011 e T015 em paralelo.
- Depois da Phase 2: US4, US3 e US5 podem andar em paralelo entre si e com US1/US2, porque mexem em
  arquivos diferentes. Atenção: T055 (US4) e T014 (Phase 2) editam `src/features/planning/queries.ts`,
  e T062 (US5) e T058 (US3) tocam domínios diferentes.
- Dentro de cada história, todos os testes marcados com [P].

## Parallel Example: User Story 2

```text
# Testes da US2 juntos:
T025 tests/unit/lib/personal-review.test.ts
T026 tests/integration/personal-planning.actions.test.ts
T027 tests/integration/personal-planning.queries.test.ts
T028 tests/unit/components/personal-income-step.test.tsx
T029 tests/unit/components/personal-review-step.test.tsx
T030 tests/unit/components/allocation-slider.test.tsx + present-split-slider.test.tsx
T031 tests/unit/components/expenses-step.test.tsx + planning-stepper.test.tsx
```

## Implementation Strategy

### MVP First

1. Phase 1 e Phase 2 (confirmação individual já funciona pela página Planejamento).
2. US1 + US2: a Home leva ao fluxo certo e quem não tem casal planeja pelo fluxo.
3. **Parar e validar** com os cenários 1 a 3 do quickstart.

### Incremental Delivery

1. US6: fluxos fechados e página do casal.
2. US4: parte do casal no Planejamento.
3. US3: aviso na aba Casal.
4. US5: gastos do casal no Controle.
5. Polish.

Cada história é um incremento que não quebra as anteriores.
