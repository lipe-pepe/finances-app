# Implementation Plan: Novo planejamento do casal

**Branch**: `012-couple-new-planning` | **Date**: 2026-11-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/012-couple-new-planning/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Fluxo de três etapas para o casal planejar o mês atual: **Receita** (fontes de renda de cada
pessoa, que são as mesmas `incomes` do Planejamento individual das duas pessoas, com a proporção ao
vivo), **Gastos planejados** (gastos essenciais e livres e metas do casal, em tabelas próprias) e
**Revisão** (totais, divisão proporcional à renda, alerta de planejado acima da renda e
Confirmar). Cada etapa é uma página Server Component com um formulário React Hook Form no cliente:
tudo fica na tela até **Salvar**, que manda a etapa inteira numa Server Action (substitui tudo, vale
o último que salvar) e abre a próxima etapa. Um guard avisa sobre dados não salvos (alerta do app
nos links e alerta nativo ao fechar a aba). "Copiar dados anteriores" usa dados do mês anterior já
carregados com a página. A aba Casal da Home ganha o bloco Planejar / Acessar planejamento. Uma
migração cria `couple_plannings`, `couple_expenses` e `couple_goals` com RLS e dá ao parceiro acesso
à `incomes` do outro. Detalhes em [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.x (strict), Node.js 24 (inalterado)

**Primary Dependencies**: Next.js 16.4.5 (App Router, Server Actions), React 19.3, Prisma 7,
`@supabase/ssr`, React Hook Form (`useFieldArray`, `useWatch`) + Zod 4, shadcn/ui (`AlertDialog`,
`Select`, `Button`), lucide-react. Nenhuma dependência nova.

**Storage**: 1 migração (`20261116000000_couple_plannings`): 3 tabelas, 1 enum
(`couple_expense_group`), FKs para `couples` e `categories`, RLS só leitura para membros e 4
políticas de parceiro em `incomes` ([data-model.md](./data-model.md)).

**Testing**: Vitest — unitários (`couple-split`, `couple-planning-step`, schemas, componentes das
etapas, stepper, `CouplePlanningCard`, guard movido, spec 012) e integração (3 Server Actions, 6
consultas, RLS de `incomes` do parceiro e das tabelas novas, categoria em uso) — lista em R13.

**Target Platform**: navegadores modernos, desktop e celular, temas claro e escuro

**Project Type**: aplicação web Next.js (mesmo projeto)

**Performance Goals**: nenhuma requisição enquanto o usuário preenche; uma Server Action por
**Salvar** (SC-003); copiar dados anteriores sem requisição (R8)

**Constraints**: só o mês atual (`MONTH_CHANGED` na virada, R9); o parceiro só acessa `incomes` do
outro, nunca `allocations`/`expenses`/`goals`/`actual_expenses` (FR-032); gastos do casal não mexem
no Planejamento individual nem no Controle (FR-016b); sem `service_role`

**Scale/Scope**: 3 tabelas, 3 Server Actions, 6 consultas, 4 rotas, ~16 componentes, 2 funções puras
(`splitCouplePlanning`, `resolveCouplePlanningStep`), 1 hook movido, ~60 chaves de dicionário

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|---|---|---|
| I. Idioma no código | `couple_plannings`, `couple_expenses`, `couple_goals`, `saveCoupleIncomes`, `splitCouplePlanning`, `IncomeStep`, rota `couple-planning`; comentários em português | ✅ Pass |
| II. Testes (não negociável) | Unitário por funcionalidade e da spec (`tests/unit/specs/012-couple-new-planning.spec.test.ts`); integração para as 3 Server Actions, com o caso sem sessão, e para as consultas e o RLS (R13) | ✅ Pass |
| III. SSR primeiro | Páginas, layout do fluxo, stepper, cards da divisão e consultas no servidor. Client Components justificados: etapas (estado do formulário RHF até Salvar, guard de não salvos, navegação após salvar), blocos, listas e barra (dentro das etapas, valores ao vivo), `CouplePlanningCard` (lê traduções, dentro do `CouplePanel` cliente) | ✅ Pass |
| IV. React Hook Form | Cada etapa é um formulário RHF com `useFieldArray`; formulários de adicionar e de editar no próprio item em RHF; os mesmos schemas Zod validam de novo nas Server Actions | ✅ Pass |
| V. Supabase, Prisma e Auth | Migração via Prisma Migrate com SQL manual (RLS, políticas de parceiro em `incomes`); consultas e actions partem do `userId` autenticado e filtram pelos membros do casal dele; sem `service_role` | ✅ Pass |
| VI. Design system e acessibilidade | Só tokens; cores fixas (verde Receita, laranja Presente, azul Futuro, vermelho alerta, rosa marca no stepper); roxo dos gastos livres = token já usado pela parte Livre; pessoas em cinza com nome sempre escrito; 360 px; claro/escuro; divergências do design registradas (abaixo) | ✅ Pass |
| Commits | Branch `012-couple-new-planning` (conferida); escopos `couple-planning`, `couple`, `db`, `tests` | ✅ Pass |

**Divergências do design (Princípio VI)**: (1) cor das pessoas em cinza até a feature da cor
(FR-028, R11); (2) sem botões Pendências / Lista de desejos / Metas do casal nem a janela de escolha
(FR-019); (3) botão Voltar do navegador não interceptado pelo aviso de não salvos (R6, registrado na
spec).

**Re-check pós-design (Phase 1)**: ✅ Pass. A exceção de acesso da clarificação (parceiro edita a
renda do outro) ficou restrita à tabela `incomes`, no RLS e nas actions, sem tocar nas demais
tabelas do Planejamento individual. As tabelas novas não têm políticas de escrita (só o servidor
grava), como as tabelas do casal da feature 011.

## Project Structure

### Documentation (this feature)

```text
specs/012-couple-new-planning/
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
├── schema.prisma                                          # CouplePlanning, CoupleExpense, CoupleGoal, enum
└── migrations/20261116000000_couple_plannings/migration.sql   # novo (tabelas, RLS, políticas de incomes)

src/
├── app/[lang]/
│   ├── page.tsx                                           # passa o status do planejamento do casal
│   └── couple-planning/                                   # novo
│       ├── layout.tsx                                     # cabeçalho, título, stepper
│       ├── page.tsx                                       # entrada: redireciona para a etapa
│       ├── income/page.tsx
│       ├── expenses/page.tsx
│       └── review/page.tsx
├── features/
│   ├── couple-planning/                                   # novo
│   │   ├── actions.ts                                     # saveCoupleIncomes, saveCouplePlannedExpenses, confirmCouplePlanning
│   │   ├── queries.ts                                     # getCouplePlanning* (contrato)
│   │   ├── schemas.ts                                     # schemas das etapas (cliente e servidor)
│   │   └── components/                                    # contracts/ui.md
│   ├── couple/components/{couple-panel,couple-planning-card}.tsx   # bloco da aba Casal
│   └── profile/components/profile-editor.tsx              # importa o guard do novo lugar
├── hooks/use-unsaved-changes-guard.ts                     # movido de features/profile/hooks
├── lib/
│   ├── couple-split.ts                                    # novo: divisão em centavos (R7)
│   ├── couple-planning-step.ts                            # novo: etapa de entrada e acesso (R9)
│   ├── action-result.ts                                   # + MONTH_CHANGED
│   └── app-routes.ts                                      # + COUPLE_PLANNING_PATH/ROUTE
└── i18n/dictionaries/{pt-BR,en-US}.ts                     # couplePlanning.*, couple.planning*

tests/
├── unit/lib/{couple-split,couple-planning-step}.test.ts
├── unit/schemas/couple-planning.test.ts
├── unit/components/{income-step,expenses-step,review-step,planning-stepper,couple-planning-card}.test.tsx
├── unit/hooks/use-unsaved-changes-guard.test.ts           # movido
├── unit/specs/012-couple-new-planning.spec.test.ts
└── integration/couple-planning.{actions,queries,rls}.test.ts
```

**Structure Decision**: novo domínio `src/features/couple-planning/` e rotas em
`src/app/[lang]/couple-planning/`; o domínio `couple` só ganha o bloco da aba Casal. O guard de não
salvos sobe para `src/hooks/` por passar a ter dois usuários (Perfil e fluxo do casal).

## Complexity Tracking

Nenhuma violação da constituição a justificar.
