---

description: "Task list for feature 009-home-dashboard"
---

# Tasks: Tela Home com o resumo do mês

**Input**: Design documents from `/specs/009-home-dashboard/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md,
contracts/ui.md, quickstart.md; feature 010 já mesclada nesta branch.

**Tests**: obrigatórios pela constituição (Princípio II): unitário para cada comportamento novo ou
alterado, um teste rastreável à spec (T040) e integração para cada consulta e action nova ou
alterada. Escrever os testes antes e vê-los falhar. Integração só roda com Supabase local (Docker);
sem ele, registrar no commit e no relatório.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US6)
- Include exact file paths in descriptions

## Convenções obrigatórias para todas as tarefas

- Antes do primeiro commit, `git branch --show-current` MUST mostrar `009-home`.
- Referência visual: `docs/design/home/` (telas `.dc.html` e README); divergências vão para
  research.md.
- Identificadores em inglês, comentários em português; todo texto pelos dicionários
  (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, mesma chave nos dois); todo `"use client"` novo
  com comentário de justificativa (Princípios I e III, feature 008).
- Valores sempre por `formatMoney` do i18n; meses por `formatPlanningMonth`/`monthInSentence`
  (feature 010).
- Só tokens do tema; alvos ≥ 44 px; 360 px; claro/escuro (Princípio VI).
- Commits `tipo(escopo): descrição [T###]` (escopo `home` para o domínio novo), com testes
  unitários, `npx tsc --noEmit` e lint passando.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: textos e rotas

- [ ] T001 [P] Acrescentar aos dois dicionários o domínio `home` (research R8): `monthLabel` ("Mês"/"Month"), `closedBadge` ("FECHADO"/"CLOSED"), `closedNotice` ("Este mês está fechado. Os gastos são registrados só no mês atual." / "This month is closed. Expenses can only be recorded in the current month."), `goToCurrent` ("Ir para {month}"/"Go to {month}"), `notPlanned` ("Este mês não foi planejado."/"This month was not planned."), `planButton` ("Planejar"/"Plan"), `shortcutsLabel` ("Atalhos"/"Shortcuts"), `shortcuts.planning` ("Acessar planejamento"/"Open planning"), `shortcuts.control` ("Ver controle completo"/"See full control"), `tabsLabel` ("Visão"/"View"), `tabs.couple` ("Casal"/"Couple"), `tabs.individual` ("Individual"/"Individual"), `loading` ("Carregando o mês…"/"Loading month…"); acrescentar `home.tabs.individual` às exceções de texto igual em `tests/unit/i18n/dictionaries.test.ts`
- [ ] T002 [P] Em `src/lib/app-routes.ts`: `HOME_PATH = "/"` e `HOME_ROUTE = "/[lang]"` (comentários em português); em `src/lib/auth-redirect.ts` remover a constante local `HOME_PATH` e usar a de `app-routes`; atualizar os testes que esperavam `/control` como destino inicial em `tests/unit/lib/auth-redirect.test.ts` e `tests/unit/specs/003-spending-control.spec.test.ts` só depois de T013 (marcar o ajuste em T013)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: peças compartilhadas com o Controle

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T003 Extrair de `getControlData` (`src/features/control/queries.ts`) a função `getActualExpensesOfMonth(userId, month)` (gastos com `spentOn` entre o primeiro e o último dia do mês, mais recentes primeiro, mesmo mapeamento para `ActualExpenseItem`); `getControlData` passa a usá-la sem mudar o retorno; testes de `tests/integration/control.queries.test.ts` continuam iguais e ganham um caso direto da função nova (só o mês pedido, só o usuário)
- [ ] T004 Escrever `tests/unit/components/month-overview.test.tsx`: dado gastos, limites e porcentagens, mostra a barra de uso por parte, Disponível, Gasto, Limite, Usado e o gráfico com a legenda de cada parte; com `activePart` mostra só a parte; `onTogglePart` é chamado ao clicar na legenda; com gasto acima do limite mostra "Acima do limite em …" com ícone
- [ ] T005 Extrair `src/features/control/components/month-overview.tsx` (`"use client"` com justificativa; props: `today`, `actualExpenses` já filtrados por categoria, `partPercentages`, `presentLimitCents`, `partLimitCents`, `activePart`, `onTogglePart`) com a barra (`PartUsageBar`), o resumo (`SpendingSummary`) e o gráfico (`SpendingChart`), usando os mesmos cálculos de hoje (`filterActualExpenses`, `sumByPart`, `buildPartSeries`, `sumActualCents`); `src/features/control/components/control-dashboard.tsx` passa a usar `MonthOverview` mantendo o filtro de categoria, o estado da parte ativa e a lista; até T004 passar e `tests/unit/components/control-dashboard.test.tsx` continuar verde sem mudanças

**Checkpoint**: Controle igual a antes, com painel reutilizável.

---

## Phase 3: User Story 1 - Ver o resumo do mês atual ao entrar (Priority: P1) 🎯 MVP

**Goal**: o endereço inicial é a Home, no mês atual, com o painel do Controle sem filtro de categoria nem lista.

**Independent Test**: quickstart passos 1 e 3.

### Tests

- [ ] T006 [P] [US1] Atualizar `tests/unit/lib/auth-redirect.test.ts`: logado em `/` → `null` (fica na Home); logado em `/login` → `/`; sem sessão em `/` → `/login`; `HOME_PATH === "/"`
- [ ] T007 [P] [US1] Criar `tests/integration/home.queries.test.ts`: `getHomeMonthData(user, "2026-11-01", "2026-11-13")` com ganho → `status: "open"`, gastos só de novembro e `limits` iguais aos de `getMonthLimits`; mesmo valor de Disponível do `getControlData` (SC-004); isolamento entre A e B
- [ ] T008 [P] [US1] Criar `tests/unit/components/home-view.test.tsx` (status `open`): mostra o select com "Novembro de 2026", sem FECHADO; mostra `MonthOverview`; não tem lista de gastos nem select de categoria (FR-013); ativar uma parte filtra o painel

### Implementation

- [ ] T009 [US1] Criar `src/features/home/queries.ts` (`server-only`) com `HomeMonthStatus`, `HomeMonthData` (data-model.md) e `getHomeMonthData(userId, month, today)`: `status` = `"open"` | `"unplanned"` | `"closed"` | `"closedUnplanned"` pela tabela de data-model.md (`isClosedMonth` + `getMonthLimits(...).hasPlanning`), `actualExpenses` via `getActualExpensesOfMonth`; até T007 passar
- [ ] T010 [US1] Criar `src/features/home/components/home-view.tsx` (`"use client"` com justificativa: mês selecionado, cache e parte ativa) com props `{ today, currentMonth, months, current: HomeMonthData, categories }`; nesta tarefa, só o status `open`: select de mês (shadcn `Select`, rótulo `home.monthLabel`, opções com `formatPlanningMonth`), `MonthOverview` com estado `activePart` e, à direita (≥ 720 px), o `ActualExpenseForm mode="create"` num card com o título "Registrar gasto" (`control.registerSheetTitle`); layout de `docs/design/home/screens/Home.dc.html`; até T008 passar
- [ ] T011 [US1] Reescrever `src/app/[lang]/page.tsx` como a Home: `requireUserId`, `today = getToday(new Date())`, `getHomeMonthData`, `getHomeMonths` (de T021; até lá `[toPlanningMonth(today)]`), categorias, `<AppHeader />` e `<HomeView … />`; `generateMetadata` com o título `finances`
- [ ] T012 [US1] Em `src/lib/auth-redirect.ts`, logado em `/` deixa de redirecionar e logado em `/login` vai para `HOME_PATH` (`/`); em `src/features/auth/actions.ts`, `signIn` redireciona para `HOME_PATH`; até T006 passar
- [ ] T013 [US1] Ajustar os testes que assumiam o Controle como página inicial: `tests/unit/specs/003-spending-control.spec.test.ts` (FR-003 da 003 passa a ser histórico; comentar a mudança de destino da feature 009) e `tests/integration/auth.actions.test.ts` (redirect do login para `/`)

**Checkpoint**: US1 completa — entrar cai na Home com o painel do mês atual.

---

## Phase 4: User Story 2 - Registrar um gasto pela Home (Priority: P1)

**Goal**: formulário ao lado do painel, Parte em select (também no Controle), painel do celular, Home atualizada após registrar.

**Independent Test**: quickstart passo 4.

- [ ] T014 [P] [US2] Escrever `tests/unit/components/part-select.test.tsx`: rótulo "Parte"/"Part", opções Gastos Essenciais, Educação e Livre na ordem de `PRESENT_PARTS`, cada uma com o ponto de cor; mostra a mensagem de erro traduzida; operável por teclado
- [ ] T015 [P] [US2] Atualizar `tests/unit/components/actual-expense-form.test.tsx`: a Parte é escolhida num combobox (não mais rádios) e o valor enviado continua `part: "education"` etc.
- [ ] T016 [P] [US2] Integração: em `tests/integration/control.actions.test.ts`, criar/editar/apagar gasto realizado revalida também `("/[lang]", "page")`; idem em `incomes`, `expenses` e `goals` (`tests/integration/*.actions.test.ts`)
- [ ] T017 [US2] Mover `PART_DOT_CLASSES` de `src/features/planning/components/part-picker.tsx` para `src/features/planning/components/part-colors.ts` e ajustar todos os imports (`part-badge.tsx`, `present-split-slider.tsx`, `part-budget.tsx`, `present-part-panel.tsx`, `part-usage-bar.tsx`, `spending-chart.tsx`)
- [ ] T018 [US2] Criar `src/features/planning/components/part-select.tsx` (`"use client"` com justificativa: campo controlado do React Hook Form) com `Select` do shadcn, ponto de cor + nome (`partName`), `FormFieldError`, alvo de 44 px; trocar o `PartPicker` por `PartSelect` via `Controller` em `src/features/control/components/actual-expense-form.tsx`; apagar `src/features/planning/components/part-picker.tsx` e `tests/unit/components/part-picker.test.tsx`; até T014 e T015 passarem
- [ ] T019 [US2] Na Home: envolver o conteúdo de `HomeView` em `ActualExpenseSheetProvider` (categorias) e mostrar `RegisterExpenseButton` abaixo de 720 px no status `open` (mesmo comportamento do Controle); o card do formulário só em telas largas
- [ ] T020 [US2] Acrescentar `revalidatePath(HOME_ROUTE, "page")` em `src/features/control/actions.ts` (3 actions), `src/features/incomes/actions.ts`, `src/features/expenses/actions.ts` e `src/features/goals/actions.ts`; garantir em `HomeView` que os dados do mês atual vêm sempre das props (atualizadas pela revalidação); até T016 passar

**Checkpoint**: US2 completa.

---

## Phase 5: User Story 3 - Consultar meses anteriores (Priority: P2)

**Goal**: select com os meses do primeiro planejado até hoje; mês fechado com FECHADO, painel daquele mês e aviso no lugar do formulário.

**Independent Test**: quickstart passo 5.

- [ ] T021 [P] [US3] Em `tests/integration/home.queries.test.ts`: `getHomeMonths(user, "2026-11-13")` sem ganhos → `["2026-11-01"]`; com ganhos em setembro e novembro → `["2026-11-01", "2026-10-01", "2026-09-01"]` (outubro pulado incluído); `getHomeMonthData` de outubro com ganho → `status: "closed"` e limites de outubro; sem ganho → `"closedUnplanned"`
- [ ] T022 [P] [US3] Criar `tests/integration/home.actions.test.ts` para `loadHomeMonth`: mês da lista → `ok` com `HomeMonthData`; mês fora da lista (futuro, antes do primeiro planejado, formato inválido) → `NOT_FOUND`; sem sessão → `UNAUTHENTICATED`; usuário B não lê dados de A
- [ ] T023 [P] [US3] Em `tests/unit/components/home-view.test.tsx` (action mockada): escolher outubro chama `loadHomeMonth("2026-10-01")`, mostra FECHADO, o painel de outubro e, no lugar do formulário, o aviso de mês fechado e "Ir para Novembro de 2026"; o botão volta para novembro sem nova chamada; trocar de mês zera a parte ativa; falha da action mostra `errors.generic` e mantém o mês anterior; nenhum `router.replace`/mudança de endereço
- [ ] T024 [US3] Implementar `getHomeMonths(userId, today)` em `src/features/home/queries.ts` (do `firstPlannedMonth` de `getPlanningMonths` até `toPlanningMonth(today)`, mês a mês, decrescente) e usar em `src/app/[lang]/page.tsx`; até T021 passar
- [ ] T025 [US3] Criar `src/features/home/actions.ts` com `loadHomeMonth(month: unknown)` (`"use server"`, `authenticatedAction`, valida contra `getHomeMonths(userId, getToday(new Date()))`, devolve `getHomeMonthData`); até T022 passar
- [ ] T026 [US3] Em `HomeView`: estado `selectedMonth` + cache `loaded`; ao trocar para mês ≠ atual chama `loadHomeMonth` (select desabilitado e `aria-busy` enquanto carrega); selo `home.closedBadge` ao lado do select quando fechado; status `closed`: `MonthOverview` + card `home.closedNotice` com botão `home.goToCurrent` no lugar do formulário e sem botão fixo no celular (`src/features/home/components/home-month-states.tsx`); até T023 passar

**Checkpoint**: US3 completa.

---

## Phase 6: User Story 4 - Ser convidado a planejar um mês novo (Priority: P2)

**Goal**: "Faça o planejamento de <mês>" + Planejar no mês atual sem planejamento; "Este mês não foi planejado." no mês fechado pulado.

**Independent Test**: quickstart passo 6.

- [ ] T027 [P] [US4] Em `tests/unit/components/home-view.test.tsx`: status `unplanned` → "Faça o planejamento de novembro" e link "Planejar" para `/pt-BR/planning`, sem painel e sem formulário; em en-US "Plan November"; status `closedUnplanned` → FECHADO e "Este mês não foi planejado.", sem botão Planejar; atalhos visíveis nos dois casos
- [ ] T028 [US4] Implementar os cards `unplanned` (`planning.planMonth` com `monthInSentence` + link-botão `home.planButton` para `useLocalizedPath()(PLANNING_PATH)`) e `closedUnplanned` (`home.notPlanned`) em `src/features/home/components/home-month-states.tsx` e usá-los em `HomeView`; layout de `docs/design/home/screens/HomeNoPlan.dc.html`; até T027 passar

**Checkpoint**: US4 completa.

---

## Phase 7: User Story 5 - Navegar pela Home (Priority: P2)

**Goal**: cabeçalho sem navegação, "finances" leva à Home, atalhos no fim da Home.

**Independent Test**: quickstart passos 2 e 7.

- [ ] T029 [P] [US5] Atualizar `tests/unit/components/app-header.test.tsx`: sem `navigation` "Seções"; o link "finances" aponta para `/pt-BR` (e `/en-US` em inglês); seletor de idioma e avatar continuam; remover os casos de página atual destacada
- [ ] T030 [P] [US5] Criar `tests/unit/components/home-shortcuts.test.tsx`: `nav` com rótulo "Atalhos", links "Acessar planejamento" → `/pt-BR/planning` e "Ver controle completo" → `/pt-BR/control`, alvos ≥ 44 px, 2 colunas em telas largas (classe de grid) e 1 no celular
- [ ] T031 [US5] Em `src/features/planning/components/app-header.tsx`: remover o `<nav>` e a prop `current`; envolver logo + `APP_NAME` em `<Link href={localizePath(HOME_PATH)}>`; atualizar `src/app/[lang]/planning/page.tsx`, `control/page.tsx` e `profile/page.tsx` para `<AppHeader />`; remover `header.sections` e `nav.*` dos dicionários se ficarem sem uso (e a varredura/paridade continuarem verdes); até T029 passar
- [ ] T032 [US5] Criar `src/features/home/components/home-shortcuts.tsx` (Server Component, `getI18n`) com os dois atalhos (ícone, texto, seta; layout de `docs/design/home/screens/Home.dc.html`) e renderizá-lo no fim de `src/app/[lang]/page.tsx`, fora do `HomeView`; até T030 passar

**Checkpoint**: US5 completa.

---

## Phase 8: User Story 6 - Abas Casal e Individual (Priority: P3)

**Goal**: abas só visuais no canto direito do topo.

**Independent Test**: spec, US6.

- [ ] T033 [P] [US6] Criar `tests/unit/components/home-view-tabs.test.tsx`: `tablist` "Visão" com "Casal" e "Individual", Individual `aria-selected="true"`; clicar em Casal muda só o destaque; setas esquerda/direita trocam a aba; em en-US "Couple"/"Individual"
- [ ] T034 [US6] Criar `src/features/home/components/home-view-tabs.tsx` (`"use client"` com justificativa: aba selecionada) e posicioná-lo acima do select de mês, alinhado à direita, em `HomeView`; até T033 passar; conferir em `home-view.test.tsx` que trocar a aba não muda painel, formulário nem mês

**Checkpoint**: US6 completa.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T035 [P] Varredura de textos fixos e paridade de dicionários verdes (`tests/unit/i18n/`); sem `cursor-default` novo (`tests/unit/design/cursor.test.ts`)
- [ ] T036 [P] Conferir no código os 360 px (grids com `flex-wrap`/1 coluna, atalhos empilhados) e os tokens (sem cores brutas; `tests/unit/design/` verdes)
- [ ] T037 [P] Atualizar o README: a Home como página inicial, cabeçalho sem navegação, Parte em select no formulário de gasto realizado
- [ ] T038 [P] Registrar em `docs/design/home/README.md` as divergências da implementação em relação ao canvas, se houver
- [ ] T039 Revisar `src/features/home/components/home-view.tsx` e o `ControlDashboard` para garantir um único cálculo do painel (sem lógica duplicada entre Home e Controle)
- [ ] T040 Criar `tests/unit/specs/009-home-dashboard.spec.test.ts` (rastreável à spec): FR-001 (`HOME_PATH`, `resolveAuthRedirect`), FR-005 (chaves das abas), FR-007 (regra de meses em função pura, se extraída; senão o contrato de `getHomeMonths` via mock), FR-008 (`isClosedMonth`), FR-015 (o formulário não importa mais `PartPicker`: ler o arquivo), FR-018/019/019a (chaves `home.closedNotice`, `planning.planMonth`, `home.notPlanned` nos dois idiomas)
- [ ] T041 Rodar `npm run test:unit`, `npm run test:integration`, `npx tsc --noEmit`, `npm run lint`, `npm run build` e o quickstart (passos 1–8); registrar no relatório o que não pôde ser executado

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 e T002 independentes.
- **Foundational (Phase 2)**: T003; T004 → T005. Bloqueia as histórias.
- **US1 (Phase 3)**: depende da Phase 2.
- **US2 (Phase 4)**: depende de T010 (HomeView) para T019/T020; T014–T018 podem começar após a Phase 2.
- **US3 (Phase 5)**: depende de T009–T011.
- **US4 (Phase 6)**: depende de T010 e de T026 (estrutura de estados).
- **US5 (Phase 7)**: independente das outras histórias, exceto T032, que usa a página de T011.
- **US6 (Phase 8)**: depende de T010.
- **Polish (Phase 9)**: depende de todas.

### Within Each User Story

- Testes escritos e falhando antes da implementação.
- US1: T006–T008 → T009 → T010 → T011 → T012 → T013.
- US2: T014–T016 → T017 → T018 → T019 → T020.
- US3: T021–T023 → T024 → T025 → T026.

### Parallel Opportunities

- Setup: T001 e T002.
- US1: T006, T007 e T008.
- US2: T014, T015 e T016.
- US3: T021, T022 e T023.
- US5 inteira em paralelo com US3/US4 (arquivos diferentes), exceto T032.
- Polish: T035–T038.

---

## Parallel Example: User Story 3

```bash
Task: "getHomeMonths e status de meses fechados em tests/integration/home.queries.test.ts (T021)"
Task: "loadHomeMonth em tests/integration/home.actions.test.ts (T022)"
Task: "Troca de mês e mês fechado em tests/unit/components/home-view.test.tsx (T023)"
```

---

## Implementation Strategy

### MVP First

1. Setup + Foundational (painel reutilizável, Controle igual)
2. US1 + US2 (Home no mês atual com registro) → **PARAR e VALIDAR**: quickstart 1, 3 e 4
3. US5 (cabeçalho e atalhos), porque sem ela não há como chegar ao Planejamento a partir da Home

### Incremental Delivery

1. US1 → Home como página inicial
2. US2 → registrar pela Home, Parte em select
3. US5 → navegação nova
4. US3 → meses anteriores
5. US4 → mês sem planejamento
6. US6 → abas
7. Polish

---

## Notes

- [P] tasks = arquivos diferentes, sem dependências pendentes.
- Sem migração nesta feature.
- Ao entregar a US1 sem a US5, o cabeçalho ainda tem os links antigos — não publicar nesse estado.
