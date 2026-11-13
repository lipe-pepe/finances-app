# Research: Planejamento por mês

**Feature**: `010-monthly-planning` | **Date**: 2026-11-13

---

## R1 — Modelo: coluna `month` nas tabelas do planejamento

**Decision**: acrescentar `month DATE NOT NULL` (sempre o dia 1 do mês, ex.: `2026-11-01`) em
`incomes`, `expenses` e `goals`, e em `allocations`, cuja chave primária passa de `(user_id)` para
`(user_id, month)`. Índices `(user_id, month)` nas três tabelas de itens (substituem os índices
`(user_id, created_at)` nas consultas). `CHECK (EXTRACT(DAY FROM month) = 1)` nas quatro tabelas.

**Rationale**: é a menor mudança que liga todo o planejamento a um mês: as consultas e as actions
existentes só ganham um filtro/valor `month`. `DATE` com dia 1 reaproveita `toDbDate`/`fromDbDate`
de `src/lib/calendar.ts` e ordena naturalmente.

**Alternatives considered**: tabela `planning_months` (pai) com `planning_month_id` nas filhas —
mais normalizada, mas exige join em toda consulta e uma linha-pai criada antes do primeiro item
(complica o "mês novo vazio"); coluna `TEXT "YYYY-MM"` — sem tipo de data, comparações por texto.

---

## R2 — "Mês atual", "mês fechado" e funções puras

**Decision**: `src/lib/planning-month.ts` (puro, testável):
- `toPlanningMonth(date: "YYYY-MM-DD") → "YYYY-MM-01"`;
- `getCurrentPlanningMonth(now: Date)` = `toPlanningMonth(getToday(now))` (fuso
  `America/Sao_Paulo`, o mesmo do Controle);
- `isClosedMonth(month, currentMonth)` = `month < currentMonth` (comparação de strings ISO);
- `formatPlanningMonth`/`monthInSentence(month, locale)` reaproveitam `formatMonthLabel` (feature
  008) — o segundo põe o mês em minúscula no meio da frase em pt-BR (já existe a mesma lógica em
  `dateHint`, que passa a usar o helper).

**Rationale**: a mesma regra de "hoje" do Controle evita divergência na virada do mês.

---

## R3 — Escrita só no mês atual (FR-003, FR-009)

**Decision**: toda Server Action de escrita do planejamento calcula `month =
getCurrentPlanningMonth(new Date())` no momento da chamada:
- **create** (`createIncome`, `createExpense`, `createGoal`): grava com esse `month`.
- **update/delete** (`update*`, `delete*`): `updateMany`/`deleteMany` com
  `where: { id, userId, month }` — um item de mês fechado (ou de outro usuário) resulta em 0 linhas →
  `NOT_FOUND`, sem alterar nada. Não há código de erro novo: a tela do Planejamento só lista itens do
  mês atual, então isso só acontece na virada do mês com a página aberta ou contornando a tela.
- **sliders** (`saveAllocation`, `savePresentSplit`): `upsert` em `(userId, month)`.

**Defesa em profundidade**: as políticas RLS de `incomes`, `expenses`, `goals` e `allocations` para
INSERT/UPDATE/DELETE passam a exigir também `month >= date_trunc('month', now() AT TIME ZONE
'America/Sao_Paulo')::date`, de modo que mesmo a API do Supabase não altera meses fechados. SELECT
continua só por `auth.uid() = user_id`. (O Prisma ignora RLS; a regra de verdade é a das actions.)

**Alternatives considered**: código `CLOSED_MONTH` novo no `ActionError` — sem tela que o exiba nesta
feature; trigger no banco — mais difícil de testar com relógio simulado e redundante com o RLS.

---

## R4 — Leituras por mês

**Decision**: em `src/features/planning/queries.ts`:
- `getPlanningData(userId, month)` — o que já existe, filtrado por `month`; `allocation` lida por
  `(userId, month)`; sem linha → divisão padrão (`DEFAULT_ESSENTIAL_PERCENTAGE` = 50, 0, 0).
- `getPlanningMonths(userId)` — meses distintos com ao menos um ganho (`incomes`), ordem decrescente;
  `firstPlannedMonth` = o último da lista (ou `null`). Para a feature 009.
- `hasPlanning(userId, month)` — existe ganho no mês (FR-006).
- `getMonthLimits(userId, month)` — receita, porcentagens e limites do Momento Presente e das partes
  daquele mês (o mesmo cálculo que hoje está em `getControlData`), reaproveitado pelo Controle e pela
  Home.

`getControlData(userId, today)` passa a usar `getMonthLimits(userId, toPlanningMonth(today))`.

---

## R5 — Migração dos dados existentes (FR-012–FR-014)

**Decision**: migração do Prisma `20261114000000_monthly_planning`:
1. `ADD COLUMN month DATE NOT NULL DEFAULT '2026-11-01'` nas quatro tabelas (todas as linhas atuais
   são de novembro de 2026, confirmado na clarificação), depois `ALTER COLUMN month DROP DEFAULT`;
2. em `allocations`: `DROP CONSTRAINT allocations_pkey`, `ADD PRIMARY KEY (user_id, month)`;
3. `CHECK` de dia 1 e índices `(user_id, month)`;
4. recriar as 12 políticas de escrita com a condição de mês (R3).

Usuários sem dados não ganham linhas (nada é inserido). Sem `DEFAULT` permanente: toda escrita
informa o mês explicitamente, evitando gravar no mês errado.

**Rationale**: migração simples e determinística, sem copiar planejamento para meses anteriores.

---

## R6 — Planejamento: nome do mês e mês sem planejamento (FR-002, FR-007)

**Decision**: na página Planejamento, abaixo do título "Planejamento", o subtítulo atual ganha uma
linha com o mês planejado: `planning.monthLabel` → "Novembro de 2026" (destaque discreto, como o mês
no Controle). Sem ganho no mês, acima das abas aparece um bloco informativo com
`planning.planMonth` → "Faça o planejamento de {month}" ("Faça o planejamento de dezembro" /
"Plan December"), a mesma chave que a Home (009) vai usar; nada mais (sem botão de copiar). As abas
continuam funcionando normalmente (o usuário cadastra o primeiro ganho na aba Receita).

**Rationale**: atende à clarificação ("a mesma mensagem da Home e nada mais") sem bloquear o
Planejamento.

---

## R7 — Testes com relógio

**Decision**: testes de integração das actions usam `vi.setSystemTime` (padrão já usado nos testes
do Controle) para simular novembro e dezembro de 2026; um teste cobre a virada: criar em novembro,
avançar para dezembro, conferir que `getPlanningData(user, '2026-12-01')` vem vazio e que
`updateIncome` do item de novembro devolve `NOT_FOUND` sem alterar a linha.
