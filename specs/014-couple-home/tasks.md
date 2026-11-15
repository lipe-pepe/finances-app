---

description: "Task list for feature 014-couple-home"
---

# Tasks: Home do casal

**Input**: Design documents from `/specs/014-couple-home/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md,
contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II). Cada comportamento novo precisa de teste
unitário. A spec precisa de um teste rastreável a ela (T046). Cada Server Action nova ou alterada
precisa de teste de integração, incluindo o caso sem sessão. Escreva os testes antes e veja-os
falhar. Os testes de integração só rodam com o Supabase local (Docker); sem ele, registre isso no
commit e no relatório.

**Organization**: tarefas agrupadas por história de usuário (US1–US6 da spec). A US6 (saída de
Educação) vem logo depois da Phase 2, porque a migração muda os tipos gerados pelo Prisma e o código
só compila de novo quando Educação sai dele.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US6)

## Convenções obrigatórias para todas as tarefas

- Antes do primeiro commit, `git branch --show-current` MUST mostrar `014-couple-home`.
- Antes de escrever Server Actions, Server Components ou chamar `revalidatePath`, ler os guias
  correspondentes em `node_modules/next/dist/docs/` (AGENTS.md): esta versão do Next.js tem mudanças.
- Identificadores em inglês, comentários em português. Todo texto vem dos dicionários
  (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com a mesma chave nos dois). Todo `"use client"`
  novo leva um comentário justificando (Princípio III).
- Só tokens do tema: nada de `#hex`, `bg-[...]` ou paleta bruta nos componentes. As classes de cor de
  pessoa vêm dos mapas de `src/lib/user-color.ts`. Alvos de toque ≥ 44 px, layout em 360 px, temas
  claro e escuro, contraste AA. A cor de pessoa nunca aparece sozinha: o primeiro nome vai junto.
- Todo acesso aos dados do casal parte do `userId` autenticado e do casal dele
  (`getCoupleContext`), filtrando por `couple_id`. O cliente nunca envia `coupleId` nem `userId`.
  Sem `service_role`.
- Valores em centavos inteiros. A ordem das pessoas nas telas é sempre a do usuário logado primeiro;
  a ordem do cálculo é sempre convidou (`first`) e aceitou (`second`).
