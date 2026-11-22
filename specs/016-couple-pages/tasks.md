---

description: "Task list for feature 016-couple-pages"
---

# Tasks: Páginas do casal

**Input**: Design documents from `/specs/016-couple-pages/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md,
contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II).
- Cada comportamento novo precisa de teste unitário.
- A spec precisa de um teste rastreável a ela (T036).
- Cada Server Action nova ou alterada precisa de teste de integração, incluindo o caso sem sessão.
- Escreva os testes antes e veja-os falhar.
- Os testes de integração não rodam neste ambiente (sem Supabase local; `.env.local` aponta para o
  remoto). Eles ficam escritos, e isso vai no commit e no relatório. **Nunca** rodar migrations
  (esta feature não tem nenhuma).

**Organization**: tarefas agrupadas por história de usuário (US1–US4 da spec). US1 e US2 são P1;
US3 (P2) estende a página da US2; US4 (P3) só troca os atalhos.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US4)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar `016-couple-pages`
  (já é a branch atual).
- **Next.js**: antes de escrever Server Components, Server Actions, `redirect` ou `revalidatePath`,
  ler os guias correspondentes em `node_modules/next/dist/docs/` (AGENTS.md). Em especial, o guia de
  `"use client"`: toda exportação de um arquivo `"use client"` vira referência de cliente no servidor
  (causa do erro da US1).
- **Idioma e cliente**: identificadores em inglês, comentários em português. Todo texto vem dos
  dicionários (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com a mesma chave nos dois). Todo
  `"use client"` novo leva um comentário justificando (Princípio III).
- **Visual**: só tokens do tema (`USER_COLOR_BG_CLASSES` para a cor de pessoa, `part-*`, marca), sem
  `#hex`, `bg-[...]` ou paleta bruta. Alvos ≥ 44 px, layout em 360 px, temas claro e escuro. A cor de
  pessoa nunca aparece sem o primeiro nome (FR-010).
- **Acesso a dados**: tudo parte do `userId` autenticado e de `getCoupleContext(userId)`. O cliente
  nunca envia `userId` nem `coupleId`. Escritas do casal filtram por `{ id, coupleId }`; o `data` da
  edição tem só `name`, `amount`, `categoryId`, `spentOn`, `part` (FR-013). Sem `service_role`.
