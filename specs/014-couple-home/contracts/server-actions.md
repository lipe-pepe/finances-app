# Contract: Server Actions e consultas

**Feature**: `014-couple-home`

Tipos comuns: `ActionResult`/`ActionError` de `specs/001-financial-planning/contracts/server-actions.md`
e `WithLocale` da feature 008. Não há código de erro novo.

## Server Actions

### `createCoupleActualExpense(input)` — `src/features/couple-home/actions.ts` (nova)

| Entrada | Sucesso (`data`) | Erros |
|---|---|---|
| `WithLocale<ActualExpenseInput>`: `{ name, amount, categoryId, part, spentOn, locale }` (o mesmo do Controle) | `{ id }` | `UNAUTHENTICATED`, `NOT_FOUND` (sem casal), `VALIDATION` (mesmas mensagens do Controle: nome, valor, categoria inexistente, `part` fora de `essentials`/`free`, data fora do mês atual), `UNKNOWN` |

Regras:

- `authenticatedAction`; o casal é resolvido no servidor por `getCoupleContext(userId)`. O cliente
  nunca envia `coupleId` nem `userId`.
- Valida com `createActualExpenseSchema(getToday(new Date()), locale)` e `categoryExists`, como o
  `createActualExpense`.
- Grava `couple_actual_expenses` com `couple_id` do casal e `user_id` do usuário autenticado
  (FR-015).
- Revalida só `HOME_ROUTE` (page). Não revalida o Controle individual (FR-022).
- Editar e apagar gastos do casal estão fora do escopo (FR-021): não há actions de update e delete.

### `loadHomeMonth(month)` — `src/features/home/actions.ts` (contrato alterado)

| Entrada | Sucesso (`data`) | Erros |
|---|---|---|
| `month: "YYYY-MM-01"` | `{ individual: HomeMonthData, couple: CoupleHomeMonthData \| null }` | `UNAUTHENTICATED`, `NOT_FOUND` (mês fora da lista de `getHomeMonths`) |

Só leitura. `couple` é `null` sem casal. A lista de meses aceitos passa a incluir os meses do
casal (data-model.md, "Meses do select").

### `savePresentSplit(input)` — `src/features/allocation/actions.ts` (contrato alterado)

| Entrada | Sucesso (`data`) | Erros |
|---|---|---|
| `{ freePercentage }` (inteiro) | `{ parts: { essentials, free } }` | `UNAUTHENTICATED`, `VALIDATION` (`free` < 0 ou acima do Momento Presente gravado), `UNKNOWN` |

`educationPercentage` deixa de existir na entrada. Uma chave desconhecida é ignorada pelo schema.

### Actions com `part` (`createActualExpense`, `updateActualExpense`, ações de gastos planejados)

O `presentPartSchema` passa a aceitar só `essentials` e `free`. `education` dá `VALIDATION` com a
mensagem de parte inválida.

## Consultas (`server-only`)

| Função | Arquivo | Retorno |
|---|---|---|
| `getCoupleHomeMonthData(userId, month, today)` | `features/couple-home/queries.ts` (nova) | `CoupleHomeMonthData` ou `null` sem casal; usa `getCoupleContext`, `getCouplePlanningPeople`, `incomes` dos dois no mês, `couple_expenses` (essenciais e livres) do planejamento confirmado e `couple_actual_expenses` do mês, filtrando por `couple_id` |
| `getHomeMonths(userId, today)` | `features/home/queries.ts` (alterada) | meses do primeiro planejamento individual ou do casal confirmado até o atual |
| `getMonthLimits(userId, month)` | `features/planning/queries.ts` (alterada) | `partPercentages` e `partLimitCents` só com `essentials` e `free` |

## Funções puras

| Função | Arquivo |
|---|---|
| `getCoupleLimits({ first, second, plannedCents })` → `{ togetherLimitCents, first: { percent, limitCents }, second: {…} }` | `lib/couple-limits.ts` |
| `getOverLimitAlerts(people, spentByUser)` → `{ userId, firstName, excessCents }[]` | `lib/couple-limits.ts` |
| `buildCumulativeSeriesByKey(items, keys, endDate)` → `{ day, [key]: number \| null }[]` | `lib/spending-series.ts` |
| `toPartPercentages(present, free)`, `splitFromThumbs([first], present)`, `thumbsFromSplit(parts)`, `rescaleParts`, `getPartCents` (duas partes) | `lib/present-parts.ts` |
