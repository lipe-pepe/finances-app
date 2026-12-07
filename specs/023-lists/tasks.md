---

description: "Tarefas da feature 023 — Listas (Pendências, Desejos e Metas)"
---

# Tasks: Listas (Pendências, Desejos e Metas)

**Input**: Design documents from `specs/023-lists/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: obrigatórios pela constituição (Princípio II). Cada funcionalidade precisa de teste
unitário, a spec precisa de um teste rastreável e cada action alterada precisa de teste de
integração. Escreva os testes primeiro e veja-os falhar.

**Organization**: as tarefas estão agrupadas por história de usuário (US1–US6 da spec), na ordem de
prioridade: US1, US3, US4 (P1); US2, US5 (P2); US6 (P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US6)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar `023-lists`.
- **Next.js 16**: antes de mexer em Server/Client Components, Server Actions ou `next.config.ts`,
  ler o guia correspondente em `node_modules/next/dist/docs/` (AGENTS.md). Para o
  redirecionamento: `01-app/03-api-reference/05-config/01-next-config-js/redirects.md`.
- **`"use server"`**: arquivos com `"use server"` só exportam Server Actions.
- **Idioma**: identificadores em inglês e comentários em português. Todo texto vem de
  `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com a mesma chave nos dois. Todo `"use client"`
  novo leva um comentário justificando (Princípio III).
- **Visual**: só tokens do tema, sem `#hex`, `bg-[...]`, `text-[...]` ou paleta bruta. Alvos de no
  mínimo 44 px (`min-h-11`/`size-11`), layout a partir de 360 px, temas claro e escuro, contraste
  AA. A informação nunca é passada só por cor.
- **Banco**: a migração é escrita à mão e **não é aplicada** sem autorização explícita do usuário.
  O `.env.local` aponta para o banco remoto. Os testes de integração não rodam nesta máquina:
  confira-os com `npx tsc --noEmit`.
- **Renomes**: use `git mv` para arquivos movidos, para o histórico seguir o arquivo. Nada de
  "wish" sobra no código novo, exceto o valor `"wish"` de `ListKind` e os textos da Lista de
  Desejos.
