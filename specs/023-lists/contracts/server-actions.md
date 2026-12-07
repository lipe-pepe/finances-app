# Contract: Server Actions e queries

**Feature**: 023-lists. Todas as actions usam `authenticatedAction`: sem sessão, respondem
`UNAUTHENTICATED`. O dono vem sempre do servidor: o `userId` autenticado, ou o `coupleId` obtido por
`getCoupleContext`. Nunca vem do cliente. Os erros de validação chegam como
`VALIDATION { fieldErrors }`, com chaves do dicionário.

Códigos renomeados em `lib/action-result.ts` e `lib/handle-action-result.ts`:

| Antes | Depois | Mensagem (pt-BR) |
|---|---|---|
| `WISH_ALREADY_PLANNED` | `LIST_ITEM_ALREADY_PLANNED` | "Este item já está no planejamento deste mês." |
| `WISH_NOT_FOUND` | `LIST_ITEM_NOT_FOUND` | "Um item da lista não existe mais. A lista foi atualizada." |

## `features/lists/queries.ts`

### `getListItems(userId, scope, month): Promise<ListItemsByKind | null>`

- `scope = "individual"`: itens de `list_items` do usuário, agrupados por `kind`, do mais recente ao
  mais antigo.
- `scope = "couple"`: devolve `null` sem casal ativo.
- `plannedThisMonth` vale `true` quando há, no mês (`month` = "YYYY-MM-01") e no mesmo dono, um
  `expenses`/`couple_expenses` ou um `goals`/`couple_goals` com aquele item de origem.
- Faz 3 leituras em paralelo: itens, origens nos gastos e origens nas metas.

## `features/lists/actions.ts`

### `createListItem(input): ActionResult<{ id }>`

Entrada: `{ kind, scope, name, amount, categoryId?, url?, locale }`.

- Valida com `createListItemSchema(locale, kind)`:
  - em metas, `url` não é aceito e `categoryId` é opcional (`NO_CATEGORY`/vazio vira `null`)
  - nos outros tipos, `categoryId` é obrigatório e `url` passa por `listItemUrlSchema`
- Sem casal no escopo casal: `fieldError("scope", "couple.errors.notPaired")`.
- Categoria informada e inexistente: `fieldError("categoryId", MISSING_CATEGORY_MESSAGE)`.
- Revalida `LISTS_ROUTE` e as quatro telas de planejamento.

### `updateListItem(input): ActionResult<{ id }>`

Entrada: a de `createListItem` mais `id`. O filtro é `{ id, dono, kind }`: item alheio, de outro
tipo ou já excluído atualiza 0 linhas e responde `NOT_FOUND`. A action não mexe em gastos nem em
metas, nem no "Total".

### `deleteListItem({ scope, id }): ActionResult`

Usa `deleteMany` com o dono no filtro; 0 linhas responde `NOT_FOUND`. Gastos e metas de origem
ficam com origem `NULL` (`SET NULL`).

### `addListItemToPlanning({ scope, listItemId, month }): ActionResult<{ id }>`

Antes era `addWishToPlanning`. Funciona nas telas do mês `/planning` e `/planning/couple`.

- Se `month` não é o mês atual, responde `MONTH_CHANGED`.
- Busca o item pelo id e pelo dono, com `kind` em `pending` ou `wish`. Meta, item alheio ou item
  excluído respondem `LIST_ITEM_NOT_FOUND`.
- Cria o gasto com nome, valor e categoria do item:
  - `part`/`group = "essentials"` quando `kind = "pending"`
  - `"free"` quando `kind = "wish"`
- Grava `list_item_id` (ou `couple_list_item_id`).
- Violação do índice único (P2002) responde `LIST_ITEM_ALREADY_PLANNED`.
- No casal, usa `resolveConfirmedPlanning` e a posição ao fim do grupo, como hoje.

## Metas: actions alteradas

### `createGoal(input)` (`features/goals/actions.ts`, planejamento individual do mês)

Entrada: `{ name, amount, categoryId?, listItemId?, locale }`.

- Com `listItemId`, lê `list_items` por `{ id, userId, kind: "goal" }`. Se não achar, responde
  `LIST_ITEM_NOT_FOUND`.
- Grava `list_item_id` e `list_item_total = item.amount`. O `amount` é a parcela digitada.
- P2002 responde `LIST_ITEM_ALREADY_PLANNED`.
- Revalida também `LISTS_ROUTE`.

`updateGoal` e `deleteGoal` não mudam origem nem total. `deleteGoal` passa a revalidar
`LISTS_ROUTE`, por causa do selo.

### `createCouplePlannedItem(input)` (`features/couple-planning/actions.ts`)

`couplePlannedItemCreateSchema` ganha `listItemId?: uuid | null`, aceito só com `group = "goals"`;
nos outros grupos, a origem chega por `addListItemToPlanning`. Com `listItemId`, lê
`couple_list_items` por `{ id, coupleId, kind: "goal" }` e grava `couple_list_item_id` e
`list_item_total`. Os erros são os mesmos de `createGoal`. `deleteCouplePlannedItem` passa a
revalidar `LISTS_ROUTE`.

## Etapas de novo planejamento

### `saveCouplePlannedExpenses` / `savePersonalPlannedExpenses`

Os itens das três listas aceitam `listItemId?: uuid | null`. As metas aceitam também
`listItemTotalCents?: int (1..MAX_AMOUNT_CENTS) | null`.

- `refineListItemIds` (antes `refineExpenseWishIds`): o mesmo `listItemId` não pode repetir dentro
  de um grupo. Uma meta pode ter total sem `listItemId`: é a meta cujo item foi excluído, e o total
  dela continua (clarificação Q2).
- Posse e tipo: uma leitura por grupo.
  - `count({ id in ids, dono, kind })` com `pending` nos essenciais, `wish` nos livres e `goal`
    nas metas.
  - Se faltar algum, responde `LIST_ITEM_NOT_FOUND`.
- Ao recriar: essenciais e livres gravam `list_item_id`, e metas gravam `list_item_id` e
  `list_item_total` (R5).
- Revalida `LISTS_ROUTE`.

### Leituras das etapas

As leituras `readExpensesLists` (casal e individual) trazem `listItemId` em todos os grupos e
`listItemTotalCents` nas metas. "Copiar dados anteriores" leva os dois campos (FR-018a).
