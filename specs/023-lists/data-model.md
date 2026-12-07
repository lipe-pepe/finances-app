# Data Model: Listas (Pendências, Desejos e Metas)

**Feature**: 023-lists | **Date**: 2026-12-07 | Decisões em [research.md](research.md) (R1–R5, R14)

## Enum novo

### `ListKind` → `list_kind`

| Valor | Lista | Vai para |
|---|---|---|
| `pending` | Lista de Pendências | gasto essencial (`expenses.part = essentials` / `couple_expenses.group = essentials`) |
| `wish` | Lista de Desejos | gasto livre (`part/group = free`) |
| `goal` | Lista de Metas | meta (`goals` / `couple_goals`), só pelo formulário |

## Tabelas renomeadas

### `ListItem` → `list_items` (antes `Wish` / `wishes`)

| Campo | Coluna | Tipo | Regra |
|---|---|---|---|
| id | `id` | uuid PK | `gen_random_uuid()` |
| userId | `user_id` | uuid | FK `auth.users` `ON DELETE CASCADE` (SQL manual) |
| **kind** | `kind` | `list_kind` NOT NULL | novo; linhas existentes = `wish` |
| name | `name` | varchar(100) | 1–100 sem espaços nas pontas |
| amount | `amount` | decimal(12,2) | `> 0` e `<= 999999999.99` (CHECK); em metas é o valor total |
| url | `url` | varchar(2048)? | `^https?://` (CHECK); **nulo em metas** (CHECK novo) |
| categoryId | `category_id` | uuid? | **agora anulável**; obrigatório se `kind <> 'goal'` (CHECK novo); FK `categories` `RESTRICT` |
| createdAt / updatedAt | `created_at` / `updated_at` | timestamptz | ordem da lista: `created_at desc` |

Relações: `category`, `expenses Expense[]`, **`goals Goal[]`** (novo).
Índice: `list_items_user_id_kind_created_at_idx (user_id, kind, created_at)` (substitui
`wishes_user_id_created_at_idx`).
RLS: `list_items_select_own` (antes `wishes_select_own`): só leitura, `user_id = auth.uid()`.

### `CoupleListItem` → `couple_list_items` (antes `CoupleWish` / `couple_wishes`)

Os mesmos campos de `list_items`, com `couple_id` (FK `couples` `CASCADE`) e `created_by` (FK
`auth.users` `SET NULL`) no lugar de `user_id`.
Relações: `couple`, `category`, `expenses CoupleExpense[]`, **`goals CoupleGoal[]`** (novo).
Índice: `couple_list_items_couple_id_kind_created_at_idx`.
RLS: `couple_list_items_select_member`: só leitura, `couple_id = my_couple_id()`. A regra de
reativação do casal (feature 020) continua valendo sem mudança.

**CHECKs** (nas duas tabelas; os antigos com o prefixo renomeado):

- `*_amount_check`: `amount > 0 AND amount <= 999999999.99`
- `*_url_check`: `url IS NULL OR url ~* '^https?://'`
- `*_goal_no_url` (novo): `kind <> 'goal' OR url IS NULL`
- `*_category_required` (novo): `kind = 'goal' OR category_id IS NOT NULL`

## Colunas renomeadas (origem dos gastos)

| Tabela | Antes | Depois | Regra |
|---|---|---|---|
| `expenses` | `wish_id` | `list_item_id` | FK `list_items` `SET NULL`; único parcial `(user_id, month, list_item_id)` |
| `couple_expenses` | `couple_wish_id` | `couple_list_item_id` | FK `couple_list_items` `SET NULL`; único parcial `(couple_planning_id, couple_list_item_id)` |

Os CHECKs `expenses_wish_only_free` e `couple_expenses_wish_only_free` **saem**. O tipo do item
(`pending` nos essenciais, `wish` nos livres) é conferido nas actions (R3).

Prisma: `Expense.listItemId` / `listItem ListItem?`; `CoupleExpense.coupleListItemId` /
`coupleListItem CoupleListItem?`.

## Colunas novas (origem e "Total" das metas)

