# Contrato: Server Actions

**Feature**: `015-planning-journey`

Todas usam `authenticatedAction` (sem sessão → `UNAUTHENTICATED`), validam com Zod no servidor
(Princípio IV), partem do `userId` autenticado e devolvem `ActionResult` (`lib/action-result.ts`).
Os códigos de erro existentes (`VALIDATION`, `NOT_FOUND`, `MONTH_CHANGED`) mantêm o sentido de hoje.

Códigos novos:

| Código | Quando |
|---|---|
| `ALREADY_CONFIRMED` | salvar uma etapa de um fluxo cujo mês já está confirmado; o cliente leva à página livre |
| `HAS_COUPLE` | salvar uma etapa do fluxo individual com casal formado; o cliente leva ao fluxo do casal |
| `INCOME_REQUIRED` | confirmar o individual com renda do mês igual a zero (mensagem `personalPlanning.errors.incomeRequired`) |

## Novas: `src/features/personal-planning/actions.ts`

### `savePersonalIncome(input)`

- **Input**: `{ month, incomes: { name, amountCents }[], presentPercentage, freePercentage }`.
- **Regras**: mês atual, senão `MONTH_CHANGED`; sem casal, senão `HAS_COUPLE`; mês não confirmado,
  senão `ALREADY_CONFIRMED`; renda > 0, senão `VALIDATION`.
- **Efeito** (transação): apaga e recria as `incomes` do mês do usuário, na ordem da tela; faz upsert
  de `allocations(user, month)`; faz upsert de `personal_plannings` com `income_saved_at = now()`.
- **Revalida**: `PLANNING_ROUTE`, `HOME_ROUTE`, `PERSONAL_PLANNING_ROUTE` (layout).
- **Ok**: `{ month }`.

### `savePersonalPlannedExpenses(input)`

- **Input**: `{ month, essentials[], free[], goals[] }` (essenciais e livres com `categoryId`
  obrigatório; metas com `categoryId` opcional).
- **Regras**: as mesmas de cima, mais `income_saved_at` não nulo, senão `NOT_FOUND`. Toda categoria
  informada precisa existir, senão `fieldError("categoryId")`.
- **Efeito** (transação): apaga e recria `expenses` (com `part` = `essentials`/`free`) e `goals` do
  mês do usuário, com `createdAt` crescente na ordem da tela; carimba `expenses_saved_at`.
- **Revalida**: `PLANNING_ROUTE`, `CONTROL_ROUTE`, `HOME_ROUTE`, `PERSONAL_PLANNING_ROUTE`.

### `confirmPersonalPlanning(input)`

- **Input**: `{ month }`.
- **Regras**: mês atual; renda do mês (no banco) > 0, senão `INCOME_REQUIRED`. Vale com ou sem casal,
  porque é o caminho da página Planejamento (FR-004a).
- **Efeito**: upsert de `personal_plannings`. `confirmed_at` é gravado só se estiver nulo
  (idempotente), e os carimbos de etapa nulos recebem `now()`.
- **Revalida**: `PLANNING_ROUTE`, `HOME_ROUTE`, `PERSONAL_PLANNING_ROUTE`.

## Novas: `src/features/couple-planning/actions.ts` (página livre do casal)

Todas exigem casal formado (senão `NOT_FOUND`), mês atual e planejamento do casal do mês confirmado
(senão `NOT_FOUND`). Revalidam `COUPLE_PLAN_PAGE_ROUTE`, `PLANNING_ROUTE` (parte do casal) e
`HOME_ROUTE`.

| Action | Input | Efeito |
|---|---|---|
| `createCouplePlannedItem` | `{ month, group, name, amountCents, categoryId }` | cria em `couple_expenses` (`essentials`/`free`) ou `couple_goals`, com `position = max + 1` |
| `updateCouplePlannedItem` | `{ month, group, id, name, amountCents }` | muda nome e valor; o `id` precisa ser do planejamento do casal do usuário, senão `NOT_FOUND` |
| `deleteCouplePlannedItem` | `{ month, group, id }` | apaga o item, com a mesma checagem de dono |

## Alteradas

| Action | Mudança |
|---|---|
| `saveCoupleIncomes`, `saveCouplePlannedExpenses` | recusam mês confirmado com `ALREADY_CONFIRMED` (FR-015b); `saveCouplePlannedExpenses` revalida também `PLANNING_ROUTE` |
| `confirmCouplePlanning` | sem mudança de regra (continua idempotente) |
| `createCoupleActualExpense` (couple-home) | revalida também `CONTROL_ROUTE` (o gasto aparece no Controle individual) |
| `updateActualExpense`, `deleteActualExpense` | sem mudança; continuam só em `actual_expenses`, então um id de gasto do casal dá `NOT_FOUND` (teste novo) |
| `createIncome`, `updateIncome`, `deleteIncome` | revalidam também `COUPLE_PLAN_PAGE_ROUTE` (a renda muda a proporção do casal) |

## Testes de integração exigidos (Princípio II)

Para cada action nova, um teste com: sucesso, `UNAUTHENTICATED`, validação, `MONTH_CHANGED` e o
código específico (`ALREADY_CONFIRMED`, `HAS_COUPLE`, `INCOME_REQUIRED`, `NOT_FOUND` de item de outro
casal). Para as alteradas, só o caso novo.
