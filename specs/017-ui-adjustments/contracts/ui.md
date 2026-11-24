# UI Contracts: Ajustes de interface (017)

Sem Server Action nem endpoint novo. Os contratos são os componentes, as props e os endereços.

## Endereços

| Página | Parâmetro | Valores |
|--------|-----------|---------|
| `/[lang]/control/couple` | `chart` | ausente/inválido → Quem gastou; `type` → Tipo de gasto |

A troca de visão atualiza o endereço com `history.replaceState` (sem recarregar e sem nova entrada
no histórico). O seletor de idioma mantém a query string.

## Componentes novos

### `BackLink` — `src/components/back-link.tsx` (Server Component)

- Props: `href: string` (já localizado).
- Renderiza: `<Link>` com `ArrowLeft` (`aria-hidden`) e o texto `t("common.back")`; alvo ≥ 44 px;
  alinhado à esquerda; primeiro elemento do `<main>`.
- Usado em: Planejamento, Controle e Perfil (→ Home `?view=individual`), Planejamento do casal e
  Controle do casal (→ Home `?view=couple`), inclusive no estado "não planejado" do Controle do
  casal.
- Não usado em: Home, login, convite, `/personal-planning/*` e `/couple-planning/*`.

### `AppLogo` — `src/components/app-logo.tsx` (Server Component)

- Props: `className?: string` (altura por classe de tamanho).
- Renderiza: dois `next/image` (`/logoBright.png` com `dark:hidden`, `/logoDark.png` com
  `hidden dark:block`), sem `preload`. O `alt` é `APP_NAME` em um e `""` no outro.
- Usado em: `AppHeader` (dentro do `<Link>` para a Home, no lugar do ícone de carteira e do nome),
  login e convite (no lugar do `<h1>{APP_NAME}</h1>`, mantendo um `<h1>` com nome acessível).

### `CategoryIconTooltip` — `src/components/category-icon-tooltip.tsx` (Client Component)

- Props: `categoryName: string | null`.
- Renderiza: `button type="button"` de 44 × 44 px, `aria-label` = nome exibido da categoria, com o
  `CategoryIcon` dentro; Tooltip controlado: hover/foco pelo `onOpenChange`, e o toque/clique
  alterna o estado.
- Usado só em `ActualExpenseList`.

### `CouplePeopleChart` — `src/features/couple-home/components/couple-people-chart.tsx` (Client)

- Props: `people` (`userId`, `firstName`, `color`, `limitCents`), `togetherLimitCents`, `expenses`
  (`userId`, `amountCents`, `spentOn`), `endDate`, `monthLabel`, `activeUserId: string | null`.
- Renderiza: `SeriesChart` com uma linha por pessoa + Juntos; com `activeUserId`, só a pessoa.
- Usado por: `CoupleMonthOverview` (Home, que fica com o mesmo resultado) e `CoupleControlDashboard`.

### `CoupleChartViewToggle` — `src/features/couple-control/components/couple-chart-view-toggle.tsx` (Client)

- Props: `value: CoupleChartView`, `onChange(view)`.
- Renderiza: dois botões ("Quem gastou", "Tipo de gasto") com `aria-pressed`, num grupo com
  `aria-label`; alvos ≥ 44 px; a opção ativa é marcada por borda/peso, além da cor.

### `CoupleSplitSummary` — `src/features/couple-planning/components/couple-plan-page/couple-split-summary.tsx`

- Props: `people: CouplePlanSplitPerson[]`, `moment: "present" | "future"`.
- Renderiza, no fim de cada aba: título (ex.: "Quanto cabe a cada um"), uma linha por pessoa com
  bolinha da cor + primeiro nome, valor formatado e "NN%".

## Componentes alterados

| Componente | Mudança |
|------------|---------|
| `AppHeader` | `AppLogo` no lugar do `Wallet` + nome |
| `SpendingChart` | prop `showTotal?: boolean`; série `total` cinza (`--spending-total`), rótulo `t("control.chart.total")` = "Tudo" |
| `MonthOverview` | props `showTotal?: boolean` (repassada) e `chart?: ReactNode` (substitui o `SpendingChart`) |
| `ControlDashboard` | `showTotal`; não passa mais `showCategory` |
| `CoupleControlDashboard` | prop `initialView`; estado da visão + `replaceState`; monta `chart` com o seletor + `CouplePeopleChart` (people) ou `SpendingChart showTotal` (type) |
| `ActualExpenseList` | `CategoryIconTooltip`; sem o texto da categoria; sai a prop `showCategory` |
| `CouplePlanTabs` | `CoupleSplitSummary` no fim de cada aba |
| `CoupleMonthOverview` | passa a usar `CouplePeopleChart` (mesmo resultado) |

## Textos novos (pt-BR / en-US)

| Chave | pt-BR | en-US |
|-------|-------|-------|
| `common.back` | Voltar | Back |
| `couplePlanPage.title` | Planejamento do casal | Couple plan |
| `couplePlanPage.splitTitle` | Quanto cabe a cada um | Each person's share |
| `couplePlanPage.splitLabel` | Divisão entre o casal | Split between the couple |
| `coupleControl.chartView.label` | Ver gráfico por | Chart view |
| `coupleControl.chartView.people` | Quem gastou | Who spent |
| `coupleControl.chartView.type` | Tipo de gasto | Spending type |
| `control.chart.total` | Tudo | All |
