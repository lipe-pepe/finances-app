# Research: Tela Home com o resumo do mês

**Feature**: `009-home-dashboard` | **Date**: 2026-11-13

---

## R1 — Endereço da Home e redirecionamentos (FR-001)

**Decision**: `src/app/[lang]/page.tsx` deixa de redirecionar e passa a ser a Home. Em
`src/lib/app-routes.ts`, `HOME_PATH = "/"`; `src/lib/auth-redirect.ts` deixa de mandar o usuário
logado de `/` para o Controle (só `/login` → `/` quando logado). O login (`signIn`) redireciona para
`HOME_PATH`; o proxy completa o idioma (feature 008). Novo `HOME_ROUTE = "/[lang]"` para
`revalidatePath(HOME_ROUTE, "page")`.

**Rationale**: decisão da clarificação; nenhuma rota nova.

---

## R2 — Cabeçalho sem navegação (FR-002, FR-003)

**Decision**: `AppHeader` perde o `<nav>` Planejamento/Controle e a prop `current`; o bloco
"finances" + ícone vira um `<Link href={localizePath("/")}>`. Seletor de idioma e avatar ficam.
As páginas Planejamento, Controle e Perfil passam a usar `<AppHeader />` sem props.

---

## R3 — Painel reaproveitado do Controle (FR-009–FR-013)

**Decision**: extrair de `ControlDashboard` um componente cliente `MonthOverview`
(`src/features/control/components/month-overview.tsx`) com a barra de uso por parte + resumo
(Disponível, Gasto, Limite, Usado) + gráfico, recebendo os gastos já filtrados por categoria, os
limites e a parte ativa (estado controlado pelo pai: `activePart`, `onTogglePart`). O
`ControlDashboard` passa a usar `MonthOverview` com o filtro de categoria e a lista em volta (sem
mudança visível); a Home usa `MonthOverview` sem filtro e sem lista.

**Rationale**: "painel igual ao do Controle" sem duplicar lógica (Princípio III: um Client
Component só, perto da folha).

**Alternatives considered**: renderizar `ControlDashboard` com props para esconder categoria e lista
— acopla as duas páginas com flags.

---

## R4 — Formulário compartilhado com Parte em select (FR-014–FR-016)

**Decision**: o formulário de gasto realizado já é um componente só (`ActualExpenseForm`), usado no
Controle (coluna e painel do celular). A Home reaproveita o mesmo componente e o mesmo
`ActualExpenseSheetProvider`/`RegisterExpenseButton` para o celular. O campo Parte troca o
`PartPicker` (rádios) por `PartSelect` (`src/features/planning/components/part-select.tsx`,
`Select` do shadcn controlado por `Controller` do React Hook Form, opções na ordem de
`PRESENT_PARTS`, cada uma com o ponto de cor e o nome). `PART_DOT_CLASSES` sai de `part-picker.tsx`
para `src/features/planning/components/part-colors.ts`; `part-picker.tsx` é removido (sem outros
usos).

---

## R5 — Dados da Home e troca de mês sem endereço (FR-006–FR-008, FR-019)

**Decision**:
- Consulta `getHomeMonthData(userId, month, today)` em `src/features/home/queries.ts`: devolve
  `{ month, status, actualExpenses, limits }`, com `status` = `"open"` (mês atual com
  planejamento), `"unplanned"` (mês atual sem ganho), `"closed"` (mês anterior com planejamento) ou
  `"closedUnplanned"` (mês anterior sem ganho — FR-019a). Usa `getMonthLimits` (feature 010) e os
  gastos realizados do intervalo do mês (mesma consulta do Controle, extraída para
  `getActualExpensesOfMonth(userId, month)`).
- `getHomeMonths(userId, today)`: do `firstPlannedMonth` (feature 010) até o mês atual, **todos**
  os meses do intervalo (inclusive os pulados), do mais recente ao mais antigo; sem planejamento,
  só o mês atual.
- A página Home renderiza no servidor o mês atual e a lista de meses. Trocar de mês no select chama
  a Server Action de leitura `loadHomeMonth(month)` (`src/features/home/actions.ts`), que valida o
  mês contra `getHomeMonths` do usuário (fora da lista → `NOT_FOUND`) e devolve o mesmo formato de
  `getHomeMonthData`. O mês escolhido fica só no estado do cliente (`HomeView`), não vai para o
  endereço e volta ao mês atual ao recarregar (FR-006).
- Os dados do mês atual sempre vêm das props do servidor (atualizadas pela revalidação após
  registrar um gasto); meses carregados pela action ficam num cache local da sessão da página.

**Rationale**: atende "sempre abre no mês atual" e "não fica no endereço" sem carregar todos os
meses de uma vez.

**Alternatives considered**: `?month=` no endereço com `router.replace` — contraria a spec; carregar
todos os meses no servidor — cresce sem limite com o tempo.

---

## R6 — Revalidação depois de registrar gasto (FR-017)

**Decision**: as actions de gasto realizado (`createActualExpense`, `updateActualExpense`,
`deleteActualExpense`) passam a revalidar também `HOME_ROUTE` (`revalidatePath("/[lang]", "page")`);
as de ganhos, gastos planejados e metas também (os limites da Home mudam).

---

## R7 — Abas Casal / Individual (FR-005)

**Decision**: `HomeViewTabs` (cliente): `role="tablist"` com dois `<button role="tab"
aria-selected>`; estado local, Individual selecionada; setas esquerda/direita trocam a aba (padrão de
abas); não controla painel nenhum (sem `aria-controls`) e não altera dados. Textos `home.tabs.*`.

---

## R8 — Textos (FR-021)

Chaves novas em `home.*` nos dois dicionários: `monthLabel` (rótulo acessível do select),
`closedBadge` ("FECHADO"/"CLOSED"), `closedNotice`, `goToCurrent` ("Ir para {month}"),
`notPlanned` ("Este mês não foi planejado."), `planButton` ("Planejar"/"Plan"),
`shortcuts.planning`, `shortcuts.control`, `shortcutsLabel`, `tabs.couple`, `tabs.individual`,
`tabsLabel`. "Faça o planejamento de <mês>" reaproveita `planning.planMonth` (feature 010).
