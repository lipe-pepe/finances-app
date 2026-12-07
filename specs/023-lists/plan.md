# Implementation Plan: Listas (Pendências, Desejos e Metas)

**Branch**: `023-lists` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/023-lists/spec.md`

## Summary

A página `/wishlist` vira `/lists` ("Listas" no cabeçalho), com o redirecionamento do endereço
antigo em `next.config.ts`. Em cada aba (Casal e Individual) ficam, em sequência, três seções:
Pendências, Desejos e Metas. Cada uma tem descrição, formulário (Nome, Valor e Categoria lado a
lado; Link e botão embaixo) e lista. As três se comportam como a lista de desejos de hoje. A de
Metas não tem link, chama o valor de "Valor total" e aceita "Sem categoria".

No banco, `wishes` e `couple_wishes` são renomeadas para `list_items` e `couple_list_items` e ganham
`kind` (`pending`, `wish`, `goal`). As colunas de origem dos gastos passam a se chamar
`list_item_id`. As metas (`goals` e `couple_goals`) ganham a origem e `list_item_total`, a fotografia
do valor total que aparece como "Total: …" abaixo do nome. Índices únicos parciais impedem o mesmo
item duas vezes no mês.

O seletor vira `ListPicker`, com o ícone de lista e o tipo por prop. Ele aparece nas três seções das
quatro telas de planejamento:

- Pendências viram gasto essencial e desejos viram gasto livre. Nas telas do mês a gravação é na
  hora; nas etapas o item vai para o rascunho.
- Metas só preenchem o formulário (nome e categoria, valor vazio e com foco, chip do vínculo). A
  meta é gravada pelo botão Adicionar, e o servidor fotografa o total. Nas etapas, o total viaja no
  rascunho e no "Copiar dados anteriores".

## Technical Context

**Language/Version**: TypeScript 5 / Node.js (Next.js 16 App Router, React 19)

**Primary Dependencies**: Next.js, React Hook Form + Zod, Tailwind CSS + shadcn/ui (DropdownMenu,
Card e AlertDialog, já instalados), lucide-react (`List`), Prisma Client. Nenhuma dependência nova.

**Storage**: Supabase PostgreSQL via Prisma.

- Tabelas renomeadas, com `kind` e `category_id` anulável (com CHECKs por tipo).
- Colunas de origem renomeadas.
- Colunas novas em `goals` e `couple_goals` (origem e total), com FK `SET NULL` e índices únicos
  parciais.
- Uma migração escrita à mão (`20261207000000_lists`).

**Testing**: Vitest (unitários, componentes e integração). Integração e migração não rodam neste
ambiente (sem Supabase local).

**Target Platform**: web, celular a partir de 360 px, temas claro e escuro, pt-BR e en-US

**Project Type**: aplicação web (Next.js full-stack)

**Performance Goals**: a página `/lists` faz 3 leituras indexadas por aba (itens, origens em
gastos, origens em metas), contra 2 hoje. As telas de planejamento trocam a leitura de desejos por
`getListItems`, uma chamada que serve às três seções. Escolher uma pendência ou um desejo continua
sendo 1 INSERT. Uma meta da lista é 1 SELECT e 1 INSERT.

**Constraints**:

- O total da lista nunca vira o valor da meta.
- O tipo do item precisa combinar com a seção (conferido no servidor).
- Os desejos existentes e os vínculos são preservados.
- A migração não é aplicada sem o usuário pedir.

**Scale/Scope**: cerca de 45 arquivos alterados (renomes incluídos), cerca de 8 novos e 1 migração.
O volume de dados é pessoal (dezenas de itens por lista).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Situação |
|---|---|
| I. Idioma | ✅ Rota `lists`; tabelas `list_items`/`couple_list_items`, enum `list_kind`, colunas `list_item_id`/`list_item_total`; `features/lists`, `ListPicker`, `ListItemForm`, `GoalComposer`, `addListItemToPlanning`. Comentários e textos em português. |
| II. Testes | ✅ Teste rastreável `tests/unit/specs/023-lists.spec.test.tsx`. Unitários: schema por tipo, `refineListItemIds`, componentes `ListPicker`, `ListItemForm`, `ListItemList`, `PlannedItemForm` (prefill e chip), `PlannedItemList`/`GoalList` ("Total"), `GoalComposer`, `AppHeader`. Integração por endpoint, com e sem sessão: `createListItem`, `updateListItem`, `deleteListItem`, `addListItemToPlanning`, `createGoal`, `createCouplePlannedItem`, as duas actions de etapa, `getListItems`, RLS e migração. Os testes da 021 são renomeados e adaptados, não removidos. |
| III. SSR | ✅ A página, `ListsPanel`, `ListSection`, `ListItemList`, `GoalSection` e `GoalList` são Server Components. `"use client"` novos, todos justificados: `GoalComposer` (prefill compartilhado entre o seletor e o formulário). Os que já existem (`ListsShell`, `ListItemForm`, `ListPicker`, `PlanningListPicker`, `PlannedItemForm`) continuam cliente pelo mesmo motivo de hoje. |
| IV. React Hook Form | ✅ `ListItemForm`, `GoalForm` e `PlannedItemForm` continuam RHF. O prefill usa `reset`/`setFocus`, sem `useState` por campo. As actions repetem a validação (`createListItemSchema(locale, kind)`, schemas de meta e etapa com `listItemId`/`listItemTotalCents`). |
| V. Supabase/Prisma | ✅ Uma migração Prisma com SQL manual (renomes, CHECKs, índices parciais, renome das políticas). O RLS de leitura segue nas tabelas renomeadas, e não há tabela nova. As actions filtram por `userId` ou por `coupleId` de `getCoupleContext`, e agora também por `kind`. O schema `auth` não é tocado. |
| VI. Design system | ✅ Só tokens (`muted-foreground` no "Total" e nas descrições; `part-essentials`, `part-free` e `future` nos pontos dos grupos). Selo e chip têm texto e ícone. Alvos ≥ 44 px e layout empilhado abaixo de `tablet`. |

**Divergências do design**: `docs/design/` não tem referência para as listas. O layout está em
[contracts/ui.md](contracts/ui.md). O chip "Da Lista de Metas" é um acréscimo ao pedido: ele deixa
o vínculo visível e removível (research R9).

**Pós-design**: nenhuma violação.

- O CHECK "origem só em gasto livre" sai. Em seu lugar, as actions conferem `kind` (research R3),
  porque um CHECK não enxerga outra tabela e um trigger custaria uma leitura por linha.
- A escrita continua só pelas Server Actions.

## Project Structure

### Documentation (this feature)

```text
specs/023-lists/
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
next.config.ts                                    # redirect /:lang/wishlist → /:lang/lists
prisma/
├── schema.prisma                                 # ListKind; ListItem, CoupleListItem; origens em
│                                                 # Expense/CoupleExpense; Goal/CoupleGoal com origem e total
└── migrations/20261207000000_lists/              # renomes, kind, CHECKs, colunas e índices novos
src/
├── app/[lang]/
│   ├── lists/page.tsx                            # (antes wishlist/page.tsx) abas + 3 seções
│   ├── planning/page.tsx                         # getListItems → pendências, desejos e GoalComposer
│   ├── planning/couple/page.tsx                  # getListItems → CouplePlanTabs
│   ├── personal-planning/expenses/page.tsx       # getListItems → ExpensesStep
│   └── couple-planning/expenses/page.tsx         # idem
├── lib/
│   ├── app-routes.ts                             # LISTS_PATH, LISTS_ROUTE (sai WISHLIST_*)
│   ├── action-result.ts                          # LIST_ITEM_ALREADY_PLANNED, LIST_ITEM_NOT_FOUND
│   └── handle-action-result.ts                   # mensagens dos códigos renomeados
├── i18n/dictionaries/{pt-BR,en-US}.ts            # nav.lists, lists.* (sai wishlist.*), errors
└── features/
    ├── lists/                                    # (antes wishlist/)
    │   ├── schemas.ts                            # ListKind, ListScope, createListItemSchema(locale, kind), …
    │   ├── queries.ts                            # getListItems → Record<ListKind, ListItem[]>
    │   ├── actions.ts                            # create/update/deleteListItem, addListItemToPlanning
    │   └── components/
    │       ├── lists-shell.tsx                   # abas
    │       ├── lists-panel.tsx                   # as 3 seções de uma aba
    │       ├── list-section.tsx                  # novo: título, descrição, formulário e lista (Card #kind)
    │       ├── list-item-form.tsx                # criar/editar por tipo; layout novo
    │       ├── list-item-list.tsx                # linhas; sem link nas metas
    │       ├── list-picker.tsx                   # seletor genérico, ícone List
    │       └── planning-list-picker.tsx          # grava na hora (pendência/desejo)
    ├── planning/
    │   ├── components/app-header.tsx             # "Listas"
    │   └── queries.ts                            # GoalItem com listItemId e listItemTotalCents
    ├── goals/
    │   ├── schemas.ts                            # listItemId opcional
    │   ├── actions.ts                            # createGoal grava origem e total
    │   └── components/
    │       ├── goal-section.tsx                  # usa GoalComposer
    │       ├── goal-composer.tsx                 # novo: título + ListPicker(goal) + GoalForm com prefill
    │       ├── goal-form.tsx                     # prop prefill, chip do vínculo
    │       └── goal-list.tsx                     # "Total: …"
    ├── expenses/components/
    │   ├── expense-section.tsx                   # seletor por parte (essenciais e livres)
    │   └── personal-plan-group.tsx               # listPicker
    ├── couple-planning/
    │   ├── schemas.ts                            # listItemId em todos os itens; total nas metas; refineListItemIds
    │   ├── actions.ts                            # etapa com kind por grupo; createCouplePlannedItem com origem
    │   ├── queries.ts                            # leituras com listItemId e total
    │   └── components/
    │       ├── expenses-step.tsx                 # seletores nos 3 grupos; cópia mantém origem e total
    │       ├── planned-group.tsx                 # ListPicker por grupo; prefill nas metas
    │       ├── planned-item-form.tsx             # prop prefill, chip, entrega listItemId
    │       ├── planned-item-list.tsx             # "Total: …"
    │       ├── plan-items-group.tsx              # listPicker; prefill nas metas
    │       └── couple-plan-page/
    │           ├── couple-plan-tabs.tsx          # seletores nos 3 grupos
    │           └── couple-plan-group.tsx         # envia listItemId nas metas
    └── personal-planning/
        ├── schemas.ts                            # idem casal
        ├── actions.ts                            # idem casal
        └── queries.ts                            # leituras com listItemId e total
tests/
├── setup/db.ts                                   # helpers renomeados (createListItemRow, …)
├── unit/specs/023-lists.spec.test.tsx            # novo, rastreável
├── unit/schemas/lists.schemas.test.ts            # (antes wishlist.schemas.test.ts)
├── unit/components/                              # list-*, goal-composer, planned-item-*, app-header
└── integration/                                  # lists.actions, lists.queries, lists.rls,
                                                  # lists.migration, goals.actions, *planning.actions
```

**Structure Decision**: a feature `wishlist` vira `lists`, no mesmo padrão de pasta. O seletor
continua lá, porque as quatro telas o importam da mesma origem. As metas ganham `GoalComposer` para
ligar o seletor ao formulário sem transformar `GoalSection` em cliente. Nos grupos que já são
cliente (`PlanItemsGroup` e `PlannedGroup`), o estado de prefill fica no próprio grupo.

## Complexity Tracking

Sem violações a justificar. Os renomes das tabelas e das colunas são o maior custo da feature e
estão justificados em research R1. A alternativa de manter `wishes` deixaria o nome errado para
pendências e metas.