- **Commits**: formato `tipo(escopo): descrição [T###]`, com os escopos `db`, `lists`,
  `planning`, `couple-planning`, `goals`, `header`, `i18n`, `tests` e `docs`. Antes de cada
  commit, os testes unitários afetados, `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Notas da implementação (2026-12-07)

- **Linha de base (T001)**: 171 arquivos e 1456 testes unitários passando; `tsc` e lint limpos.
- **Final (T067)**: 173 arquivos de teste; `tsc`, lint e `npm run build` limpos.
- **Testes**: parte dos casos pedidos em arquivos próprios (`planned-item-form`, `goal-composer`,
  `goal-list`, `lists-panel`, metas nas actions) ficou concentrada em
  `tests/unit/specs/023-lists.spec.test.tsx` e `tests/integration/lists.planning.test.ts`. Os testes
  não foram escritos antes do código.
- **Integração**: não rodou (sem Supabase local); conferida só com `tsc`.
- **T004**: diferenças intencionais do `migrate diff`: renomes no lugar de `DROP`/`CREATE`, índices
  parciais e CHECKs.
- **T056**: `PlanItemsGroup` ganhou a prop `goalList`, separada de `listPicker`.
- **T068**: pendente até a migração `20261207000000_lists` ser aplicada.

## Phase 1: Setup

**Purpose**: linha de base

- [X] T001 Conferir `git branch --show-current` = `023-lists`. Rodar `npm run test:unit` e anotar no topo deste arquivo, como nota, o total de testes e as falhas preexistentes. Ler `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/redirects.md`

---

## Phase 2: Foundational (bloqueia todas as histórias)

**Purpose**: banco renomeado com `kind`, código de `wishlist` renomeado para `lists` sem mudar o
comportamento, e os textos novos. Ao fim desta fase, `/wishlist` e o seletor dos gastos livres
funcionam como hoje, já com os nomes novos.

### Banco

- [X] T002 Ajustar `prisma/schema.prisma` conforme [data-model.md](data-model.md):
  - `enum ListKind { pending wish goal @@map("list_kind") }`.
  - `model Wish` vira `model ListItem` com `@@map("list_items")`, com:
    - campo `kind ListKind` (sem default);
    - `categoryId String? @map("category_id") @db.Uuid` e `category Category?` (`onDelete: Restrict` mantido);
    - relação nova `goals Goal[]`;
    - índice `@@index([userId, kind, createdAt])` no lugar de `[userId, createdAt]`.
  - `model CoupleWish` vira `model CoupleListItem` com `@@map("couple_list_items")`, com as mesmas mudanças, relação `goals CoupleGoal[]` e `@@index([coupleId, kind, createdAt])`.
  - `Expense.wishId`/`wish` viram `listItemId String? @map("list_item_id") @db.Uuid` e `listItem ListItem? @relation(..., onDelete: SetNull)`.
  - `CoupleExpense.coupleWishId`/`coupleWish` viram `coupleListItemId @map("couple_list_item_id")` e `coupleListItem CoupleListItem?` (`SetNull`).
  - `Goal` ganha `listItemId String? @map("list_item_id") @db.Uuid`, `listItem ListItem? @relation(onDelete: SetNull)` e `listItemTotal Decimal? @map("list_item_total") @db.Decimal(12, 2)`.
  - `CoupleGoal` ganha `coupleListItemId @map("couple_list_item_id")`, `coupleListItem CoupleListItem?` (`SetNull`) e `listItemTotal`.
  - `Category`: as relações viram `listItems ListItem[]` e `coupleListItems CoupleListItem[]`.
  - `Couple`: a relação vira `listItems CoupleListItem[]`.
  - Comentários em português citando a feature 023 e dizendo que os índices únicos parciais ficam só no SQL.
- [X] T003 Escrever à mão `prisma/migrations/20261207000000_lists/migration.sql`, na ordem de [data-model.md](data-model.md) § Migração. Usar `RENAME` em tudo, nunca `DROP`/`CREATE` de tabela ou coluna existente:
  1. `CREATE TYPE "list_kind" AS ENUM ('pending', 'wish', 'goal');`
  2. Renomear as tabelas `wishes` → `list_items` e `couple_wishes` → `couple_list_items`, e mais:
     - as constraints `wishes_pkey`, `wishes_user_id_fkey`, `wishes_category_id_fkey`, `wishes_amount_check`, `wishes_url_check` e as equivalentes do casal (`couple_wishes_couple_id_fkey`, `couple_wishes_created_by_fkey`, …), para o prefixo novo;
     - as políticas, com `ALTER POLICY "wishes_select_own" ON "list_items" RENAME TO "list_items_select_own"` e `couple_wishes_select_member` → `couple_list_items_select_member`.
  3. `ADD COLUMN "kind" "list_kind" NOT NULL DEFAULT 'wish'`, depois `ALTER COLUMN "kind" DROP DEFAULT`, nas duas tabelas.
  4. `ALTER COLUMN "category_id" DROP NOT NULL`, mais os CHECKs `list_items_goal_no_url CHECK ("kind" <> 'goal' OR "url" IS NULL)` e `list_items_category_required CHECK ("kind" = 'goal' OR "category_id" IS NOT NULL)`, e os equivalentes `couple_list_items_*`.
  5. `DROP INDEX "wishes_user_id_created_at_idx"` e `CREATE INDEX "list_items_user_id_kind_created_at_idx" ON "list_items"("user_id", "kind", "created_at")`, e o mesmo no casal.
  6. Em `expenses`:
     - `RENAME COLUMN "wish_id" TO "list_item_id"`;
     - `RENAME CONSTRAINT "expenses_wish_id_fkey" TO "expenses_list_item_id_fkey"`;
     - `ALTER INDEX "expenses_user_month_wish_key" RENAME TO "expenses_user_month_list_item_key"`;
     - `DROP CONSTRAINT "expenses_wish_only_free"`.
     
     Em `couple_expenses`, o mesmo: coluna para `couple_list_item_id`, FK `couple_expenses_couple_list_item_id_fkey`, índice `couple_expenses_planning_list_item_key` e `DROP CONSTRAINT "couple_expenses_wish_only_free"`.
  7. Em `goals`:
     - `ADD COLUMN "list_item_id" UUID, ADD COLUMN "list_item_total" DECIMAL(12,2)`;
     - FK `goals_list_item_id_fkey` → `list_items(id) ON DELETE SET NULL ON UPDATE CASCADE`;
     - `CHECK goals_list_item_total_check ("list_item_total" IS NULL OR ("list_item_total" > 0 AND "list_item_total" <= 999999999.99))`;
     - `CREATE UNIQUE INDEX "goals_user_month_list_item_key" ON "goals"("user_id", "month", "list_item_id") WHERE "list_item_id" IS NOT NULL`.
     
     Em `couple_goals`, o mesmo com `couple_list_item_id`, FK para `couple_list_items` e o índice `couple_goals_planning_list_item_key ("couple_planning_id", "couple_list_item_id") WHERE "couple_list_item_id" IS NOT NULL`.

  Cabeçalho em português explicando que a migração é manual para preservar os desejos (FR-010).
- [X] T004 Rodar `npx prisma validate` e `npx prisma generate`. Conferir com `npx prisma migrate diff --from-schema-datamodel <schema de main> --to-schema-datamodel prisma/schema.prisma --script` (ver [quickstart.md](quickstart.md)) que todo objeto do diff (colunas, FKs, índices não parciais, nomes) tem equivalente na migração da T003. Anotar diferenças intencionais (renomes, índices parciais, CHECKs) como nota nesta tarefa. Commit `feat(db): listas com tipo, origem e total nas metas [T002-T004]`

### Código renomeado (sem mudar o comportamento)

- [X] T005 Mover `src/features/wishlist/` para `src/features/lists/` com `git mv` e renomear os arquivos:
  - `wishlist-shell.tsx` → `lists-shell.tsx`
  - `wish-panel.tsx` → `lists-panel.tsx`
  - `wish-form.tsx` → `list-item-form.tsx`
  - `wish-list.tsx` → `list-item-list.tsx`
  - `wish-picker.tsx` → `list-picker.tsx`
  - `planning-wish-picker.tsx` → `planning-list-picker.tsx`

  Renomear os símbolos, conforme [research.md](research.md) R7:
  - `WishScope` → `ListScope`, `WISH_SCOPES` → `LIST_SCOPES`, `wishScopeSchema` → `listScopeSchema`
  - `WishItem` → `ListItem` (com o campo novo `kind: ListKind`)
  - `wishUrlSchema` → `listItemUrlSchema`, `WISH_URL_MAX_LENGTH` → `LIST_ITEM_URL_MAX_LENGTH`
  - `createWishSchema` → `createListItemSchema`, `createWishUpdateSchema` → `createListItemUpdateSchema`, `wishDeleteSchema` → `listItemDeleteSchema`, `addWishToPlanningSchema` → `addListItemToPlanningSchema` (campo `listItemId`)
  - `getWishes` → `getListItems`, `createWish` → `createListItem`, `updateWish` → `updateListItem`, `deleteWish` → `deleteListItem`, `addWishToPlanning` → `addListItemToPlanning`
  - componentes `WishlistShell` → `ListsShell`, `WishPanel` → `ListsPanel`, `WishForm` → `ListItemForm`, `WishList` → `ListItemList`, `WishPicker` → `ListPicker`, `PlanningWishPicker` → `PlanningListPicker`

  Os modelos Prisma passam a ser `prisma.listItem` e `prisma.coupleListItem`. Nesta tarefa, toda leitura e escrita filtra por `kind: "wish"` e todo `create` grava `kind: "wish"`, para manter o comportamento atual. Os comentários dizem "item da lista" onde o código já é genérico.
- [X] T006 Atualizar quem importa a feature e os campos de origem renomeados:
  - `src/app/[lang]/wishlist/page.tsx`, `src/app/[lang]/planning/page.tsx`, `src/app/[lang]/planning/couple/page.tsx`, `src/app/[lang]/personal-planning/expenses/page.tsx` e `src/app/[lang]/couple-planning/expenses/page.tsx`.
  - Em `src/features/couple-planning/`: `queries.ts`, `schemas.ts`, `actions.ts`, `components/planned-group.tsx`, `components/expenses-step.tsx`, `components/plan-items-group.tsx`, `components/couple-plan-page/couple-plan-tabs.tsx` e `components/couple-plan-page/couple-plan-group.tsx`.
  - Em `src/features/personal-planning/`: `queries.ts`, `schemas.ts` e `actions.ts`.
  - Em `src/features/expenses/components/`: `expense-section.tsx` e `personal-plan-group.tsx`.

  Renomes de campos e símbolos:
  - `wishId` → `listItemId` em `ExpensesStepItem`, `CoupleExpenseItem`, nas leituras e nos schemas das etapas;
  - `coupleWishId` → `coupleListItemId`;
  - `refineExpenseWishIds` → `refineListItemIds` (por enquanto com a mesma regra);
  - `WishPickerSource` → `ListPickerSource`;
  - prop `wishPicker` → `listPicker`;
  - prop `wishes` do `ExpensesStep` → `listItems`.

  `npx tsc --noEmit` sem erros.
- [X] T007 [P] Renomear os códigos de erro em `src/lib/action-result.ts` e `src/lib/handle-action-result.ts`:
  - `WISH_ALREADY_PLANNED` → `LIST_ITEM_ALREADY_PLANNED`;
  - `WISH_NOT_FOUND` → `LIST_ITEM_NOT_FOUND`;
  - constantes `LIST_ITEM_ALREADY_PLANNED_MESSAGE = "errors.LIST_ITEM_ALREADY_PLANNED"` e `LIST_ITEM_NOT_FOUND_MESSAGE`.

  Atualizar os usos em `src/features/lists/`, `src/features/couple-planning/` e `src/features/personal-planning/`.
- [X] T008 [P] Reorganizar os textos em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com as mesmas chaves nos dois. O namespace `wishlist` vira `lists`, conforme [research.md](research.md) R13 e [contracts/ui.md](contracts/ui.md):
  - `nav.wishlist` → `nav.lists`: "Listas" / "Lists".
  - `lists.title`: "Listas"; `lists.pageTitle`: "Listas · {app}"; `lists.tabsLabel`: "Listas".
  - `lists.sections.pending`:
    - `title`: "Lista de Pendências" / "Pending List"
    - `description`: "Gastos essenciais que estão por vir." / "Essential expenses coming up."
    - `empty.individual`: "Sua lista de pendências está vazia."
    - `empty.couple`: "A lista de pendências do casal está vazia."
  - `lists.sections.wish`:
    - `title`: "Lista de Desejos" / "Wish List"
    - `description`: "Coisas que você quer comprar." / "Things you want to buy."
    - `empty.*`: os textos atuais de `wishlist.empty`
  - `lists.sections.goal`:
    - `title`: "Lista de Metas" / "Goal List"
    - `description`: "Objetivos para guardar dinheiro aos poucos." / "Goals to save money for little by little."
    - `empty.individual`: "Sua lista de metas está vazia."
    - `empty.couple`: "A lista de metas do casal está vazia."
  - `lists.form.common`: `name` ("Nome"), `amount` ("Valor ({symbol})"), `url` ("Link (opcional)"), `category` ("Categoria"), `categoryOptional` ("Categoria (opcional)"), `save`, `cancel`.
  - `lists.form.pending`: `namePlaceholder` "Ex.: Conserto do carro", `urlPlaceholder` "Ex.: mecanica.com", `add` "Adicionar pendência".
  - `lists.form.wish`: `namePlaceholder` "Ex.: Camisa nova", `urlPlaceholder` "Ex.: loja.com/camisa", `add` "Adicionar desejo".
  - `lists.form.goal`: `namePlaceholder` "Ex.: Apartamento", `amount` "Valor total ({symbol})", `add` "Adicionar meta".
  - Em en-US: "Car repair" / "mechanic.com", "New shirt" / "store.com/shirt", "Apartment", "Total amount ({symbol})".
  - `lists.plannedBadge`, `lists.opensInNewTab`, `lists.errors.*`: os textos de `wishlist.*`, com `notFound` = "Este item não existe mais.".
  - `lists.listLabel.{pending,wish,goal}`: "Pendências", "Desejos", "Metas".
  - `lists.toast`: `created` "Item adicionado.", `updated` "Item atualizado.", `deleted` "Item apagado.", `addedToPlanning.pending` "Pendência adicionada aos gastos essenciais.", `addedToPlanning.wish` "Desejo adicionado aos gastos livres.".
  - `lists.picker.trigger.pending` "Adicionar da lista de pendências", `.wish` "Adicionar da lista de desejos", `.goal` "Adicionar da lista de metas".
  - `lists.picker.empty.{pending,wish,goal}`: "Nenhuma pendência na lista.", "Nenhum desejo na lista.", "Nenhuma meta na lista.".
  - `lists.picker.goToList`: "Ir para Listas"; `lists.picker.totalAmount`: "Valor total".
  - `lists.goalTotal`: "Total: {amount}" / "Total: {amount}".
  - `lists.goalLink.label`: "Da Lista de Metas: {name}"; `lists.goalLink.remove`: "Desfazer vínculo com {name}".
  - `errors.LIST_ITEM_ALREADY_PLANNED`: "Este item já está no planejamento deste mês."; `errors.LIST_ITEM_NOT_FOUND`: "Um item da lista não existe mais. A lista foi atualizada.". Remover as chaves `WISH_*`.

  Atualizar todos os `t("wishlist.…")` e `nav.wishlist` em `src/` para as chaves novas, mantendo o comportamento. O teste de paridade em `tests/unit/i18n/` precisa continuar passando.
- [X] T009 [P] Atualizar `tests/setup/db.ts`:
  - `prisma.coupleWish`/`prisma.wish` → `prisma.coupleListItem`/`prisma.listItem` na limpeza;
  - `createWishRow` → `createListItemRow(userId, { kind = "wish", … })` e `createCoupleWishRow` → `createCoupleListItemRow`;
  - `wishId`/`coupleWishId` → `listItemId`/`coupleListItemId` nos helpers de gasto;
  - helpers de meta aceitam `listItemId` e `listItemTotal`.
- [X] T010 Renomear os testes da 021/022 com `git mv` e adaptar imports, nomes e chaves, mantendo os casos:
  - `tests/unit/schemas/wishlist.schemas.test.ts` → `tests/unit/schemas/lists.schemas.test.ts`;
  - `tests/unit/components/wish-form.test.tsx` → `list-item-form.test.tsx`;
  - `wish-list.test.tsx` → `list-item-list.test.tsx`;
  - `wish-picker.test.tsx` → `list-picker.test.tsx`;
  - `tests/integration/wishlist.{actions,queries,rls,migration}.test.ts` → `tests/integration/lists.{actions,queries,rls,migration}.test.ts`.

  Ajustar também os que só citam desejos: `tests/unit/specs/021-wishlist.spec.test.tsx`, `tests/unit/specs/022-general-adjustments.spec.test.tsx`, `tests/unit/components/{expenses-step,expense-section,personal-planning-pages,couple-plan-page,copy-previous,app-header,couple-planning-pages,plan-items-group}.test.tsx`, `tests/unit/schemas/{couple-planning,personal-planning.schemas}.test.ts` e `tests/integration/{couple-planning,personal-planning}.actions.test.ts`.

  O teste de migração passa a conferir as tabelas e colunas novas. `npm run test:unit` volta à linha de base da T001.

**Checkpoint**: `npm run test:unit`, `npx tsc --noEmit` e `npm run lint` verdes. Commit `refactor(lists): lista de desejos renomeada para listas [T005-T010]`

---

## Phase 3: User Story 1 - Página "Listas" com as três listas (Priority: P1) 🎯 MVP

**Goal**: "Listas" no cabeçalho leva a `/lists`. Cada aba mostra Pendências, Desejos e Metas em
sequência, com descrição, formulário e lista, e cada lista tem cadastrar, editar e excluir. A meta
não tem link, chama o valor de "Valor total" e aceita "Sem categoria". `/wishlist` redireciona.

**Independent Test**: sem parceiro, abrir "Listas", ver as três seções na ordem e cadastrar, editar
e excluir um item em cada uma. Conferir que a meta não tem link e diz "Valor total", e que
`/wishlist?view=individual` leva a `/lists?view=individual`.

### Tests for User Story 1

- [X] T011 [P] [US1] Em `tests/unit/schemas/lists.schemas.test.ts` (deve falhar), cobrir `createListItemSchema(locale, kind)`:
  - `pending`/`wish` exigem `categoryId` (vazio → `validation.categoryRequired`) e aceitam `url`;
  - `goal` aceita `categoryId` vazio ou `NO_CATEGORY` → `null`, e recusa ou descarta `url` (a meta nunca sai com URL);
  - `kind` inválido → erro;
  - o update exige `id`.
- [X] T012 [P] [US1] Em `tests/unit/components/list-item-form.test.tsx` (deve falhar):
  - com `kind="goal"`, não há campo de link, o rótulo do valor é "Valor total (R$)" e a categoria tem a opção "Sem categoria";
  - com `kind="pending"`, há link e a categoria é obrigatória;
  - enviar chama `createListItem` com `{ kind, scope, … }`.
- [X] T013 [P] [US1] Em `tests/unit/components/list-item-list.test.tsx` (deve falhar):
  - um item `goal` nunca vira `<a>`;
  - um item `goal` sem categoria mostra o ícone "sem categoria" (`getCategoryStyle(null)`);
  - o `aria-label` da lista vem de `lists.listLabel.{kind}`;
  - o selo continua com texto.
- [X] T014 [P] [US1] Criar `tests/unit/components/lists-panel.test.tsx` (deve falhar):
  - as três seções aparecem na ordem Pendências, Desejos, Metas;
  - cada uma tem `h2`, descrição e `id` igual ao `kind`;
  - a mensagem de vazio é por tipo e escopo.
- [X] T015 [P] [US1] Atualizar `tests/unit/components/app-header.test.tsx`: o link diz "Listas", vai para `/{lang}/lists` e tem `aria-current="page"` com `current="lists"`
- [X] T016 [P] [US1] Criar `tests/unit/config/next-config.test.ts` (deve falhar): `redirects()` contém `{ source: "/:lang/wishlist", destination: "/:lang/lists", permanent: true }`
- [X] T017 [P] [US1] Atualizar `tests/integration/lists.actions.test.ts`, com e sem sessão:
  - `createListItem` grava `kind`;
  - meta sem categoria é aceita;
  - meta com `url` sai com `url = null` ou é recusada (igual ao schema);
  - `updateListItem` e `deleteListItem` de outro `kind` com o mesmo id → `NOT_FOUND`;
  - escopo casal sem casal → `fieldError("scope")`.
- [X] T018 [P] [US1] Atualizar `tests/integration/lists.queries.test.ts`:
  - `getListItems` devolve `{ pending, wish, goal }`, cada um do mais recente ao mais antigo;
  - `plannedThisMonth` vale para pendência com gasto essencial, desejo com gasto livre e meta com `goals.list_item_id` no mês;
  - casal sem casal → `null`.
- [X] T019 [P] [US1] Atualizar `tests/integration/lists.migration.test.ts`:
  - os CHECKs `*_goal_no_url` e `*_category_required` recusam meta com URL e pendência sem categoria;
  - um desejo antigo aparece com `kind = 'wish'`;
  - `goals.list_item_id` vira `NULL` ao excluir o item, e `list_item_total` fica.

### Implementation for User Story 1

- [X] T020 [US1] Em `src/features/lists/schemas.ts`:
  - `LIST_KINDS = ["pending", "wish", "goal"] as const`, `listKindSchema` e o tipo `ListKind`;
  - `createListItemSchema(locale, kind)` com `kind` no objeto. Para `goal`: `categoryId` opcional como em `createGoalSchema` (`""`, `NO_CATEGORY` ou `null` → `null`; reaproveitar `NO_CATEGORY` de `src/features/goals/schemas.ts`) e sem `url` (o campo é omitido e o valor final é sempre `null`). Para os outros: `categoryIdSchema` obrigatório e `listItemUrlSchema.optional()`;
  - os tipos `ListItemInput` e `ListItemUpdateInput` incluem `kind`.
- [X] T021 [US1] Em `src/features/lists/queries.ts`, `getListItems(userId, scope, month): Promise<ListItemsByKind | null>`, conforme [contracts/server-actions.md](contracts/server-actions.md):
  - três leituras em paralelo:
    1. itens do dono, `orderBy createdAt desc`, com `kind`;
    2. gastos do mês com origem (`listItemId`/`coupleListItemId` não nulo);
    3. metas do mês com origem: `goal.findMany({ userId, month, listItemId not null })` no individual e `coupleGoal` pelo `couplePlanning` do mês no casal;
  - agrupar por `kind`. `ListItem.categoryId` e `categoryName` passam a aceitar `null`;
  - tirar o filtro `kind: "wish"` da T005.
- [X] T022 [US1] Em `src/features/lists/actions.ts`:
  - `createListItem`, `updateListItem` e `deleteListItem` usam o `kind` validado. O filtro de update e delete é `{ id, dono, kind }`;
  - a categoria só é conferida quando informada;
  - `url` vira sempre `null` em metas;
  - `revalidateLists()` revalida `LISTS_ROUTE` (T024) e as quatro telas de planejamento.
- [X] T023 [US1] Em `src/features/lists/components/list-item-form.tsx`, a prop `kind`:
  - sem o campo Link quando `kind === "goal"`;
  - rótulo do valor `lists.form.goal.amount` nas metas e `lists.form.common.amount` nos outros tipos;
  - categoria com `emptyOption` "Sem categoria" (`categories.none`) só nas metas;
  - texto do botão `lists.form.{kind}.add` e placeholders `lists.form.{kind}.*`;
  - o layout fica para a US2.

  Em `list-item-list.tsx`:
  - a prop `kind`;
  - link só quando `kind !== "goal"` e `url`;
  - `CategoryIconTooltip` com `categoryName` nulo;
  - `aria-label` `lists.listLabel.{kind}`;
  - repassar `kind` ao formulário de edição.
- [X] T024 [US1] Em `src/lib/app-routes.ts`, trocar `WISHLIST_PATH`/`WISHLIST_ROUTE` por `LISTS_PATH = "/lists"` e `LISTS_ROUTE = "/[lang]/lists"`, com comentário da feature 023, e atualizar todos os usos (`grep -rn WISHLIST src`). Em `next.config.ts`, acrescentar em `redirects()` `{ source: "/:lang/wishlist", destination: "/:lang/lists", permanent: true }`, com comentário (FR-002)
- [X] T025 [US1] Criar o Server Component `src/features/lists/components/list-section.tsx`, com props `{ kind, scope, items, categories }`:
  - `Card` com `id={kind}`, `aria-labelledby` no `h2` (`lists.sections.{kind}.title`) e a descrição em `text-sm text-muted-foreground`;
  - em seguida, o `ListItemForm mode="create"`;
  - depois, `ListItemList` ou `lists.sections.{kind}.empty.{scope}`.

  Reescrever `lists-panel.tsx` para renderizar as três `ListSection` na ordem `["pending", "wish", "goal"]` a partir de `ListItemsByKind` (FR-003).
- [X] T026 [US1] Mover `src/app/[lang]/wishlist/page.tsx` para `src/app/[lang]/lists/page.tsx` com `git mv` e usar:
  - `getListItems` (individual e casal);
  - `ListsShell` e `ListsPanel`;
  - o título `lists.title` e o metadata `lists.pageTitle` (FR-005);
  - `AppHeader current="lists"`.

  Sem casal, a aba Casal continua com `NoPartnerCard`.
- [X] T027 [US1] Em `src/features/planning/components/app-header.tsx`, mudar `AppHeaderSection` para `"planning" | "lists"` e o item de navegação para `{ section: "lists", path: LISTS_PATH, labelKey: "nav.lists" }`. Atualizar quem passa `current` (ex.: `src/features/settings/components/settings-shell.tsx`, se citar `"wishlist"`)

**Checkpoint**: testes da US1 verdes; `/lists` funciona com as três listas. Commit `feat(lists): página Listas com pendências, desejos e metas [T011-T027]`

---

## Phase 4: User Story 3 - Adicionar uma pendência aos gastos essenciais (Priority: P1)

**Goal**: "Adicionar da lista de pendências" nos gastos essenciais das quatro telas. Escolher cria um
gasto essencial com nome, valor e categoria, com selo e bloqueio no mês.

**Independent Test**: com pendências cadastradas, escolher uma em `/planning` e na etapa
`/personal-planning/expenses`. Conferir o gasto essencial, o selo e que a pendência continua na
lista.

### Tests for User Story 3

- [X] T028 [P] [US3] Em `tests/unit/components/list-picker.test.tsx` (deve falhar):
  - `kind="pending"` mostra "Adicionar da lista de pendências";
  - o link de vazio aponta para `/{lang}/lists?view={scope}#pending`;
  - itens em `draftIds` ou com `plannedThisMonth` ficam desabilitados com o selo;
  - `onPick` recebe o item.
