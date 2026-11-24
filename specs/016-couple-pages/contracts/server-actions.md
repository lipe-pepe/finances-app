# Contract: Server Actions e query do Controle do casal

Todas as actions usam `authenticatedAction` e devolvem `ActionResult` (`src/lib/action-result.ts`).
O casal e o autor vêm sempre da sessão; o corpo da chamada nunca define `coupleId` nem `userId`.

## `createCoupleActualExpense(input)` — existente (spec 014), ajuste

- Entrada, validação e erros: sem mudança.
- **Muda**: passa a usar o helper compartilhado de validação (research R4) e a revalidar também
  `COUPLE_CONTROL_ROUTE` (`"page"`).

## `updateCoupleActualExpense(id, input)` — nova

```ts
updateCoupleActualExpense(
  id: string,
  input: WithLocale<ActualExpenseInput>, // name, amount, categoryId, spentOn, part, locale
): Promise<ActionResult<{ id: string }>>
```

| Caso | Resultado |
|------|-----------|
| sem sessão | `{ ok: false, error: { code: "UNAUTHENTICATED" } }` |
| `id` não é uuid | `NOT_FOUND` |
| usuário sem casal | `NOT_FOUND` |
| dados inválidos (schema do Controle, com o "hoje" da chamada) | `VALIDATION` com erros por campo |
| categoria inexistente | `VALIDATION` em `categoryId` |
| gasto não existe ou é de outro casal | `NOT_FOUND`, nada muda |
| membro edita gasto dele ou do outro membro | `ok({ id })`; muda só `name`, `amount`, `categoryId`, `spentOn`, `part`; `userId` e `coupleId` ficam iguais |

Escrita: `prisma.coupleActualExpense.updateMany({ where: { id, coupleId }, data })`.
Revalida: `HOME_ROUTE`, `CONTROL_ROUTE`, `COUPLE_CONTROL_ROUTE` (todos `"page"`).

## `deleteCoupleActualExpense(id)` — nova

```ts
deleteCoupleActualExpense(id: string): Promise<ActionResult>
```

| Caso | Resultado |
|------|-----------|
| sem sessão | `UNAUTHENTICATED` |
| `id` inválido, sem casal, gasto inexistente ou de outro casal | `NOT_FOUND`, nada muda |
| membro apaga gasto dele ou do outro | `ok()` |

Escrita: `deleteMany({ where: { id, coupleId } })`. Revalida as mesmas rotas do update.

## Actions do planejamento do casal — ajuste

`revalidateCouplePlanPage()` (`createCouplePlannedItem`, `updateCouplePlannedItem`,
`deleteCouplePlannedItem`) e `saveCouplePlannedExpenses` / `confirmCouplePlanning` passam a
revalidar também `COUPLE_CONTROL_ROUTE`, pois mudam os limites do Controle do casal.

## Query `getCoupleControlData(userId, today)` — nova (`src/features/couple-control/queries.ts`, `server-only`)

Retorno descrito em [data-model.md](../data-model.md#couplecontroldata-retorno-de-getcouplecontroldatauserid-today).

| Caso | Retorno |
|------|---------|
| usuário sem casal | `null` |
| casal sem planejamento do mês de `today`, ou não confirmado | `{ status: "unplanned" }` |
| confirmado | `{ status: "open", … }` com os gastos dos dois membros do mês, nenhum gasto individual (FR-008) e nenhum de outro casal |

## Testes de integração exigidos (Princípio II)

- `updateCoupleActualExpense`: não autenticado; não membro (outro casal) → `NOT_FOUND` e linha
  intacta; membro edita gasto do outro → valores novos e `userId` original; dados inválidos.
- `deleteCoupleActualExpense`: não autenticado; não membro → linha continua; membro apaga gasto do outro.
- `createCoupleActualExpense`: continua passando (regressão do helper de validação).
- `getCoupleControlData`: sem casal, não confirmado, confirmado com gastos dos dois + gasto
  individual e gasto de outro casal que não entram; limites por parte sem metas.

Os testes de integração não rodam neste ambiente (sem Supabase local); ficam escritos e devem ser
executados onde houver banco de teste.
