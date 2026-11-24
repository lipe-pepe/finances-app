# Implementation Plan: Tela Home com o resumo do mês

**Branch**: `009-home` | **Date**: 2026-11-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/009-home-dashboard/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Transformar o endereço inicial (`/pt-BR`, `/en-US`) na Home: abas Casal/Individual (só visuais),
select de mês (sempre abre no mês atual, lista do primeiro mês planejado até hoje), o painel do
Controle sem filtro de categoria nem lista, o formulário de registrar gasto ao lado (Parte em
select, compartilhado com o Controle) e os atalhos para Planejamento e Controle. Meses fechados
mostram FECHADO e um aviso no lugar do formulário; o mês atual sem planejamento mostra "Faça o
planejamento de <mês>" + Planejar; um mês fechado pulado mostra "Este mês não foi planejado.". O
cabeçalho perde os links Planejamento/Controle e "finances" leva à Home. A Home lê o planejamento
por mês da feature 010; trocar de mês usa uma Server Action de leitura, sem guardar o mês no
endereço. Sem mudança no banco. Detalhes em [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.x (strict), Node.js 24 (inalterado)

**Primary Dependencies**: Next.js 16.4.5, React 19.3, Prisma 7, React Hook Form 7 + Zod 4,
shadcn/ui (`select`, já instalado), Recharts (já usado pelo Controle). Nenhuma dependência nova.

**Storage**: nenhuma mudança; lê `incomes`/`allocations` por mês (010) e `actual_expenses`.

**Testing**: Vitest — unitários (componentes da Home, `MonthOverview`, `PartSelect`, cabeçalho,
redirecionamentos, spec 009) e integração (`getHomeMonths`, `getHomeMonthData`, `loadHomeMonth`,
revalidações).

**Target Platform**: navegadores modernos, desktop e celular, temas claro e escuro

**Project Type**: aplicação web Next.js (mesmo projeto)

**Performance Goals**: Home renderizada no servidor com o mês atual (0 interações para ver o
Disponível, SC-002); troca de mês em uma ida ao servidor

**Constraints**: mês escolhido não vai para o endereço (FR-006); painel idêntico ao do Controle
(SC-004), sem duplicar cálculo; depende da feature 010

**Scale/Scope**: 1 página nova (a raiz), ~6 componentes novos (HomeView, HomeViewTabs,
HomeMonthSelect, cards de estado, MonthOverview extraído, PartSelect), 2 consultas, 1 Server Action
de leitura, cabeçalho e redirecionamentos alterados, ~14 chaves de dicionário

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|---|---|---|
| I. Idioma no código | `HomeView`, `MonthOverview`, `PartSelect`, `getHomeMonths`, `loadHomeMonth`, `src/features/home/`; comentários em português; textos nos dicionários | ✅ Pass |
| II. Testes (não negociável) | Unitários: `HomeView` (4 estados, troca de mês, ir para o atual, parte ativa zera ao trocar), `HomeViewTabs`, `MonthOverview` (igual ao Controle), `PartSelect` e formulário com select, `AppHeader` sem nav e com link da Home, `auth-redirect`, spec `009-home-dashboard.spec.test.ts`. Integração: `getHomeMonths`, `getHomeMonthData` (4 status), `loadHomeMonth` (válido, fora da lista, sem sessão, isolamento), revalidação da Home nas actions | ✅ Pass |
| III. SSR primeiro | Página e consultas no servidor; Client Components justificados: `HomeView` (mês selecionado e cache local), `HomeViewTabs` (aba selecionada), `MonthOverview` (parte ativa e gráfico — já era cliente), `PartSelect` (campo do RHF). O mês atual chega renderizado do servidor | ✅ Pass |
| IV. React Hook Form | `ActualExpenseForm` continua em RHF; `PartSelect` via `Controller`; validação no servidor inalterada | ✅ Pass |
| V. Supabase, Prisma e Auth | Sem migração; consultas filtram por `userId` e mês; `loadHomeMonth` autenticada e restrita aos meses do próprio usuário | ✅ Pass |
| VI. Design system e acessibilidade | Referência `docs/design/home/`; tokens; abas com `role="tab"`; FECHADO em texto; 360 px; claro/escuro | ✅ Pass |
| Commits | Branch `009-home` (conferida com `git branch --show-current`), padrão `tipo(escopo): descrição [T###]`, escopo novo `home` | ✅ Pass |

**Re-check pós-design (Phase 1)**: ✅ Pass. Server Action usada para **leitura** (`loadHomeMonth`) —
registrada em research.md R5 como a forma de trocar de mês sem colocar o mês no endereço; tem teste
de integração como qualquer endpoint.

## Project Structure

### Documentation (this feature)

```text
specs/009-home-dashboard/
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
src/
├── app/[lang]/page.tsx                                  # vira a Home (antes redirecionava)
├── lib/
│   ├── app-routes.ts                                    # HOME_PATH = "/", HOME_ROUTE = "/[lang]"
│   └── auth-redirect.ts                                 # logado em "/" fica; login → "/"
├── features/
│   ├── home/                                            # novo
│   │   ├── queries.ts                                   # getHomeMonths, getHomeMonthData
│   │   ├── actions.ts                                   # loadHomeMonth (leitura)
│   │   └── components/
│   │       ├── home-view.tsx                            # cliente: mês, estados, cache
│   │       ├── home-view-tabs.tsx                       # cliente: Casal | Individual
│   │       ├── home-month-states.tsx                    # cards: fechado, sem planejamento, não planejado
│   │       └── home-shortcuts.tsx                       # atalhos
│   ├── control/
│   │   ├── queries.ts                                   # getActualExpensesOfMonth extraída
│   │   ├── actions.ts                                   # + revalidar a Home
│   │   └── components/
│   │       ├── month-overview.tsx                       # novo: extraído do ControlDashboard
│   │       ├── control-dashboard.tsx                    # usa MonthOverview
│   │       └── actual-expense-form.tsx                  # PartSelect no lugar do PartPicker
│   ├── planning/components/
│   │   ├── app-header.tsx                               # sem nav; "finances" → Home
│   │   ├── part-select.tsx                              # novo
│   │   ├── part-colors.ts                               # PART_DOT_CLASSES (movido)
│   │   └── part-picker.tsx                              # removido
│   └── {incomes,expenses,goals}/actions.ts              # + revalidar a Home
└── i18n/dictionaries/{pt-BR,en-US}.ts                   # home.*

tests/
├── unit/components/{home-view,home-view-tabs,month-overview,part-select}.test.tsx
├── unit/specs/009-home-dashboard.spec.test.ts
└── integration/home.{queries,actions}.test.ts
```

**Structure Decision**: novo domínio `src/features/home/` para o que é só da Home; o que é
compartilhado com o Controle (painel, formulário, painel do celular) continua em `control`/
`planning` e é reaproveitado.

## Complexity Tracking

Nenhuma violação da constituição a justificar.