- [X] T029 [P] [US3] Atualizar `tests/unit/components/expense-section.test.tsx`: o seletor de pendências aparece no grupo de essenciais e o de desejos no de livres, cada um com os itens do seu tipo
- [X] T030 [P] [US3] Atualizar `tests/unit/components/expenses-step.test.tsx`:
  - o grupo de essenciais tem o seletor de pendências;
  - escolher faz `append` com `{ name, amountCents, categoryId, categoryName, listItemId }`;
  - o item fica desabilitado no seletor enquanto está no rascunho;
  - salvar envia `listItemId` nos essenciais.
- [X] T031 [P] [US3] Em `tests/unit/schemas/couple-planning.test.ts` e `tests/unit/schemas/personal-planning.schemas.test.ts`, cobrir `refineListItemIds`:
  - `listItemId` agora é aceito nos essenciais;
  - repetir o mesmo id dentro de um grupo é recusado;
  - o mesmo id em grupos diferentes passa no schema (a action recusa pelo tipo).
- [X] T032 [P] [US3] Atualizar `tests/integration/lists.actions.test.ts` para `addListItemToPlanning`:
  - pendência → gasto `part = essentials` com a categoria dela, no individual e no casal;
  - desejo → `free`;
  - meta → `LIST_ITEM_NOT_FOUND`;
  - repetir no mês → `LIST_ITEM_ALREADY_PLANNED`;
  - mês virado → `MONTH_CHANGED`;
  - sem sessão → `UNAUTHENTICATED`.
