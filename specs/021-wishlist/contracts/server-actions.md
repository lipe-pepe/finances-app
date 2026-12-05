# Contract: Server Actions e consultas (021)

Todas as actions usam `authenticatedAction`. Sem sessão, devolvem `fail({ code: "UNAUTHENTICATED" })`,
no mesmo padrão das demais. O retorno é `ActionResult` (`src/lib/action-result.ts`).

`scope` é `"individual" | "couple"`. Com `"couple"`, o dono é o `coupleId` de
`getCoupleContext(userId)`. Sem casal ativo, a action devolve
`fieldError("scope", "couple.errors.notPaired")`, a mesma mensagem da feature 020.

## `src/features/wishlist/actions.ts`

### `createWish(input: WithLocale<{ scope; name; amount; url? }>): ActionResult<{ id }>`

- Valida com `createWishSchema(locale)` (nome, valor em string do idioma, link opcional).
- Individual: insere em `wishes` com `userId`. Casal: insere em `couple_wishes` com `coupleId` e
  `createdBy = userId`.
- Erros: `validationError` (campos); `couple.errors.notPaired`.
- Revalida: research R13.

### `updateWish(input: WithLocale<{ scope; id; name; amount; url? }>): ActionResult<{ id }>`

- Mesmo schema mais `id: idSchema`.
- `updateMany` com `{ id, userId }` ou `{ id, coupleId }`. Com 0 linhas, devolve
  `fail({ code: "NOT_FOUND" })`: desejo de outra pessoa ou já excluído.
- Não mexe em gastos já criados (FR-026).

### `deleteWish(input: { scope; id }): ActionResult`

- `deleteMany` com o dono no filtro. Com 0 linhas, devolve `NOT_FOUND`.
- Os gastos de origem ficam com `wish_id`/`couple_wish_id` nulo pela FK.

### `addWishToPlanning(input: { scope; wishId; month }): ActionResult<{ id }>`

- `month` (`monthSchema`) precisa ser o mês atual. Se não for, devolve `MONTH_CHANGED`.
- Lê o desejo com o dono no filtro. Se não achar, devolve `NOT_FOUND`.
- Categoria: `getOtherCategoryId()`. Sem ela, devolve
  `fieldError("categoryId", MISSING_CATEGORY_MESSAGE)`.
- **Individual**: `expense.create` com `{ userId, month, part: "free", name, amount, categoryId,
  wishId }`.
- **Casal**: `resolveConfirmedPlanning(userId, month)`, que agora é exportada de
  `couple-planning/actions.ts` ou movida para um módulo comum, e depois `coupleExpense.create` no
  grupo `free`, com `position = max + 1` e `coupleWishId`.
- Se o índice único parcial falhar (P2002), devolve `fail({ code: "WISH_ALREADY_PLANNED" })`
  (FR-034, inclusive a corrida no casal).
- Revalida: o mesmo que `createExpense` e `createCouplePlannedItem`, mais `WISHLIST_ROUTE`.

## Alterações em actions existentes

### `savePersonalPlannedExpenses` / `saveCouplePlannedExpenses`

- Os itens de `free` aceitam `wishId?: string | null`. Em `essentials` e `goals` o campo é
  descartado pelo schema; o `superRefine` recusa `wishId` fora de `free`.
- Confere que nenhum `wishId` se repete. Se repetir, devolve `validationError` no caminho `free`.
- Confere a posse dos `wishId`: `wish.count({ where: { id: { in }, userId } })` ou o equivalente em
  `coupleWish` com `coupleId`. Se a contagem for diferente, devolve `fail({ code: "WISH_NOT_FOUND"
  })`. A tela mostra "um desejo da lista não existe mais" e recarrega.
- Grava `wishId`/`coupleWishId` no `createMany`.
- Revalida também `WISHLIST_ROUTE`.

### `updateExpense`, `deleteExpense`, `updateCouplePlannedItem`, `deleteCouplePlannedItem`

- Sem mudança de assinatura. Excluir o gasto já libera o desejo. Passam a revalidar também
  `WISHLIST_ROUTE`.

## `src/features/wishlist/queries.ts` (`server-only`)

### `getWishes(userId, scope, month): Promise<WishItem[] | null>`

- Individual: `wish.findMany({ where: { userId }, orderBy: { createdAt: "desc" } })`. Calcula
  `plannedThisMonth` com uma segunda consulta, `expense.findMany({ where: { userId, month, wishId:
  { not: null } }, select: { wishId } })`.
- Casal: com `getCoupleContext`, ou devolve `null` sem casal. Lê `coupleWish` por `coupleId` e as
  origens de `coupleExpense` do planejamento do casal no mês.
- Leitura em centavos via `decimalToCents`.

### Leituras das etapas

- `readExpensesLists` (casal) e a leitura de `getPersonalExpensesStep` passam a selecionar
  `wishId`/`coupleWishId` e a devolver `wishId` em cada item.

## `src/features/wishlist/schemas.ts`

- `wishUrlSchema` (research R5), `createWishSchema(locale)`, `createWishUpdateSchema(locale)`,
  `wishDeleteSchema`, `addWishToPlanningSchema` e `wishScopeSchema = z.enum(["individual",
  "couple"])`.

## Códigos novos em `ActionError` (`src/lib/action-result.ts`)

`{ code: "WISH_ALREADY_PLANNED" }` e `{ code: "WISH_NOT_FOUND" }`, com as mensagens no dicionário
(mapeadas em `handle-action-result.ts`, como os códigos atuais):

| Código | Texto (pt-BR) |
|---|---|
| `WISH_ALREADY_PLANNED` | "Este desejo já está no planejamento deste mês." |
| `WISH_NOT_FOUND` | "Um desejo da lista não existe mais. A lista foi atualizada." |
| `NOT_FOUND` (nas ações de desejo) | "Este desejo não existe mais." |
