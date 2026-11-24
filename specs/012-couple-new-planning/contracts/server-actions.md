# Contract: Server Actions e consultas

**Feature**: `012-couple-new-planning`

Tipos comuns: `ActionResult`/`ActionError` de `specs/001-financial-planning/contracts/server-actions.md`
e `WithLocale` da feature 008. Novo código de erro: `{ code: "MONTH_CHANGED" }` (R9).

## Server Actions — `src/features/couple-planning/actions.ts`

Todas usam `authenticatedAction`, resolvem o casal do usuário no servidor e recusam com `NOT_FOUND`
quem não tem casal. Nenhuma confia em `userId` vindo do cliente sem conferir que é membro do casal.

| Action | Entrada | Sucesso (`data`) | Erros |
|---|---|---|---|
| `saveCoupleIncomes(input)` | `{ month, people: [{ userId, incomes: [{ name, amountCents }] }] }` (os dois membros) | `{ month }` | `UNAUTHENTICATED`, `NOT_FOUND` (sem casal ou `userId` fora do casal), `VALIDATION` (campos; `fieldErrors.incomes = ["couplePlanning.errors.incomeRequired"]` com renda total 0), `MONTH_CHANGED`, `UNKNOWN` |
| `saveCouplePlannedExpenses(input)` | `{ month, essentials: Item[], free: Item[], goals: GoalItem[] }`; `Item = { name, amountCents, categoryId }`, `GoalItem = { name, amountCents, categoryId \| null }` | `{ month }` | `UNAUTHENTICATED`, `NOT_FOUND` (sem casal, ou Receita ainda não salva), `VALIDATION` (campos; categoria inexistente), `MONTH_CHANGED`, `UNKNOWN` |
| `confirmCouplePlanning(input)` | `{ month }` | `{ month }` | `UNAUTHENTICATED`, `NOT_FOUND` (sem casal ou etapas não salvas), `MONTH_CHANGED`, `UNKNOWN` |

### Regras

- **`saveCoupleIncomes`**: valida (data-model.md, "Validação"); numa transação: para cada membro,
  `incomes.deleteMany({ userId, month })` + `createMany` na ordem da tela (R3); upsert de
  `couple_plannings (couple_id, month)` com `income_saved_at = now()`. Revalida `PLANNING_ROUTE`,
  `HOME_ROUTE` e `COUPLE_PLANNING_ROUTE` (layout).
- **`saveCouplePlannedExpenses`**: exige `income_saved_at`; numa transação: apaga `couple_expenses` e
  `couple_goals` do planejamento e recria na ordem (`position`); `expenses_saved_at = now()`;
  `confirmed_at` não muda. Revalida `HOME_ROUTE` e `COUPLE_PLANNING_ROUTE`. **Não** revalida o
  Planejamento individual nem o Controle (FR-016b).
- **`confirmCouplePlanning`**: exige os dois carimbos; `confirmed_at = coalesce(confirmed_at, now())`.
  Revalida `HOME_ROUTE`. O cliente navega para `/?view=couple` (FR-024).
- Salvamento repetido (duplo clique) é idempotente: o resultado é o mesmo da tela; o botão também
  fica desativado durante o envio (FR-007).

## Consultas — `src/features/couple-planning/queries.ts` (`server-only`)

| Função | Retorno |
|---|---|
| `getCouplePlanningPeople(userId)` | `CouplePlanningPerson[2]` (usuário logado primeiro, `splitOrder` pela ordem convidou/aceitou, R7) ou `null` sem casal |
| `getCouplePlanningState(userId, month)` | `CouplePlanningState` (carimbos; tudo falso sem linha) ou `null` sem casal |
| `getCoupleIncomeStep(userId, month)` | renda de cada membro em `month` e em `previousMonth` (para copiar, R8) |
| `getCoupleExpensesStep(userId, month)` | `essentials`, `free`, `goals` do mês e do mês anterior, e as opções de categoria |
| `getCoupleReview(userId, month)` | rendas por pessoa, totais dos grupos e o resultado de `splitCouplePlanning` |
| `getCouplePlanningStatus(userId, month)` | `{ month, confirmed }` para a aba Casal da Home, ou `null` sem casal |

Todas partem do `userId` autenticado e filtram pelos dois membros do casal dele (Princípio V).

## Páginas — `src/app/[lang]/couple-planning/`

| Rota | Comportamento |
|---|---|
| `/couple-planning` | só redireciona: sem casal → `/?view=couple`; senão para a etapa de `resolveCouplePlanningStep` (R9) |
| `/couple-planning/income` | Receita; sem casal → `/?view=couple` |
| `/couple-planning/expenses` | Gastos planejados; sem Receita salva → `/couple-planning/income` |
| `/couple-planning/review` | Revisão; sem as duas etapas salvas → primeira não salva |

Sem sessão: o proxy existente leva ao login (área logada).