- [X] T033 [P] [US3] Atualizar `tests/integration/personal-planning.actions.test.ts` e `tests/integration/couple-planning.actions.test.ts`:
  - pendência nos essenciais é gravada com `list_item_id`;
  - desejo nos essenciais ou pendência nos livres → `LIST_ITEM_NOT_FOUND`;
  - item de outro dono → `LIST_ITEM_NOT_FOUND`.

### Implementation for User Story 3

- [X] T034 [US3] Em `src/features/lists/actions.ts`, `addListItemToPlanning`:
  - busca por `{ id, dono, kind: { in: ["pending", "wish"] } }`;
  - `part`/`group = kind === "pending" ? "essentials" : "free"`;
  - grava `listItemId`/`coupleListItemId` e mantém o P2002 → `LIST_ITEM_ALREADY_PLANNED`;
  - revalida `LISTS_ROUTE`.
- [X] T035 [US3] Em `src/features/lists/components/list-picker.tsx`:
  - prop `kind: ListKind`;
  - gatilho `lists.picker.trigger.{kind}`;
  - vazio `lists.picker.empty.{kind}` com o link `${localizedPath(LISTS_PATH)}?${VIEW_PARAM}=${scope}#${kind}`;
  - `draftWishIds` vira `draftIds`;
  - o ícone fica para a US6.

  Em `planning-list-picker.tsx`:
  - prop `kind: "pending" | "wish"`;
  - toast `lists.toast.addedToPlanning.{kind}`;
  - códigos `LIST_ITEM_*`.