- Commits no formato `tipo(escopo): descrição [T###]` (escopos `couple-home`, `home`, `control`,
  `planning`, `allocation`, `db`, `tests`, `docs`). Antes de cada commit, os testes afetados,
  `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Phase 1: Setup

**Purpose**: conferir o ambiente e a base da Home antes de mexer

- [X] T001 Conferir `git branch --show-current` = `014-couple-home` e rodar `npx vitest run tests/unit/components/home-view.test.tsx tests/unit/components/month-overview.test.tsx tests/integration/home.actions.test.ts` para registrar a linha de base. Ler em `node_modules/next/dist/docs/` os guias de Server Actions, `revalidatePath` e Server/Client Components

---

## Phase 2: Foundational (bloqueia todas as histórias)

**Purpose**: banco migrado (Educação fora, tabela de gastos do casal), regra do limite e componentes
de série prontos

**⚠️ CRITICAL**: nenhuma história começa antes desta fase. Depois de T003, o código só volta a
compilar ao fim da Phase 3 (US6).

- [X] T002 Em `prisma/schema.prisma`: (a) `enum PresentPart` só com `essentials` e `free`, comentário "Educação saiu na feature 014"; (b) remover `educationPercentage` de `Allocation` e atualizar o comentário para "Gastos Essenciais = essentialPercentage − freePercentage"; (c) novo `model CoupleActualExpense` → `@@map("couple_actual_expenses")` com `id` uuid `gen_random_uuid()`, `coupleId` (`couple_id`, relação com `Couple`, `onDelete: Cascade`), `userId` (`user_id`, uuid, "quem registrou"), `name` `@db.VarChar(100)`, `amount` `@db.Decimal(12, 2)`, `categoryId` (`category_id`, relação com `Category`, `onDelete: Restrict`), `spentOn` (`spent_on`, `@db.Date`), `part PresentPart @default(essentials)`, `createdAt` (`created_at`, timestamptz, `now()`) e `@@index([coupleId, spentOn])`; (d) `Couple.actualExpenses` e `Category.coupleActualExpenses`. Comentários em português
- [X] T003 Criar `prisma/migrations/20261118000000_couple_home/migration.sql` (gerar com `npx prisma migrate dev --create-only --name couple_home` e renomear a pasta, se preciso) e completar o SQL manual na ordem da research R8: (1) `UPDATE "expenses" SET "part" = 'essentials' WHERE "part" = 'education'` e o mesmo em `"actual_expenses"`; (2) `DROP CONSTRAINT "allocations_present_parts_check"`, `DROP COLUMN "education_percentage"`, novo CHECK `"free_percentage" >= 0 AND "free_percentage" <= "essential_percentage"`; (3) `ALTER TYPE "present_part" RENAME TO "present_part_old"`, `CREATE TYPE "present_part" AS ENUM ('essentials', 'free')`, nas duas colunas `DROP DEFAULT` → `TYPE "present_part" USING "part"::text::"present_part"` → `SET DEFAULT 'essentials'`, `DROP TYPE "present_part_old"`; (4) a tabela `couple_actual_expenses`, a FK `user_id` → `auth.users(id) ON DELETE CASCADE`, `ENABLE ROW LEVEL SECURITY` e a política `couple_actual_expenses_select_member` (`FOR SELECT TO authenticated USING ("couple_id" = public.my_couple_id())`), sem políticas de escrita (research R10). Comentar cada bloco em português. Aplicar com `npx prisma migrate dev`
- [X] T004 [P] Escrever `tests/integration/couple-home.migration.test.ts` no padrão de `tests/integration/monthly-planning.migration.test.ts`: com dados semeados antes da migração (divisão Momento Presente 70% com Educação 5% e Livre 5%, gastos planejados e realizados em Educação em um mês fechado e no atual), conferir depois dela: a divisão fica Essenciais 65% e Livre 5% (o total de 70% não muda); os itens de Educação estão em `essentials` com os mesmos valores; a soma de gastos de cada mês é igual à de antes (SC-008); `education` não é aceito em `part`; a tabela `couple_actual_expenses` existe com RLS ligado. Se semear antes da migração não for viável, testar o SQL dos passos 1–3 em um schema temporário, como o teste da spec 010 faz
- [X] T005 [P] Escrever `tests/integration/couple-home.rls.test.ts` no padrão de `tests/integration/couple-planning.rls.test.ts`: com a sessão de um membro, `select` em `couple_actual_expenses` devolve só as linhas do casal dele; um usuário de fora do casal não vê nada; `insert`, `update` e `delete` pelo cliente autenticado são recusados (FR-023, SC-006)
- [X] T006 [P] Escrever `tests/unit/lib/couple-limits.test.ts`: (a) rendas 900000/600000 e `plannedCents` 1000000 → `first` 60% e 600000, `second` 40% e 400000, `togetherLimitCents` 1000000; (b) centavos que não fecham (ex.: rendas 100/200, planned 1001) → as partes somam exatamente `plannedCents` e a sobra fica em `second`; porcentagens inteiras somando 100; (c) uma renda zero → 0% e limite 0 para ela, 100% para a outra; (d) rendas somando zero → 50/50, `first = floor(planned/2)`; (e) `plannedCents` 0 → todos os limites 0; (f) `getOverLimitAlerts`: aviso só para `spent > limit` (igual ao limite não gera), com `excessCents = spent − limit`, na ordem recebida (usuário logado primeiro)
- [X] T007 Criar `src/lib/couple-limits.ts` (research R2, data-model.md "CoupleLimits"): `getCoupleLimits({ first, second, plannedCents })`, que reaproveita `splitCouplePlanning` de `src/lib/couple-split.ts` quando a renda total é maior que zero e aplica 50/50 quando ela é zero, e `getOverLimitAlerts(people, spentByUser)`. Funções puras, centavos inteiros, comentários em português. Faz o T006 passar
- [X] T008 [P] Escrever `tests/unit/lib/spending-series.test.ts`: `buildCumulativeSeriesByKey(items, keys, endDate)` acumula por dia cada chave; o último dia exibido é o maior entre `endDate` e o último gasto, igual para todas as chaves; os dias seguintes ficam `null`; uma chave sem gastos fica em 0 até o último dia exibido
- [X] T009 Criar `src/lib/spending-series.ts` com `buildCumulativeSeriesByKey`, genérico por chave (`items: { key, amountCents, spentOn }[]`), usando `buildCumulativeSeries` de `src/lib/spending.ts`. Faz o T008 passar
- [X] T010 [P] Em `src/app/globals.css`, criar o token `--couple-together` (cinza-ardósia médio, valor no tema claro e no escuro) e expô-lo no `@theme` como `--color-couple-together`. Em `tests/unit/design/contrast.test.ts` (ou `user-colors.test.ts`), testar o contraste ≥ 3:1 contra `--background` e `--card` nos dois temas (research R6)
- [X] T011 [P] Adicionar aos dois dicionários as chaves de contracts/ui.md: `couple.home.sectionLabel`, `couple.home.peopleLabel`, `couple.home.together`, `couple.home.overLimit` ("{name} gastou {amount} além do planejado." / "{name} spent {amount} over the plan.") e `couple.home.registerTitle` ("Registrar gasto do casal" / "Log couple expense"). Atualizar `tests/unit/i18n` se ele confere a paridade das chaves

**Checkpoint**: banco migrado e regras puras testadas; o código das partes ainda cita Educação (Phase 3)

---

## Phase 3: User Story 6 - Educação sai do projeto (Priority: P2, bloqueante)

**Goal**: o Momento Presente individual tem só Gastos Essenciais e Livre em todo o app (FR-026,
FR-027, FR-028)

**Independent Test**: com um usuário que tinha divisão e gastos em Educação, conferir que nenhuma
tela mostra a parte Educação, que o slider tem um ponto e que os itens estão em Gastos Essenciais
(quickstart, passo 6)

### Tests for User Story 6

- [X] T012 [P] [US6] Atualizar `tests/unit/lib/present-parts.test.ts` (ou criar, se não existir) para duas partes: `PRESENT_PARTS` = `["essentials", "free"]`; `toPartPercentages(70, 5)` → `{ essentials: 65, free: 5 }`; `rescaleParts` mantém a proporção e soma o novo total; `splitFromThumbs([60], 70)` → `{ essentials: 60, free: 10 }`; `thumbsFromSplit` → `[essentials]`; `getPartCents` arredonda Essenciais e deixa a diferença em Livre; `buildPartSeries` e `getPartBarWidths` só com duas chaves; `parsePresentPart("education")` → `null`
- [X] T013 [P] [US6] Atualizar `tests/unit/schemas/present-part.schemas.test.ts`, `tests/unit/schemas/allocation.schemas.test.ts` e `tests/unit/schemas/control.schemas.test.ts`: `presentPartSchema` recusa `"education"`; o schema da divisão aceita só `freePercentage` (inteiro, ≥ 0)
- [X] T014 [P] [US6] Atualizar `tests/unit/components/present-split-slider.test.tsx`, `allocation-slider.test.tsx`, `part-select.test.tsx`, `part-usage-bar.test.tsx`, `spending-chart.test.tsx` e `month-overview.test.tsx`: um ponto no slider, rotulado "Gastos Essenciais e Livre"; duas opções no `PartSelect`; barra, legenda e gráfico sem Educação. Em `tests/unit/components/category-icon.test.tsx`, a categoria "Educação" continua com o ícone de livro (FR-028)
- [X] T015 [P] [US6] Atualizar `tests/integration/allocation.actions.test.ts`: `savePresentSplit({ freePercentage })` grava e devolve `{ essentials, free }`; `free` acima do Momento Presente → `VALIDATION`; sem sessão → `UNAUTHENTICATED`. Em `tests/integration/control.actions.test.ts` e `expenses.actions.test.ts`, `part: "education"` → `VALIDATION`

### Implementation for User Story 6

- [X] T016 [US6] Reescrever `src/lib/present-parts.ts` para duas partes (research R9): `PRESENT_PARTS = ["essentials", "free"]`, `toPartPercentages(present, free)`, `rescaleParts`, `splitFromThumbs([first], present)`, `thumbsFromSplit` → `[essentials]`, `getPartCents` (Essenciais arredondado, Livre com a diferença) e `buildPartSeries` por meio de `buildCumulativeSeriesByKey` (T009). Atualizar os comentários. Faz o T012 passar
- [X] T017 [US6] Divisão do Momento Presente: `src/features/allocation/schemas.ts` (só `freePercentage`), `src/features/allocation/actions.ts` (`savePresentSplit` com `0 ≤ free ≤ Momento Presente`; leitura sem `educationPercentage`), `src/features/allocation/components/allocation-provider.tsx` (sem `initialEducationPercentage`), `src/features/allocation/components/present-split-slider.tsx` (um ponto, duas faixas, lista com duas colunas, rótulo do ponto via `thumbLabel(i18n, "essentials", "free")`) e `src/app/[lang]/planning/page.tsx`. Faz os T013–T015 da divisão passarem
- [X] T018 [US6] Tirar Educação do resto do código: `src/features/planning/queries.ts` (`PlanningData` e `getMonthLimits` sem `educationPercentage`), `src/lib/part-labels.ts`, `src/components/usage-bar.tsx`, `src/features/planning/components/part-colors.ts`, `src/features/control/components/spending-chart.tsx`, `src/app/globals.css` (remover `--part-education` e `--color-part-education` dos dois temas e o comentário das cores das partes) e as chaves de parte `education` dos dicionários. Manter `category-education`, `category-style.ts` e `category-icon.tsx` (FR-028). Conferir com `grep -rn "education\|Educa" src tests --include=*.ts --include=*.tsx --include=*.css | grep -v generated` que só sobram usos de categoria
- [X] T019 [US6] Rodar `npx prisma generate`, `npx tsc --noEmit`, `npm run lint` e os testes de T012–T015 e T004. Corrigir os testes antigos que ainda montam dados com `education` (`grep -rn "education" tests`)

**Checkpoint**: app compila e os testes passam sem a parte Educação; a migração confere os totais

---

## Phase 4: User Story 1 - Ver os gastos do casal no mês (Priority: P1) 🎯 MVP

**Goal**: painel "Gastos do casal no mês" na aba Casal, no estilo da Individual, com as duas pessoas
e Juntos (FR-004, FR-005, FR-007 a FR-013)

**Independent Test**: com o exemplo do design (rendas 9.000/6.000, 10.000 de essenciais e livres e
uma meta), conferir legenda 60/40/100, limites, Disponível, Usado, filtro e gráfico (quickstart,
passo 1)

### Tests for User Story 1

- [ ] T020 [P] [US1] Escrever `tests/integration/couple-home.queries.test.ts`: `getCoupleHomeMonthData(userId, month, today)` com um planejamento confirmado e os dados do exemplo → `togetherLimitCents` 1000000 (a meta não entra; FR-005), limites e porcentagens de cada pessoa, `people` com o usuário logado primeiro e os dois membros vendo os mesmos valores; `expenses` só do casal e do mês, com `userId`; planejamento não confirmado → `status` `unplanned` e limites zerados; mês anterior confirmado → `closed`; sem casal → `null`; um gasto individual (`actual_expenses`) nunca aparece (FR-022)
- [ ] T021 [P] [US1] Escrever `tests/unit/components/series-usage-bar.test.tsx` e `tests/unit/components/series-chart.test.tsx`: os trechos usam a largura proporcional ao limite total (a base vira o gasto quando ele passa do limite); a legenda tem um botão por série com `aria-pressed`, alvo de 44 px e o rótulo "<nome> <pct>%"; o botão "todos" opcional fica pressionado sem filtro; o gráfico desenha uma linha e um limite tracejado por série, uma área com uma série só e o resumo em texto no `figcaption`
- [ ] T022 [P] [US1] Escrever `tests/unit/components/couple-month-overview.test.tsx`: com o exemplo, a legenda mostra "Ana 60%", "Bruno 40%" e "Juntos 100%"; sem filtro, o resumo mostra o limite e o gasto de Juntos; tocar em Bruno mostra o limite e o gasto dele e "Acima do limite em R$ 550,00"; tocar de novo ou em Juntos volta ao casal; as cores vêm de `--user-<cor>` e Juntos de `--couple-together`, sempre com o nome junto

### Implementation for User Story 1

- [ ] T023 [US1] Criar `src/features/control/components/series-usage-bar.tsx` e `series-chart.tsx` (research R5, contracts/ui.md), extraídos de `part-usage-bar.tsx` e `spending-chart.tsx` com o mesmo comportamento (tooltip, alvos de 44 px, área com uma série, resumo). Reescrever `PartUsageBar`, `SpendingChart` e `MonthOverview` como adaptadores das partes. Os testes de partes de T014 continuam passando. Faz o T021 passar
- [ ] T024 [US1] Criar `src/features/couple-home/queries.ts` (`server-only`) com `getCoupleHomeMonthData` e o tipo `CoupleHomeMonthData` (data-model.md): `getCoupleContext`, `getCouplePlanningPeople`, a soma das `incomes` de cada membro no mês, a soma de `couple_expenses` (essenciais e livres) do `couple_plannings` com `confirmed_at` preenchido, `couple_actual_expenses` do mês (`couple_id`, `spent_on` no intervalo de `getMonthRange`) e `getCoupleLimits`. O status segue a regra de `getHomeMonthData`. Faz o T020 passar
- [ ] T025 [US1] Criar `src/features/couple-home/components/couple-month-overview.tsx` (cliente, dentro do `CouplePanel`): monta as séries das duas pessoas e de Juntos para `SeriesUsageBar`, `SpendingSummary` e `SeriesChart`, com o filtro de pessoa controlado pelo pai. Usar `USER_COLOR_BG_CLASSES`, a classe de borda e o traço `var(--user-<cor>)` (acrescentar a `src/lib/user-color.ts` os mapas que faltarem, escritos por extenso) e `couple-together` para Juntos. Faz o T022 passar
- [ ] T026 [US1] Criar `src/features/couple-home/components/couple-home-view.tsx` com o estado `open`: a seção `couple.home.sectionLabel` com o `CoupleMonthOverview` e o filtro de pessoa (`useState`). Em `src/features/couple/components/couple-panel.tsx`, com casal, renderizar `CoupleHeader` + `CoupleHomeView` no lugar do `CouplePlanningCard`. Em `src/app/[lang]/page.tsx`, trocar `getCouplePlanningStatus` por `getCoupleHomeMonthData` do mês atual. Atualizar `tests/unit/components/couple-panel.test.tsx`

**Checkpoint**: a aba Casal mostra o painel do mês atual com os números do exemplo

---

## Phase 5: User Story 2 - Saber quem passou do próprio limite (Priority: P1)

**Goal**: aviso por pessoa acima do limite, acima do painel, independentemente do filtro (FR-006)

**Independent Test**: quickstart, passo 2 (aviso de Bruno, aviso com o filtro em Ana, nenhum aviso
quem está no limite)

### Tests for User Story 2

- [ ] T027 [P] [US2] Escrever `tests/unit/components/over-limit-alerts.test.tsx`: um item "Bruno gastou R$ 550,00 além do planejado." com ícone decorativo; dois avisos na ordem das pessoas; nenhum elemento sem avisos; `role="status"`; texto em en-US com a moeda do perfil
- [ ] T028 [P] [US2] Em `tests/unit/components/couple-home-view.test.tsx`, o aviso de Bruno continua com o filtro em Ana; gasto igual ao limite não gera aviso

### Implementation for User Story 2

- [ ] T029 [US2] Criar `src/features/couple-home/components/over-limit-alerts.tsx` (`couple.home.overLimit`, `TriangleAlert` com `aria-hidden`, tokens `destructive`) e usá-lo em `couple-home-view.tsx` acima do painel, com `getOverLimitAlerts` sobre os gastos de cada pessoa no mês todo (não sobre o filtro). Faz os T027 e T028 passarem

**Checkpoint**: avisos corretos com e sem filtro

---

## Phase 6: User Story 3 - Registrar um gasto do casal (Priority: P1)

**Goal**: formulário "Registrar gasto do casal", igual ao da Individual, que grava o gasto para quem
registrou (FR-014, FR-015, FR-022)

**Independent Test**: registrar um gasto com cada membro e conferir que cada um entra no trecho e na
linha de quem registrou, e que não aparece no Controle individual (quickstart, passos 2 e 3)

### Tests for User Story 3

- [ ] T030 [P] [US3] Escrever `tests/integration/couple-home.actions.test.ts` para `createCoupleActualExpense`: sem sessão → `UNAUTHENTICATED`; sem casal → `NOT_FOUND`; nome vazio, valor zero, categoria inexistente, `part: "education"` e data fora do mês atual → `VALIDATION` com as mesmas mensagens do Controle; sucesso grava `couple_id` do casal e `user_id` do autenticado (mesmo com `userId`/`coupleId` extras no corpo, que são ignorados) e devolve `{ id }`; o gasto não aparece em `getActualExpensesOfMonth` de nenhum dos dois; os dois membros veem o gasto em `getCoupleHomeMonthData`
- [ ] T031 [P] [US3] Atualizar `tests/unit/components/actual-expense-form.test.tsx` e `actual-expense-sheet.test.tsx`: com `target="couple"`, o envio chama `createCoupleActualExpense` e o painel do celular e o botão fixo usam o título "Registrar gasto do casal"; com o padrão (`individual`), nada muda

### Implementation for User Story 3

- [ ] T032 [US3] Criar `src/features/couple-home/actions.ts` (`"use server"`) com `createCoupleActualExpense(input: WithLocale<ActualExpenseInput>)` (contracts/server-actions.md): `authenticatedAction`, `getCoupleContext` (sem casal → `NOT_FOUND`), `createActualExpenseSchema(getToday(new Date()), inputLocale(input))`, `categoryExists`, `prisma.coupleActualExpense.create` com `coupleId` e `userId` do servidor, `revalidatePath(HOME_ROUTE, "page")` (sem revalidar o Controle). Faz o T030 passar
- [ ] T033 [US3] Em `src/features/control/components/actual-expense-form.tsx` e `actual-expense-sheet.tsx`, acrescentar a prop `target: "individual" | "couple"` (padrão `individual`, research R7), que escolhe a action e o título (`control.registerSheetTitle` ou `couple.home.registerTitle`). Em `couple-home-view.tsx`, no estado `open`, a coluna "Registrar gasto do casal" com `ActualExpenseForm target="couple"` ao lado do painel (escondida no celular) e o `ActualExpenseSheetProvider target="couple"` com o `RegisterExpenseButton`, no mesmo layout de `home-view.tsx`. Faz o T031 passar

**Checkpoint**: o MVP do casal (painel, avisos e registro) funciona no mês atual

---

## Phase 7: User Story 4 - Mês no topo e estados do mês (Priority: P2)

**Goal**: select do mês e selo FECHADO à esquerda das abas, valendo para as duas; estados de mês
fechado e sem planejamento na aba Casal (FR-001 a FR-003, FR-016 a FR-018)

**Independent Test**: quickstart, passo 4

### Tests for User Story 4

- [ ] T034 [P] [US4] Atualizar `tests/integration/home.actions.test.ts` e `home.queries.test.ts`: `loadHomeMonth(month)` devolve `{ individual, couple }` (`couple` `null` sem casal); sem sessão → `UNAUTHENTICATED`; mês fora da lista → `NOT_FOUND`; `getHomeMonths` começa no menor entre o primeiro mês com renda do usuário e o primeiro planejamento confirmado do casal dele, e sem nenhum dos dois lista só o mês atual
- [ ] T035 [P] [US4] Escrever `tests/unit/components/home-shell.test.tsx` e atualizar `home-view-tabs.test.tsx` e `home-view.test.tsx`: o select e o selo FECHADO ficam na mesma linha das abas, antes delas no DOM; o mês escolhido se mantém ao trocar de aba; trocar de mês ou de aba limpa o filtro; um mês fechado é buscado uma vez só; com erro, o mês anterior continua e aparece `role="alert"`; as setas do teclado continuam trocando de aba
- [ ] T036 [P] [US4] Em `tests/unit/components/couple-home-view.test.tsx`, os estados: `closed` → avisos, painel e "Ir para <mês atual>", sem formulário nem botão fixo; `unplanned` → "Faça o planejamento de <mês>" e Planejar com link para `COUPLE_PLANNING_PATH`; `closedUnplanned` → "Este mês não foi planejado.", sem botão; sem casal → estado da spec 011, sem painel nem atalho (FR-018)

### Implementation for User Story 4

- [ ] T037 [US4] Em `src/features/home/queries.ts`, `getHomeMonths` considera também o primeiro `couple_plannings.month` com `confirmed_at` do casal do usuário. Em `src/features/home/actions.ts`, `loadHomeMonth` devolve `{ individual: getHomeMonthData, couple: getCoupleHomeMonthData }`. Faz o T034 passar
- [ ] T038 [US4] Criar `src/features/home/components/home-shell.tsx` (`"use client"` justificado: estado do mês, da aba e cache dos meses). Mover o select, o selo FECHADO, a busca de meses e o erro de `home-view.tsx` para ele, numa linha `flex flex-wrap items-center justify-between` com as abas à direita. `HomeViewTabs` passa a desenhar só a `tablist` e o `tabpanel`, recebendo `view` e `onSelect`, e mantém `?view=` no endereço. `HomeView` recebe os dados do mês, o filtro de parte e `onGoToCurrent` por props. Atualizar `src/app/[lang]/page.tsx` para renderizar `HomeShell` com os dados das duas abas do mês atual. Faz o T035 passar
- [ ] T039 [US4] Em `couple-home-view.tsx`, os estados `closed` (`ClosedMonthNotice`), `unplanned` (`UnplannedMonthCard` com o destino `COUPLE_PLANNING_PATH`; acrescentar a prop `href` em `src/features/home/components/home-month-states.tsx`, se ela não existir) e `closedUnplanned` (`NotPlannedMonthCard`). O gráfico do mês fechado vai até o último dia do mês, como em `home-view.tsx`. Remover `src/features/couple/components/couple-planning-card.tsx` e o teste dele, se nada mais usar. Faz o T036 passar

**Checkpoint**: Home com as duas abas compartilhando o mês e todos os estados do casal

---

## Phase 8: User Story 5 - Atalho da aba Casal (Priority: P3)

**Goal**: só "Acessar planejamento" na aba Casal, levando ao fluxo do casal (FR-019, FR-020)

**Independent Test**: quickstart, passo 5

- [ ] T040 [P] [US5] Atualizar `tests/unit/components/home-shortcuts.test.tsx`: com `showControl={false}` e `planningHref={COUPLE_PLANNING_PATH}`, só aparece "Acessar planejamento", com o link do fluxo do casal; no padrão, os dois atalhos da spec 009
- [ ] T041 [US5] Em `src/features/home/components/home-shortcuts.tsx`, acrescentar as props `showControl` (padrão `true`) e `planningHref` (padrão o Planejamento individual). No `CouplePanel` com casal, renderizar `HomeShortcuts showControl={false} planningHref={COUPLE_PLANNING_PATH}` no fim, em todos os estados do mês. Faz o T040 passar

**Checkpoint**: atalhos corretos nas duas abas

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T042 [P] Rodar o teste de valores visuais escritos à mão (`tests/unit/design/scan-hardcoded.ts` ou o teste que o usa) e `grep -rn "part-education\|educationPercentage\|PRESENT_PARTS.*education" src tests`, para garantir que não sobrou cor escrita à mão nem referência à parte Educação
- [ ] T043 [P] Atualizar `docs/design/home-couple/README.md` com a seção "Divergências da implementação (feature 014)": sem "Ver controle completo" na aba Casal; Parte só com Gastos Essenciais e Livre; Juntos em cinza neutro (`--couple-together`) no lugar do roxo; a regra do limite sem as metas; e a resposta às "Em aberto para a spec" (com link para a spec)
- [ ] T044 [P] Atualizar `docs/design/home/README.md` e `specs/006-present-moment-parts/spec.md` com uma nota "Educação saiu na feature 014 (FR-026)" e, no `README.md` do projeto, a Home do casal na lista de funcionalidades, se essa lista existir
- [ ] T045 [P] Conferir a acessibilidade em `tests/unit/components/couple-home-view.test.tsx`: o `tabpanel` nomeado pela aba; a legenda de pessoas com `aria-label` `couple.home.peopleLabel`; o resumo do gráfico "<nome>: gasto acumulado de X de um limite de Y."; os avisos lidos por inteiro
- [ ] T046 Criar `tests/unit/specs/014-couple-home.spec.test.ts`, rastreável à spec (Princípio II), no padrão de `tests/unit/specs/013-user-colors.spec.test.ts`: limite proporcional sem metas e partes que somam Juntos (FR-005, SC-002), avisos (FR-006, SC-003), rendas zero → 50/50 (casos de borda), duas partes no Momento Presente (FR-026) e a parte do gasto do casal só `essentials`/`free` (FR-014), com os FRs citados nos nomes dos testes
- [ ] T047 Rodar `npx tsc --noEmit`, `npm run lint` e `npx vitest run` (suíte inteira) e seguir a validação manual do [quickstart.md](quickstart.md) em 360 px e 390 px, nos temas claro e escuro e em en-US. Registrar no relatório o que não pôde rodar (ex.: integração sem Docker)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)**: sem dependências.
- **Foundational (T002–T011)**: T002 → T003 → T004 e T005. T006 → T007. T008 → T009. T010 e T011 são independentes. Bloqueia todas as histórias.
- **US6 (T012–T019)**: depende da Phase 2 (tipos gerados sem `education`). T009 → T016. Bloqueia as outras histórias, porque o código só compila no fim dela.
- **US1 (T020–T026)**: depende da US6. T023 → T025 → T026; T024 → T026.
- **US2 (T027–T029)**: depende da US1 (`CoupleHomeView`).
- **US3 (T030–T033)**: depende da US1 (layout da aba). T032 → T033. Pode rodar em paralelo com a US2.
- **US4 (T034–T039)**: depende da US1 e da US3 (o `HomeShell` move o formulário e o botão fixo das duas abas). T037 → T038 → T039.
- **US5 (T040–T041)**: depende da US1; pode rodar em paralelo com a US2, a US3 e a US4.
- **Polish (T042–T047)**: depende de todas as histórias.

### Within Each User Story

- Testes primeiro, falhando; depois schema/queries → actions → componentes.

### Parallel Opportunities

- Phase 2: T004, T005, T006, T008, T010 e T011 em paralelo (depois de T003 para T004/T005).
- US6: T012–T015 em paralelo.
- Depois da US1: US2, US3 e US5 em paralelo.
- Polish: T042–T045 em paralelo.

## Parallel Example: User Story 1

```text
T020 consultas do casal        (tests/integration/couple-home.queries.test.ts)
T021 barra e gráfico por série (tests/unit/components/series-usage-bar.test.tsx, series-chart.test.tsx)
T022 painel do casal           (tests/unit/components/couple-month-overview.test.tsx)
```

## Implementation Strategy

### MVP First

1. Phase 1 + Phase 2: migração, regra do limite, séries e tokens.
2. US6: o app volta a compilar sem Educação (obrigatório antes do resto).
3. US1, US2 e US3: painel, avisos e registro no mês atual.
4. **Validar**: quickstart, passos 1 a 3.

### Incremental Delivery

1. US4: select compartilhado e estados do mês.
2. US5: atalho da aba Casal.
3. Polish.
