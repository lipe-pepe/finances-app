# Contracts: Server Actions alteradas

Só as actions da lista de desejos mudam. As actions de gastos (`createExpense`, `updateExpense`,
`deleteExpense` e as do casal) e a de gasto real (`spentOn` em ISO `YYYY-MM-DD`) mantêm o contrato.
A tela é que muda a forma de chamá-las (research R2 e R3).

## `createWish(input)` (`src/features/wishlist/actions.ts`)

```ts
input: WithLocale<{
  scope: "individual" | "couple";
  name: string;
  amount: string;        // no formato do idioma
  url?: string;
  categoryId: string;    // NOVO, obrigatório
}>
→ ActionResult<{ id: string }>
```

| Caso | Resultado |
|---|---|
| Não autenticado | Erro de autenticação, como hoje |
| `categoryId` ausente ou vazio | `fieldErrors.categoryId = "validation.categoryMissing"`, nada é gravado |
| `categoryId` inexistente | Mesmo erro, nada é gravado |
| Válido | Grava o desejo com a categoria e revalida `/wishlist` e as telas de planejamento |

## `updateWish(input)`

É `createWish` mais `id`. A categoria pode ser trocada e tem as mesmas regras de validação.

## `addWishToPlanning(input)`: entrada sem mudança

```ts
input: { scope; wishId; month }
```

| Mudança | Antes | Depois |
|---|---|---|
| Categoria do gasto livre criado | "Outros" (`getOtherCategoryId`) | A categoria do desejo (FR-024) |

O erro `categoryMissing` por falta de "Outros" deixa de existir.

## Leituras

`getWishes(userId, scope, month)` devolve `WishItem` com dois campos novos:

```ts
type WishItem = {
  id; name; amountCents; url; plannedThisMonth;
  categoryId: string;     // NOVO
  categoryName: string;   // NOVO, nome do seed (traduzido na tela por categoryDisplayName)
};
```
