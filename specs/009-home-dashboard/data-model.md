# Data Model: Tela Home com o resumo do mês

**Feature**: `009-home-dashboard` | **Date**: 2026-11-13

**Sem mudança no banco.** A Home só lê o planejamento por mês (feature 010) e os gastos realizados
(features 003/006), e registra gastos realizados como o Controle.

## Tipos de leitura (novos)

### `HomeMonthStatus`

| Valor | Quando | O que a Home mostra |
|---|---|---|
| `open` | mês atual com ao menos um ganho | painel + formulário |
| `unplanned` | mês atual sem ganho | "Faça o planejamento de <mês>" + Planejar (FR-019) |
| `closed` | mês anterior com ganho | FECHADO + painel + aviso de mês fechado no lugar do formulário (FR-018) |
| `closedUnplanned` | mês anterior sem ganho (pulado) | FECHADO + "Este mês não foi planejado." (FR-019a) |

### `HomeMonthData`

| Campo | Tipo | Origem |
|---|---|---|
| `month` | `string` ("YYYY-MM-01") | parâmetro |
| `status` | `HomeMonthStatus` | `isClosedMonth` (010) + `MonthLimits.hasPlanning` |
| `actualExpenses` | `ActualExpenseItem[]` | gastos realizados com `spentOn` no mês, mais recentes primeiro |
| `limits` | `MonthLimits` | `getMonthLimits(userId, month)` (010) |

### `HomeData` (página)

| Campo | Tipo | Regra |
|---|---|---|
| `today` | `string` | `getToday(new Date())` |
| `currentMonth` | `string` | `toPlanningMonth(today)` |
| `months` | `string[]` | de `firstPlannedMonth` até `currentMonth`, todos os meses, decrescente; sem planejamento: `[currentMonth]` (FR-007) |
| `current` | `HomeMonthData` | dados do mês atual |
| `categories` | `CategoryOption[]` | para o formulário |

## Estado no cliente (`HomeView`)

| Estado | Inicial | Regras |
|---|---|---|
| `selectedMonth` | `currentMonth` | não vai para o endereço; recarregar volta ao atual (FR-006) |
| `loaded` | `{}` | cache de `HomeMonthData` de meses fechados carregados pela action |
| `activePart` | `null` | volta a `null` ao trocar de mês (FR-011) |
| `view` (abas) | `"individual"` | só visual (FR-005) |

## Regras derivadas

- Mês fechado = `isClosedMonth(month, currentMonth)` (010).
- Mês com planejamento = `MonthLimits.hasPlanning` (010: ao menos um ganho).
- Valores do painel: mesmas funções do Controle (`filterActualExpenses`, `sumByPart`,
  `buildPartSeries`, `getAvailableCents`, `getUsedPercentage`), sem filtro de categoria.
