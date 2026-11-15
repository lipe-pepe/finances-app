# Data Model: Home do casal

## Tabelas

### CoupleActualExpense → `couple_actual_expenses` (nova)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | uuid | PK, `gen_random_uuid()` |
| `coupleId` → `couple_id` | uuid | FK `couples.id`, `ON DELETE CASCADE` |
| `userId` → `user_id` | uuid | quem registrou; FK `auth.users` (SQL manual); precisa ser membro do casal (verificado na action) |
| `name` | varchar(100) | obrigatório (mesmo `nameSchema` do Controle) |
| `amount` | decimal(12,2) | > 0, dentro do limite aceito |
| `categoryId` → `category_id` | uuid | FK `categories.id`, `ON DELETE RESTRICT` |
| `spentOn` → `spent_on` | date | dentro do mês atual na criação (schema) |
| `part` | `present_part` | `essentials` ou `free`; padrão `essentials` |
| `createdAt` | timestamptz | `now()` |

Índice `(couple_id, spent_on)`. A relação `Category.coupleActualExpenses` impede apagar uma
categoria em uso, como nos gastos individuais.

**RLS**: habilitado. Uma política de SELECT para `authenticated`: `couple_id = public.my_couple_id()`.
Não há políticas de escrita (só o servidor escreve, via Prisma).

### Allocation → `allocations` (alterada)

- Remove `education_percentage`.
- Gastos Essenciais = `essential_percentage − free_percentage` (derivado).
- O CHECK `allocations_present_parts_check` passa a ser `free_percentage >= 0 AND free_percentage <=
  essential_percentage`.

### Enum `present_part` (alterado)

`essentials`, `free`. Os valores `education` em `expenses.part` e `actual_expenses.part` passam a
`essentials` antes da troca do enum (research R8).

## Valores calculados (não guardados)

### CoupleLimits (`lib/couple-limits.ts`)

Entrada: renda de quem convidou (`first`), renda de quem aceitou (`second`) e `plannedCents` (soma
dos gastos essenciais e livres do planejamento do casal no mês).

| Saída | Regra |
|---|---|
| `togetherLimitCents` | `plannedCents` |
| `first/second.limitCents` | renda > 0: `splitCouplePlanning` (metade para cima em `first`, sobra em `second`); renda total 0: `floor(planned/2)` e a sobra |
| `first/second.percent` | inteiros que somam 100; renda total 0 → 50/50 |

Invariante: `first.limitCents + second.limitCents = togetherLimitCents`.

### OverLimitAlert

Uma por pessoa com `spentCents > limitCents`: `{ person, excessCents = spent − limit }`. Vem na ordem
de exibição (usuário logado primeiro) e não depende do filtro.

### CoupleHomeMonthData (`features/couple-home/queries.ts`)

```text
{
  month: "YYYY-MM-01",
  status: "open" | "unplanned" | "closed" | "closedUnplanned",   // mesma regra da Home (FR-016/017)
  people: [CoupleHomePerson, CoupleHomePerson],                   // usuário logado primeiro
  togetherLimitCents: number,
  expenses: { userId, amountCents, spentOn, part }[],             // do mês, sem nome/categoria
}
CoupleHomePerson = { userId, firstName, color, isMe, percent, limitCents }
```

Sem planejamento confirmado, os limites vêm zerados e `expenses` vem vazio. Os itens trazem só o
necessário para os totais e o gráfico: na Home não há lista (FR-012), e ver os gastos do outro em
detalhe fica para o Controle do casal futuro.

### HomeMonthBundle (resposta de `loadHomeMonth`)

`{ individual: HomeMonthData, couple: CoupleHomeMonthData | null }`. O valor é `null` sem casal.

## Estados

O status do mês segue a Home individual (spec 009). Na aba Casal, "planejado" = planejamento do
casal com `confirmed_at` preenchido.

| Status | Aba Casal |
|---|---|
| `open` | avisos + painel + formulário |
| `unplanned` | "Faça o planejamento de <mês>" + Planejar (fluxo do casal) |
| `closed` | avisos + painel + aviso de mês fechado + "Ir para <mês atual>" |
| `closedUnplanned` | "Este mês não foi planejado." |

## Meses do select

`getHomeMonths`: do menor entre o primeiro mês com `incomes` do usuário e o primeiro
`couple_plannings.month` confirmado do casal dele, até o mês atual, em ordem decrescente. Sem
nenhum dos dois, só o mês atual.
