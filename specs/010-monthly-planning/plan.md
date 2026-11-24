# Implementation Plan: Planejamento por mês

**Branch**: `010-monthly-planning` | **Date**: 2026-11-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-monthly-planning/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Ligar todo o planejamento a um mês. As tabelas `incomes`, `expenses`, `goals` e `allocations` ganham
a coluna `month` (dia 1 do mês; em `allocations` a chave passa a ser `(user_id, month)`). Toda
escrita das Server Actions usa o mês atual calculado no servidor (fuso `America/Sao_Paulo`), e
edições/exclusões filtram também por esse mês, de modo que meses fechados ficam imutáveis; o RLS
reforça a regra. As leituras passam a receber o mês: `getPlanningData(userId, month)`, além de
`getMonthLimits` (limites do mês, usado pelo Controle e pela Home) e `getPlanningMonths` (meses com
ganho e primeiro mês planejado, para a feature 009). A migração atribui todos os dados atuais a
novembro de 2026. A página Planejamento mostra o mês planejado e, sem ganho, a mensagem "Faça o
planejamento de <mês>". Detalhes em [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.x (strict), Node.js 24 (inalterado)

**Primary Dependencies**: Next.js 16.4.5, React 19.3, Prisma 7, `@supabase/ssr`, React Hook Form 7 +
Zod 4, shadcn/ui. Nenhuma dependência nova.

**Storage**: Supabase PostgreSQL via Prisma — 1 migração (`20261114000000_monthly_planning`): coluna
`month` em 4 tabelas, nova PK de `allocations`, CHECKs, índices, função `current_planning_month()` e
políticas RLS de escrita recriadas.

**Testing**: Vitest — unitários (`planning-month`, componentes, spec 010) e integração (actions e
consultas por mês com `vi.setSystemTime`, RLS de mês fechado).

**Target Platform**: navegadores modernos, desktop e celular, temas claro e escuro

**Project Type**: aplicação web Next.js (mesmo projeto)

**Performance Goals**: consultas por `(user_id, month)` indexadas; nenhuma tela mais lenta que hoje

**Constraints**: o mês nunca vem do cliente; nenhuma assinatura pública de action muda (os
formulários não mudam); a migração não pode alterar valores (SC-001)

**Scale/Scope**: 4 tabelas, 11 Server Actions alteradas, 3 consultas novas/alteradas, 1 página com
mudança visual pequena, 2 chaves de dicionário

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|---|---|---|
| I. Idioma no código | `month`, `planning-month.ts`, `getMonthLimits`, `getPlanningMonths`, `current_planning_month()`; comentários em português | ✅ Pass |
| II. Testes (não negociável) | Unitários: `planning-month` (mês atual por fuso, fechado, formatação), página/bloco do Planejamento (mês e mensagem), teste da spec `010-monthly-planning.spec.test.ts`. Integração: todas as actions alteradas (mês atual, mês fechado → `NOT_FOUND`, sem sessão), `getPlanningData`/`getMonthLimits`/`getPlanningMonths`, `getControlData` por mês, isolamento A×B e RLS de mês fechado | ✅ Pass |
| III. SSR primeiro | Página e consultas no servidor; nenhum Client Component novo (o bloco de mês sem planejamento é Server Component) | ✅ Pass |
| IV. React Hook Form | Formulários inalterados; validação no servidor mantida; o mês é definido no servidor | ✅ Pass |
| V. Supabase, Prisma e Auth | Migração via Prisma Migrate com SQL manual (CHECKs, função, RLS); RLS continua em todas as tabelas e fica mais restrito; consultas Prisma filtram por `userId` e `month` | ✅ Pass |
| VI. Design system e acessibilidade | Bloco de mês sem planejamento com tokens, `role="status"`, claro/escuro, 360 px; textos pt-BR/en-US | ✅ Pass |
| Commits | `tipo(escopo): descrição [T###]` na branch `010-monthly-planning` (conferida com `git branch --show-current`) | ✅ Pass |

**Re-check pós-design (Phase 1)**: ✅ Pass. Item de mês fechado devolve `NOT_FOUND` em vez de um
código novo (R3), registrado em research.md.

## Project Structure

### Documentation (this feature)

```text
specs/010-monthly-planning/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── server-actions.md
│   └── ui.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma                                   # month em Income, Expense, Goal, Allocation; PK de Allocation
└── migrations/20261114000000_monthly_planning/     # novo (R5)

src/
├── lib/
│   ├── planning-month.ts                           # novo: toPlanningMonth, getCurrentPlanningMonth, isClosedMonth, monthInSentence
│   └── control-labels.ts                           # dateHint passa a usar monthInSentence
├── features/
│   ├── planning/queries.ts                         # getPlanningData(userId, month), getMonthLimits, getPlanningMonths
│   ├── control/queries.ts                          # limites via getMonthLimits
│   ├── incomes/actions.ts                          # month nas escritas (R3)
│   ├── expenses/actions.ts                         # idem
│   ├── goals/actions.ts                            # idem
│   └── allocation/actions.ts                       # upsert por (userId, month)
├── app/[lang]/planning/page.tsx                    # mês planejado + bloco "Faça o planejamento de <mês>"
└── i18n/dictionaries/{pt-BR,en-US}.ts              # planning.monthLabel, planning.planMonth

tests/
├── setup/db.ts                                     # helpers com month
├── unit/lib/planning-month.test.ts                 # novo
├── unit/specs/010-monthly-planning.spec.test.ts    # novo
└── integration/{incomes,expenses,goals,allocation,control,planning}.*.test.ts
```

**Structure Decision**: mesmo projeto; a regra de mês fica em `src/lib/planning-month.ts` (pura) e
as leituras por mês em `src/features/planning/queries.ts`, onde a feature 009 vai buscá-las.

## Complexity Tracking

Nenhuma violação da constituição a justificar.
