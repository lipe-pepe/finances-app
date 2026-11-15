# Data Model: Novo planejamento do casal

**Feature**: `012-couple-new-planning` | **Date**: 2026-11-15 | **Research**: [research.md](./research.md)

Uma migração: `prisma/migrations/20261116000000_couple_plannings/migration.sql` (Prisma Migrate,
com SQL manual para RLS e políticas de parceiro em `incomes`).

## Tabelas novas

### `couple_plannings` — `CouplePlanning`

Planejamento de um casal para um mês. Criado no primeiro salvamento da etapa Receita.

| Campo | Tipo | Regras |
|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` |
| `couple_id` | uuid FK → `couples.id` | `ON DELETE CASCADE` |
| `month` | date | dia 1 do mês planejado (sempre o mês atual ao gravar, FR-003) |
| `income_saved_at` | timestamptz null | carimbo do último salvamento da Receita |
| `expenses_saved_at` | timestamptz null | carimbo do último salvamento dos Gastos planejados |
| `confirmed_at` | timestamptz null | carimbo da confirmação; nunca volta a null (Edge Cases) |
| `created_at`, `updated_at` | timestamptz | padrão do projeto |

- **Únicos**: `(couple_id, month)`.
- **Estados** (derivados dos carimbos, R9):

```text
sem linha ──Salvar Receita──▶ receita salva ──Salvar Gastos──▶ etapas salvas ──Confirmar──▶ confirmado
                                   ▲                                │   ▲                       │
                                   └────── Salvar Receita de novo ──┘   └── salvar etapas ──────┘
                                                                         (continua confirmado)
```

- "Com planejamento do casal" (Home, FR-002) = `confirmed_at` não nulo no mês atual.

### `couple_expenses` — `CoupleExpense`

Gasto planejado do casal (Momento Presente).

| Campo | Tipo | Regras |
|---|---|---|
| `id` | uuid PK | |
| `couple_planning_id` | uuid FK → `couple_plannings.id` | `ON DELETE CASCADE` |
| `group` | enum `couple_expense_group` (`essentials`, `free`) | Educação não existe (FR-018) |
| `name` | varchar(100) | `nameSchema` |
| `amount` | decimal(12,2) | > 0 e ≤ 999.999.999,99 |
| `category_id` | uuid FK → `categories.id` | obrigatória, `ON DELETE RESTRICT` |
| `position` | smallint | ordem na tela (R3 recria tudo na ordem) |
| `created_at` | timestamptz | |

- **Índice**: `(couple_planning_id, group, position)`.

### `couple_goals` — `CoupleGoal`

Meta do casal no mês (Momento Futuro).

| Campo | Tipo | Regras |
|---|---|---|
| `id` | uuid PK | |
| `couple_planning_id` | uuid FK → `couple_plannings.id` | `ON DELETE CASCADE` |
| `name` | varchar(100) | `nameSchema` |
| `amount` | decimal(12,2) | > 0 e ≤ 999.999.999,99 |
| `category_id` | uuid null FK → `categories.id` | opcional, `ON DELETE SET NULL` |
| `position` | smallint | ordem na tela |
| `created_at` | timestamptz | |

- **Índice**: `(couple_planning_id, position)`.

## Tabela existente alterada (só políticas)

### `incomes` — `Income` (feature 010)

Sem mudança de colunas. A etapa Receita lê e grava as linhas do mês atual dos **dois** membros
(FR-016a). Salvar a Receita apaga e recria as linhas `(user_id, month atual)` de cada membro, na
ordem da tela (R3); a ordem do Planejamento individual é por `created_at`, que a transação grava
crescente na ordem da tela.

## RLS (SQL manual da migração)

- `couple_plannings`, `couple_expenses`, `couple_goals`: RLS habilitado; **SELECT** só para membros
  do casal (`couple_id = public.my_couple_id()`, nas filhas via `EXISTS` no `couple_plannings`);
  sem políticas de escrita (só o servidor, via Prisma, grava — mesmo padrão de `couples`).
- `incomes`: novas políticas `incomes_select_partner`, `incomes_insert_partner`,
  `incomes_update_partner`, `incomes_delete_partner` para `user_id` de outro membro do mesmo casal
  (`EXISTS (SELECT 1 FROM couple_members m WHERE m.user_id = incomes.user_id AND m.couple_id =
  public.my_couple_id())`); escrita com `month >= public.current_planning_month()`, igual às
  `*_own`. Nenhuma política de parceiro em `allocations`, `expenses`, `goals`, `actual_expenses`
  (FR-032).

## Valores calculados (não guardados)

| Valor | Regra | Onde |
|---|---|---|
| Receita total da pessoa | soma das rendas da pessoa no mês | Receita, Revisão |
| Renda total do casal | soma das duas | Receita, Revisão |
| Totais dos grupos | soma de essenciais, livres, metas | Gastos, Revisão |
| Total planejado | essenciais + livres + metas | Revisão |
| Proporção, parte, restante, excedente | `splitCouplePlanning` (R7) | Receita (proporção), Revisão |

Ordem do cálculo: quem convidou = `first`, quem aceitou = `second` (recebe a sobra dos centavos). Ordem
de exibição: usuário logado primeiro.

## Tipos de leitura (servidor → Client Components)

```text
CouplePlanningPerson   { userId, firstName (ou email), initials, avatarUrl, isMe, splitOrder: 1|2 }
CoupleIncomeItem       { name, amountCents }
CoupleExpenseItem      { name, amountCents, categoryId, categoryName, group }
CoupleGoalItem         { name, amountCents, categoryId | null, categoryName | null }
CouplePlanningState    { month, previousMonth, incomeSaved, expensesSaved, confirmed }
```

As consultas ficam em `src/features/couple-planning/queries.ts` e sempre partem do `userId`
autenticado: resolvem o casal dele e só então leem os dados dos dois membros (Princípio V).

## Validação (cliente e servidor, mesmos schemas Zod)

- Item: `name` = `nameSchema`; `amountCents` inteiro 1…`MAX_AMOUNT_CENTS`; no formulário, o texto
  digitado passa por `createAmountSchema(locale)`.
- Gasto: `categoryId` obrigatório e existente; `group` ∈ {`essentials`, `free`}. Meta: `categoryId`
  opcional, existente se informado.
- Receita: `people` com exatamente os dois membros do casal (por `userId`), até 100 itens por pessoa;
  soma total > 0 (FR-016).
- Gastos: até 100 itens por grupo; listas vazias aceitas (FR-020).
- `month` = mês atual, senão `MONTH_CHANGED` (R9).
