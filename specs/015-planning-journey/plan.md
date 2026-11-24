# Implementation Plan: Jornada de planejamento

**Branch**: `015-planning-journey` | **Date**: 2026-11-22 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/015-planning-journey/spec.md`

## Summary

A Home passa a abrir na aba do usuário: Casal para quem tem casal e Individual para quem não tem. O
botão **Planejar** leva ao fluxo certo para cada caso.

Quem não tem casal ganha um fluxo individual em três etapas, `/personal-planning`, igual ao do casal.
A etapa Receita tem um bloco de renda e os dois sliders da página Planejamento. A Revisão mostra só
dados individuais.

O "mês planejado" no individual passa a ser uma **confirmação** gravada numa tabela nova,
`personal_plannings`, com os mesmos carimbos de `couple_plannings`. A confirmação vem do fluxo ou do
botão novo "Confirmar planejamento individual" na página Planejamento. A migração marca como
confirmados os meses que já têm ganho.

Depois de confirmados, os dois fluxos fecham e cada um leva à sua página livre:

- O fluxo individual leva a `/planning`.
- O fluxo do casal leva a uma página nova, `/planning/couple`, com só as abas Momento Presente e
  Momento Futuro do casal, e salvamento por item.

Na aba Casal aparece o aviso de planejamento individual pendente.

No Planejamento individual, a parte do usuário nos gastos do casal aparece como "Gastos do Casal"
bloqueado: uma linha em Gastos Essenciais, uma em Livre e uma em Metas. O valor é calculado na
leitura, com a mesma regra de divisão das specs 012 e 014, e entra em todos os totais.

O Controle e a aba Individual da Home passam a incluir os gastos do casal que o próprio usuário
registrou, com coração rosa e sem edição.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js (Next.js 16 App Router, React 19)

**Primary Dependencies**: Next.js, React Hook Form + Zod, Tailwind CSS + shadcn/ui, Recharts,
Prisma Client, lucide-react

**Storage**: Supabase PostgreSQL via Prisma. Tabela nova `personal_plannings`, com RLS e backfill a
partir de `incomes`. Nenhuma coluna existente muda.

**Testing**: Vitest (unit, componentes e integração)

**Target Platform**: web, celular a partir de 360 px, temas claro e escuro, pt-BR e en-US

**Project Type**: aplicação web (Next.js full-stack)

**Performance Goals**:
- A Home continua com uma ida ao servidor por troca de mês.
- A parte do casal adiciona uma consulta pequena (a linha do casal no mês mais as somas) ao
  Planejamento.
- O Controle soma uma consulta a `couple_actual_expenses` com índice por casal e data. Um índice
  `(user_id, spent_on)` fica a decidir nas tarefas, se a consulta precisar.

**Constraints**:
- A parte do casal das duas pessoas soma exatamente o total do casal em cada balde.
- Nenhum mês muda de estado no dia da migração.
- As proteções dos fluxos ficam nas páginas, não nos layouts (layouts não re-renderizam na
  navegação; doc do Next em `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md`).

**Scale/Scope**: cerca de 35 arquivos alterados e 20 novos, mais 1 migração. O volume é o de uma
pessoa ou casal: dezenas de itens por mês.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Situação |
|---|---|
| I. Idioma | ✅ Identificadores em inglês (`PersonalPlanning`, `getCoupleShare`, `/personal-planning`, `/planning/couple`); comentários e textos em português. |
| II. Testes | ✅ Unitários para `couple-share`, `personal-review`, `planning-flow` (redirecionamentos), `planning-step`, `parseHomeView` e `resolveIndividualPlanHref`, mais os componentes novos. Integração para cada action nova e alterada (com `UNAUTHENTICATED`), para as consultas alteradas, para a migração (backfill) e para o RLS de `personal_plannings`. Teste da spec em `tests/unit/specs/015-planning-journey.spec.test.ts`. |
| III. SSR | ✅ As páginas, as proteções e os cálculos ficam no servidor. Os Client Components são só os que já existem (etapas com RHF, sliders, listas) e os novos `ConfirmPersonalPlanningButton` e os itens da página do casal, cada um com `"use client"` justificado. |
| IV. Formulários | ✅ As etapas e os itens usam React Hook Form + Zod, com o schema repetido nas Server Actions. Os sliders do fluxo são campos do formulário da etapa. |
| V. Supabase/Prisma | ✅ Migração via Prisma Migrate com SQL manual para a FK `auth.users`, o RLS e o backfill. As consultas filtram pelo usuário autenticado ou pelo casal resolvido a partir dele. O gasto do casal no Controle é filtrado por `user_id = auth`. |
| VI. Design | ✅ Só tokens: coração em `text-brand`, cadeado em `text-muted-foreground`, cores de momento e parte. Ícone sempre com texto; 360 px, temas claro e escuro, contraste AA. Divergência: o fluxo individual não tem design próprio e segue `docs/design/new-planning/` sem as partes do casal. |

**Re-check pós-design**: ✅ sem violações. Nada para o Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/015-planning-journey/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── server-actions.md
│   └── ui.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma                                   # + PersonalPlanning
└── migrations/20261122000000_personal_plannings/   # tabela, FK, RLS, backfill

src/app/[lang]/
├── page.tsx                                        # aba inicial, href do Planejar
├── planning/
│   ├── page.tsx                                    # confirmar individual, parte do casal
│   └── couple/page.tsx                             # NOVA: página livre do casal
├── personal-planning/                              # NOVO: fluxo individual
│   ├── layout.tsx
│   ├── page.tsx                                    # entrada → etapa
│   ├── income/page.tsx
│   ├── expenses/page.tsx
│   └── review/page.tsx
└── couple-planning/{page,income,expenses,review}   # + guardCoupleFlow em cada página

src/features/
├── personal-planning/                              # NOVO
│   ├── actions.ts                                  # savePersonalIncome, savePersonalPlannedExpenses, confirmPersonalPlanning
│   ├── queries.ts                                  # estado, etapas, revisão, guardPersonalFlow
│   ├── schemas.ts
│   └── components/                                 # PersonalIncomeStep, PersonalAllocationFields, PersonalReviewStep
├── couple-planning/
│   ├── actions.ts                                  # + itens da página do casal, ALREADY_CONFIRMED
│   ├── queries.ts                                  # + getCoupleShareOfMonth, guardCoupleFlow
│   └── components/                                 # ExpensesStep/PlanningStepper parametrizados; + CouplePlanPage*
├── planning/
│   ├── queries.ts                                  # hasPlanning = confirmado, coupleShare nos totais
│   └── components/                                 # + ConfirmPersonalPlanningButton
├── expenses/components/, goals/components/          # + CoupleShareRow nas listas
├── allocation/components/                          # sliders com modo controlado
├── control/
│   ├── queries.ts                                  # getActualExpensesOfMonth junta os gastos do casal
│   └── components/actual-expense-list.tsx          # coração, rótulo, sem edição
├── couple-home/
│   ├── queries.ts                                  # + personalPlanningPending
│   ├── actions.ts                                  # revalida CONTROL_ROUTE
│   └── components/personal-planning-notice.tsx     # NOVO
└── home/components/                                # HomeShell/UnplannedMonthCard com href vindo do servidor

src/lib/
├── app-routes.ts                                   # rotas novas
├── home-view.ts                                    # parseHomeView(value, hasCouple), resolveIndividualPlanHref
├── planning-step.ts                                # NOVO (genérico; couple-planning-step.ts reexporta)
├── planning-flow.ts                                # NOVO: resolveFlowRedirect
├── couple-share.ts                                 # NOVO
└── personal-review.ts                              # NOVO

src/i18n/messages.ts                                # textos pt-BR e en-US

tests/
├── unit/lib/                                       # couple-share, personal-review, planning-flow, planning-step, home-view
├── unit/components/                                # CoupleShareRow, lista do Controle, PersonalPlanningNotice, etapas
├── unit/specs/015-planning-journey.spec.test.ts
└── integration/                                    # personal-planning.actions/queries, couple-plan-page.actions,
                                                    # personal-plannings.migration, personal-plannings.rls,
                                                    # control.queries (gastos do casal), couple-planning.actions (ALREADY_CONFIRMED)
```

**Structure Decision**: segue a organização por domínio em `src/features/`. O fluxo individual ganha
o domínio `personal-planning`, espelhando `couple-planning`, e reaproveita os componentes genéricos
dele em vez de duplicá-los (research R11). As regras de decisão (redirecionamentos, aba, destinos,
divisão, revisão) ficam em funções puras em `src/lib/`, para terem testes unitários.

## Ordem sugerida (para `/speckit-tasks`)

1. Fundação: schema e migração com backfill; `planning-step.ts`; `hasPlanning` = confirmado;
   `confirmPersonalPlanning` e o botão na página Planejamento. Isso já entrega o FR-004.
2. US1: aba inicial e destino do **Planejar**.
3. US2: fluxo individual (sliders controlados, etapas, Revisão).
4. US6: proteções dos fluxos e página livre do casal.
5. US4: parte do casal no Planejamento.
6. US3: aviso na aba Casal.
7. US5: gastos do casal no Controle e na aba Individual.
8. i18n, visual (360 px, temas), teste da spec e quickstart.

## Complexity Tracking

Sem violações da constituição.
