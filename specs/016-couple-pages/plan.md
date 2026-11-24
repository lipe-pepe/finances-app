# Implementation Plan: Páginas do casal

**Branch**: `016-couple-pages` | **Date**: 2026-11-22 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/016-couple-pages/spec.md`

## Summary

Duas entregas: (1) corrigir a página de Planejamento do casal (`/planning/couple`), que quebra porque
o Server Component chama `parseCouplePlanTab`, exportada de um arquivo `"use client"`; a função e as
constantes das abas vão para um módulo comum em `src/lib/couple-plan-tab.ts` (research R1). (2) Criar
a página Controle do casal (`/control/couple`), que reaproveita o painel do Controle individual
(`MonthOverview`, `ActualExpenseList`, `ActualExpenseForm`, painel do celular) com os gastos do casal,
quem pagou em cada gasto (primeiro nome + cor), um filtro por quem pagou e edição/exclusão por
qualquer membro do casal por duas Server Actions novas (`updateCoupleActualExpense`,
`deleteCoupleActualExpense`) que filtram pelo `coupleId` resolvido da sessão. Sem mudança de schema.
Os atalhos da aba Casal da Home passam a levar às duas páginas.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node.js 20+

**Primary Dependencies**: Next.js (App Router, versão do projeto — ler `node_modules/next/dist/docs/`
antes de codar), React 19, React Hook Form + Zod, Tailwind CSS + shadcn/ui, Radix UI, Recharts,
lucide-react

**Storage**: Supabase PostgreSQL via Prisma; tabela existente `couple_actual_expenses` (spec 014),
sem migration nova (research R6)

**Testing**: Vitest + Testing Library (unitários), Vitest com banco (integração — não roda neste
ambiente, ver memória do projeto: sem Supabase local)

**Target Platform**: Web (navegadores modernos), a partir de 360 px

**Project Type**: aplicação web Next.js única (`src/app`, `src/features`, `src/lib`)

**Performance Goals**: filtros (parte, categoria, quem pagou) no navegador, sem ida ao servidor
(mesmo padrão do Controle, SC-004 da spec 003)

**Constraints**: toda leitura e escrita parte do `userId` da sessão → casal dele (Princípio V);
`userId` do gasto nunca muda na edição (FR-013); a cor de pessoa nunca aparece sem o nome (VI)

**Scale/Scope**: 2 páginas (1 corrigida, 1 nova), 2 Server Actions novas, ~1 query nova, ajustes em 5
componentes do Controle, textos pt-BR e en-US

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|-----------|-------------|--------|
| I. Idioma no código | Rotas, arquivos e identificadores em inglês (`/control/couple`, `couple-control`, `paidBy`); comentários em português | ✅ |
| II. Testes | Unitários: `parseCouplePlanTab` no módulo comum, filtro por quem pagou, porcentagens das partes do casal, lista com quem pagou, dashboard com o filtro, formulário/painel no alvo casal, atalhos; teste rastreável à spec 016 em `tests/unit/specs/`; integração: `updateCoupleActualExpense` e `deleteCoupleActualExpense` (não autenticado, não membro, membro edita gasto do outro, `userId` preservado) e a query do Controle do casal | ✅ (integração escrita, execução depende de banco) |
| III. SSR primeiro | `page.tsx` do Controle do casal é Server Component e busca os dados no servidor; Client Components só nos já existentes (dashboard, lista, formulário) e no novo filtro de quem pagou, com justificativa. A correção R1 tira lógica do arquivo cliente | ✅ |
| IV. React Hook Form | Reaproveita `ActualExpenseForm` (RHF + Zod); o servidor revalida com o mesmo schema | ✅ |
| V. Supabase/Prisma | Sem migration; actions filtram por `coupleId` do casal do usuário autenticado (`getCoupleContext`), nunca pelo corpo da chamada; RLS de leitura já existe e a escrita continua só pelo servidor | ✅ |
| VI. Design system | Só tokens existentes (`--user-*` por pessoa, `part-*`, marca); nome sempre junto da cor; alvos de 44 px no filtro; temas claro/escuro e 360 px herdados do Controle | ✅ |

Re-check pós-design: sem violações; Complexity Tracking vazio.

## Project Structure

### Documentation (this feature)

```text
specs/016-couple-pages/
├── plan.md              # Este arquivo
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── server-actions.md
│   └── ui.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
├── app/[lang]/
│   ├── planning/couple/page.tsx           # corrige import de parseCouplePlanTab (R1)
│   └── control/couple/page.tsx            # NOVO: Controle do casal
├── lib/
│   ├── couple-plan-tab.ts                 # NOVO: COUPLE_PLAN_TABS, CouplePlanTab, parseCouplePlanTab
│   ├── couple-control.ts                  # NOVO: filtro por quem pagou, porcentagens das partes do casal
│   └── app-routes.ts                      # + COUPLE_CONTROL_PATH / COUPLE_CONTROL_ROUTE
├── features/
│   ├── couple-control/
│   │   ├── queries.ts                     # NOVO: getCoupleControlData
│   │   └── components/
│   │       ├── couple-control-dashboard.tsx  # NOVO: painel com filtro de quem pagou
│   │       └── payer-filter.tsx              # NOVO: Todos / eu / outro membro
│   ├── couple-home/actions.ts             # + updateCoupleActualExpense, deleteCoupleActualExpense; revalidações
│   ├── couple-planning/
│   │   ├── actions.ts                     # revalidar também /control/couple (limites)
│   │   └── components/couple-plan-page/couple-plan-tabs.tsx  # importa do módulo comum
│   ├── control/components/
│   │   ├── actual-expense-list.tsx        # modo casal: quem pagou + editar/apagar via actions do casal
│   │   ├── actual-expense-form.tsx        # edição no alvo casal → updateCoupleActualExpense
│   │   ├── actual-expense-sheet.tsx       # openEdit liberado no alvo casal
│   │   └── part-usage-bar.tsx             # base da porcentagem: Receita (padrão) ou limite (casal)
│   └── home/components/home-shortcuts.tsx # controlHref configurável
├── i18n/dictionaries/{pt-BR,en-US}.ts     # textos novos (coupleControl.*, parts.percentOfLimit…)

tests/
├── unit/
│   ├── lib/couple-plan-tab.test.ts, couple-control.test.ts
│   ├── components/couple-control-dashboard.test.tsx, payer-filter.test.tsx (+ ajustes em
│   │   actual-expense-list, actual-expense-form, actual-expense-sheet, part-usage-bar, home-shortcuts)
│   └── specs/couple-pages.test.tsx        # rastreável à spec 016
└── integration/
    ├── couple-home.actions.test.ts        # + update/delete do casal
    └── couple-control.queries.test.ts     # NOVO
```

**Structure Decision**: aplicação Next.js única; o Controle do casal ganha o domínio
`src/features/couple-control/` (query e componentes próprios), enquanto as actions de escrita ficam
junto de `createCoupleActualExpense` em `src/features/couple-home/actions.ts`, para as regras de
gasto do casal ficarem num só arquivo (research R4).

## Complexity Tracking

Sem violações.
