# Contracts: Server Actions (025)

Todas usam `authenticatedAction` (sem sessão → `UNAUTHENTICATED`) e devolvem `ActionResult`. Cada
uma MUST ter teste de integração (Princípio II), incluindo o caso sem sessão.

## Novas — `src/features/month-closing/actions.ts`

### `markCoupleSettlement(input: { month: string }): Promise<ActionResult>`

- Marca o acerto do casal do usuário no mês como acertado (upsert em `couple_settlements`).
- `month` inválido, não fechado ou fora da lista de meses do usuário → `NOT_FOUND`.
- Sem casal, sem planejamento do casal confirmado no mês ou acerto diferente de `debt` → `NOT_FOUND`.
- Marcar de novo um mês já acertado → `ok` (idempotente).
- Revalida a Home (`HOME_ROUTE`).

### `undoCoupleSettlement(input: { month: string }): Promise<ActionResult>`

- Apaga a linha do casal e do mês. Mesmas validações de mês e casal.
- Sem linha → `ok` (idempotente). Revalida a Home.

### `dismissMonthClosing(input: { month: string; view: "individual" | "couple" }): Promise<ActionResult>`

- Grava a dispensa (upsert em `closing_dismissals`) para o usuário, o mês e a aba.
- `month` diferente do mês anterior ao corrente → `NOT_FOUND`; `view` inválida → erro de validação (`VALIDATION`).
- `view = "couple"` sem casal → `NOT_FOUND`.
- Revalida a Home.

## Alteradas

### `loadHomeMonth(month)` — `src/features/home/actions.ts`

- A lista válida passa a ser do mês do cadastro até o corrente (R8).
- O retorno ganha `coupleClosing` e `settled` (data-model.md, `HomeMonthBundle`).

### `updateActualExpense`, `deleteActualExpense` (`src/features/control/actions.ts`) e `updateCoupleActualExpense`, `deleteCoupleActualExpense` (`src/features/couple-home/actions.ts`)

- Gasto existente com `spentOn` anterior ao primeiro dia do mês corrente → `fail({ code: "CLOSED_MONTH" })`, sem alterar nada (R7).
- Novo código em `ActionError`: `{ code: "CLOSED_MONTH" }`, com mensagem traduzida em `errors.closedMonth`.

## UI (resumo; detalhes no board, Rodada 9)

- `HomeShell` recebe `closingFlags` (data-model.md) e decide o mês inicial de cada aba.
- `MonthClosingView` (Individual) e `CoupleMonthClosingView` (Casal) substituem o painel no estado `closed`.
- `ClosingBanner` (faixa com "Planejar <mês novo>" e "Dispensar") aparece só quando o mês mostrado é o automático da regra R6.
- `ClosingResult`, `CoupleShares`, `SettlementCard` (Client Component: chama `markCoupleSettlement` e `undoCoupleSettlement`) e `ClosingPlanCta`.
- `ActualExpenseList` ganha `readOnly` e `ControlDashboard` e `CoupleControlDashboard` ganham `endDate` e `readOnly`, mais o rodapé "Total dos gastos exibidos (N)".
- O estado `closedUnplanned` passa a mostrar "Você não fez planejamento e controle em <mês>" ("Vocês não fizeram…" no casal), com o botão de planejar, que segue o FR-030.