- [X] T036 [US3] Em `src/features/couple-planning/schemas.ts`, `refineListItemIds`: tirar a recusa de `listItemId` nos essenciais e conferir repetição dentro de cada grupo. Em `src/features/personal-planning/schemas.ts`, o mesmo uso
- [X] T037 [US3] Em `src/features/couple-planning/actions.ts` (`saveCouplePlannedExpenses`) e `src/features/personal-planning/actions.ts` (`savePersonalPlannedExpenses`):
  - conferir posse e tipo por grupo, com `count({ id in ids, dono, kind })`: `pending` nos essenciais e `wish` nos livres. Se faltar algum → `LIST_ITEM_NOT_FOUND`;
  - gravar `listItemId`/`coupleListItemId` nos dois grupos;
  - revalidar `LISTS_ROUTE`.
- [X] T038 [US3] Ligar o seletor de pendências nas quatro telas:
  - `src/app/[lang]/planning/page.tsx` e `src/features/expenses/components/expense-section.tsx`:
    - `getListItems(userId, "individual", month)`;
    - `ExpenseSection` recebe `listPickers: Partial<Record<PresentPart, ReactNode>>`;
    - `PlanningListPicker kind="pending"` nos essenciais e `kind="wish"` nos livres.
  - `src/app/[lang]/planning/couple/page.tsx` e `couple-plan-page/couple-plan-tabs.tsx`: o mesmo nos grupos do casal.
  - `src/features/couple-planning/components/planned-group.tsx`:
    - prop `listPicker?: { kind; scope; items }`;
    - `onPick` faz `append` com `listItemId` (pendência e desejo);
    - `draftIds` a partir de `items`.
  - `expenses-step.tsx`:
    - prop `listItems?: { scope; items: ListItemsByKind }`;
    - seletor `pending` nos essenciais e `wish` nos livres;
    - enviar `listItemId` nos dois grupos.
  - `src/app/[lang]/personal-planning/expenses/page.tsx` e `src/app/[lang]/couple-planning/expenses/page.tsx`: passar `getListItems(...)`.

