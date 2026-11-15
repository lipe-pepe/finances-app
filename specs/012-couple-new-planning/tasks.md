---

description: "Task list for feature 012-couple-new-planning"
---

# Tasks: Novo planejamento do casal

**Input**: Design documents from `/specs/012-couple-new-planning/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md,
contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II): unitário para cada comportamento novo, um
teste rastreável à spec (T050) e integração para cada Server Action (com o caso sem sessão), as
consultas e o RLS. Escrever os testes antes e vê-los falhar. Integração só roda com Supabase local
(Docker); sem ele, registrar no commit e no relatório.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5; a US6 da primeira versão da spec saiu
  do escopo na clarificação)
- Include exact file paths in descriptions

## Convenções obrigatórias para todas as tarefas

- Antes do primeiro commit, `git branch --show-current` MUST mostrar `012-couple-new-planning`.
- Identificadores em inglês, comentários em português; todo texto pelos dicionários
  (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, mesma chave nos dois); todo `"use client"` novo
  com comentário de justificativa (Princípio III).
- Valores sempre em centavos inteiros no código (`src/lib/money.ts`); o banco guarda `DECIMAL(12,2)`.
- Toda consulta e action parte do `userId` autenticado, resolve o casal dele e só lê/grava os dois
  membros desse casal; sem `service_role`.
- Só tokens do tema (nada de `#hex`, `bg-[...]` ou paleta bruta); pessoas em cinza (R11); alvos ≥
  44 px; 360 px; claro/escuro; contraste AA.
- Commits `tipo(escopo): descrição [T###]` (escopos `couple-planning`, `couple`, `db`, `tests`), com
  testes afetados, `npx tsc --noEmit` e `npm run lint` passando.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: rotas, código de erro, textos e o guard de não salvos no lugar compartilhado

