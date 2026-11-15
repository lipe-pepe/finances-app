# Contract: UI

**Feature**: `014-couple-home`. Referência visual: `docs/design/home-couple/screens/`.

## Home (`src/app/[lang]/page.tsx`)

O servidor carrega `getHomeMonthData` e `getCoupleHomeMonthData` do mês atual, `getHomeMonths`,
as categorias e o casal. Depois renderiza:

```text
<AppHeader />
<main>
  <HomeShell initialView months currentMonth today
             individual={HomeMonthData} couple={CoupleHomeMonthData | null}
             coupleView={CoupleView | null} categories />
</main>
```

### `HomeShell` (novo, `"use client"`: estado do mês, da aba e cache dos meses)

- Linha do topo: o select do mês e o selo FECHADO à esquerda; à direita, a `tablist` Casal/Individual
  (componente `HomeViewTabs`, que agora só desenha as abas). Usa `justify-between` e `flex-wrap`, e
  a linha quebra em telas estreitas.
- Trocar de mês: chama `loadHomeMonth` uma vez por mês fechado e guarda as duas abas. O erro aparece
  em `role="alert"` e o mês anterior continua selecionado.
- Trocar de mês ou de aba limpa o filtro da legenda (parte ou pessoa).
- O painel ativo fica dentro de `role="tabpanel"`:
  - Individual: `HomeView` (sem select) + `HomeShortcuts`.
  - Casal: `CouplePanel`. Sem casal, mostra o estado da spec 011. Com casal, `CoupleHeader` +
    `CoupleHomeView` + `HomeShortcuts showControl={false}`.

### `CoupleHomeView` (cliente)

| Status | Conteúdo |
|---|---|
| `open` | `OverLimitAlerts` · `CoupleMonthOverview` (seção "Gastos do casal no mês") · coluna "Registrar gasto do casal" com `ActualExpenseForm target="couple"`; no celular, `RegisterExpenseButton` com o mesmo título |
| `closed` | `OverLimitAlerts` · `CoupleMonthOverview` · `ClosedMonthNotice` |
| `unplanned` | `UnplannedMonthCard` com o link para `COUPLE_PLANNING_PATH` |
| `closedUnplanned` | `NotPlannedMonthCard` |

### `OverLimitAlerts`

- Lista acima do painel, um item por pessoa acima do limite: ícone `TriangleAlert` (decorativo) e o
  texto `couple.home.overLimit` = "{name} gastou {amount} além do planejado." / "{name} spent
  {amount} over the plan.".
- `role="status"` no contêiner. Nada é renderizado sem avisos. Usa as cores de alerta (`destructive`).

### `CoupleMonthOverview`

- `SeriesUsageBar`: trechos das duas pessoas (cor `--user-<cor>`), legenda com
  "<nome> <pct>%" de cada uma e "Juntos 100%" (`--couple-together`), com `aria-pressed`. Juntos fica
  pressionado sem filtro de pessoa. Tocar na pessoa ativa ou em Juntos limpa o filtro.
- `SpendingSummary` com o limite e o gasto de Juntos ou da pessoa filtrada.
- `SeriesChart`: sem filtro, as linhas das duas pessoas e a de Juntos, cada uma com o limite
  tracejado. Com filtro, a área da pessoa. O resumo em texto (`figcaption` sr-only) segue
  "<nome>: gasto acumulado de X de um limite de Y."
- Ordem: o usuário logado primeiro.

### `HomeShortcuts`

A nova prop `showControl` (padrão `true`) controla "Ver controle completo". Na aba Casal,
"Acessar planejamento" leva a `COUPLE_PLANNING_PATH`.

## Componentes genéricos (`features/control/components`)

- `SeriesUsageBar({ series, totalLimitCents, active, onToggle, together? })`, em que
  `series[] = { key, label, dotClass, percent, spentCents }`. `PartUsageBar` passa a usá-lo, com o
  mesmo comportamento de tooltip e alvos de 44 px.
- `SeriesChart({ points, series, monthLabel })`, em que
  `series[] = { key, label, strokeVar, borderClass, limitCents }`. `SpendingChart` passa a usá-lo.

## Planejamento individual

- `PresentSplitSlider`: um ponto (fim de Gastos Essenciais), duas faixas e a lista com duas partes;
  o rótulo do ponto é "Gastos Essenciais e Livre".
- `PartSelect`: opções Gastos Essenciais e Livre.

## Textos novos (`pt-BR` / `en-US`)

| Chave | pt-BR | en-US |
|---|---|---|
| `couple.home.sectionLabel` | Gastos do casal no mês | Couple's spending this month |
| `couple.home.peopleLabel` | Pessoas do casal | Couple members |
| `couple.home.together` | Juntos | Together |
| `couple.home.overLimit` | {name} gastou {amount} além do planejado. | {name} spent {amount} over the plan. |
| `couple.home.registerTitle` | Registrar gasto do casal | Log couple expense |

Saem as chaves de Educação em `parts.*`. A categoria "Educação" continua (FR-028).
