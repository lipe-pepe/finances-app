# Contract: Server Actions e consultas

**Feature**: `009-home-dashboard`

Tipos comuns: os de `specs/001-financial-planning/contracts/server-actions.md` e da feature 008.

## Consultas — `src/features/home/queries.ts` (novo, `server-only`)

| Função | Retorno | Regras |
|---|---|---|
| `getHomeMonths(userId, today)` | `string[]` | `firstPlannedMonth` de `getPlanningMonths` (010) até `toPlanningMonth(today)`, um mês por vez, decrescente; sem planejamento → `[mês atual]` |
| `getHomeMonthData(userId, month, today)` | `HomeMonthData` | `status` conforme data-model.md; gastos do mês via `getActualExpensesOfMonth`; limites via `getMonthLimits` |

`getActualExpensesOfMonth(userId, month)` é extraída de `getControlData`
(`src/features/control/queries.ts`), que passa a usá-la sem mudar o retorno.

## Server Action de leitura — `src/features/home/actions.ts` (novo)

| Action | Entrada | Sucesso (`data`) | Erros |
|---|---|---|---|
| `loadHomeMonth(month)` | `month: unknown` ("YYYY-MM-01") | `HomeMonthData` | `UNAUTHENTICATED`, `NOT_FOUND`, `UNKNOWN` |

Regras:

1. `authenticatedAction`; sem sessão → `UNAUTHENTICATED`.
2. `month` MUST estar em `getHomeMonths(userId, hoje)`; qualquer outro valor (formato inválido,
   mês futuro, anterior ao primeiro planejado) → `NOT_FOUND`.
3. Só lê; não grava nem revalida nada.
4. Teste de integração: mês atual, mês fechado com e sem planejamento, mês fora da lista, sem
   sessão, usuário B não vê dados de A.

## Actions alteradas (revalidação, FR-017)

| Action | Mudança |
|---|---|
| `createActualExpense`, `updateActualExpense`, `deleteActualExpense` | também `revalidatePath("/[lang]", "page")` |
| `createIncome`, `updateIncome`, `deleteIncome`, `createExpense`, `updateExpense`, `deleteExpense`, `createGoal`, `updateGoal`, `deleteGoal` | também `revalidatePath("/[lang]", "page")` |

## Redirecionamentos

| Situação | Antes | Depois |
|---|---|---|
| Logado em `/{locale}` | → `/{locale}/control` | fica na Home |
| Logado em `/{locale}/login` | → `/{locale}/control` | → `/{locale}` |
| Depois do login (`signIn`) | → `/control` | → `/` (proxy completa o idioma) |
| Sem sessão em `/{locale}` | → login | → login (inalterado) |