- [X] T001 [P] Em `src/lib/app-routes.ts`, acrescentar `COUPLE_PLANNING_PATH = "/couple-planning"`, `COUPLE_PLANNING_STEP_PATHS = { income: "/couple-planning/income", expenses: "/couple-planning/expenses", review: "/couple-planning/review" }` e `COUPLE_PLANNING_ROUTE = "/[lang]/couple-planning"` (para `revalidatePath(..., "layout")`), com comentários em português
- [X] T002 [P] Em `src/lib/action-result.ts`, acrescentar `| { code: "MONTH_CHANGED" }` ao `ActionError`; em `src/lib/handle-action-result.ts`, mapear `MONTH_CHANGED` para a chave `couplePlanning.errors.monthChanged` (seguir o padrão dos outros códigos) e cobrir em `tests/unit/lib/handle-action-result.test.ts` (criar o arquivo se não existir)
- [X] T003 [P] Acrescentar `couplePlanning.*` aos dois dicionários (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`), com os textos de `docs/design/new-planning/README.md` e tradução: `title` ("Planejamento de {month}"), `steps.{label,income,expenses,review}` ("Etapas do planejamento", "Receita", "Gastos planejados", "Revisão"), `footer.{editLater,editAfterConfirm}`, `actions.{save,saving,back,confirm,confirming,add,copyPrevious}` ("Copiar dados anteriores"), `income.{subtitle,highlight,itemName,total,coupleTotal,proportionNote,legend,empty}` ("Registre a renda que cada um recebeu em {month}", "É a renda do mês que passou: o dinheiro que entrou em {previous} é o que paga os gastos de {month}.", "Nome do ganho", "Receita total", "Renda total do casal", "A proporção define quanto cada um contribui para os gastos do casal.", "{name} {percent}% · {amount}", "Nenhuma fonte de renda registrada."), `expenses.{subtitle,presentTitle,presentDescription,futureTitle,futureDescription,essentials,free,goals,itemName,goalName,categoryOptional,essentialsTotal,freeTotal,goalsTotal,essentialsEmpty,freeEmpty,goalsEmpty}`, `review.{subtitle,incomeCard,plannedCard,essentials,free,goals,plannedTotal,splitTitle,splitNote,shareOf,remainingOf,incomePercent,overTitle,overDescription}` ("Planejado acima da renda", "O total planejado passa a renda do casal em {amount}."), `copy.empty` ("Não há dados de {month} para copiar."), `unsaved.{title,description,leave,stay}`, `errors.{incomeRequired,monthChanged,saveFailed}`; e `couple.planning.{prompt,plan,access}` ("Faça o planejamento de {month}", "Planejar", "Acessar planejamento"). O teste de paridade dos dicionários existente MUST continuar verde
- [X] T004 Mover `src/features/profile/hooks/use-unsaved-changes-guard.ts` para `src/hooks/use-unsaved-changes-guard.ts` (`git mv`), atualizar o import em `src/features/profile/components/profile-editor.tsx` e mover o teste para continuar em `tests/unit/hooks/use-unsaved-changes-guard.test.ts` com o novo caminho de import; `npm run test:unit` verde (research R6)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: banco, regras puras, schemas e consultas base do casal

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T005 Em `prisma/schema.prisma` (comentários em português): `enum CoupleExpenseGroup { essentials free @@map("couple_expense_group") }`; `model CouplePlanning { id uuid @default(dbgenerated("gen_random_uuid()")); coupleId @map("couple_id") @db.Uuid → Couple onDelete: Cascade; month DateTime @db.Date; incomeSavedAt DateTime? @map("income_saved_at") @db.Timestamptz(6); expensesSavedAt DateTime? @map("expenses_saved_at") @db.Timestamptz(6); confirmedAt DateTime? @map("confirmed_at") @db.Timestamptz(6); createdAt; updatedAt @updatedAt; expenses CoupleExpense[]; goals CoupleGoal[]; @@unique([coupleId, month]); @@map("couple_plannings") }`; `model CoupleExpense { id uuid; couplePlanningId @map("couple_planning_id") → CouplePlanning onDelete: Cascade; group CoupleExpenseGroup; name String @db.VarChar(100); amount Decimal @db.Decimal(12, 2); categoryId @map("category_id") → Category onDelete: Restrict; position Int @db.SmallInt; createdAt; @@index([couplePlanningId, group, position]); @@map("couple_expenses") }`; `model CoupleGoal { id uuid; couplePlanningId → CouplePlanning onDelete: Cascade; name String @db.VarChar(100); amount Decimal @db.Decimal(12, 2); categoryId String? → Category onDelete: SetNull; position Int @db.SmallInt; createdAt; @@index([couplePlanningId, position]); @@map("couple_goals") }`; relações inversas em `Couple` e `Category`; `npx prisma generate`
- [ ] T006 Escrever `prisma/migrations/20261116000000_couple_plannings/migration.sql` (data-model.md): enum, 3 tabelas, únicos, índices e FKs; SQL manual: RLS habilitado nas 3 tabelas com só `SELECT` para `authenticated` (`couple_plannings.couple_id = public.my_couple_id()`; filhas via `EXISTS (SELECT 1 FROM couple_plannings p WHERE p.id = couple_planning_id AND p.couple_id = public.my_couple_id())`), sem políticas de escrita; em `incomes`, `incomes_select_partner` (`EXISTS (SELECT 1 FROM public.couple_members m WHERE m.user_id = "incomes"."user_id" AND m.couple_id = public.my_couple_id())`) e `incomes_insert_partner` / `incomes_update_partner` / `incomes_delete_partner` com a mesma condição e `"month" >= public.current_planning_month()`; nenhuma política de parceiro em `allocations`, `expenses`, `goals` ou `actual_expenses` (FR-032); aplicar com `npm run db:migrate` e `npm run db:deploy:test` quando houver banco local
- [ ] T007 Em `tests/setup/db.ts`: `resetDatabase` limpa `coupleGoal`, `coupleExpense` e `couplePlanning` antes de `coupleMember`/`couple`; helpers `createCoupleWithInvite(inviterId, acceptorId)` (cria o casal, os membros e um `partner_invites` `accepted` com `accepted_by = acceptorId`, para a ordem do R7), `createCouplePlanningRow(coupleId, month, { incomeSaved?, expensesSaved?, confirmed? })`, `createCoupleExpenseRow(...)` e `createCoupleGoalRow(...)`
- [ ] T008 [P] Escrever `tests/unit/lib/couple-split.test.ts` para `splitCouplePlanning({ first, second, plannedCents })` (research R7): exemplo do design (900000 / 600000, planejado 1082000 → 60% / 40%, partes 649200 / 432800, restantes 250800 / 167200, excesso 0); centavos que não fecham (ex.: rendas 100000 / 200000, planejado 100001 → partes somam exatamente 100001 e a sobra fica com `second`); porcentagens somam 100 (ex.: 1/3 e 2/3 → 33 / 67); uma pessoa com renda 0 → 0% e parte 0, a outra cobre tudo; renda total 0 → 0/0 e partes 0; planejado acima da renda → `excess` = diferença e restante negativo; valores perto de `MAX_AMOUNT_CENTS` sem perda de precisão
- [ ] T009 Implementar `src/lib/couple-split.ts` (`splitCouplePlanning`, tipos `SplitPerson`, `CoupleSplit`; aritmética de arredondamento com `BigInt`) até T008 passar
- [ ] T010 [P] Escrever `tests/unit/lib/couple-planning-step.test.ts` para `resolveCouplePlanningStep(state)` e `canOpenStep(state, step)` (research R9): sem nada salvo → `income`; só Receita salva → `expenses`; as duas salvas ou confirmado → `review`; `expenses` sem Receita salva → redireciona para `income`; `review` sem Gastos salvos → `expenses`; `income` sempre abre; `stepStatus(state, step, current)` → `current` / `done` / `upcoming` para o stepper
- [ ] T011 Implementar `src/lib/couple-planning-step.ts` (`CouplePlanningStep = "income" | "expenses" | "review"`, `resolveCouplePlanningStep`, `canOpenStep`, `stepStatus`) até T010 passar
- [ ] T012 [P] Escrever `tests/unit/schemas/couple-planning.test.ts` para `src/features/couple-planning/schemas.ts`: item `{ name, amountCents }` com `name` = `nameSchema` ("1–100 caracteres após remover espaços") e `amountCents` inteiro de 1 a `MAX_AMOUNT_CENTS`; gasto com `categoryId` uuid obrigatório; meta com `categoryId` uuid ou `null`; `incomeStepSchema` = `{ month: "YYYY-MM-01", people: [2 itens] { userId uuid, incomes: até 100 } }` e recusa soma total 0 com a chave `couplePlanning.errors.incomeRequired` no campo `incomes`; `expensesStepSchema` = `{ month, essentials, free, goals }` com até 100 itens por grupo e listas vazias aceitas; `itemFormSchema(locale)` converte o texto do valor com `createAmountSchema(locale)`
- [ ] T013 Implementar `src/features/couple-planning/schemas.ts` até T012 passar
- [ ] T014 [P] Escrever `tests/integration/couple-planning.queries.test.ts` (com `freezeTestClock`): `getCouplePlanningPeople` → usuário logado primeiro, `splitOrder` 1 = quem convidou e 2 = quem aceitou (dos dois lados), primeiro nome ou email, `null` sem casal; `getCouplePlanningState` → carimbos do mês, tudo falso sem linha, `null` sem casal; `getCouplePlanningStatus` → `{ month, confirmed }`
- [ ] T015 Implementar em `src/features/couple-planning/queries.ts` (`server-only`): `getCoupleContext(userId)` (casal, os dois `userId`, quem convidou/aceitou via `partner_invites.accepted_by`; reaproveitar o que der de `src/features/couple/queries.ts`), `getCouplePlanningPeople`, `getCouplePlanningState`, `getCouplePlanningStatus`, com os tipos de data-model.md ("Tipos de leitura"); até T014 passar
- [ ] T016 Criar `src/app/[lang]/couple-planning/layout.tsx` (Server Component: `requireUserId`; sem casal → `redirect` para `/?view=couple` no idioma; `AppHeader`; `<main>` com o mesmo contêiner da Home) e `src/app/[lang]/couple-planning/page.tsx` (só redireciona para `COUPLE_PLANNING_STEP_PATHS[resolveCouplePlanningStep(state)]` no idioma)
- [ ] T017 [P] Escrever `tests/unit/components/planning-stepper.test.tsx` e implementar `src/features/couple-planning/components/planning-stepper.tsx` (Server Component; `nav` com `aria-label` `couplePlanning.steps.label`; `<ol>` com 1 Receita, 2 Gastos planejados, 3 Revisão; atual com `aria-current="step"`, contorno `border-brand` e número; concluídas com ícone `Check`, fundo da marca e `Link` para a etapa; futuras em cinza, sem link e `aria-disabled="true"`; linha na cor da marca até a atual) e `src/features/couple-planning/components/planning-title.tsx` ("Planejamento de {month}" com `monthInSentence`) per FR-004
- [ ] T018 [P] Implementar `src/features/couple-planning/components/step-footer.tsx` (`"use client"` justificado: estado de envio) com o aviso + ícone `Info` à esquerda e os botões à direita; botão principal com `aria-busy` e desativado durante o envio, texto "Salvando…"; erro em `role="alert"`; e o teste `tests/unit/components/step-footer.test.tsx` per FR-005, FR-007
- [ ] T019 [P] Implementar `src/features/couple-planning/components/planned-item-list.tsx` (`"use client"`: edição no próprio item) e `planned-item-form.tsx` (RHF com `itemFormSchema`; variações: só Nome e Valor; com Categoria obrigatória; com Categoria opcional; botão Adicionar na mesma linha e quebra no celular): itens com **Editar** (só Nome e Valor, Cancelar e Salvar do item, RHF) e **Apagar**; frase de lista vazia; ícone da categoria opcional (`CategoryIcon`; meta sem categoria → alvo cinza); callback `onEditingChange(boolean)` para o guard; com `tests/unit/components/planned-item-list.test.tsx` (adicionar, editar só nome/valor, cancelar volta, apagar, vazio, validação de campo) per FR-009, FR-010

**Checkpoint**: banco, regras e peças compartilhadas prontos.

---

## Phase 3: User Story 1 - Registrar a renda do casal (Priority: P1) 🎯 MVP

**Goal**: entrar pela aba Casal, registrar a renda das duas pessoas com totais e proporção ao vivo e
salvar de uma vez, abrindo a etapa 2.

**Independent Test**: com um casal e o mês sem planejamento do casal, abrir pela aba Casal,
registrar rendas para as duas pessoas, conferir totais e proporção, salvar e conferir a etapa 2 e,
no Planejamento individual de cada um, os mesmos ganhos (quickstart 1, 2 e 4).

### Tests for User Story 1

- [ ] T020 [P] [US1] Escrever `tests/integration/couple-planning.actions.test.ts` — `saveCoupleIncomes`: sem sessão → `UNAUTHENTICATED`; sem casal → `NOT_FOUND`; `userId` fora do casal → `NOT_FOUND` e nada muda; renda total 0 → `VALIDATION` com `incomeRequired`; nome vazio/valor 0 → `VALIDATION`; `month` diferente do atual → `MONTH_CHANGED` e nada muda; sucesso substitui todas as `incomes` do mês atual dos dois membros pela lista enviada, na ordem, sem tocar em outros meses nem em `allocations`/`expenses`/`goals`; cria `couple_plannings` com `income_saved_at`; o parceiro (userB) consegue salvar a renda do userA; salvar duas vezes com listas diferentes → vale a última (FR-008)
- [ ] T021 [P] [US1] Escrever `tests/integration/couple-planning.rls.test.ts` (padrão de `tests/integration/couple.rls.test.ts`, com `signInAs`): o parceiro lê as `incomes` do outro e insere/altera/apaga no mês atual, mas não em mês fechado; um terceiro usuário não lê nem altera; o parceiro continua sem ver `allocations`, `expenses`, `goals` e `actual_expenses` do outro; `couple_plannings`/`couple_expenses`/`couple_goals` só visíveis para membros e sem escrita pela API do Supabase
- [ ] T022 [P] [US1] Escrever `tests/unit/components/income-step.test.tsx` (mock da action e do router): dois blocos com o primeiro nome e avatar de contorno cinza; adicionar um ganho atualiza "Receita total", "Renda total do casal" e a legenda "Ana 60% · R$ 9.000,00" / "Bruno 40% · R$ 6.000,00" sem chamar a action; editar só Nome e Valor; apagar; lista vazia com a frase; Salvar chama `saveCoupleIncomes` uma vez com as duas listas em centavos e o botão fica em carregamento; sucesso → `router.push` para a etapa 2; falha → dados ficam e aparece o erro; renda zero → mensagem e nenhuma chamada; en-US
- [ ] T023 [P] [US1] Escrever `tests/unit/components/couple-planning-card.test.tsx`: com `planning.confirmed = false` → "Faça o planejamento de novembro" e link **Planejar** para `/couple-planning`; com `true` → só **Acessar planejamento** (mesmo link); sem casal → o card não aparece (continua o convite da spec 011); atualizar `tests/unit/components/couple-panel.test.tsx` se o `CouplePanel` mudar de props

### Implementation for User Story 1

- [ ] T024 [US1] Implementar `saveCoupleIncomes` em `src/features/couple-planning/actions.ts` (`"use server"`, `authenticatedAction`, contracts/server-actions.md): valida com `incomeStepSchema`; `month` ≠ mês atual → `MONTH_CHANGED`; os dois `userId` têm de ser exatamente os membros do casal (senão `NOT_FOUND`); transação: para cada membro `prisma.income.deleteMany({ where: { userId, month } })` + `createMany` na ordem da tela; `couplePlanning.upsert` em `(coupleId, month)` com `incomeSavedAt: new Date()`; `revalidatePath(PLANNING_ROUTE, "page")`, `revalidatePath(HOME_ROUTE, "page")`, `revalidatePath(COUPLE_PLANNING_ROUTE, "layout")`; até T020 passar
- [ ] T025 [US1] Implementar `getCoupleIncomeStep(userId, month)` em `src/features/couple-planning/queries.ts`: renda de cada membro (`incomes` por `userId` e `month`, ordem `createdAt`) no mês e no mês anterior (para a US5), em centavos; cobrir em `tests/integration/couple-planning.queries.test.ts`
- [ ] T026 [P] [US1] Implementar `src/features/couple-planning/components/proportion-bar.tsx` e `couple-income-total.tsx` (card com borda verde — token da Receita —, valor total, frase, barra com um trecho por pessoa em dois cinzas distintos com contraste ≥ 3:1 e separador, `role="img"` com `aria-label` com nomes e porcentagens, legenda `couplePlanning.income.legend`; prop `tone` por pessoa para a futura cor, R11); porcentagens com `splitCouplePlanning`
- [ ] T027 [US1] Implementar `src/features/couple-planning/components/person-income-block.tsx` (avatar `UserAvatar` com contorno cinza, primeiro nome, lugar do `CopyPreviousButton` (US5), `PlannedItemForm` só Nome e Valor com botão Adicionar na cor da Receita, `PlannedItemList` sem ícones, "Receita total") e `income-step.tsx` (`"use client"` justificado: formulário RHF da etapa até Salvar; `useForm` com `people[0].incomes` / `people[1].incomes` via `useFieldArray`; totais com `useWatch`; blocos lado a lado a partir de `tablet` e empilhados abaixo; subtítulo e faixa verde; `StepFooter` com `couplePlanning.footer.editLater` e Salvar → `saveCoupleIncomes` → `reset(valores)` → `router.push(COUPLE_PLANNING_STEP_PATHS.expenses)`); até T022 passar
- [ ] T028 [US1] Criar `src/app/[lang]/couple-planning/income/page.tsx` (Server Component: `requireUserId`, `getCouplePlanningPeople`, `getCouplePlanningState`, `getCoupleIncomeStep`; renderiza `PlanningTitle`, `PlanningStepper` com `current="income"` e `IncomeStep`)
- [ ] T029 [US1] Criar `src/features/couple/components/couple-planning-card.tsx` (`"use client"` justificado: está dentro do `CouplePanel` cliente e lê traduções) e, em `src/features/couple/components/couple-panel.tsx`, renderizar o card abaixo do `CoupleHeader` quando houver casal, recebendo `planning: { month, confirmed } | null`; em `src/app/[lang]/page.tsx`, buscar `getCouplePlanningStatus(userId, currentMonth)` no `Promise.all` e passar ao `CouplePanel`; atualizar o comentário do FR-002 da spec 011 no `CouplePanel`; até T023 passar per FR-002

**Checkpoint**: US1 funcional — quickstart 1, 2 e 4.

---

## Phase 4: User Story 2 - Registrar os gastos planejados do casal (Priority: P1)

**Goal**: registrar gastos essenciais, livres e metas do casal, com totais, e salvar de uma vez
abrindo a Revisão.

**Independent Test**: com a Receita salva, registrar itens nos três grupos, salvar e conferir a
Revisão; o Planejamento individual e o Controle de cada um não mudam (quickstart 5).

### Tests for User Story 2

- [ ] T030 [P] [US2] Em `tests/integration/couple-planning.actions.test.ts` — `saveCouplePlannedExpenses`: sem sessão → `UNAUTHENTICATED`; sem casal ou Receita não salva → `NOT_FOUND`; categoria inexistente → `VALIDATION`; `MONTH_CHANGED`; listas vazias aceitas; sucesso substitui `couple_expenses` (grupos `essentials`/`free`) e `couple_goals` (meta sem categoria = `null`) na ordem (`position`) e grava `expenses_saved_at`, sem mudar `confirmed_at`; nada muda em `expenses`/`goals`/`allocations` dos dois; o outro membro salva por cima (vale o último); e, em teste separado, apagar uma categoria usada por um `couple_expense` falha (`RESTRICT`) e por uma `couple_goal` deixa `category_id` nulo
- [ ] T031 [P] [US2] Escrever `tests/unit/components/expenses-step.test.tsx`: card Momento Presente (faixa laranja) com Gastos essenciais (ponto laranja) e Gastos livres (ponto roxo) e card Momento Futuro (faixa azul) com Metas (ponto azul); adicionar com Nome, Valor e Categoria (opcional nas metas; sem categoria → alvo cinza); editar só Nome e Valor (a categoria não muda); apagar; totais por grupo; listas vazias com as frases; nenhum botão Pendências / Lista de desejos / Metas do casal (FR-019); Salvar com tudo vazio chama a action; sucesso → `router.push` para a Revisão; falha mantém os dados

### Implementation for User Story 2

- [ ] T032 [US2] Implementar `saveCouplePlannedExpenses` em `src/features/couple-planning/actions.ts` (contracts/server-actions.md): valida com `expensesStepSchema`; confere categorias com `categoryExists` (gastos: obrigatória; metas: se informada); exige `incomeSavedAt`; transação: `coupleExpense.deleteMany` + `coupleGoal.deleteMany` do planejamento e `createMany` com `position` = índice; `expensesSavedAt: new Date()`; revalida `HOME_ROUTE` e `COUPLE_PLANNING_ROUTE` (não o Planejamento individual nem o Controle, FR-016b); até T030 passar
- [ ] T033 [US2] Implementar `getCoupleExpensesStep(userId, month)` em `src/features/couple-planning/queries.ts` (itens do mês e do mês anterior, em centavos, com nome da categoria, ordem `position`; opções de categoria com `getCategoryOptions`) e cobrir em `tests/integration/couple-planning.queries.test.ts`
- [ ] T034 [US2] Implementar `src/features/couple-planning/components/moment-card.tsx` (faixa no topo com o token do Momento Presente ou Futuro, título, descrição, lugar do `CopyPreviousButton`), `planned-group.tsx` (ponto com `PART_DOT_CLASSES` — essenciais `bg-part-essentials`, livres `bg-part-free` — e o token do Momento Futuro para metas; `PlannedItemForm` com `CategorySelect` existente; `PlannedItemList` com ícone; `SectionTotal`) e `expenses-step.tsx` (`"use client"` justificado: formulário RHF da etapa; arrays `essentials`, `free`, `goals`; `StepFooter` com Salvar → `saveCouplePlannedExpenses` → `reset` → `router.push(COUPLE_PLANNING_STEP_PATHS.review)`); até T031 passar
- [ ] T035 [US2] Criar `src/app/[lang]/couple-planning/expenses/page.tsx` (Server Component: `canOpenStep(state, "expenses")` senão `redirect` para a etapa de `resolveCouplePlanningStep`; `getCoupleExpensesStep`; título, stepper com `current="expenses"` e `ExpensesStep`)

**Checkpoint**: US1 + US2 — quickstart 5.

---

## Phase 5: User Story 3 - Revisar e confirmar o planejamento (Priority: P1)

**Goal**: ver renda, planejado e divisão proporcional; confirmar e voltar à Home na aba Casal.

**Independent Test**: com as duas etapas salvas com os dados do design, conferir todos os valores da
Revisão, o alerta acima da renda e a confirmação levando à aba Casal com "Acessar planejamento"
(quickstart 6).

### Tests for User Story 3

- [ ] T036 [P] [US3] Em `tests/integration/couple-planning.actions.test.ts` — `confirmCouplePlanning`: sem sessão → `UNAUTHENTICATED`; sem casal ou etapas não salvas → `NOT_FOUND`; `MONTH_CHANGED`; sucesso grava `confirmed_at` e, chamado de novo, não muda o carimbo; depois de confirmado, salvar Receita ou Gastos mantém `confirmed_at`; e `getCouplePlanningStatus` passa a `confirmed: true`
- [ ] T037 [P] [US3] Escrever `tests/unit/components/review-step.test.tsx`: card "Renda de outubro" com a renda de cada pessoa e a Renda total do casal; card "Planejado para novembro" com essenciais, livres, metas e Total planejado; **Editar** dos cards são links para as etapas 1 e 2; "Divisão entre o casal" com Ana 60% / R$ 6.492,00 / R$ 2.508,00 e Bruno 40% / R$ 4.328,00 / R$ 1.672,00 (exemplo do design); acima da renda → alerta "Planejado acima da renda" com o excedente e restante negativo com "−" e o token de alerta; Voltar é link para a etapa 2; Confirmar em carregamento → `confirmCouplePlanning` → `router.push("/?view=couple")` no idioma; falha mantém a tela com erro

### Implementation for User Story 3

- [ ] T038 [US3] Implementar `confirmCouplePlanning` em `src/features/couple-planning/actions.ts` (exige os dois carimbos; `confirmedAt` só se ainda nulo; revalida `HOME_ROUTE` e `COUPLE_PLANNING_ROUTE`) até T036 passar
- [ ] T039 [US3] Implementar `getCoupleReview(userId, month)` em `src/features/couple-planning/queries.ts` (rendas por pessoa, totais dos grupos, `splitCouplePlanning` com `first` = quem convidou e `second` = quem aceitou, resultado devolvido na ordem de exibição) e cobrir em `tests/integration/couple-planning.queries.test.ts` (os dois membros veem os mesmos valores)
- [ ] T040 [US3] Implementar `src/features/couple-planning/components/couple-split-card.tsx` (Server Component: faixa cinza — `tone` por prop —, porcentagem, `review.shareOf`, `review.remainingOf`; negativo com "−" e token de alerta), `review-summary-cards.tsx` (cards de renda e de planejado com **Editar** como `Link`) e `review-step.tsx` (`"use client"` justificado: envio da confirmação e navegação; `OverBudgetAlert` existente ou equivalente com `review.overTitle`; rodapé com `footer.editAfterConfirm`, Voltar como `Link` e Confirmar → `confirmCouplePlanning` → `router.push`); até T037 passar
- [ ] T041 [US3] Criar `src/app/[lang]/couple-planning/review/page.tsx` (Server Component: `canOpenStep(state, "review")` senão `redirect`; `getCoupleReview`; título, stepper com `current="review"` e `ReviewStep`)

**Checkpoint**: fluxo completo de ponta a ponta — quickstart 1–6 e 9.

---

## Phase 6: User Story 4 - Não perder o que não foi salvo (Priority: P2)

**Goal**: alerta do app ao sair por um link com dados não salvos e alerta nativo ao fechar ou
recarregar a aba.

**Independent Test**: em cada etapa, adicionar um item sem salvar e sair pelo cabeçalho, pelo
indicador de etapas e fechando a aba; sem alterações, nenhum alerta (quickstart 3).

- [ ] T042 [P] [US4] Escrever `tests/unit/components/couple-planning-unsaved.test.tsx`: na Receita e nos Gastos, depois de adicionar (ou com um item em edição) um clique em link interno abre o `UnsavedChangesDialog` ("Sair sem salvar" navega e descarta; "Continuar editando" fica com os dados); `beforeunload` é registrado só com alterações; sem alterações e logo depois de um Salvar bem-sucedido, clicar em link navega sem alerta
- [ ] T043 [US4] Implementar `src/features/couple-planning/components/unsaved-changes-dialog.tsx` (`"use client"`: `AlertDialog` com `couplePlanning.unsaved.*`) e ligar `useUnsavedChangesGuard(isDirty)` em `income-step.tsx` e `expenses-step.tsx` com `isDirty = formState.isDirty || editando` (via `onEditingChange` do `PlannedItemList`); após sucesso do Salvar, `reset(valoresSalvos)` antes do `router.push` (research R6); até T042 passar

**Checkpoint**: aviso de não salvos — quickstart 3.

---

## Phase 7: User Story 5 - Copiar os dados do mês anterior (Priority: P2)

**Goal**: "Copiar dados anteriores" substitui a lista do bloco pelos itens do mês anterior, só na tela.

**Independent Test**: com dados no mês anterior, copiar em cada bloco e conferir a substituição (não
soma) e o aviso quando não há dados (quickstart 7).

- [ ] T044 [P] [US5] Escrever `tests/unit/components/copy-previous.test.tsx`: no bloco de uma pessoa, copiar troca a lista pela renda dela no mês anterior (itens que estavam somem), atualiza os totais e marca a etapa como suja (o Salvar envia a lista copiada); no Momento Presente, troca essenciais e livres; no Momento Futuro, as metas; sem dados → a lista não muda e aparece "Não há dados de outubro para copiar." em `role="status"`; nenhuma action é chamada ao copiar
- [ ] T045 [US5] Implementar `src/features/couple-planning/components/copy-previous-button.tsx` (`"use client"`: botão só texto + ícone `Copy`, sem borda, alvo ≥ 44 px; recebe os itens anteriores e um `onCopy`; sem itens → aviso no bloco) e ligá-lo em `person-income-block.tsx` e `moment-card.tsx` usando `replace` do `useFieldArray` (research R8); os itens anteriores já vêm de `getCoupleIncomeStep` (T025) e `getCoupleExpensesStep` (T033); até T044 passar

**Checkpoint**: todas as histórias — quickstart 1–9.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T046 [P] Teste de navegação do fluxo em `tests/unit/components/couple-planning-pages.test.tsx` (ou integração, se for mais simples com as consultas reais): sem casal → redirect para `/?view=couple`; `/couple-planning` redireciona para a etapa certa; abrir `expenses`/`review` antes da hora → primeira etapa não salva; planejamento confirmado → entrada na Revisão
- [ ] T047 [P] Conferir layout a 360 px (sem rolagem horizontal, blocos empilhados, formulários com quebra), temas claro e escuro e contraste dos dois cinzas da barra (≥ 3:1 entre si e com o fundo, usando `src/lib/contrast.ts` num teste em `tests/unit/design/couple-planning-tones.test.ts`) per FR-028, FR-029
- [ ] T048 [P] Verificar que não há valor visual escrito à mão nos arquivos novos (`grep -rnE "#[0-9a-fA-F]{3,6}|\[[0-9]+px\]|bg-(pink|green|orange|blue|gray|slate)-[0-9]" src/features/couple-planning src/features/couple/components/couple-planning-card.tsx` sem resultados) e que todo `"use client"` novo tem comentário de justificativa
- [ ] T049 [P] Atualizar o README (seção Casal): planejamento do casal em 3 etapas, salvar só no botão, renda compartilhada com o Planejamento individual (o parceiro também edita), vale o último que salvar, copiar dados anteriores; e `docs/design/new-planning/README.md` com as divergências (cinza, sem listas do casal, Voltar do navegador)
- [ ] T050 Escrever `tests/unit/specs/012-couple-new-planning.spec.test.ts` (padrão do teste da spec 011): migração cria `couple_plannings`, `couple_expenses`, `couple_goals` e as políticas `incomes_*_partner` e não cria políticas de parceiro em `allocations`/`expenses`/`goals` (FR-032); enum só com `essentials` e `free` (FR-018); chaves `couplePlanning.*` e `couple.planning.*` nos dois idiomas; textos-chave do design ("Copiar dados anteriores", "Planejado acima da renda", "Renda total do casal"); `splitCouplePlanning` com o exemplo do design (FR-022); as rotas `income`, `expenses` e `review` existem
- [ ] T051 Rodar `npm run test`, `npx tsc --noEmit`, `npm run lint` e o roteiro manual de `quickstart.md`; registrar no relatório o que não pôde rodar (ex.: integração sem Docker)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências; T004 independe dos outros.
- **Foundational (Phase 2)**: depende do Setup; bloqueia todas as histórias. T005 → T006 → T007;
  T008 → T009; T010 → T011; T012 → T013; T007 + T014 → T015 → T016; T017–T019 depois de T003 e T011.
- **US1 (Phase 3)**: depende da Foundational.
- **US2 (Phase 4)**: depende da US1 (a action exige a Receita salva; os testes usam
  `createCouplePlanningRow`, então os testes de US2 podem começar junto).
- **US3 (Phase 5)**: depende de US1 e US2 (lê as duas etapas).
- **US4 (Phase 6)**: depende de `income-step.tsx` (US1) e `expenses-step.tsx` (US2).
- **US5 (Phase 7)**: depende de `person-income-block.tsx` (US1) e `moment-card.tsx` (US2).
- **Polish (Phase 8)**: depois das histórias desejadas.

### Within Each User Story

- Testes primeiro, falhando; depois action → consulta → componentes → página.

### Parallel Opportunities

- Setup: T001, T002, T003.
- Foundational: T008, T010, T012 e T014 (testes); T017, T018 e T019 (componentes compartilhados).
- US1: T020, T021, T022, T023; depois T026 em paralelo com T024/T025.
- US2: T030 e T031.
- US3: T036 e T037.
- US4 e US5 em paralelo entre si (arquivos diferentes, exceto `person-income-block.tsx`/`moment-card.tsx` em T045 e `*-step.tsx` em T043 — fazer em sequência se for o mesmo agente).
- Polish: T046–T049.

---

## Parallel Example: User Story 1

```bash
Task: "saveCoupleIncomes em tests/integration/couple-planning.actions.test.ts (T020)"
Task: "RLS de incomes do parceiro em tests/integration/couple-planning.rls.test.ts (T021)"
Task: "IncomeStep em tests/unit/components/income-step.test.tsx (T022)"
Task: "CouplePlanningCard em tests/unit/components/couple-planning-card.test.tsx (T023)"
```

---

## Implementation Strategy

### MVP First

1. Setup + Foundational
2. US1 (Receita + entrada pela aba Casal) → **PARAR e VALIDAR**: quickstart 1, 2 e 4
3. US2 e US3 completam o fluxo (sem a Revisão o planejamento nunca é confirmado)

### Incremental Delivery

1. US1 → renda do casal salva e compartilhada com o individual
2. US2 → gastos e metas do casal
3. US3 → divisão e confirmação (fluxo completo)
4. US4 → aviso de não salvos
5. US5 → copiar dados anteriores
6. Polish

---

## Notes

- [P] tasks = arquivos diferentes, sem dependências pendentes.
- A migração cria políticas novas de RLS em `incomes` (o parceiro passa a ler e alterar a renda do
  outro); aplicar no banco remoto só com pedido explícito do usuário.
- Salvar a Receita apaga e recria as `incomes` do mês das duas pessoas (research R3): ids mudam, e
  uma aba do Planejamento individual aberta ao mesmo tempo pode receber `NOT_FOUND` ao editar.
