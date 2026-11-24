---

description: "Task list for feature 010-monthly-planning"
---

# Tasks: Planejamento por mês

**Input**: Design documents from `/specs/010-monthly-planning/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md,
contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II): unitário para cada comportamento novo ou
alterado, um teste rastreável à spec (T033) e integração para cada action e consulta alterada
(casos 1–8 de contracts/server-actions.md). Escrever os testes antes e vê-los falhar. Os testes de
integração só rodam com o Supabase local (Docker); sem ele, registrar isso no commit e no relatório.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Include exact file paths in descriptions

## Convenções obrigatórias para todas as tarefas

- Antes do primeiro commit, `git branch --show-current` MUST mostrar `010-monthly-planning`.
- Identificadores em inglês, comentários em português, textos de UI pelos dicionários
  (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, mesma chave nos dois) (Princípio I, feature 008).
- O mês do planejamento MUST ser calculado no servidor com `getCurrentPlanningMonth(new Date())`;
  nunca vem do cliente; as assinaturas públicas das actions não mudam.
- Toda consulta Prisma a dados de planejamento filtra por `userId` **e** `month` (Princípio V).
- `month` é sempre `"YYYY-MM-01"` (string ISO) na aplicação e `DATE` no banco, convertido com
  `toDbDate`/`fromDbDate` de `src/lib/calendar.ts`.
- Commits `tipo(escopo): descrição [T###]` (≤ 72 caracteres), com testes unitários,
  `npx tsc --noEmit` e lint passando.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: regras puras de mês

- [X] T001 [P] Escrever `tests/unit/lib/planning-month.test.ts`: `toPlanningMonth("2026-11-13")` → `"2026-11-01"`; `getCurrentPlanningMonth(new Date("2026-12-01T02:30:00Z"))` → `"2026-11-01"` (ainda 30/11 em São Paulo) e `new Date("2026-12-01T03:30:00Z")` → `"2026-12-01"`; `isClosedMonth("2026-10-01", "2026-11-01")` → `true`, `("2026-11-01", "2026-11-01")` → `false`; `formatPlanningMonth("2026-11-01", "pt-BR")` → `"Novembro de 2026"` e `("en-US")` → `"November 2026"`; `monthInSentence("2026-12-01", "pt-BR")` → `"dezembro"` e `("en-US")` → `"December"`
- [X] T002 Implementar `src/lib/planning-month.ts` (`toPlanningMonth`, `getCurrentPlanningMonth` usando `getToday` de `src/lib/calendar.ts`, `isClosedMonth` por comparação de strings ISO, `formatPlanningMonth` = `formatMonthLabel`, `monthInSentence(month, locale)` = só o nome do mês, em minúscula em pt-BR) até T001 passar; fazer `dateHint` de `src/lib/control-labels.ts` reaproveitar a regra de minúscula do helper (testes de `tests/unit/lib/control-labels.test.ts` continuam verdes)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: banco, migração e helpers de teste com `month`

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 Em `prisma/schema.prisma`, acrescentar `month DateTime @db.Date` (comentário em português: "dia 1 do mês do planejamento") em `Income`, `Expense`, `Goal` e `Allocation`; em `Allocation`, trocar `@id` de `userId` por `@@id([userId, month])`; em `Income`, `Expense` e `Goal`, trocar `@@index([userId, createdAt])` por `@@index([userId, month])`; rodar `npx prisma generate`
- [X] T004 Escrever `prisma/migrations/20261114000000_monthly_planning/migration.sql` (data-model.md): `ADD COLUMN "month" DATE NOT NULL DEFAULT '2026-11-01'` nas 4 tabelas e depois `ALTER COLUMN "month" DROP DEFAULT`; troca da PK de `allocations` para `("user_id", "month")`; troca dos índices; `CHECK (EXTRACT(DAY FROM "month") = 1)` nas 4 tabelas; função `current_planning_month()` `STABLE` = `date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')::date`; `DROP POLICY` + `CREATE POLICY` das 12 políticas de escrita (`*_insert_own`, `*_update_own`, `*_delete_own` de `incomes`, `expenses`, `goals`, `allocations`) com `auth.uid() = "user_id" AND "month" >= current_planning_month()`; políticas de SELECT inalteradas; comentários em português explicando a data fixa (todos os dados atuais são de novembro de 2026). Aplicar com `npm run db:migrate` e `npm run db:deploy:test` quando houver banco local
- [X] T005 Atualizar os helpers de `tests/setup/db.ts`: `createExpenseRow`, `setAllocation` e novos `createIncomeRow`/`createGoalRow` aceitam `month` (padrão `"2026-11-01"`), gravando com `toDbDate`; ajustar os testes de integração existentes que criam linhas direto pelo Prisma (`tests/integration/*.test.ts`) para informar `month`
- [X] T006 Rodar `npx tsc --noEmit` e corrigir todos os pontos que o novo campo obrigatório quebra **sem mudar comportamento ainda** (as actions passam a gravar `month: getCurrentPlanningMonth(new Date())`; consultas ainda sem filtro por mês), com testes unitários verdes

**Checkpoint**: banco com `month`; app funcionando como antes.

---

## Phase 3: User Story 1 - Planejar o mês atual (Priority: P1) 🎯 MVP

**Goal**: o Planejamento e o Controle leem e gravam só o mês atual; a página mostra o mês.

**Independent Test**: quickstart passos 1–2.

### Tests

- [X] T007 [P] [US1] Em `tests/integration/planning.queries.test.ts`: `getPlanningData(user, "2026-11-01")` traz só itens e divisão de novembro (criar também itens de outubro com `month: "2026-10-01"` e conferir que não aparecem); devolve `month` e `hasPlanning`; sem linha em `allocations` → `essentialPercentage` 50, educação 0, livre 0
- [X] T008 [P] [US1] Em `tests/integration/incomes.actions.test.ts`, `expenses.actions.test.ts`, `goals.actions.test.ts` e `allocation.actions.test.ts` (com `vi.setSystemTime(new Date("2026-11-13T12:00:00-03:00"))`): criar grava `month = 2026-11-01` (caso 1 do contrato); `saveAllocation`/`savePresentSplit` fazem upsert em `(userId, "2026-11-01")`
- [X] T009 [P] [US1] Em `tests/integration/control.queries.test.ts`: `getControlData(user, "2026-11-13")` usa só ganhos e divisão de novembro (ganho de outubro não entra na receita)
- [X] T010 [P] [US1] Em `tests/unit/components/planning-month-header.test.tsx` (ou no teste da página): o mês planejado aparece abaixo do título como "Novembro de 2026" em pt-BR e "November 2026" em en-US

### Implementation

- [X] T011 [US1] Em `src/features/planning/queries.ts`: `getPlanningData(userId, month)` filtra `incomes`, `expenses`, `goals` por `{ userId, month }` e lê `allocations` por `userId_month`; acrescenta `month` e `hasPlanning` (ao menos um ganho) a `PlanningData`; criar `getMonthLimits(userId, month)` com o cálculo de receita, porcentagens e limites hoje em `src/features/control/queries.ts` (`MonthLimits` de data-model.md); até T007 passar
- [X] T012 [US1] Em `src/features/control/queries.ts`, obter os limites com `getMonthLimits(userId, toPlanningMonth(today))`; até T009 passar
- [X] T013 [US1] Em `src/features/incomes/actions.ts`, `src/features/expenses/actions.ts`, `src/features/goals/actions.ts`: `create*` grava `month: toDbDate(getCurrentPlanningMonth(new Date()))`; em `src/features/allocation/actions.ts`, `readCurrentSplit` e os dois `upsert` usam a chave `userId_month` do mês atual; até T008 passar
- [X] T014 [US1] Em `src/app/[lang]/planning/page.tsx`: chamar `getPlanningData(userId, getCurrentPlanningMonth(new Date()))` e mostrar abaixo do título o mês com `planning.monthLabel` (`{month}` = `formatPlanningMonth`, `text-muted-foreground`); acrescentar `planning.monthLabel` aos dois dicionários; até T010 passar
- [X] T015 [US1] Conferir que nenhuma outra leitura de `incomes`/`expenses`/`goals`/`allocations` ficou sem filtro de mês: `grep -rn "prisma\.\(income\|expense\|goal\|allocation\)" src` só mostra chamadas com `month`

**Checkpoint**: US1 completa.

---

## Phase 4: User Story 2 - Começar um mês novo (Priority: P1)

**Goal**: mês novo vazio, divisão padrão, mensagem "Faça o planejamento de <mês>", Controle com
limites zerados.

**Independent Test**: quickstart passos 3–4.

- [X] T016 [P] [US2] Teste de integração da virada em `tests/integration/planning.queries.test.ts` (caso 2 do contrato): dados em novembro; com `vi.setSystemTime` em `2026-12-02T12:00:00-03:00`, `getPlanningData(user, "2026-12-01")` sem itens, divisão 50/0/0 e `hasPlanning = false`; novembro inalterado; `createIncome` em dezembro grava `month = 2026-12-01` e torna `hasPlanning` verdadeiro (FR-006)
- [X] T017 [P] [US2] Teste de integração em `tests/integration/control.queries.test.ts` (caso 6): `getControlData` em dezembro sem ganhos → `presentLimitCents` e limites das partes = 0; com ganho em dezembro → limites do mês
- [X] T018 [P] [US2] Teste de integração em `tests/integration/allocation.actions.test.ts` (caso 4): em dezembro, `saveAllocation({ essentialPercentage: 60 })` cria a linha de dezembro sem alterar a de novembro; o reajuste das partes parte do padrão (sem linha de dezembro)
- [X] T019 [P] [US2] Teste unitário em `tests/unit/components/plan-month-notice.test.tsx`: o aviso mostra "Faça o planejamento de dezembro" (pt-BR) e "Plan December" (en-US), tem `role="status"` e **nenhum** botão
- [X] T020 [US2] Criar o aviso em `src/features/planning/components/plan-month-notice.tsx` (Server Component, `async`, usa `getI18n` e `monthInSentence`; bloco com borda tracejada neutra por tokens, `role="status"`) e acrescentar `planning.planMonth` (`"Faça o planejamento de {month}"` / `"Plan {month}"`) aos dois dicionários; até T019 passar
- [X] T021 [US2] Em `src/app/[lang]/planning/page.tsx`, renderizar o aviso entre o título e as abas quando `!data.hasPlanning`; conferir T016–T018 verdes

**Checkpoint**: US2 completa.

---

## Phase 5: User Story 3 - Preservar o planejamento de meses fechados (Priority: P1)

**Goal**: nenhuma escrita em mês fechado, nem pela tela nem pela API.

**Independent Test**: quickstart passo 5.

- [X] T022 [P] [US3] Testes de integração (caso 3 do contrato) em `tests/integration/incomes.actions.test.ts`, `expenses.actions.test.ts` e `goals.actions.test.ts`: com o relógio em dezembro, `update*` e `delete*` de um item de novembro → `NOT_FOUND` e a linha continua igual; o mesmo item editado em novembro funciona
- [X] T023 [P] [US3] Teste de integração do RLS em `tests/integration/planning.rls.test.ts` (novo): com o cliente Supabase da sessão do usuário A (como em `tests/integration/profile.actions.test.ts`), inserir em `incomes` com `month` de um mês anterior ao mês real do banco e alterar/apagar uma linha de mês anterior → recusado; no mês real → aceito; usuário A não altera linha de B em nenhum mês (caso 8)
- [X] T024 [US3] Em `src/features/incomes/actions.ts`, `src/features/expenses/actions.ts` e `src/features/goals/actions.ts`, `update*`/`delete*` usam `where: { id, userId, month: toDbDate(getCurrentPlanningMonth(new Date())) }` (0 linhas → `NOT_FOUND`, comentário em português citando FR-009); até T022 passar; T023 passa com a migração de T004

**Checkpoint**: US3 completa.

---

## Phase 6: User Story 4 - Manter o que cada usuário já planejou (Priority: P1)

**Goal**: migração sem perda; tudo em novembro de 2026.

**Independent Test**: quickstart passo 1 e a conferência abaixo.

- [X] T025 [US4] Teste de integração em `tests/integration/monthly-planning.migration.test.ts`: depois de `db:deploy:test`, conferir no banco de teste que `incomes`, `expenses`, `goals` e `allocations` têm a coluna `month` `NOT NULL`, sem default, a PK de `allocations` é `(user_id, month)` e a CHECK de dia 1 recusa `2026-11-15`
- [ ] T026 [US4] Validar a migração num banco de dev com dados reais de antes (quickstart, pré-requisitos): `SELECT MIN(created_at), MAX(created_at)` nas três tabelas confirma novembro de 2026; depois de migrar, contagens e somas de `amount` por usuário iguais às de antes; nenhuma linha criada para usuários sem dados (FR-012–FR-014). Registrar o resultado no relatório final

**Checkpoint**: US4 completa.

---

## Phase 7: User Story 5 - Saber quais meses têm planejamento (Priority: P2)

**Goal**: consultas para a feature 009.

**Independent Test**: caso 5 do contrato.

- [X] T027 [P] [US5] Teste de integração em `tests/integration/planning.queries.test.ts` (caso 5): ganhos em novembro e dezembro → `getPlanningMonths(user)` = `{ months: ["2026-12-01", "2026-11-01"], firstPlannedMonth: "2026-11-01" }`; mês só com gastos planejados (sem ganho) não aparece; sem ganhos → `{ months: [], firstPlannedMonth: null }`; usuário B não vê meses de A
- [X] T028 [US5] Implementar `getPlanningMonths(userId)` em `src/features/planning/queries.ts` (`groupBy`/`findMany distinct` de `incomes.month` com `where: { userId }`, ordem decrescente, convertido com `fromDbDate`) até T027 passar

**Checkpoint**: US5 completa.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T029 [P] Rodar a varredura de textos fixos e a paridade de dicionários (`tests/unit/i18n/`) com as chaves novas; temas claro/escuro e 360 px do aviso conferidos no código (tokens e `flex-wrap`)
- [X] T030 [P] Atualizar o README: planejamento por mês, mês atual editável, meses fechados só leitura, migração para novembro de 2026
- [X] T031 [P] Atualizar `specs/009-home-dashboard/spec.md` (seção Depends on) só se algum nome de consulta mudou em relação a contracts/server-actions.md desta feature
- [ ] T032 Revisar a migração com `npx prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma` (quando houver shadow database) para confirmar que o schema e a migração batem
- [X] T033 Criar `tests/unit/specs/010-monthly-planning.spec.test.ts` (rastreável à spec): FR-001/002 (`toPlanningMonth`, `formatPlanningMonth`), FR-005 (divisão padrão 50/0/0 via `DEFAULT_ESSENTIAL_PERCENTAGE`), FR-006 (regra de ganho, em função pura `hasPlanningFromIncomes(count)` se útil), FR-007 (`planning.planMonth` nos dois idiomas, sem chave de cópia), FR-009 (`isClosedMonth`), FR-012 (a migração usa `2026-11-01`: ler o arquivo SQL)
- [ ] T034 Rodar `npm run test:unit`, `npm run test:integration`, `npx tsc --noEmit`, `npm run lint`, `npm run build` e o quickstart (passos 1–6); registrar no relatório o que não pôde ser executado

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 → T002.
- **Foundational (Phase 2)**: depende de T002; T003 → T004 → T005 → T006. Bloqueia todas as histórias.
- **US1 (Phase 3)**: depende da Phase 2.
- **US2 (Phase 4)**: depende de T011 (`getPlanningData` por mês) e T013.
- **US3 (Phase 5)**: depende de T013 (actions já gravando `month`).
- **US4 (Phase 6)**: depende de T004; pode rodar em paralelo com US1–US3.
- **US5 (Phase 7)**: depende de T011.
- **Polish (Phase 8)**: depende das histórias desejadas.

### Within Each User Story

- Testes escritos e falhando antes da implementação.
- US1: T007–T010 → T011 → T012/T013 → T014 → T015.
- US2: T016–T019 → T020 → T021.
- US3: T022/T023 → T024.

### Parallel Opportunities

- US1: T007, T008, T009 e T010 em paralelo.
- US2: T016, T017, T018 e T019 em paralelo.
- US3: T022 e T023 em paralelo.
- US4 inteira em paralelo com US1–US3 (só depende da migração).
- Polish: T029–T031 em paralelo.

---

## Parallel Example: User Story 1

```bash
Task: "getPlanningData por mês em tests/integration/planning.queries.test.ts (T007)"
Task: "create* grava month nos testes de actions (T008)"
Task: "getControlData por mês em tests/integration/control.queries.test.ts (T009)"
Task: "Mês planejado na página (T010)"
```

---

## Implementation Strategy

### MVP First

1. Setup + Foundational (banco com `month`, app como antes)
2. US1 + US3 (planejar o mês atual e proteger meses fechados) → **PARAR e VALIDAR**: quickstart 1, 2 e 5
3. US2 (mês novo) e US4 (migração validada)

### Incremental Delivery

1. Phase 2 → coluna `month`, comportamento igual
2. US1 → leitura/escrita por mês, mês no título
3. US3 → meses fechados imutáveis
4. US2 → mês novo vazio com o aviso
5. US4 → migração conferida com dados reais
6. US5 → consultas para a Home (009)
7. Polish

---

## Notes

- [P] tasks = arquivos diferentes, sem dependências pendentes.
- A migração muda a PK de `allocations` e as políticas RLS: aplicar no banco remoto só com backup e
  pedido explícito do usuário (`npm run db:deploy`).
- A feature 009 (Home) depende de `getMonthLimits` e `getPlanningMonths` desta feature.
