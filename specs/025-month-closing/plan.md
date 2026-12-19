# Implementation Plan: Fechamento do mês

**Branch**: `025-month-closing` | **Date**: 2026-12-19 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/025-month-closing/spec.md`

## Summary

Na Home, um mês já encerrado e com planejamento confirmado passa a abrir o **Fechamento**. Ele tem:

- o total gasto do mês;
- o resultado ("economizou", "exatamente" ou "além do planejado");
- no casal, cada pessoa diante da sua parte e o **acerto**;
- o mesmo gráfico do Controle, com a lista somente leitura e o total dos gastos exibidos.

Não há rota nova. O Fechamento ocupa os estados de mês fechado que a Home já tem e reaproveita o
`ControlDashboard` e o `CoupleControlDashboard`. Para isso, a consulta do Controle do casal passa a
aceitar qualquer mês.

O acerto é uma função pura com compensação e arredondamento ao centavo. O estado "acertado" fica numa
tabela por casal e mês. A faixa do começo do mês segue uma regra pura por aba: o mês anterior foi
confirmado, o atual ainda não foi e a pessoa não dispensou. A dispensa fica numa tabela por pessoa, mês
e aba.

Duas regras transversais completam a feature:

- O mês fechado fica somente leitura no servidor (`CLOSED_MONTH` nas actions de editar e apagar gastos).
- O select de mês começa no mês do cadastro, vindo do Supabase Auth.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js (Next.js 16 App Router, React 19)

**Primary Dependencies**: Tailwind CSS 4, shadcn/ui, lucide-react, Recharts (já usados), Prisma Client
e Supabase SSR. Nenhuma dependência nova.

**Storage**: Supabase PostgreSQL via Prisma. Uma migração cria `couple_settlements`, o enum
`closing_view` e `closing_dismissals`, com RLS só de leitura. A escrita passa pelas Server Actions.

**Testing**: Vitest (unitários, componentes, integração e RLS). A integração exige `.env.test`.

**Target Platform**: web, a partir de 360 px, temas claro e escuro, pt-BR e en-US

**Project Type**: aplicação web (Next.js full-stack)

**Performance Goals**:

- A primeira carga da Home continua com uma rodada de consultas em paralelo. As consultas novas são a
  dispensa, o mês do cadastro e o estado do acerto.
- Trocar de mês continua sob demanda (`loadHomeMonth`), um mês por vez.
- Filtros e "Ver gráfico por" não vão ao servidor (FR-010–FR-012).

**Constraints**:

- O valor do acerto nunca difere de um centavo do cálculo manual (SC-003).
- Nenhum gasto de mês fechado pode ser alterado nem por chamada direta à action (FR-004).
- A migração não é aplicada sem o usuário pedir.

**Scale/Scope**: cerca de 25 arquivos alterados, 15 novos e 1 migração.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Situação |
|---|---|
| I. Idioma | ✅ Identificadores em inglês (`MonthClosingView`, `computeCoupleSettlement`, `couple_settlements`, `closing_dismissals`, `CLOSED_MONTH`). Comentários e textos em português, com chaves i18n em pt-BR e en-US. |
| II. Testes | ✅ Teste rastreável `tests/unit/specs/025-month-closing.spec.test.tsx`. Unitários de `couple-settlement`, `month-closing` (resultado e regra da faixa) e dos componentes novos. Integração das três actions novas, do `CLOSED_MONTH` nas quatro actions de gasto, de `loadHomeMonth` (meses desde o cadastro) e do RLS das duas tabelas. |
| III. SSR | ✅ A página da Home calcula no servidor os dados do Fechamento e as flags. Os clientes novos são pequenos e justificados: `SettlementCard` (chama a action e mostra o estado otimista), `ClosingBanner` (botão "Dispensar"). `HomeShell`, `ControlDashboard` e `CoupleControlDashboard` já são clientes e só ganham props. |
| IV. React Hook Form | ✅ Nenhum formulário novo. As actions validam a entrada no servidor com Zod. |
| V. Supabase/Prisma | ✅ Migração pelo Prisma Migrate, com SQL manual para FK em `auth.users` e RLS (`my_couple_id()` e `auth.uid()`). Toda consulta é filtrada pelo usuário ou pelo casal dele. O schema `auth` não muda: a data de cadastro vem de `supabase.auth.getUser()`. |
| VI. Design system | ✅ Só tokens. Verde para economia, vermelho para "além do planejado", rosa para o casal e o acerto, e cor do usuário em "Cada um na sua parte" com o nome ao lado. Dois temas, 360 px, alvos de 44 px e contraste AA. |

**Divergências do design** (já registradas na spec):

- O board mostra a parte "Educação", que não existe desde a feature 014. Ficam só Gastos Essenciais e Livre.
- No board, a parte vem do mapa categoria → tipo. No app, ela vem do próprio gasto.

**Re-check pós-design**: ✅ sem violações. As tabelas novas seguem o padrão das tabelas do casal: RLS de
leitura e escrita só pelo servidor.

## Project Structure

### Documentation (this feature)

```text
specs/025-month-closing/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/server-actions.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma                                   # + CoupleSettlement, ClosingDismissal, enum ClosingView
└── migrations/20261219000000_month_closing/migration.sql   # tabelas, FKs, RLS

