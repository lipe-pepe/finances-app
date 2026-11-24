# Contract: Server Actions e consultas

**Feature**: `010-monthly-planning`

Tipos comuns (`ActionResult`, `ActionError`) e regras gerais: os de
`specs/001-financial-planning/contracts/server-actions.md` e da feature 008 (`locale` na entrada,
mensagens como chaves). Cada action alterada MUST ter teste de integração cobrindo o mês atual, a
tentativa em mês fechado e o caso sem sessão.

## Regra comum de mês

`month = getCurrentPlanningMonth(new Date())`, calculado **dentro** da action (nunca vindo do
cliente). Entradas e assinaturas públicas **não mudam**: o cliente não envia mês.

## Ganhos, gastos planejados e metas

| Action | Mudança |
|---|---|
| `createIncome`, `createExpense`, `createGoal` | grava `month` = mês atual |
| `updateIncome`, `updateExpense`, `updateGoal` | `updateMany({ where: { id, userId, month } })`; 0 linhas → `NOT_FOUND` (item de mês fechado, de outro usuário ou inexistente) |
| `deleteIncome`, `deleteExpense`, `deleteGoal` | `deleteMany({ where: { id, userId, month } })`; 0 linhas → `NOT_FOUND` |

Revalidação: a mesma da feature 008 (`/[lang]/planning` e, para gastos planejados,
`/[lang]/control`).

## Divisões — `src/features/allocation/actions.ts`

| Action | Mudança |
|---|---|
| `saveAllocation` | lê e grava `allocations` por `(userId, month)`; o reajuste proporcional das partes (feature 006) usa a linha do mês atual |
| `savePresentSplit` | `upsert` em `(userId, month)`; a validação "soma das partes ≤ Momento Presente" usa o Momento Presente do mês atual (padrão 50 sem linha) |

## Consultas — `src/features/planning/queries.ts`

| Função | Retorno | Regras |
|---|---|---|
| `getPlanningData(userId, month)` | `PlanningData` (+ `month`, `hasPlanning`) | tudo filtrado por `userId` e `month`; sem `allocations` → divisão padrão |
| `getMonthLimits(userId, month)` | `MonthLimits` | receita e porcentagens do mês; usado pelo Controle e pela Home (009) |
| `getPlanningMonths(userId)` | `PlanningMonths` | meses distintos com ganho, decrescente; `firstPlannedMonth` |

`getControlData(userId, today)` (`src/features/control/queries.ts`) passa a obter os limites com
`getMonthLimits(userId, toPlanningMonth(today))`; o resto não muda.

## Casos de teste obrigatórios (integração)

1. Em 2026-11-13: `createIncome` grava `month = 2026-11-01`.
2. Avançar para 2026-12-02: `getPlanningData(user, "2026-12-01")` vem sem itens, divisão 50/0/0,
   `hasPlanning = false`; `getPlanningData(user, "2026-11-01")` continua igual.
3. Em dezembro: `updateIncome`/`deleteIncome` de um ganho de novembro → `NOT_FOUND` e a linha não muda
   (idem expenses e goals).
4. Em dezembro: `saveAllocation(60)` cria a linha de dezembro e não altera a de novembro.
5. `getPlanningMonths` com ganhos em novembro e dezembro → `["2026-12-01", "2026-11-01"]`,
   `firstPlannedMonth = "2026-11-01"`; sem ganhos → `[]` e `null`.
6. `getControlData` em dezembro sem ganhos → limites zerados; com ganho em dezembro → limites do mês.
7. Sem sessão → `UNAUTHENTICATED` em todas as actions alteradas.
8. Usuário B não lê nem altera o planejamento do usuário A em nenhum mês.
