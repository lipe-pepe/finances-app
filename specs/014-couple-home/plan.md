# Implementation Plan: Home do casal

**Branch**: `014-couple-home` | **Date**: 2026-11-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/014-couple-home/spec.md`

## Summary

A aba Casal da Home ganha o painel do mês do casal, o mesmo da aba Individual, mas com as duas
pessoas e Juntos no lugar das partes. O painel tem barra de uso, legenda que filtra, Disponível,
Gasto, Limite, Usado e o gráfico acumulado com o limite tracejado de cada um. Acima dele ficam os
avisos de quem passou do próprio limite. Ao lado, o formulário "Registrar gasto do casal" e, no fim,
só o atalho "Acessar planejamento".

O limite de cada pessoa é a fatia proporcional à renda dela sobre os gastos essenciais e livres do
planejamento do casal. Esse cálculo é uma função pura nova, `lib/couple-limits.ts`, que reaproveita a
regra de arredondamento da spec 012. Os gastos do casal ficam numa tabela nova,
`couple_actual_expenses`, com o membro que registrou, e são separados dos gastos individuais.

O select do mês sobe para a linha das abas e passa a valer para as duas. Por isso o estado do mês
sai da `HomeView` e vai para um componente de topo da Home.

A feature também tira a parte Educação do projeto. Uma migração move os gastos planejados e
realizados de Educação para Gastos Essenciais, apaga a coluna `education_percentage` e recria o enum
`present_part` só com `essentials` e `free`. O slider de divisão passa a ter um ponto só. Para que a
Home individual e a do casal mostrem o mesmo painel, a barra e o gráfico viram componentes genéricos
por série. A parte e a pessoa passam a ser só a configuração da série.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js (Next.js App Router, React 19)

**Primary Dependencies**: Next.js, React Hook Form + Zod, Tailwind CSS + shadcn/ui, Recharts,
Prisma Client

**Storage**: Supabase PostgreSQL via Prisma. Tabela nova `couple_actual_expenses`; enum
`present_part` sem `education`; coluna `allocations.education_percentage` removida.

**Testing**: Vitest (unit, componentes e integração)

**Target Platform**: web, celular a partir de 360 px, temas claro e escuro

**Project Type**: aplicação web (Next.js full-stack)

**Performance Goals**: a Home continua com uma ida ao servidor por troca de mês (a action devolve
os dados das duas abas), e registrar um gasto atualiza o painel pela revalidação, como hoje.

**Constraints**: os limites das pessoas somam exatamente o limite de Juntos; a migração não muda o
total do Momento Presente nem a soma de gastos de nenhum mês; cor de pessoa sempre com o nome.

**Scale/Scope**: cerca de 30 arquivos alterados e 8 novos, mais 1 migração. O volume é o de um
casal: dezenas de gastos por mês.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Situação |
|---|---|
| I. Idioma | ✅ Identificadores em inglês (`CoupleActualExpense`, `getCoupleLimits`, `CoupleMonthOverview`); comentários e textos em português. |
| II. Testes | ✅ Teste unitário da spec (`tests/unit/specs/014-couple-home.spec.test.ts`); unitários de `couple-limits`, `present-parts` (duas partes) e dos componentes; integração de `createCoupleActualExpense` e `loadHomeMonth` (com e sem sessão, fora do casal), das consultas, do RLS e da migração. |
| III. SSR | ✅ A página lê no servidor o mês atual das duas abas. Os Client Components já existentes (abas, painel, formulário e gráfico) ganham a versão do casal. Há um `"use client"` novo, `HomeShell`, justificado pelo estado do mês e da aba. |
| IV. React Hook Form | ✅ O formulário do casal é o `ActualExpenseForm` (RHF + Zod) com outro destino de envio; o servidor repete a validação com o mesmo schema. |
| V. Supabase/Prisma | ✅ Uma migração do Prisma Migrate com SQL manual (dados, enum, CHECK, RLS). A tabela nova tem RLS (leitura só pelos membros do casal) e toda consulta parte do casal do usuário autenticado. |
| VI. Design system | ✅ Barra, legenda e gráfico usam os tokens `--user-*` da pessoa, com o primeiro nome junto. Juntos ganha o token `--couple-together` nos dois temas, com contraste ≥ 3:1. As divergências do design estão registradas abaixo. |

**Divergências do design** (Princípio VI):

1. "Ver controle completo" não aparece na aba Casal (clarificação; FR-019).
2. O campo Parte tem só Gastos Essenciais e Livre (clarificação; FR-014 e FR-026).
3. A cor de Juntos é um tom neutro, não o roxo do canvas, porque o roxo é uma das cores que uma
   pessoa pode escolher (research R6).
4. A aba Individual também perde Educação na barra, na legenda e no gráfico (FR-026).

**Pós-design**: nenhuma violação. `HomeShell` é o único `"use client"` novo; a regra do limite
fica numa função pura testável.

## Project Structure

### Documentation (this feature)

```text
specs/014-couple-home/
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
├── schema.prisma                                 # CoupleActualExpense; PresentPart sem education;
│                                                 # Allocation sem educationPercentage
└── migrations/20261118000000_couple_home/        # dados de Educação → Essenciais, enum, CHECK, RLS
src/
├── app/globals.css                               # remove --part-education; novo --couple-together
├── app/[lang]/page.tsx                           # carrega as duas abas e usa HomeShell
├── app/[lang]/planning/page.tsx                  # sem initialEducationPercentage
├── lib/
│   ├── couple-limits.ts                          # novo: limites, fatias, avisos (função pura)
│   ├── present-parts.ts                          # duas partes; slider de um ponto
│   ├── part-labels.ts                            # textos sem Educação
│   └── spending-series.ts                        # novo: séries acumuladas genéricas por chave
├── components/usage-bar.tsx                      # sem part-education
├── i18n/dictionaries/{pt-BR,en-US}.ts            # textos novos; remove Educação das partes
└── features/
    ├── home/
    │   ├── queries.ts, actions.ts                # meses das duas abas; loadHomeMonth devolve as duas
    │   └── components/
    │       ├── home-shell.tsx                    # novo: mês + abas na mesma linha
    │       ├── home-view-tabs.tsx                # abas sem o painel (só a lista de abas)
    │       ├── home-view.tsx                     # sem o select; recebe os dados do mês
    │       └── home-shortcuts.tsx                # prop para esconder "Ver controle completo"
    ├── couple-home/                              # novo
    │   ├── queries.ts                            # getCoupleHomeMonthData
    │   ├── actions.ts                            # createCoupleActualExpense
    │   └── components/
    │       ├── couple-home-view.tsx              # estados do mês, avisos, painel, formulário
    │       ├── couple-month-overview.tsx         # painel com as pessoas e Juntos
    │       └── over-limit-alerts.tsx             # "<nome> gastou X além do planejado."
    ├── couple/components/couple-panel.tsx        # sem o CouplePlanningCard (substituído)
    ├── control/components/
    │   ├── series-usage-bar.tsx                  # novo: barra + legenda genéricas por série
    │   ├── series-chart.tsx                      # novo: gráfico genérico por série
    │   ├── part-usage-bar.tsx, spending-chart.tsx # viram adaptadores das partes (ou são removidos)
    │   ├── month-overview.tsx                    # usa os genéricos
    │   ├── actual-expense-form.tsx               # prop `target`: individual | couple
    │   └── actual-expense-sheet.tsx              # título e destino configuráveis
    ├── allocation/                               # slider de um ponto; schema/action só com free
    └── planning/                                 # queries sem educationPercentage
tests/
├── unit/specs/014-couple-home.spec.test.ts
├── unit/lib/                                     # couple-limits, present-parts, spending-series
├── unit/components/                              # couple-home-view, over-limit-alerts, series-*,
│                                                 # home-shell, present-split-slider
├── unit/design/                                  # contraste de --couple-together; partes sem education
└── integration/                                  # couple-home.actions, couple-home.queries,
                                                  # couple-home.rls, couple-home.migration,
                                                  # home.actions (contrato novo), allocation.actions
```

**Structure Decision**: a nova pasta `features/couple-home` guarda o que é só da aba Casal, no
mesmo padrão de `features/home`. Os componentes genéricos de série ficam em `features/control`,
onde moram a barra e o gráfico de hoje, porque o Controle e as duas Homes usam os mesmos.

## Complexity Tracking

Sem violações a justificar. A saída de Educação aumenta o escopo (US6). Ela é necessária para os
formulários individual e do casal ficarem iguais, e a migração é revisável com o teste de migração.
