# Data Model: Planejamento por mês

**Feature**: `010-monthly-planning` | **Date**: 2026-11-13

## Coluna nova `month` (incomes, expenses, goals, allocations)

| Campo (Prisma) | Coluna | Tipo | Regras |
|---|---|---|---|
| `month` | `month` | `DATE`, `NOT NULL`, sem default | Sempre o dia 1 do mês (`CHECK (EXTRACT(DAY FROM month) = 1)`). Mês do planejamento ao qual a linha pertence |

- `incomes`, `expenses`, `goals`: + `month`, índice `(user_id, month)`.
- `allocations`: + `month`; **chave primária passa a ser `(user_id, month)`** (uma divisão por usuário
  e mês). As CHECKs existentes (porcentagens) continuam.
- `actual_expenses`: **não muda** — o mês de um gasto realizado vem de `spent_on`.

## Regras derivadas

| Conceito | Regra |
|---|---|
| Mês atual | `toPlanningMonth(getToday(now))` no fuso `America/Sao_Paulo` |
| Mês fechado | `month < mês atual` |
| Mês com planejamento | existe ao menos uma linha em `incomes` com `(user_id, month)` (FR-006) |
| Primeiro mês planejado | `MIN(month)` de `incomes` do usuário; `null` sem nenhum ganho |
| Divisão de um mês sem linha em `allocations` | 50% Momento Presente, Educação 0%, Livre 0% (padrão de conta nova) |
| Receita do mês | soma de `incomes.amount` do mês |
| Limites do mês | Momento Presente = receita × `essential_percentage`; partes = receita × porcentagem de cada parte (regras da feature 006), tudo do próprio mês |

## Escrita

| Operação | Mês gravado / filtro |
|---|---|
| Criar ganho, gasto planejado ou meta | `month` = mês atual no momento da chamada |
| Editar/apagar ganho, gasto planejado ou meta | `where: { id, userId, month: mês atual }`; 0 linhas → `NOT_FOUND` |
| Sliders (divisão da receita e das partes) | `upsert` em `(userId, mês atual)` |
| Qualquer escrita em mês fechado | impossível pelas actions; RLS também recusa para `authenticated` |

## RLS (substitui as políticas de escrita de 001)

Para cada uma de `incomes`, `expenses`, `goals`, `allocations`:

- `*_select_own`: inalterada (`auth.uid() = user_id`).
- `*_insert_own`: `WITH CHECK (auth.uid() = user_id AND month >= current_planning_month())`.
- `*_update_own`: `USING` e `WITH CHECK` com a mesma condição.
- `*_delete_own`: `USING` com a mesma condição.

`current_planning_month()` = função SQL `STABLE` criada na migração:
`date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')::date`.

## Migração `20261114000000_monthly_planning`

1. `ALTER TABLE … ADD COLUMN "month" DATE NOT NULL DEFAULT '2026-11-01'` (4 tabelas) — todos os
   dados atuais são de novembro de 2026 (clarificação).
2. `ALTER TABLE … ALTER COLUMN "month" DROP DEFAULT` (4 tabelas).
3. `allocations`: troca da PK para `(user_id, month)`.
4. CHECKs de dia 1, índices `(user_id, month)`.
5. Função `current_planning_month()` e recriação das políticas de escrita.

Nenhuma linha é inserida; usuários sem dados continuam sem planejamento.

## Tipos de leitura

- `PlanningData` (existente): ganha `month: string` ("YYYY-MM-01") e `hasPlanning: boolean`.
- `MonthLimits` (novo): `{ month, revenueCents, presentPercentage, partPercentages, presentLimitCents,
  partLimitCents, hasPlanning }`.
- `PlanningMonths` (novo): `{ months: string[]; firstPlannedMonth: string | null }` (meses com ganho,
  do mais recente ao mais antigo).