src/lib/
├── couple-settlement.ts                            # novo: computeCoupleSettlement (R3)
├── month-closing.ts                                # novo: computeClosingResult, shouldOpenClosing (R4, R6)
├── auth.ts                                         # + getCurrentUserSignupMonth (R8)
├── planning-month.ts                               # + listMonthsSince(signupMonth, today) se preciso
└── action-result.ts                                # + código CLOSED_MONTH

src/features/month-closing/                         # novo
├── queries.ts                                      # getSettled(coupleId, month), getDismissals(userId, month)
├── actions.ts                                      # markCoupleSettlement, undoCoupleSettlement, dismissMonthClosing
├── schemas.ts                                      # Zod das entradas
└── components/
    ├── month-closing-view.tsx                      # Fechamento individual (servidor/cliente leve)
    ├── couple-month-closing-view.tsx               # Fechamento do casal
    ├── closing-result.tsx                          # total, mensagem, Planejado/Gasto/Usado
    ├── couple-shares.tsx                           # "Cada um na sua parte"
    ├── settlement-card.tsx                         # "use client": marcar/desfazer
    ├── closing-banner.tsx                          # "use client": faixa + Dispensar
    ├── closing-plan-cta.tsx                        # bloco "Planejar <mês novo>" (FR-030)
    └── no-plan-closing.tsx                         # mês fechado sem planejamento (US6)

src/features/home/
├── queries.ts                                      # getHomeMonths desde o cadastro; bundle + coupleClosing/settled
├── actions.ts                                      # loadHomeMonth com a lista nova
└── components/home-shell.tsx, home-view.tsx, home-month-states.tsx   # mês automático por aba; estados fechados

src/features/couple-control/queries.ts              # extrai getCoupleMonthControl(userId, month)
src/features/control/components/control-dashboard.tsx, actual-expense-list.tsx   # endDate, readOnly, total exibido
src/features/couple-control/components/couple-control-dashboard.tsx              # endDate, readOnly
src/features/control/actions.ts                     # CLOSED_MONTH em update/delete
src/features/couple-home/actions.ts                 # CLOSED_MONTH em update/delete
src/app/[lang]/page.tsx                             # flags do Fechamento e mês do cadastro
src/i18n/dictionaries/pt-BR.ts, en-US.ts            # chaves closing.* e errors.closedMonth

tests/
├── unit/lib/couple-settlement.test.ts, month-closing.test.ts
├── unit/components/month-closing-view.test.tsx, couple-month-closing-view.test.tsx,
│   settlement-card.test.tsx, closing-banner.test.tsx, home-shell.test.tsx (atualizado)
├── unit/specs/025-month-closing.spec.test.tsx
└── integration/month-closing.actions.test.ts, month-closing.rls.test.ts,
    month-closing.migration.test.ts, home.actions.test.ts, control.actions.test.ts,
    couple-home.actions.test.ts, couple-control.queries.test.ts (atualizados)
```

**Structure Decision**: mantém o layout por feature (`src/features/<feature>`) e a lógica pura em
`src/lib`. O Fechamento é uma feature nova que a Home compõe. Os dashboards do Controle são
reaproveitados com props novos, sem cópia.

## Ordem sugerida

1. Migração e schema, depois `CLOSED_MONTH` nas actions de gasto. Isso destrava o FR-004 e é
   independente da interface.
2. Funções puras (`couple-settlement`, `month-closing`) com testes.
3. `getCoupleMonthControl`, `getHomeMonths` desde o cadastro e o bundle ampliado.
4. US1 e US6 (Fechamento individual e mês sem planejamento). Depois US2 e US3 (casal e acerto), US4
   (faixa e mês automático) e US5 (filtros, já herdados dos dashboards; validar o total exibido).
5. i18n, teste rastreável e verificação visual (360 px, dois temas).

## Complexity Tracking

Nenhuma violação a justificar.
