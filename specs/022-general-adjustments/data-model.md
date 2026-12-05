# Data Model: Ajustes gerais

**Feature**: [spec.md](spec.md) · **Research**: [research.md](research.md) (R8, R9)

A única mudança de banco é a categoria nos desejos e a nova categoria "Vestuário". A preferência de
tema não vai ao banco (clarificação 2).

## Category (`categories`): sem mudança de schema

| Mudança | Detalhe |
|---|---|
| Nova linha | `name = 'Vestuário'`, inserida pela migração (`ON CONFLICT (name) DO NOTHING`) e pelo `prisma/seed.ts` |
| Nova relação | `wishes` e `couple_wishes` apontam para `categories` |

No Prisma, `Category` ganha os campos de relação `wishes Wish[]` e `coupleWishes CoupleWish[]`.

## Wish (`wishes`)

| Campo | Tipo | Regra |
|---|---|---|
| `categoryId` (`category_id`) | `uuid NOT NULL` | FK → `categories.id`, `ON DELETE RESTRICT` |

Os outros campos (`name`, `amount`, `url`, `userId`) não mudam.

## CoupleWish (`couple_wishes`)

| Campo | Tipo | Regra |
|---|---|---|
| `categoryId` (`category_id`) | `uuid NOT NULL` | FK → `categories.id`, `ON DELETE RESTRICT` |

## Validação (tela e servidor, FR-022)

- `categoryId` é obrigatório. Vazio gera `validation.categoryMissing` no campo `categoryId`.
- `categoryId` precisa existir em `categories` (`categoryExists`). Se não existir, a mensagem é a
  mesma e nada é gravado.
- As regras de nome, valor e link da spec 021 não mudam.

## Migração `<timestamp>_wish_categories`

Escrita à mão, em transação, nesta ordem:

1. `INSERT INTO categories (name) VALUES ('Vestuário'), ('Outros') ON CONFLICT (name) DO NOTHING`
2. `ALTER TABLE wishes ADD COLUMN category_id uuid` e o mesmo em `couple_wishes`.
3. `UPDATE wishes SET category_id = (SELECT id FROM categories WHERE name = 'Outros')` e o mesmo em
   `couple_wishes` (FR-025).
4. `ALTER COLUMN category_id SET NOT NULL` nas duas tabelas.
5. Nas duas tabelas, `ADD CONSTRAINT … FOREIGN KEY (category_id) REFERENCES categories(id) ON
   DELETE RESTRICT ON UPDATE CASCADE`, como no `expenses`.

**RLS**: sem mudança. As políticas de leitura de `wishes` e `couple_wishes` já cobrem a linha
inteira, e a escrita continua só por Server Actions.

**Aplicação**: a migração não deve ser aplicada sem pedir. O `.env.local` aponta para o banco
remoto.

## Efeito nos gastos criados de desejos

| Origem | Categoria do gasto |
|---|---|
| `addWishToPlanning` (`/planning`, `/planning/couple`) | `wish.categoryId` (FR-024) |
| Etapas `/personal-planning/expenses` e `/couple-planning/expenses` (`append` no rascunho) | `wish.categoryId` e `wish.categoryName` |
| Gastos já criados antes da migração | Sem mudança (FR-025) |

## Preferência de tema (só no navegador)

| Onde | Chave | Valores | Ausente |
|---|---|---|---|
| `localStorage` | `theme` | `"light"`, `"dark"` | Segue `prefers-color-scheme` |

Um valor inválido é tratado como ausente.