**Checkpoint**: testes da US3 verdes. Commit `feat(planning): adicionar da lista de pendências nos gastos essenciais [T028-T038]`

---

## Phase 5: User Story 4 - Preencher uma meta a partir da Lista de Metas (Priority: P1)

**Goal**: "Adicionar da lista de metas" nas metas das quatro telas. Escolher preenche nome e
categoria, deixa o valor vazio e com foco e mostra o chip do vínculo. Ao salvar, a meta grava a
origem e o "Total". O "Total: …" aparece abaixo do nome. "Copiar dados anteriores" mantém origem e
total.

**Independent Test**: com "Apartamento" (R$ 300.000) na Lista de Metas:

- escolher a meta em `/planning` e conferir o formulário sem valor;
- salvar sem valor e ver o erro;
- digitar 1.500, salvar e ver "Total: R$ 300.000,00";
- editar e depois excluir o item da lista, e conferir que o "Total" não muda;
- repetir em `/planning/couple` e nas etapas, incluindo "Copiar dados anteriores".

### Tests for User Story 4

- [X] T039 [P] [US4] Em `tests/unit/components/planned-item-form.test.tsx` (criar se não existir; deve falhar):
  - um `prefill` novo preenche nome e categoria, deixa o valor vazio e põe o foco no valor;
  - o chip "Da Lista de Metas: Apartamento" aparece;
  - o × remove o chip e mantém os campos;
  - enviar entrega `{ …, listItemId, listItemTotalCents }`;
  - depois de enviar, o chip some;
  - um segundo `prefill` com o mesmo item e `token` novo preenche de novo;
  - enviar sem valor mostra o erro de valor obrigatório.
- [X] T040 [P] [US4] Em `tests/unit/components/goal-form.test.tsx`: os mesmos casos de prefill e chip para `GoalForm mode="create"`. Enviar chama `createGoal` com `listItemId`; sem vínculo, sem `listItemId`
- [X] T041 [P] [US4] Criar `tests/unit/components/goal-composer.test.tsx` (deve falhar): o título "Metas" e o seletor "Adicionar da lista de metas" ficam na mesma linha; escolher um item preenche o `GoalForm`; a meta já planejada fica desabilitada
- [X] T042 [P] [US4] Em `tests/unit/components/planned-item-list.test.tsx` e num caso novo de `GoalList` (`tests/unit/components/goal-list.test.tsx`, criar): com `listItemTotalCents`, aparece "Total: R$ 300.000,00" abaixo do nome, em `text-muted-foreground`; sem ele, não aparece
- [X] T043 [P] [US4] Em `tests/unit/components/plan-items-group.test.tsx`: com `listPicker` de `kind="goal"`, escolher preenche o formulário e não chama `onCreate`; adicionar depois chama `onCreate` com `listItemId`
- [X] T044 [P] [US4] Em `tests/unit/components/expenses-step.test.tsx` e `tests/unit/components/copy-previous.test.tsx`:
  - escolher uma meta no grupo de metas preenche o formulário;
  - adicionar faz `append` com `listItemId` e `listItemTotalCents`;
  - "Copiar dados anteriores" das metas mantém `listItemId` e `listItemTotalCents`;
  - salvar os envia.
- [X] T045 [P] [US4] Em `tests/unit/schemas/couple-planning.test.ts` e `tests/unit/schemas/personal-planning.schemas.test.ts`:
  - meta aceita `listItemId` e `listItemTotalCents` (inteiro de 1 a `MAX_AMOUNT_CENTS`);
  - meta com total e sem `listItemId` é aceita;
  - total 0 ou acima do máximo é recusado;
  - `couplePlannedItemCreateSchema` aceita `listItemId` só com `group = "goals"`.
- [X] T046 [P] [US4] Em `tests/integration/goals.actions.test.ts`:
  - `createGoal` com `listItemId` de meta própria grava `list_item_id` e `list_item_total` = valor do item, com `amount` = parcela digitada;
  - com `listItemId` de pendência ou de outra pessoa → `LIST_ITEM_NOT_FOUND`;
  - repetir no mês → `LIST_ITEM_ALREADY_PLANNED`;
  - sem sessão → `UNAUTHENTICATED`;
  - `updateGoal` não muda origem nem total.
- [X] T047 [P] [US4] Em `tests/integration/couple-plan-page.actions.test.ts`: `createCouplePlannedItem` com `group = "goals"` e `listItemId` do casal grava `couple_list_item_id` e o total; com item de outro tipo ou de outro casal → `LIST_ITEM_NOT_FOUND`; repetir → `LIST_ITEM_ALREADY_PLANNED`
- [X] T048 [P] [US4] Em `tests/integration/personal-planning.actions.test.ts` e `tests/integration/couple-planning.actions.test.ts`:
  - meta do rascunho com `listItemId` e `listItemTotalCents` é gravada com os dois;
  - meta com `listItemId` de desejo → `LIST_ITEM_NOT_FOUND`;
  - meta com total e sem origem mantém o total.

  Em `tests/integration/personal-planning.queries.test.ts`, `tests/integration/couple-planning.queries.test.ts` e `tests/integration/planning.queries.test.ts`, as leituras trazem `listItemId` e `listItemTotalCents` nas metas.

### Implementation for User Story 4

- [X] T049 [US4] Schemas:
  - `src/features/goals/schemas.ts`: `listItemId: z.uuid("validation.idInvalid").nullable().optional()`.
  - `src/features/couple-planning/schemas.ts`:
    - `coupleGoalItemSchema` ganha `listItemId` e `listItemTotalCents: amountCentsSchema.nullable().optional()`;
    - `couplePlannedItemCreateSchema` ganha `listItemId` com refinamento "só em goals";
    - `refineListItemIds` cobre também as metas.
  - `src/features/personal-planning/schemas.ts`: o mesmo das metas.
- [X] T050 [US4] Leituras com origem e total:
  - `src/features/planning/queries.ts`: `GoalItem` ganha `listItemId` e `listItemTotalCents`, a partir de `listItemTotal` com `decimalToCents`.
  - `src/features/couple-planning/queries.ts`: `CoupleGoalItem` e `CouplePlanPageItem` ganham os dois campos, nas leituras da etapa e da página do casal.
  - `src/features/personal-planning/queries.ts`: as metas da leitura da etapa ganham os dois campos.
- [X] T051 [US4] Actions de meta:
  - `src/features/goals/actions.ts` (`createGoal`):
    - com `listItemId`, buscar `prisma.listItem.findFirst({ where: { id, userId, kind: "goal" }, select: { amount: true } })`; sem resultado → `fail({ code: "LIST_ITEM_NOT_FOUND" })`;
    - gravar `listItemId` e `listItemTotal: item.amount`;
    - P2002 → `LIST_ITEM_ALREADY_PLANNED`;
    - revalidar `LISTS_ROUTE`.
  - `deleteGoal`: revalidar `LISTS_ROUTE`.
  - `src/features/couple-planning/actions.ts`: o mesmo em `createCouplePlannedItem` para `group = "goals"`, com `prisma.coupleListItem` por `{ id, coupleId, kind: "goal" }`; e revalidar `LISTS_ROUTE` em `deleteCouplePlannedItem`.
