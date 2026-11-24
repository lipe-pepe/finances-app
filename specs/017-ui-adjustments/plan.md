# Implementation Plan: Ajustes de interface

**Branch**: `017-ui-adjustments` | **Date**: 2026-11-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/017-ui-adjustments/spec.md`

## Summary

Seis ajustes de interface, sem mudança de schema:

1. **Planejamento do casal**: título "Planejamento do casal" com o mês e o ano como subtítulo
   (`formatPlanningMonth`), e, no fim de cada aba, a parte de cada pessoa (valor e %). A conta usa
   `getCoupleShare`/`getCoupleLimits`, a mesma do item "Gastos do Casal" (research R1, R2).
2. **Controle do casal**: um seletor "Quem gastou" (padrão) / "Tipo de gasto", guardado em
   `?chart=type`. A visão por pessoa reaproveita o gráfico da Home, extraído para
   `CouplePeopleChart`. A visão por tipo usa o gráfico por parte com a linha "Tudo" (R3, R4).
3. **Controle individual**: linha "Tudo" (cinza, token novo `--spending-total`) com o limite do
   Momento Presente. A Home não muda (R5).
4. **Listas do Controle**: o nome da categoria sai da linha e vai para o tooltip do ícone, que abre
   com hover, foco e toque (R6).
5. **Botão "Voltar"** (Server Component, link para a Home na aba certa) nas páginas fora da Home e
   fora dos fluxos (R7).
6. **Logo** clara/escura (`next/image`, troca por `prefers-color-scheme`) no cabeçalho, no login e
   no convite (R8).

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node.js 20+

**Primary Dependencies**: Next.js 16.4.5 (App Router; ler `node_modules/next/dist/docs/` antes de
codar, em especial `02-components/image.md`), React 19, Tailwind CSS + shadcn/ui, Radix UI (Tooltip),
Recharts, lucide-react

**Storage**: Supabase PostgreSQL via Prisma, só leitura a mais (as rendas do mês no Controle do
casal). Sem migration.

**Testing**: Vitest + Testing Library (unitários); integração com banco não roda neste ambiente
(memória do projeto: sem Supabase local)

**Target Platform**: Web, a partir de 360 px, temas claro e escuro (`prefers-color-scheme`)

**Project Type**: aplicação web Next.js única (`src/app`, `src/features`, `src/lib`, `src/components`)

**Performance Goals**: a troca de visão do gráfico acontece no navegador, sem ida ao servidor; a
logo é otimizada pelo `next/image`, sem `preload` das duas versões

**Constraints**: a cor de pessoa nunca aparece sozinha; o "Tudo" cinza é um token com valor nos dois
temas e contraste ≥ 3:1; os alvos têm ≥ 44 px (botão Voltar, seletor, ícone com tooltip); o
`"use client"` só aparece nos componentes interativos novos (tooltip controlado, seletor, gráfico)

**Scale/Scope**: ~6 componentes novos, ~9 alterados, 5 páginas com o Voltar, 2 queries alteradas,
textos pt-BR e en-US

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|-----------|-------------|--------|
| I. Idioma no código | Arquivos e identificadores em inglês (`BackLink`, `AppLogo`, `CategoryIconTooltip`, `CouplePeopleChart`, `couple-chart-view`, `?chart=`); comentários em português | ✅ |
| II. Testes | Unitários: `parseCoupleChartView`, `withTotalSeries`, `SpendingChart` com "Tudo", `CouplePeopleChart`, `CoupleChartViewToggle`, `CoupleControlDashboard` (visão inicial, troca, filtros), `CoupleSplitSummary`, `CategoryIconTooltip` (hover/foco/toque, nome acessível), `ActualExpenseList` sem categoria, `BackLink`, `AppLogo`, `AppHeader`, login e convite; contraste do token novo; teste rastreável em `tests/unit/specs/ui-adjustments.test.tsx`. Sem endpoint novo, então sem teste de integração novo; os testes de integração que já existem para `getCouplePlanPageData`/`getCoupleControlData` ganham as asserções dos campos novos | ✅ |
| III. SSR primeiro | Páginas, `BackLink`, `AppLogo` e `CoupleSplitSummary` sem diretiva; dados (divisão, limites por pessoa, visão inicial pelo `searchParams`) no servidor; `"use client"` justificado só no tooltip controlado, no seletor e no gráfico | ✅ |
| IV. React Hook Form | Nenhum formulário novo ou alterado | ✅ (n/a) |
| V. Supabase/Prisma | Sem migration; a leitura nova (rendas) parte do `coupleId` resolvido do `userId` da sessão (`getCoupleContext`) | ✅ |
| VI. Design system | Token novo `--spending-total` (claro/escuro) no `globals.css` e no teste de contraste; o resto é token existente (`--user-*`, `--couple-together`, `part-*`); nome junto da cor no bloco de divisão e no gráfico; "Tudo" com rótulo na legenda; alvos de 44 px; 360 px. Divergência visual em relação a `docs/design/`: logo em imagem no lugar do ícone + nome, registrada aqui | ✅ |

Re-check pós-design: sem violações; Complexity Tracking vazio.

## Project Structure

### Documentation (this feature)

```text
specs/017-ui-adjustments/
├── plan.md              # Este arquivo
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── globals.css                               # + --spending-total (claro/escuro)
│   └── [lang]/
│       ├── planning/page.tsx                     # + BackLink (Home individual)
│       ├── planning/couple/page.tsx              # título + subtítulo do mês; + BackLink (Home casal)
│       ├── control/page.tsx                      # + BackLink
│       ├── control/couple/page.tsx               # + BackLink; lê searchParams → initialView
│       ├── profile/page.tsx                      # + BackLink
│       ├── login/page.tsx                        # AppLogo
│       └── invite/[token]/page.tsx               # AppLogo
├── components/
│   ├── back-link.tsx                             # NOVO
│   ├── app-logo.tsx                              # NOVO
│   └── category-icon-tooltip.tsx                 # NOVO (client)
├── lib/
│   ├── couple-chart-view.ts                      # NOVO: views, parse, build URL
│   ├── couple-control.ts                         # CoupleControlPerson + percent, limitCents
│   └── present-parts.ts                          # + withTotalSeries
├── features/
│   ├── planning/components/app-header.tsx        # AppLogo no lugar do Wallet + nome
│   ├── control/components/
│   │   ├── spending-chart.tsx                    # showTotal / série "Tudo"
│   │   ├── month-overview.tsx                    # showTotal, chart?: ReactNode
│   │   ├── control-dashboard.tsx                 # showTotal; sem showCategory
│   │   └── actual-expense-list.tsx               # CategoryIconTooltip; sem texto da categoria
│   ├── couple-home/components/
│   │   ├── couple-people-chart.tsx               # NOVO (extraído de couple-month-overview)
│   │   └── couple-month-overview.tsx             # usa CouplePeopleChart
│   ├── couple-control/
│   │   ├── queries.ts                            # rendas → getCoupleLimits por pessoa
│   │   └── components/
│   │       ├── couple-control-dashboard.tsx      # visão do gráfico + replaceState
│   │       └── couple-chart-view-toggle.tsx      # NOVO
│   └── couple-planning/
│       ├── queries.ts                            # getCouplePlanPageData + split
│       └── components/couple-plan-page/
│           ├── couple-plan-tabs.tsx              # CoupleSplitSummary no fim das abas
│           └── couple-split-summary.tsx          # NOVO
└── i18n/dictionaries/{pt-BR,en-US}.ts            # textos de contracts/ui.md

tests/unit/
├── lib/couple-chart-view.test.ts, present-parts.test.ts (+ withTotalSeries)
├── components/back-link, app-logo, category-icon-tooltip, couple-people-chart,
│   couple-chart-view-toggle, couple-split-summary (novos) + ajustes em app-header,
│   spending-chart, month-overview, control-dashboard, couple-control-dashboard,
│   actual-expense-list, couple-plan-page, couple-month-overview, login-page, invite-page
├── design/contrast.test.ts                       # + spending-total
└── specs/ui-adjustments.test.tsx                 # rastreável à spec 017
```

**Structure Decision**: aplicação Next.js única. Os componentes usados por várias telas (`BackLink`,
`AppLogo`, `CategoryIconTooltip`) ficam em `src/components/`. O gráfico por pessoa sai da Home para
um componente próprio em `couple-home`, usado também pelo Controle do casal, para os dois serem
iguais (FR-008).

## Complexity Tracking

Sem violações.
