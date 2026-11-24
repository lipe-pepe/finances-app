# Data Model: Jornada de planejamento

**Feature**: `015-planning-journey` | **Date**: 2026-11-22

## Tabela nova: `personal_plannings` (modelo `PersonalPlanning`)

Estado do planejamento individual de um usuário em um mês (research R1).

| Campo | Tipo | Regra |
|---|---|---|
| `user_id` | uuid | PK (com `month`); FK para `auth.users(id)` `ON DELETE CASCADE` (SQL manual, como nas outras tabelas) |
| `month` | date | PK (com `user_id`); sempre o dia 1 do mês |
| `income_saved_at` | timestamptz, nulo | carimbo da etapa Receita do fluxo individual |
| `expenses_saved_at` | timestamptz, nulo | carimbo da etapa Gastos planejados |
| `confirmed_at` | timestamptz, nulo | mês planejado no individual; nunca volta a nulo |
| `created_at` / `updated_at` | timestamptz | padrão do projeto |

```prisma
// Planejamento individual de um mês (feature 015): carimbos do fluxo e a confirmação.
// confirmedAt é o que faz o mês contar como planejado no individual; nunca volta a nulo.
model PersonalPlanning {
  userId          String    @map("user_id") @db.Uuid
  month           DateTime  @db.Date
  incomeSavedAt   DateTime? @map("income_saved_at") @db.Timestamptz(6)
  expensesSavedAt DateTime? @map("expenses_saved_at") @db.Timestamptz(6)
  confirmedAt     DateTime? @map("confirmed_at") @db.Timestamptz(6)
  createdAt       DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)

  @@id([userId, month])
  @@map("personal_plannings")
}
```

**RLS** (Princípio V): `ENABLE ROW LEVEL SECURITY` e a política
`personal_plannings_select_own` (`FOR SELECT TO authenticated USING (user_id = auth.uid())`). A
escrita passa só pelo servidor (Prisma), como em `couple_plannings`. Nenhum dado do parceiro é
exposto.

**Migração** `prisma/migrations/20261122000000_personal_plannings/` (Prisma Migrate):

1. `CREATE TABLE` + FK para `auth.users` + RLS e política.
2. Backfill (FR-004): uma linha confirmada por `(user_id, month)` distinto de `incomes`, com os três
   carimbos iguais a `now()`.

**Transições**:

```text
(sem linha) ──Salvar Receita──▶ incomeSaved ──Salvar Gastos──▶ incomeSaved+expensesSaved ──Confirmar──▶ confirmed
     │                                                                                         ▲
     └──────────────── "Confirmar planejamento individual" na página Planejamento ─────────────┘
                       (exige renda > 0; preenche os carimbos nulos)
```

Depois de `confirmed`, editar ganhos, gastos ou divisão na página Planejamento não muda a linha.

## Tabelas alteradas

Nenhuma coluna muda. O comportamento muda assim:

- `couple_plannings`: `confirmed_at` passa a fechar o fluxo do casal (FR-015b). `expenses_saved_at`
  passa a ligar o item "Gastos do Casal" (FR-018).
- `couple_expenses` / `couple_goals`: ganham escrita por item na página do casal (research R13).
  `position` de um item novo = maior posição do grupo + 1.
- `couple_actual_expenses`: passa a ser lida também no Controle individual de quem registrou
  (`user_id`), sem mudar o RLS (o autor já é membro do casal).

## Valores calculados (não guardados)

### Parte do casal (`CoupleShare`), em `lib/couple-share.ts`

```text
input:  first/second.incomeCents (ordem convidou/aceitou), essentialsCents, freeCents, goalsCents
output: por pessoa → { essentialsCents, freeCents, goalsCents }
regra:  cada balde = getCoupleLimits({ first, second, plannedCents: balde })   (spec 014, R2)
        renda total 0 → 50/50; sobra do centavo para second
invariante: first.X + second.X = balde X, para cada X
```

Exemplo (US4): rendas 9.000 / 6.000, essenciais 6.800, livres 520, metas 3.500 → pessoa de 60%:
4.080 / 312 / 2.100; pessoa de 40%: 2.720 / 208 / 1.400.

### Item "Gastos do Casal" (`CoupleShareRow`)

- Momento Presente: até duas linhas (Gastos Essenciais e Livre); Momento Futuro: uma linha.
- Aparece com casal formado, `couple_plannings.expenses_saved_at` não nulo no mês e valor > 0.
- Soma em `expensesTotalCents`, `expensesTotalCentsByPart[part]` e `goalsTotalCents` de `PlanningData`.

### Revisão individual (`PersonalReview`), em `lib/personal-review.ts`

```text
input:  revenueCents, presentPercentage, freePercentage, essentialsCents, freeCents, goalsCents
output: present  { reservedCents, plannedCents, remainingCents, excessCents }
        essentials / free (partes) { reservedCents, plannedCents, remainingCents, excessCents }
        future   { reservedCents, plannedCents, remainingCents, excessCents }
regra:  reservado = calculatePlannedCents / getPartCents (spec 006); restante = reservado − planejado;
        excesso = max(0, planejado − reservado)
```

## Tipos alterados

| Tipo | Mudança |
|---|---|
| `PlanningData` (`planning/queries.ts`) | `hasPlanning` = confirmado; novo `coupleShare: CoupleShareCents \| null`; os totais incluem a parte do casal |
| `MonthLimits` | `hasPlanning` = confirmado (limites continuam pela renda) |
| `PlanningMonths` | meses com `confirmed_at` em vez de meses com ganho |
| `ActualExpenseItem` (`control/queries.ts`) | novo `source: "personal" \| "couple"` |
| `CoupleHomeMonthData` (`couple-home/queries.ts`) | novo `personalPlanningPending: boolean` |
| `CouplePlanningStepState` | vira `PlanningStepState` em `lib/planning-step.ts` (genérico), usado pelos dois fluxos |

## Validação (Zod, cliente e servidor)

- `personalIncomeStepSchema`: `month`, `incomes[]` (máx. 100, mesmos campos de
  `plannedItemSchema`), `presentPercentage` e `freePercentage` com os limites de
  `allocation/schemas.ts`. A renda total precisa ser maior que zero (FR-009).
- `personalExpensesStepSchema`: `month`, `essentials[]` e `free[]` (categoria obrigatória) e
  `goals[]` (categoria opcional), máx. 100 cada. Listas vazias valem (FR-011).
- `confirmPersonalPlanningSchema`: `month`.
- `couplePlannedItemSchema` (página do casal): `month`, `group: "essentials" | "free" | "goals"`,
  nome, valor e categoria (obrigatória em `essentials`/`free`, opcional em `goals`); na edição,
  `id`, nome e valor.