- [X] T052 [US4] Etapas:
  - em `saveCouplePlannedExpenses` e `savePersonalPlannedExpenses`, conferir posse e tipo `goal` dos `listItemId` das metas;
  - gravar `listItemId`/`coupleListItemId` e `listItemTotal: listItemTotalCents ? centsToDecimalString(listItemTotalCents) : null` nas metas (research R5).
- [X] T053 [US4] Em `src/features/couple-planning/components/planned-item-form.tsx`:
  - prop `prefill?: { token: number; name: string; categoryId: string | null; listItem: { id: string; name: string; totalCents: number } }`;
  - um `useEffect` por `prefill?.token` faz `reset({ name, amount: "", categoryId: categoryId ?? NO_CATEGORY_VALUE })`, `setFocus("amount")` e guarda o vínculo num `useState` (o vínculo não é campo do formulário);
  - o chip fica abaixo dos campos: `lists.goalLink.label`, ícone `List` e botão × (`lists.goalLink.remove`, `size-11`), em `aria-live="polite"`;
  - `NewPlannedItem` ganha `listItemId?` e `listItemTotalCents?`;
  - depois de enviar, limpar o vínculo.

  Em `planned-item-list.tsx`:
  - `PlannedListItem` ganha `listItemTotalCents?: number | null`;
  - abaixo do nome, `<span className="text-sm text-muted-foreground">{t("lists.goalTotal", { amount: formatMoney(...) })}</span>`.
- [X] T054 [US4] Em `src/features/goals/components/goal-form.tsx`, o mesmo `prefill`, chip e limpeza do T053 para `mode="create"`, com `createGoal({ ...values, listItemId, locale })`. Em `goal-list.tsx`, a linha "Total: …" abaixo do nome quando `goal.listItemTotalCents` existe (FR-019)
- [X] T055 [US4] Criar o Client Component `src/features/goals/components/goal-composer.tsx`, com comentário `"use client"`: "liga o seletor da Lista de Metas ao formulário de nova meta".
  - Props: `{ title: ReactNode; categories; scope: "individual"; items: ListItem[] }`.
  - Guarda `prefill` com `token` crescente.
  - Renderiza a linha do título com `ListPicker kind="goal"` à direita e, abaixo, o card com `GoalForm mode="create" prefill={prefill}`.

  Em `goal-section.tsx`, trocar o título e o card do formulário pelo `GoalComposer`, recebendo `goalListItems` por prop. Em `src/app/[lang]/planning/page.tsx`, passar `listItems.goal`.
- [X] T056 [US4] Em `src/features/couple-planning/components/plan-items-group.tsx`:
  - prop `listPicker?: { kind: ListKind; scope; items } | ReactNode`. Para `goal`, o grupo renderiza o `ListPicker` e guarda o `prefill`, que passa ao `PlannedItemForm`; para os outros tipos, recebe o nó pronto (`PlanningListPicker`);
  - `onCreate` recebe `listItemId`;
  - os itens repassam `listItemTotalCents` à lista.

  Em `couple-plan-page/couple-plan-group.tsx`, enviar `listItemId` em `createCouplePlannedItem`. Em `couple-plan-tabs.tsx`, o grupo de metas recebe `listPicker` com `kind="goal"`.
- [X] T057 [US4] Em `src/features/couple-planning/components/planned-group.tsx`:
  - no grupo de metas, o `ListPicker kind="goal"` guarda o `prefill` e o passa ao `PlannedItemForm`;
  - `onAdd` faz `append` com `listItemId` e `listItemTotalCents`;
  - `draftIds` inclui as metas;
  - a lista mostra o "Total".

  Em `expenses-step.tsx`:
  - `ExpensesStepItem` ganha `listItemTotalCents`;
  - as metas iniciais mantêm `listItemId` e o total (tirar `wishId: null`);
  - "Copiar dados anteriores" das metas mantém os dois (FR-018a);
  - o `onSubmit` envia os dois nas metas;
  - seletor `goal` no grupo de metas.

**Checkpoint**: testes da US4 verdes. Commit `feat(goals): metas a partir da Lista de Metas com o total [T039-T057]`

---

## Phase 6: User Story 2 - Formulário e textos de cada lista (Priority: P2)

**Goal**: Nome, Valor e Categoria lado a lado; Link e botão na linha de baixo; placeholders por lista.

**Independent Test**: abrir `/lists` em tela larga e em 360 px e conferir layout e placeholders.

- [X] T058 [P] [US2] Em `tests/unit/components/list-item-form.test.tsx`:
  - os placeholders por tipo: "Ex.: Conserto do carro"/"Ex.: mecanica.com", "Ex.: Camisa nova"/"Ex.: loja.com/camisa", "Ex.: Apartamento";
  - Nome, Valor e Categoria estão no mesmo contêiner de grade;
  - Link e botão estão no contêiner seguinte;
  - nas metas, o contêiner seguinte tem só o botão.
- [X] T059 [US2] Em `src/features/lists/components/list-item-form.tsx`, aplicar o layout de [contracts/ui.md](contracts/ui.md) (FR-011):
  - grade `grid gap-3 tablet:grid-cols-[1fr_9rem_12rem]` com Nome, Valor e Categoria;
  - abaixo, `flex flex-col gap-3 tablet:flex-row tablet:items-end` com Link (`flex-1`) e o botão (e Cancelar na edição);
  - nas metas, só os botões;
  - abaixo de `tablet`, tudo empilha;
  - placeholders `lists.form.{kind}.namePlaceholder` e `urlPlaceholder` (FR-012);
  - mensagem de erro do formulário abaixo dos botões.

**Checkpoint**: commit `feat(lists): layout e placeholders dos formulários das listas [T058-T059]`

---

## Phase 7: User Story 5 - Listas do casal (Priority: P2)

**Goal**: as três listas do casal aparecem para as duas pessoas e alimentam os seletores das telas
do casal.

**Independent Test**: com um casal formado, uma pessoa cadastra uma pendência e uma meta na aba
Casal e a outra as vê e usa no planejamento do casal.

- [X] T060 [P] [US5] Em `tests/integration/lists.actions.test.ts` e `tests/integration/lists.rls.test.ts`:
  - pendência e meta do casal criadas por uma pessoa são lidas, editadas e excluídas pela outra;
  - pessoa de outro casal não vê nem altera (RLS com `my_couple_id()` na tabela renomeada);
  - casal desfeito e refeito volta a ver as três listas.