### `Goal` → `goals`

| Campo | Coluna | Tipo | Regra |
|---|---|---|---|
| listItemId | `list_item_id` | uuid? | FK `list_items` `ON DELETE SET NULL`; item do mesmo usuário com `kind = 'goal'` (action) |
| listItemTotal | `list_item_total` | decimal(12,2)? | valor total do item no momento da gravação; `NULL` ou `> 0 AND <= 999999999.99` (CHECK) |

Único parcial: `goals_user_month_list_item_key (user_id, month, list_item_id) WHERE list_item_id
IS NOT NULL`.

### `CoupleGoal` → `couple_goals`

| Campo | Coluna | Tipo | Regra |
|---|---|---|---|
| coupleListItemId | `couple_list_item_id` | uuid? | FK `couple_list_items` `SET NULL`; item do casal com `kind = 'goal'` |
| listItemTotal | `list_item_total` | decimal(12,2)? | idem |

Único parcial: `couple_goals_planning_list_item_key (couple_planning_id, couple_list_item_id) WHERE
couple_list_item_id IS NOT NULL`.

## Ciclo de vida

```text
Item de lista ── escolhido (pending/wish) ──► gasto gravado com list_item_id   ┐
              ── escolhido (goal) ──► formulário preenchido (nada gravado)      │ selo "No planejamento
                                        └─ valor digitado + Adicionar ──►      │  deste mês" enquanto
                                           meta gravada com list_item_id       │  existir no mês atual
                                           e list_item_total = amount do item ┘
Item editado  → gastos/metas não mudam; "Total" não muda.
Item excluído → list_item_id vira NULL (SET NULL); gasto e meta ficam; "Total" fica.
Gasto/meta excluído → o selo some; o item volta a poder ser escolhido no mês.
Mês seguinte  → sem selo; "Copiar dados anteriores" leva list_item_id (e o total, nas metas).
```

## Tipos da aplicação

```ts
type ListKind = "pending" | "wish" | "goal";
type ListScope = "individual" | "couple";

/** Item como a tela o mostra (antes WishItem). */
type ListItem = {
  id: string;
  kind: ListKind;
  name: string;
  amountCents: number;          // valor total, nas metas
  url: string | null;           // sempre null nas metas
  categoryId: string | null;    // null só nas metas ("Sem categoria")
  categoryName: string | null;
  plannedThisMonth: boolean;
};

type ListItemsByKind = Record<ListKind, ListItem[]>;

/** Item do rascunho das etapas (antes com wishId). */
type ExpensesStepItem = {
  name: string;
  amountCents: number;
  categoryId: string | null;
  categoryName: string | null;
  listItemId: string | null;
  /** Só nas metas: o "Total" gravado (R5) */
  listItemTotalCents: number | null;
};
```

`GoalItem` (`features/planning/queries.ts`), `CouplePlanPageItem` e `CoupleGoalItem` ganham
`listItemId: string | null` e `listItemTotalCents: number | null`.

## Migração `20261207000000_lists` (ordem)

1. `CREATE TYPE "list_kind" AS ENUM ('pending', 'wish', 'goal')`.
2. Renomear `wishes` → `list_items` e `couple_wishes` → `couple_list_items`, com PK, FKs, índices,
   CHECKs e políticas, para os nomes que o Prisma geraria.
3. `ADD COLUMN kind list_kind NOT NULL DEFAULT 'wish'`, seguido de `ALTER COLUMN kind DROP DEFAULT`.
4. `ALTER COLUMN category_id DROP NOT NULL`, mais os CHECKs `*_goal_no_url` e `*_category_required`.
5. Trocar o índice `(user_id, created_at)` por `(user_id, kind, created_at)`, e o mesmo no casal.
6. Em `expenses` e `couple_expenses`:
   - `RENAME COLUMN` e renomear FK e índice único parcial
   - `DROP CONSTRAINT *_wish_only_free`
7. `goals` e `couple_goals`: colunas novas, FKs `SET NULL`, CHECK do total e índices únicos parciais.
