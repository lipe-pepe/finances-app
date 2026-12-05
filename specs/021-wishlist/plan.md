# Implementation Plan: Lista de Desejos

**Branch**: `021-wishlist` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/021-wishlist/spec.md`

## Summary

O cabeçalho ganha os links "Planejamento" (Home) e "Lista de Desejos" (`/wishlist`). A página
`/wishlist` reaproveita as abas Casal e Individual da Home (`HomeViewTabs` e `?view=`). Cada aba
mostra um formulário de novo desejo (nome, valor e link opcional) e a lista, do mais recente ao mais
antigo. Cada desejo pode ser editado e excluído. O nome vira link para uma nova aba quando há
endereço. Sem parceiro, a aba Casal mostra o `NoPartnerCard`.

No banco, os desejos ficam em duas tabelas, `wishes` (dono = pessoa) e `couple_wishes` (dono =
casal). As duas só têm RLS de leitura e a escrita passa só por Server Actions. O casal desfeito e
refeito funciona sem regra nova, porque `couple_wishes` aponta para o mesmo `couples.id` que a
feature 020 reativa.

Para o selo "No planejamento deste mês" e o bloqueio de repetição, o gasto guarda a origem:
`expenses.wish_id` e `couple_expenses.couple_wish_id`, com `ON DELETE SET NULL`. Índices únicos
parciais por mês impedem o mesmo desejo duas vezes, inclusive na corrida entre as duas pessoas.

Um seletor cliente, `WishPicker` (DropdownMenu), aparece nos gastos livres das quatro telas:

- Em `/planning` e `/planning/couple`, chama `addWishToPlanning`, que grava na hora um gasto livre
  na categoria "Outros".
- Nas etapas `/personal-planning/expenses` e `/couple-planning/expenses`, faz `append` no rascunho
  com `wishId`. As actions das etapas validam e gravam a origem.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js (Next.js 16 App Router, React 19)

**Primary Dependencies**: Next.js, React Hook Form + Zod, Tailwind CSS + shadcn/ui (DropdownMenu e
AlertDialog, já instalados), lucide-react, Prisma Client. Nenhuma dependência nova.

**Storage**: Supabase PostgreSQL via Prisma. Tabelas novas `wishes` e `couple_wishes`. Colunas
novas `expenses.wish_id` e `couple_expenses.couple_wish_id`, com FK `SET NULL`, CHECK "só livre" e
índice único parcial.

**Testing**: Vitest (unitários, componentes e integração)

**Target Platform**: web, celular a partir de 360 px, temas claro e escuro, pt-BR e en-US

**Project Type**: aplicação web (Next.js full-stack)

**Performance Goals**: a página da lista faz 2 leituras indexadas por aba (desejos e origens do
mês). Os seletores somam 2 leituras às páginas de planejamento. Adicionar um desejo é um único
INSERT.

**Constraints**:

- O link aceita só `http(s)` e é validado também no servidor.
- O desejo nunca é removido ao virar gasto.
- O mesmo desejo entra uma vez só por mês e por dono.
- A cor nunca é o único sinal (selo e link atual têm texto ou forma).

**Scale/Scope**: cerca de 15 arquivos alterados e 15 novos, mais 1 migração; o volume é pessoal
(dezenas de desejos).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Situação |
|---|---|
| I. Idioma | ✅ Rota `wishlist`, tabelas `wishes`/`couple_wishes`, colunas `wish_id`/`couple_wish_id`, componentes `WishPanel`, `WishForm`, `WishList`, `WishPicker` e `WishlistShell`, actions `createWish`/`addWishToPlanning`, tudo em inglês. Comentários e textos em português. |
| II. Testes | ✅ Teste rastreável `tests/unit/specs/021-wishlist.spec.test.tsx`. Unitários: `wishUrlSchema` (normalização, `javascript:`, porta), `createWishSchema`, schemas das etapas com `wishId`, e os componentes `WishPicker` (desabilitado, vazio, escolha), `WishList` (link com `target=_blank` e `rel`, sem URL visível, selo), `WishForm` e `AppHeader` (`aria-current`). Integração: cada action (com e sem sessão, desejo alheio = `NOT_FOUND`, sem casal, repetição = `WISH_ALREADY_PLANNED`), as etapas com `wishId` (posse, repetição, só em livre), `getWishes`, o RLS das duas tabelas e a migração (CHECKs, `SET NULL`, índices). |
| III. SSR | ✅ A página, `WishPanel`, `WishList` e o `AppHeader` são Server Components; o link atual vem por prop, sem `usePathname`. `"use client"` novos, todos justificados: `WishlistShell` (aba), `WishForm` (formulário) e `WishPicker` (menu e ação). |
| IV. React Hook Form | ✅ `WishForm` usa RHF com `createWishSchema`, e as actions validam de novo. O seletor é uma ação de botão; nas etapas, ele alimenta o `useFieldArray` que já existe. |
| V. Supabase/Prisma | ✅ Uma migração Prisma com SQL manual (FK para `auth.users`, CHECKs, índices parciais e RLS). As duas tabelas novas têm RLS de leitura (dono e `my_couple_id()`). As actions filtram pelo `userId` autenticado ou pelo `coupleId` de `getCoupleContext`. O schema `auth` não é tocado. |
| VI. Design system | ✅ Só tokens (`muted`, `brand`, `part-free`). O link atual tem sublinhado e peso, e o selo tem texto e ícone. Alvos ≥ 44 px, cabeçalho em duas linhas abaixo de `tablet`, temas claro e escuro, contraste AA. |

**Divergências do design**: não há referência em `docs/design/` para a Lista de Desejos nem para a
navegação do cabeçalho. O layout está descrito em [contracts/ui.md](contracts/ui.md).

**Pós-design**: nenhuma violação. A origem do gasto é uma FK opcional com `SET NULL`, sem tabela de
ligação. O RLS existente do casal (`my_couple_id()`) cobre a dissolução sem política nova.

## Project Structure

### Documentation (this feature)

```text
specs/021-wishlist/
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
├── schema.prisma                                 # Wish, CoupleWish; Expense.wishId; CoupleExpense.coupleWishId
└── migrations/20261205000000_wishlist/           # tabelas, FKs, CHECKs, índices parciais, RLS
src/
├── app/[lang]/
│   ├── wishlist/page.tsx                         # novo: página da lista (abas)
│   ├── planning/page.tsx                         # desejos individuais → ExpenseSection
│   ├── planning/couple/page.tsx                  # desejos do casal → CouplePlanTabs
│   ├── personal-planning/expenses/page.tsx       # desejos individuais → ExpensesStep
│   └── couple-planning/expenses/page.tsx         # desejos do casal → ExpensesStep
├── lib/
│   ├── app-routes.ts                             # WISHLIST_PATH, WISHLIST_ROUTE
│   ├── action-result.ts                          # WISH_ALREADY_PLANNED, WISH_NOT_FOUND
│   ├── handle-action-result.ts                   # mensagens dos códigos novos
│   ├── category-style.ts                         # OTHER_CATEGORY_NAME
│   └── category.ts                               # getOtherCategoryId()
├── i18n/dictionaries/{pt-BR,en-US}.ts            # nav.*, wishlist.*, errors novos
└── features/
    ├── wishlist/                                 # novo
    │   ├── schemas.ts                            # wishUrlSchema, createWishSchema, …
    │   ├── queries.ts                            # getWishes (com plannedThisMonth)
    │   ├── actions.ts                            # createWish, updateWish, deleteWish, addWishToPlanning
    │   └── components/
    │       ├── wishlist-shell.tsx                # abas (HomeViewTabs)
    │       ├── wish-panel.tsx                    # formulário + lista de uma aba
    │       ├── wish-list.tsx                     # linhas: link, selo, valor, ações
    │       ├── wish-form.tsx                     # criar/editar (RHF)
    │       └── wish-picker.tsx                   # "Adicionar da lista de desejos"
    ├── planning/components/app-header.tsx        # <nav> com os dois links; prop current
    ├── settings/components/settings-shell.tsx    # AppHeader current={null}
    ├── home/components/home-view-tabs.tsx        # prop ariaLabel opcional
    ├── expenses/
    │   ├── actions.ts                            # revalidar WISHLIST_ROUTE
    │   └── components/
    │       ├── expense-section.tsx               # repassa os desejos
    │       └── present-part-panel.tsx            # WishPicker quando a parte é "free"
    ├── couple-planning/
    │   ├── schemas.ts                            # item de gasto com wishId opcional (só em free)
    │   ├── actions.ts                            # saveCouplePlannedExpenses com origem;
    │   │                                         # resolveConfirmedPlanning exportada
    │   ├── queries.ts                            # readExpensesLists com wishId
    │   └── components/
    │       ├── expenses-step.tsx                 # prop wishes; envia wishId
    │       ├── planned-group.tsx                 # WishPicker no grupo free (rascunho)
    │       └── couple-plan-page/
    │           ├── couple-plan-tabs.tsx          # repassa os desejos
    │           └── couple-plan-group.tsx         # WishPicker no grupo free (grava na hora)
    └── personal-planning/
        ├── schemas.ts                            # idem
        ├── actions.ts                            # savePersonalPlannedExpenses com origem
        └── queries.ts                            # leitura da etapa com wishId
tests/
├── unit/specs/021-wishlist.spec.test.tsx
├── unit/schemas/wishlist.schemas.test.ts
├── unit/components/                              # wish-picker, wish-list, wish-form, app-header
└── integration/                                  # wishlist.actions, wishlist.queries, wishlist.rls,
                                                  # wishlist.migration; personal-planning.actions e
                                                  # couple-planning.actions (casos com wishId)
```

**Structure Decision**: tudo que é da lista fica em `features/wishlist`, no padrão das demais
features. O seletor também fica lá, porque as quatro telas o importam da mesma origem. As telas de
planejamento só recebem a lista de desejos por prop e decidem onde gravar: action ou rascunho.

## Complexity Tracking

Sem violações a justificar. A origem no gasto, com o índice único parcial, sai da clarificação Q2
(selo e bloqueio no mês).