- [X] T061 [P] [US5] Em `tests/unit/components/couple-plan-page.test.tsx` e `tests/unit/components/couple-planning-pages.test.tsx`: os três seletores do casal recebem só os itens do casal do seu tipo (`scope="couple"`)
- [X] T062 [US5] Revisar `src/app/[lang]/lists/page.tsx`, `src/app/[lang]/planning/couple/page.tsx` e `src/app/[lang]/couple-planning/expenses/page.tsx`: todo `getListItems` do casal usa `scope="couple"` e repassa `ListItemsByKind` inteiro. Sem casal, a aba Casal mostra só o `NoPartnerCard`, sem nenhuma das três seções (US5, cenário 2). Corrigir o que faltar

**Checkpoint**: commit `test(lists): listas do casal [T060-T062]`

---

## Phase 8: User Story 6 - Ícone de lista padrão (Priority: P3)

**Goal**: os três seletores usam o mesmo ícone de lista; `Gift` sai do projeto.

**Independent Test**: os três seletores de uma tela de planejamento mostram o ícone de lista.

- [X] T063 [P] [US6] Em `tests/unit/components/list-picker.test.tsx`: para os três `kind`, o gatilho tem o mesmo ícone (`lucide-list`) e nenhum `lucide-gift`
- [X] T064 [US6] Em `src/features/lists/components/list-picker.tsx`, trocar `Gift` por `List` (lucide-react), com `aria-hidden`. Usar o mesmo `List` no chip do vínculo (T053/T054). Conferir que `grep -rn "Gift" src` não acha mais nada (FR-015)

**Checkpoint**: commit `feat(lists): ícone de lista nos seletores [T063-T064]`

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T065 Escrever o teste rastreável `tests/unit/specs/023-lists.spec.test.tsx`, no padrão de `tests/unit/specs/022-general-adjustments.spec.test.tsx`, com um caso por grupo de requisito:
  - FR-002: o redirect no `next.config.ts`;
  - FR-003: a ordem das seções;
  - FR-007/FR-008/FR-008a: o schema de meta, sem URL e com categoria opcional;
  - FR-012: os placeholders;
  - FR-015: o ícone;
  - FR-017: escolher meta não grava;
  - FR-019: "Total: …";
  - FR-018a: a cópia mantém o total.
- [X] T066 Conferir que nada sobrou do nome antigo com `grep -rni "wish" src tests --include=*.ts --include=*.tsx`. Só podem aparecer:
  - o valor `"wish"` de `ListKind` e as chaves `lists.*.wish`;
  - os textos de desejo;
  - os testes e o código das specs 021 e 022 que citam a feature pelo nome.

  Renomear o que sobrou
- [X] T067 Rodar `npm run test:unit`, `npx tsc --noEmit`, `npm run lint` e `npm run build`. Corrigir só o que esta feature quebrou, comparando com a linha de base da T001. Anotar os números como nota no topo da Phase 9
- [ ] T068 Rodar o roteiro manual do [quickstart.md](quickstart.md) com `npm run dev`, nos dois temas, a 360 px e em tela larga, **só se a migração já estiver aplicada**. Sem ela, as leituras falham, porque as tabelas ainda se chamam `wishes`. Nesse caso, deixar a tarefa pendente com uma nota
- [X] T069 Marcar as tarefas concluídas neste arquivo e fazer o commit `test(tests): teste rastreável da spec 023 e fechamento das tarefas [T065-T069]`. No relatório final ao usuário, pedir autorização para aplicar `prisma/migrations/20261207000000_lists` (`npm run db:deploy`) e rodar os testes de integração no ambiente de teste

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências.
- **Foundational (Phase 2)**:
  - T002 → T003 → T004 (banco).
  - T005 → T006 (renome do código). T007, T008 e T009 em paralelo com T006. T010 por último.
  - Bloqueia todas as histórias.
- **US1 (Phase 3)**: depende da Phase 2. É o MVP: as três listas existem e são gerenciáveis.
- **US3 (Phase 4)**: depende da Phase 2 e de T020–T022 da US1, porque precisa de `kind` nas
  queries e nas actions. Pode seguir em paralelo com o resto da US1 (T023–T027).
- **US4 (Phase 5)**: depende da Phase 2, de T020–T022 e de T035 (`ListPicker` com `kind`). As
  tarefas T056 e T057 mexem em `plan-items-group.tsx`, `planned-group.tsx` e `expenses-step.tsx`
  depois da T038 (US3): faça-as em sequência.
- **US2 (Phase 6)**: depende da T023 (US1).
- **US5 (Phase 7)**: depende da US1, da US3 e da US4 (só verificação e testes do escopo casal).
- **US6 (Phase 8)**: depende da T035. A parte do chip depende da T053/T054.
- **Polish (Phase 9)**: depende de todas.

### Within Each User Story

- Testes primeiro, vendo-os falhar. Depois schemas → queries e actions → componentes → páginas.
- Commit ao fim de cada história.

### Parallel Opportunities

- Phase 2: T007, T008 e T009 em paralelo, depois da T005.
- US1: T011 a T019 em paralelo.
- US3: T028 a T033 em paralelo.
- US4: T039 a T048 em paralelo; T053 e T054 em paralelo (arquivos diferentes).
- US2 e US6 em paralelo entre si.

---

## Parallel Example: User Story 1

```text
T011 tests/unit/schemas/lists.schemas.test.ts
T012 tests/unit/components/list-item-form.test.tsx
T013 tests/unit/components/list-item-list.test.tsx
T014 tests/unit/components/lists-panel.test.tsx
T015 tests/unit/components/app-header.test.tsx
T016 tests/unit/config/next-config.test.ts
T017 tests/integration/lists.actions.test.ts
T018 tests/integration/lists.queries.test.ts
T019 tests/integration/lists.migration.test.ts
```

## Parallel Example: User Story 4

```text
T039 tests/unit/components/planned-item-form.test.tsx
T040 tests/unit/components/goal-form.test.tsx
T041 tests/unit/components/goal-composer.test.tsx
T042 tests/unit/components/planned-item-list.test.tsx + goal-list.test.tsx
T045 tests/unit/schemas/{couple-planning,personal-planning.schemas}.test.ts
T046 tests/integration/goals.actions.test.ts
T047 tests/integration/couple-plan-page.actions.test.ts
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 e Phase 2: banco e código renomeados, com o comportamento de hoje.
2. US1: página `/lists` com as três listas. Validar com os passos 1 a 3 do quickstart.
3. Parar e validar.

### Incremental Delivery

1. US1 → US3 (pendências nos gastos essenciais) → US4 (metas pela lista, com o "Total").
2. US2 (layout e placeholders) e US6 (ícone), independentes.
3. US5 (verificação do casal).
4. Polish: teste rastreável, limpeza do nome antigo, suíte completa e roteiro manual.

### Notes

- A migração é a única ação irreversível. Ela renomeia tabelas e colunas usadas pelo código atual,
  então o deploy do código e a aplicação da migração precisam acontecer juntos. Ela fica escrita e
  versionada, e só é aplicada com autorização.
- Sem os testes exigidos pelo Princípio II, a feature não é considerada concluída.