- **Valores**: centavos inteiros. Ordem na tela: o usuário logado primeiro.
- **Commits**: formato `tipo(escopo): descrição [T###]`, com os escopos `couple-planning`,
  `couple-control`, `couple-home`, `control`, `home`, `i18n`, `tests` e `docs`. Antes de cada commit,
  os testes unitários afetados, `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Phase 1: Setup

**Purpose**: branch, linha de base e leitura dos guias

- [X] T001 Conferir `git branch --show-current` = `016-couple-pages`. Rodar `npx vitest run tests/unit/components/couple-plan-page.test.tsx tests/unit/components/actual-expense-list.test.tsx tests/unit/components/actual-expense-form.test.tsx tests/unit/components/actual-expense-sheet.test.tsx tests/unit/components/part-usage-bar.test.tsx tests/unit/components/home-shortcuts.test.tsx tests/unit/components/control-dashboard.test.tsx` para registrar a linha de base. Ler em `node_modules/next/dist/docs/01-app/` os guias de `"use client"`/Server and Client Components, Server Actions, `redirect` e `revalidatePath`

---

## Phase 2: Foundational (bloqueia todas as histórias)

**Purpose**: rotas, textos e o helper de validação compartilhado pelas actions do casal

**⚠️ CRITICAL**: nenhuma história começa antes desta fase

- [X] T002 [P] Em `src/lib/app-routes.ts`, adicionar `COUPLE_CONTROL_PATH = "/control/couple"` e `COUPLE_CONTROL_ROUTE = "/[lang]/control/couple"`, ao lado de `COUPLE_PLAN_PAGE_PATH`/`COUPLE_PLAN_PAGE_ROUTE`, com comentário em português ("Controle do casal, feature 016")
- [X] T003 [P] Em `src/i18n/dictionaries/pt-BR.ts` e `src/i18n/dictionaries/en-US.ts`, adicionar as chaves de contracts/ui.md: `coupleControl.title` ("Controle do casal" / "Couple control"), `coupleControl.payerLabel` ("Quem pagou" / "Paid by"), `coupleControl.allPayers` ("Todos" / "Everyone"), `coupleControl.paidBy` ("Pago por {name}" / "Paid by {name}"), `parts.percentOfLimit` ("{part} · {percentage}% do limite" / "{part} · {percentage}% of the limit") e `parts.toggleOfLimit` ("{part}, {percentage}% do limite, gasto {spent}" / "{part}, {percentage}% of the limit, spent {spent}"). Rodar o teste de paridade de `tests/unit/i18n/`
- [X] T004 Criar `src/features/control/parse-actual-expense.ts` (`import "server-only"`) movendo de `src/features/control/actions.ts` o tipo `ActualExpenseData`, `ParsedInput` e `parseInput` (exportado como `parseActualExpenseInput`), sem mudar o comportamento: schema `createActualExpenseSchema(getToday(new Date()), inputLocale(input))`, categoria existente → `fieldError("categoryId", MISSING_CATEGORY_MESSAGE)`, valor em `centsToDecimalString`, data em `toDbDate`. Usar o helper em `src/features/control/actions.ts` e em `createCoupleActualExpense` (`src/features/couple-home/actions.ts`), removendo a validação duplicada. Regressão: `tests/unit/` verde e `tests/integration/control.actions.test.ts` / `couple-home.actions.test.ts` sem mudança (rodam onde houver banco)

**Checkpoint**: rotas, textos e validação prontos

---

## Phase 3: User Story 1 - Abrir e usar a página de Planejamento do casal (Priority: P1) 🎯 MVP

**Goal**: `/planning/couple` abre sem erro com qualquer `?tab=` (FR-001 a FR-004)

**Independent Test**: abrir `/pt-BR/planning/couple`, `?tab=future`, `?tab=present`, `?tab=xyz` e `?tab=future&tab=present`; só `?tab=future` abre Momento Futuro; trocar de aba muda o endereço sem recarregar

### Tests for User Story 1 ⚠️

- [X] T005 [P] [US1] Escrever `tests/unit/lib/couple-plan-tab.test.ts` no padrão do teste de `src/lib/planning-tab.ts`: `parseCouplePlanTab(undefined)` → `"present"`, `"present"` → `"present"`, `"future"` → `"future"`, `"xyz"` → `"present"`, valor repetido (`["future", "present"]`) → `"present"`; `COUPLE_PLAN_TABS` = `["present", "future"]`; `buildCouplePlanTabUrl("future")` monta o endereço de `COUPLE_PLAN_PAGE_PATH` com `?tab=future`, no mesmo formato de `buildPlanningTabUrl` (inclusive o que este faz com o idioma e com `present`)
- [X] T006 [P] [US1] Em `tests/unit/components/couple-plan-page.test.tsx`, trocar os imports de `COUPLE_PLAN_TABS`/`CouplePlanTab`/`parseCouplePlanTab` para `@/lib/couple-plan-tab` e conferir que a troca de aba chama `history.replaceState` com `buildCouplePlanTabUrl(tab)` (FR-004)

### Implementation for User Story 1

- [X] T007 [US1] Criar `src/lib/couple-plan-tab.ts` (sem diretiva, no padrão de `src/lib/planning-tab.ts`) com `COUPLE_PLAN_TABS`, `CouplePlanTab`, `parseCouplePlanTab` e o novo `buildCouplePlanTabUrl(tab)`, movidos de `src/features/couple-planning/components/couple-plan-page/couple-plan-tabs.tsx`. Comentário em português explicando por que o módulo não pode ser `"use client"` (research R1). No componente, importar de lá e usar `buildCouplePlanTabUrl` no `replaceState`; em `src/app/[lang]/planning/couple/page.tsx`, importar `parseCouplePlanTab` de `@/lib/couple-plan-tab`. Rodar `grep -rn "parseCouplePlanTab\|COUPLE_PLAN_TABS\|CouplePlanTab\b" src tests` e corrigir todo import restante do arquivo cliente. Faz T005 e T006 passarem
- [ ] T008 [US1] Validar manualmente o cenário 1 e 2 do quickstart.md (`npm run dev`): as cinco combinações de `?tab=` abrem sem erro; criar, editar e apagar um item em Essenciais, Livres e Metas muda o total do grupo e o cartão de resumo (FR-002, FR-003). Se não houver como validar no navegador, registrar no relatório

**Checkpoint**: Planejamento do casal funcionando (MVP da correção)

---

## Phase 4: User Story 2 - Ver os gastos do casal na página Controle do casal (Priority: P1)

**Goal**: página `/control/couple` com resumo, barras por parte, filtros (parte, categoria, quem pagou), gráfico e lista com "Pago por {nome}" (FR-005 a FR-010a, FR-016)

**Independent Test**: com um casal confirmado e gastos dos dois membros, abrir o Controle do casal com cada membro e conferir lista (com quem pagou), totais, barras, filtros e gráfico; sem casal → Home aba Individual; sem planejamento confirmado → convite

### Tests for User Story 2 ⚠️

- [X] T009 [P] [US2] Escrever `tests/unit/lib/couple-control.test.ts`: `getCouplePartPercentages({ essentials: 0, free: 0 })` → `{ essentials: 0, free: 0 }`; `{ essentials: 6000, free: 4000 }` → `{ 60, 40 }`; arredondamento (`{ 1, 2 }` → essentials `33`, free `67`, soma sempre 100); `filterByPayer(items, null)` devolve todos; com um id devolve só os de `paidByUserId` igual; `parsePayer(value, people)` devolve o id quando é de um dos dois e `null` para id desconhecido, vazio ou não-string
- [X] T010 [P] [US2] Em `tests/unit/components/part-usage-bar.test.tsx`, adicionar casos de `percentBase="limit"`: tooltip `parts.percentOfLimit` e nome acessível `parts.toggleOfLimit`; sem o prop (padrão `"revenue"`), os textos atuais não mudam
- [X] T011 [P] [US2] Em `tests/unit/components/actual-expense-list.test.tsx`, adicionar o modo casal (`couple={{ people }}`, itens `CoupleControlExpense` com `source: "couple"` e `paidByUserId`): cada linha mostra "Pago por {primeiro nome}" com o ponto de cor (`aria-hidden`, classe de `USER_COLOR_BG_CLASSES[color]`) e sem o coração/rótulo "Gasto do casal"; sem `couple`, o comportamento atual (coração, sem lápis nem lixeira em `source = "couple"`) fica igual (FR-015)
- [X] T012 [P] [US2] Escrever `tests/unit/components/payer-filter.test.tsx`: `role="group"` com nome `coupleControl.payerLabel`; três botões (`coupleControl.allPayers`, eu, outro) com `aria-pressed` refletindo o valor; cada pessoa com o primeiro nome visível e o ponto de cor; clicar chama `onChange(userId | null)`; classes de alvo ≥ 44 px
- [X] T013 [P] [US2] Escrever `tests/unit/components/couple-control-dashboard.test.tsx` no padrão de `tests/unit/components/control-dashboard.test.tsx`: começa em "Todos" com os gastos dos dois; escolher uma pessoa filtra lista, resumo, barras e gráfico, e os limites (`presentLimitCents`, `partLimitCents`) continuam iguais; o filtro se soma à categoria e à parte ativa; pessoa sem gastos → uso zerado e `control.empty`; `PartUsageBar` recebe `percentBase="limit"`; o valor de quem pagou viaja em `useLocaleSwitchCarry("coupleControl.payer", …)` e um id inválido volta a "Todos"
- [X] T014 [P] [US2] Escrever `tests/integration/couple-control.queries.test.ts` no padrão de `tests/integration/couple-home.queries.test.ts`, com os casos de contracts/server-actions.md: sem casal → `null`; casal sem planejamento do mês ou não confirmado → `{ status: "unplanned" }`; confirmado → `status: "open"` com os gastos dos dois membros do mês (ordem `spentOn` desc, `createdAt` desc), `paidByUserId` = autor, sem gasto individual, sem gasto de outro casal, sem gasto de outro mês; `partLimitCents` = soma por grupo dos planejados (metas fora); `presentLimitCents` = soma dos dois; `people` com o usuário primeiro

### Implementation for User Story 2

- [X] T015 [P] [US2] Criar `src/lib/couple-control.ts` com os tipos `CoupleControlPerson` (`userId`, `firstName`, `color: UserColor`, `isMe`) e `CoupleControlExpense = ActualExpenseItem & { source: "couple"; paidByUserId: string }` e as funções puras `getCouplePartPercentages`, `filterByPayer`, `parsePayer`, exatamente como em data-model.md ("Regras derivadas"). Faz T009 passar
- [X] T016 [P] [US2] Em `src/lib/part-labels.ts`, aceitar a base (`"revenue" | "limit"`) em `partPercentLabel` e `partToggleLabel` (padrão `"revenue"`), usando `parts.percentOfLimit` / `parts.toggleOfLimit` com `"limit"`. Em `src/features/control/components/part-usage-bar.tsx`, novo prop `percentBase?: "revenue" | "limit"` (padrão `"revenue"`) repassado aos rótulos; em `src/features/control/components/month-overview.tsx`, prop opcional `percentBase` repassado ao `PartUsageBar`. Faz T010 passar
- [X] T017 [US2] Criar `src/features/couple-control/queries.ts` (`import "server-only"`) com `getCoupleControlData(userId, today)` e o tipo `CoupleControlData` de data-model.md: `getCoupleContext(userId)` (null → `null`); planejamento do casal do mês de `today` (`getCurrentPlanningMonth`/a mesma leitura usada pela aba Casal em `src/features/couple-home/queries.ts`) com `confirmedAt` nulo ou ausente → `{ status: "unplanned" }`; senão categorias (mesma fonte de `getControlData`), `people` de `getCouplePlanningPeople(userId)` mapeado para `CoupleControlPerson` (eu primeiro), gastos de `coupleActualExpense` por `coupleId` e intervalo do mês ordenados `spentOn desc, createdAt desc` no formato `ActualExpenseItem` de `src/features/control/queries.ts` (reaproveitar o mapeamento existente) + `paidByUserId: userId`, `partLimitCents` pela soma em centavos dos `CouplePlannedExpense` por grupo (`essentials`, `free`; metas fora), `presentLimitCents` = soma, `partPercentages = getCouplePartPercentages(partLimitCents)`. Faz T014 passar (onde houver banco)
- [X] T018 [US2] Em `src/features/control/components/actual-expense-list.tsx`, prop opcional `couple?: { people: CoupleControlPerson[] }`: com ele, cada linha mostra o selo de quem pagou (ponto `USER_COLOR_BG_CLASSES[person.color]` com `aria-hidden` + `t("coupleControl.paidBy", { name: person.firstName })`) no lugar do coração, resolvendo a pessoa por `paidByUserId`. Sem `couple`, nada muda. Atualizar o comentário do componente. Faz T011 passar (a edição no modo casal é da US3)
- [X] T019 [P] [US2] Criar `src/features/couple-control/components/payer-filter.tsx` (`"use client"` justificado: botões alternáveis com estado do pai) com props `people`, `value: string | null`, `onChange`, conforme contracts/ui.md ("PayerFilter"): grupo de três botões `aria-pressed`, ≥ 44 × 44 px, ponto de cor + primeiro nome. Faz T012 passar
- [X] T020 [US2] Criar `src/features/couple-control/components/couple-control-dashboard.tsx` (`"use client"` justificado) espelhando `src/features/control/components/control-dashboard.tsx`: cabeçalho com `formatMonth(today)`, `PayerFilter` e seletor de categoria; estado `payer` (null), categoria e parte ativa; ordem dos filtros quem pagou → categoria → parte (`filterByPayer` antes dos filtros existentes); `MonthOverview` com os gastos filtrados, os limites do casal sem mudança e `percentBase="limit"`; lista `ActualExpenseList` com `couple={{ people }}`; `useLocaleSwitchCarry("control.part", …)` e `useLocaleSwitchCarry("coupleControl.payer", …)` com `parsePayer` na volta. Se a lógica de filtro for idêntica à do `ControlDashboard`, extrair o trecho comum em vez de copiar. Faz T013 passar
- [X] T021 [US2] Criar `src/app/[lang]/control/couple/page.tsx` (Server Component, no layout de `src/app/[lang]/control/page.tsx`): `requireUserId()`, `getToday(new Date())`, `getCoupleControlData`; `null` → `redirect` à Home com `HOME_INDIVIDUAL_SEARCH`; `unplanned` → `AppHeader` + título `coupleControl.title` + `UnplannedMonthCard` com `href={COUPLE_PLANNING_PATH}` (o mesmo da aba Casal); `open` → `AppHeader` + título + `CoupleControlDashboard` (o card de registro entra no T031). Comentário em português com FR-005/FR-006
- [X] T022 [US2] Revalidação dos limites e dos gastos (research R7): em `src/features/couple-planning/actions.ts`, `revalidateCouplePlanPage()` e as actions que mudam o planejado (`saveCouplePlannedExpenses`, `confirmCouplePlanning` e as das linhas 97–99/178–180/210–211) passam a chamar também `revalidatePath(COUPLE_CONTROL_ROUTE, "page")`; em `createCoupleActualExpense` (`src/features/couple-home/actions.ts`), idem
- [ ] T023 [US2] Validar os cenários 3, 4 e 7 do quickstart.md: "Pago por {nome}" em cada gasto, limite = essenciais + livres, usado = soma dos dois = total da aba Casal (SC-002, SC-003), filtros e troca de idioma, redirecionamento sem casal e convite sem planejamento

**Checkpoint**: Controle do casal visível e filtrável (só leitura)

---

## Phase 5: User Story 3 - Registrar, editar e apagar gastos no Controle do casal (Priority: P2)

**Goal**: formulário de registro no Controle do casal e edição/exclusão por qualquer membro (FR-011 a FR-015)

**Independent Test**: registrar pelo Controle do casal; editar e apagar um gasto do outro membro; conferir Controle do casal, aba Casal e Controle individual do autor (com coração, sem lápis)

### Tests for User Story 3 ⚠️

- [ ] T024 [P] [US3] Em `tests/integration/couple-home.actions.test.ts`, adicionar os casos de contracts/server-actions.md: `updateCoupleActualExpense` — sem sessão → `UNAUTHENTICATED`; `id` não-uuid → `NOT_FOUND`; usuário sem casal → `NOT_FOUND`; membro de outro casal → `NOT_FOUND` e linha intacta; dados inválidos → `VALIDATION`; categoria inexistente → `VALIDATION` em `categoryId`; membro edita gasto do outro → valores novos, `userId` e `coupleId` originais. `deleteCoupleActualExpense` — sem sessão; não membro → linha continua; membro apaga gasto do outro → `ok()` e linha some. `createCoupleActualExpense` continua passando
- [ ] T025 [P] [US3] Em `tests/unit/components/actual-expense-list.test.tsx`, no modo casal: todas as linhas têm lápis e lixeira (inclusive de outro membro); confirmar a exclusão chama `deleteCoupleActualExpense(id)` (mock de `@/features/couple-home/actions`); `NOT_FOUND` mostra a mensagem genérica e chama `router.refresh()` (research R10)
- [ ] T026 [P] [US3] Em `tests/unit/components/actual-expense-form.test.tsx`, adicionar `mode="edit"` com `target="couple"`: salvar chama `updateCoupleActualExpense(id, input)` e não `updateActualExpense`; erros de validação iguais aos do individual (valor zerado, sem categoria, data fora do mês); `NOT_FOUND` → mensagem genérica + `router.refresh()`
- [ ] T027 [P] [US3] Em `tests/unit/components/actual-expense-sheet.test.tsx`, com o provider em `target="couple"`, `openEdit` de um item `source = "couple"` abre o painel de edição; com `target="individual"`, continua ignorando itens do casal (FR-015)

### Implementation for User Story 3

- [ ] T028 [US3] Em `src/features/couple-home/actions.ts`, criar `updateCoupleActualExpense(id, input)` e `deleteCoupleActualExpense(id)` conforme contracts/server-actions.md: `authenticatedAction` → `isValidId(id)` (senão `NOT_FOUND`) → `getCoupleContext(userId)` (null → `NOT_FOUND`) → no update, `parseActualExpenseInput(input)` (T004) e `prisma.coupleActualExpense.updateMany({ where: { id, coupleId }, data })` com `data` só de `name`, `amount`, `categoryId`, `spentOn`, `part`; no delete, `deleteMany({ where: { id, coupleId } })`; `count === 0` → `NOT_FOUND`; revalidar `HOME_ROUTE`, `CONTROL_ROUTE` e `COUPLE_CONTROL_ROUTE` (`"page"`). Atualizar o comentário do topo do arquivo (FR-021 da spec 014 substituído pelo FR-019 da 016). Faz T024 passar (onde houver banco)
- [ ] T029 [US3] Em `src/features/control/components/actual-expense-form.tsx`, no `mode="edit"` com `target="couple"`, salvar por `updateCoupleActualExpense`; passar `onErrorCode` ao `runAction`/`handleActionResult` para chamar `router.refresh()` em `NOT_FOUND`. Individual sem mudança. Faz T026 passar
- [ ] T030 [US3] Em `src/features/control/components/actual-expense-sheet.tsx`, `openEdit` passa a abrir itens `source = "couple"` quando o provider está em `target="couple"` (e o formulário do painel recebe `target`); no individual continua só `source = "personal"`. Faz T027 passar
- [ ] T031 [US3] Em `src/features/control/components/actual-expense-list.tsx`, no modo casal, mostrar lápis e lixeira em todas as linhas: o lápis abre a edição inline com `ActualExpenseForm mode="edit" target="couple"` (desktop) ou `sheet.openEdit` (celular); a lixeira usa o diálogo de confirmação existente chamando `deleteCoupleActualExpense`, com `router.refresh()` em `NOT_FOUND`. Faz T025 passar
- [ ] T032 [US3] Em `src/app/[lang]/control/couple/page.tsx`, no estado `open`, envolver em `ActualExpenseSheetProvider categories={…} target="couple"`, adicionar o `aside` "Registrar gasto do casal" (`t("couple.home.registerTitle")`) com `ActualExpenseForm mode="create" target="couple"` (≥ 720 px) e `RegisterExpenseButton target="couple"` abaixo de 720 px, como em `src/app/[lang]/control/page.tsx`
- [ ] T033 [US3] Validar os cenários 5 e 6 do quickstart.md: registrar pelo card e pelo botão fixo a 360 px; A edita e apaga o gasto de B ("Pago por B" mantido); mudança nos três lugares (SC-004); concorrência → erro e lista atualizada

**Checkpoint**: Controle do casal completo

---

## Phase 6: User Story 4 - Chegar às páginas do casal (Priority: P3)

**Goal**: atalhos da aba Casal levam às páginas do casal (FR-017)

**Independent Test**: na aba Casal, "Acessar planejamento" → `/planning/couple` e "Ver controle completo" → `/control/couple`; na aba Individual, os destinos individuais

### Tests for User Story 4 ⚠️

- [ ] T034 [P] [US4] Em `tests/unit/components/home-shortcuts.test.tsx`, trocar os casos de `showControl` por `controlHref`: padrão `CONTROL_PATH`; `controlHref={COUPLE_CONTROL_PATH}` leva a `/control/couple`; `controlHref={null}` esconde o atalho

### Implementation for User Story 4

- [ ] T035 [US4] Em `src/features/home/components/home-shortcuts.tsx`, trocar `showControl` por `controlHref?: string | null` (padrão `CONTROL_PATH`; `null` esconde). Em `src/app/[lang]/page.tsx`, a aba Casal passa `planningHref={COUPLE_PLAN_PAGE_PATH}` e `controlHref={COUPLE_CONTROL_PATH}`. Rodar `grep -rn "showControl" src tests` e corrigir o resto. Faz T034 passar

**Checkpoint**: todas as histórias funcionando

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T036 [P] Escrever `tests/unit/specs/016-couple-pages.spec.test.ts` no padrão de `tests/unit/specs/015-planning-journey.spec.test.ts`, rastreável à spec 016: FR-001 (`parseCouplePlanTab` em módulo comum, todas as combinações), FR-009/FR-010a (`getCouplePartPercentages`, `filterByPayer`, `parsePayer`), FR-010 (lista no modo casal com nome + cor), FR-015 (lista sem `couple` sem edição para gastos do casal), FR-017 (atalhos). (O plano cita `couple-pages.test.tsx`; segue-se a convenção `NNN-nome.spec.test.ts` da pasta)
- [ ] T037 [P] Docs: em `specs/014-couple-home/spec.md`, nota no FR-021 de que foi substituído pelo FR-019 da spec 016; em `specs/015-planning-journey/spec.md`, nota no FR-015c de que a página do casal teve o erro de aba corrigido na 016
- [ ] T038 Rodar `npx vitest run tests/unit`, `npx tsc --noEmit` e `npm run lint`; validar o cenário 8 e 9 do quickstart.md (atalhos, temas claro/escuro, 360 px sem rolagem horizontal). Registrar no relatório que `tests/integration/couple-home.actions.test.ts` e `tests/integration/couple-control.queries.test.ts` não rodaram (sem banco de teste)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências.
- **Foundational (Phase 2)**: depende do Setup e bloqueia todas as histórias. T002, T003 e T004 são
  independentes entre si.
- **US1 (Phase 3)**: na prática não depende de nenhuma tarefa da Phase 2 e pode começar logo depois
  do Setup.
- **US2 (Phase 4)**: depende da Phase 2 (T002 rotas, T003 textos).
- **US3 (Phase 5)**: depende da US2 (página T021, lista T018) e do T004 (helper de validação).
- **US4 (Phase 6)**: depende do T002; a página de destino vem da US2.
- **Polish (Phase 7)**: depende de todas as histórias.

### Within Each User Story

- Testes primeiro (vermelho), depois funções puras, query, actions, componentes e página.
- Cada tarefa de implementação diz qual teste faz passar.
- Arquivos tocados por mais de uma tarefa (fazer em sequência): `actual-expense-list.tsx` (T018 →
  T031), `control/couple/page.tsx` (T021 → T032), `couple-home/actions.ts` (T004 → T022 → T028),
  `actual-expense-list.test.tsx` (T011 → T025).

### Parallel Opportunities

- Phase 2: T002, T003 e T004 em paralelo.
- US1 inteira pode andar em paralelo com a US2 (arquivos diferentes).
- US2: T009–T014 em paralelo; depois T015, T016 e T019 em paralelo; T017, T018 e T020 em seguida.
- US3: T024–T027 em paralelo; T029 e T030 em paralelo depois do T028.
- US4 (T034–T035) em paralelo com a US3.

---

## Parallel Example: User Story 2

```bash
# Testes da US2 juntos:
Task: "tests/unit/lib/couple-control.test.ts"
Task: "tests/unit/components/part-usage-bar.test.tsx (percentBase)"
Task: "tests/unit/components/payer-filter.test.tsx"
Task: "tests/unit/components/couple-control-dashboard.test.tsx"
Task: "tests/integration/couple-control.queries.test.ts"

# Depois, em paralelo:
Task: "src/lib/couple-control.ts"
Task: "src/features/control/components/part-usage-bar.tsx + part-labels.ts"
Task: "src/features/couple-control/components/payer-filter.tsx"
```

---

## Implementation Strategy

### MVP First

1. Phase 1 + Phase 2.
2. Phase 3 (US1): corrige o erro do Planejamento do casal — entrega imediata e pequena.
3. **STOP and VALIDATE**: as cinco combinações de `?tab=` abrem.

### Incremental Delivery

1. US1 → página do casal abre (commit).
2. US2 → Controle do casal em leitura, com filtros (commit).
3. US3 → registrar, editar e apagar (commit).
4. US4 → atalhos (commit).
5. Polish → teste da spec, notas nas specs anteriores, validação final.

---

## Notes

- [P] = arquivos diferentes, sem dependência pendente.
- Commit ao fim de cada tarefa ou grupo lógico, no formato `tipo(escopo): descrição [T###]`.
- Integração escrita mas não executada neste ambiente: dizer isso no commit e no relatório.
