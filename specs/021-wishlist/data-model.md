# Data Model: Lista de Desejos (021)

Uma migração do Prisma Migrate: `prisma/migrations/20261205000000_wishlist/`. O SQL manual dela
cria a FK para `auth.users`, os CHECKs, os índices únicos parciais e o RLS.

## Tabela nova `wishes` (desejo individual)

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` |
| `user_id` | uuid | dono; FK `auth.users(id) ON DELETE CASCADE` |
| `name` | varchar(100) | 1–100 caracteres, sem espaços nas pontas (validado na action) |
| `amount` | decimal(12,2) | CHECK `amount > 0 AND amount <= 999999999.99` |
| `url` | varchar(2048) NULL | `http(s)://…` já normalizado (research R5); CHECK `url ~* '^https?://'` |
| `created_at` | timestamptz | `now()`; define a ordem (mais recente primeiro) |
| `updated_at` | timestamptz | `@updatedAt` |

Índice `(user_id, created_at)`. RLS: `wishes_select_own`, SELECT para `authenticated` com
`user_id = auth.uid()`. Sem políticas de escrita.

Prisma: `model Wish { … expenses Expense[] @@map("wishes") }`.

## Tabela nova `couple_wishes` (desejo do casal)

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` |
| `couple_id` | uuid | FK `couples(id) ON DELETE CASCADE` |
| `created_by` | uuid | quem cadastrou (informativo); FK `auth.users(id) ON DELETE SET NULL`, coluna nula |
| `name` | varchar(100) | igual a `wishes` |
| `amount` | decimal(12,2) | igual a `wishes` |
| `url` | varchar(2048) NULL | igual a `wishes` |
| `created_at`, `updated_at` | timestamptz | igual a `wishes` |

Índice `(couple_id, created_at)`. RLS: `couple_wishes_select_member`, SELECT para `authenticated`
com `couple_id = public.my_couple_id()`. Sem políticas de escrita.

Prisma: `model CoupleWish { … couple Couple @relation(…) expenses CoupleExpense[]
@@map("couple_wishes") }`. `Couple` ganha `wishes CoupleWish[]`.

Ciclo de vida: o desejo só sai da tabela pela ação de excluir. Quando o casal é desfeito, as linhas
ficam e somem das leituras porque o casal fica sem membros. Quando as mesmas pessoas refazem o
casal, o mesmo `couple_id` volta a ser lido (research R2).

## Alterações em tabelas existentes

### `expenses`

- Coluna nova `wish_id uuid NULL`, com FK `wishes(id) ON DELETE SET NULL`.
- CHECK `expenses_wish_only_free`: `wish_id IS NULL OR part = 'free'`.
- Índice único parcial `expenses_user_month_wish_key` em `(user_id, month, wish_id)`, com
  `WHERE wish_id IS NOT NULL`. Impede a repetição no mês (FR-034).
- Prisma: `wishId String? @map("wish_id") @db.Uuid` e `wish Wish? @relation(…, onDelete: SetNull)`.
  O índice parcial fica só no SQL, com um comentário no schema.

### `couple_expenses`

- Coluna nova `couple_wish_id uuid NULL`, com FK `couple_wishes(id) ON DELETE SET NULL`.
- CHECK `couple_expenses_wish_only_free`: `couple_wish_id IS NULL OR "group" = 'free'`.
- Índice único parcial `couple_expenses_planning_wish_key` em
  `(couple_planning_id, couple_wish_id)`, com `WHERE couple_wish_id IS NOT NULL`.
- Prisma: `coupleWishId String? @map("couple_wish_id") @db.Uuid` e
  `coupleWish CoupleWish? @relation(…, onDelete: SetNull)`.

Editar um gasto (`updateExpense`, `updateCouplePlannedItem`) não muda a origem. Excluir o gasto
libera o desejo (o selo some). Excluir o desejo deixa o gasto com a origem nula.

## Tipos de leitura (TypeScript)

```ts
/** Desejo como a tela o mostra (individual ou do casal). */
type WishItem = {
  id: string;
  name: string;
  amountCents: number;
  url: string | null;
  /** Há gasto criado a partir dele no planejamento do mês atual do mesmo dono (FR-033) */
  plannedThisMonth: boolean;
};

type WishScope = "individual" | "couple";
```

- `ExpensesStepItem` (rascunho das etapas) ganha `wishId: string | null`.
- `CoupleExpensesLists` e as listas do individual passam a trazer `wishId` nos itens de `free`.

## Regras de validação (cliente e servidor)

| Campo | Schema | Mensagem |
|---|---|---|
| nome | `nameSchema` | `validation.nameRequired`, `validation.nameMaxLength` |
| valor | `createAmountSchema(locale)` | `validation.amountRequired` / `amountInvalid` / `amountPositive` / `amountMax` |
| link | `wishUrlSchema` (research R5) | `wishlist.errors.urlInvalid`, `wishlist.errors.urlTooLong` |
| wishId (rascunho) | `z.uuid().nullable().optional()` | `validation.idInvalid` |

Nas etapas, o servidor também confere que cada `wishId` é do dono e só aparece em `free`, e que
nenhum se repete na lista. Se alguma regra falhar, devolve `fail({ code: "WISH_NOT_FOUND" })` ou
`validationError`.
