---

description: "Tarefas da feature 022 — Ajustes gerais"
---

# Tasks: Ajustes gerais

**Input**: Design documents from `specs/022-general-adjustments/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: obrigatórios pela constituição (Princípio II): unitário por funcionalidade, teste
rastreável da spec e integração para as actions alteradas. Escreva os testes primeiro e veja-os
falhar.

**Organization**: as tarefas estão agrupadas por história de usuário (US1–US7 da spec).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US7)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar
  `022-general-adjustments`.
- **Next.js 16**: antes de mexer no layout raiz, em Server/Client Components ou em Server Actions,
  ler os guias correspondentes em `node_modules/next/dist/docs/` (AGENTS.md). Para o tema, o guia é
  `01-app/02-guides/preventing-flash-before-hydration.md` (seções "Themes" e "Syncing with React
  state").
- **`"use server"`**: arquivos com `"use server"` só exportam Server Actions.
- **Idioma**: identificadores em inglês e comentários em português. Todo texto vem dos dicionários
  `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com a mesma chave nos dois. Todo `"use client"`
  novo leva um comentário justificando (Princípio III).
- **Visual**: só tokens do tema, nada de `#hex` em componentes, `bg-[...]`, `text-[...]` ou paleta
  bruta. Alvos de no mínimo 44 px (`min-h-11`/`size-11`), layout a partir de 360 px, temas claro e
  escuro, contraste AA. A informação nunca é passada só por cor.
- **Banco**: a migração é escrita à mão e **não é aplicada** sem autorização explícita do usuário.
  O `.env.local` aponta para o banco remoto. Os testes de integração não rodam nesta máquina:
  confira-os com `npx tsc --noEmit`.
- **Commits**: formato `tipo(escopo): descrição [T###]`, com os escopos `theme`, `header`,
  `control`, `planning`, `couple-planning`, `wishlist`, `categories`, `db`, `i18n`, `tests` e
  `docs`. Antes de cada commit, os testes unitários afetados, `npx tsc --noEmit` e `npm run lint`
  precisam passar.

---

> **Linha de base (T001, 2026-12-05)**: `npm run test:unit` → 164 arquivos, 1402 testes, todos
> verdes. Nenhuma falha preexistente.
>
> **Nota T002**: `validation.dateInvalid` já existia ("Data inválida." / "Invalid date.") e foi
> reaproveitada.

## Phase 1: Setup

**Purpose**: linha de base

- [X] T001 Conferir `git branch --show-current` = `022-general-adjustments`. Rodar `npm run test:unit` e anotar no topo deste arquivo, como nota, as falhas preexistentes. Ler em `node_modules/next/dist/docs/` o guia `01-app/02-guides/preventing-flash-before-hydration.md` inteiro

---

## Phase 2: Foundational (bloqueia todas as histórias)

**Purpose**: textos e categoria "Vestuário", usados por várias histórias

- [X] T002 [P] Acrescentar em `src/i18n/dictionaries/pt-BR.ts` e `src/i18n/dictionaries/en-US.ts`, com as mesmas chaves, os textos de [contracts/ui.md](contracts/ui.md) § "Textos novos":
  - `theme.toggleToDark`: "Ativar tema escuro" / "Switch to dark theme"
  - `theme.toggleToLight`: "Ativar tema claro" / "Switch to light theme"
  - `categories.clothing`: "Vestuário" / "Clothing"
  - `control.datePicker`: "Escolher data" / "Choose date"
  - `validation.dateInvalid`: "Informe uma data válida" / "Enter a valid date"
  - `wishlist.form.category`: "Categoria" / "Category"

  Se houver teste de paridade de chaves em `tests/unit/i18n/`, ele deve continuar passando.
- [X] T003 [P] Adicionar a categoria "Vestuário" no visual (research R9):
  - `src/lib/category-style.ts`: `"clothing"` em `CategoryKey` e `Vestuário: { key: "clothing", Icon: Shirt }` em `STYLES_BY_NAME`.
  - `src/app/globals.css`:
    - `--category-clothing: #4338ca` e `--category-clothing-soft: #e0e7ff` no `:root` claro;
    - valores escuros no bloco escuro, no mesmo padrão dos outros tokens escuros de categoria (tom claro do anil sobre fundo escuro, ex.: `#a5b4fc` / `#1e1b4b`);
    - `--color-category-clothing` e `--color-category-clothing-soft` no `@theme inline`.
  - Se `src/components/category-icon.tsx` mapeia `key` para classes, incluir `clothing`.
  - `prisma/seed.ts`: acrescentar "Vestuário" a `CATEGORY_NAMES`, antes de "Outros".
- [X] T004 [P] Atualizar `tests/unit/design/contrast.test.ts` para incluir o par `category-clothing` / `category-clothing-soft`, se a lista de pares for explícita, nos dois temas. Em `tests/unit/components/category-icon.test.tsx`, cobrir que "Vestuário" usa a chave `clothing` e o nome traduzido

**Checkpoint**: `npm run test:unit` verde (exceto as falhas preexistentes da T001)

---

## Phase 3: User Story 1 - Planejamento individual no mesmo formato do casal (Priority: P1) 🎯 MVP

**Goal**:

- `/planning` mostra gastos essenciais e depois livres, sem seletor de parte.
- Os formulários e itens são idênticos aos de `/planning/couple`.
- Os itens das listagens de planejamento mostram só o nome, com ícone e tooltip.

**Independent Test**: abrir `/planning`, aba Momento Presente, com gastos nas duas partes.

- Aparecem as duas seções na ordem, sem seletor.
- Adicionar, editar (nome e valor) e apagar funcionam.
- Os itens não mostram categoria nem tipo embaixo do nome.
- O formulário é igual ao de `/planning/couple`.

### Tests for User Story 1

- [X] T005 [P] [US1] Escrever `tests/unit/components/plan-items-group.test.tsx` (deve falhar):
  - renderiza o título com ponto e o `wishPicker` na mesma linha (cabeçalho com o título e o slot);
  - `PlannedItemForm` com categoria obrigatória chama `onCreate` com `{ name, amountCents, categoryId }`;
  - editar chama `onUpdate(id, { name, amountCents })`;
  - apagar abre a confirmação e chama `deleteAction(id)`;
  - um erro de gravação mostra a mensagem `role="alert"`;
  - o total soma os itens.
- [X] T006 [P] [US1] Escrever `tests/unit/components/personal-plan-group.test.tsx` (deve falhar), com `createExpense`, `updateExpense` e `deleteExpense` mockados:
  - adicionar chama `createExpense` com `{ name, amountCents, categoryId, part }`, conforme o `part` do grupo (`"essentials"` ou `"free"`);
  - editar chama `updateExpense(id, …)` mantendo `categoryId` e `part` do gasto original, com o nome e o valor novos;
  - apagar chama `deleteExpense(id)`.

  Antes, conferir em `src/features/expenses/actions.ts` e `src/features/expenses/schemas.ts` os campos exatos de `ExpenseInput` e `ExpenseUpdateInput`.
- [X] T007 [P] [US1] Atualizar `tests/unit/components/planned-item-list.test.tsx`:
  - com `showIcons`, o item mostra o botão do ícone com nome acessível igual ao nome da categoria (tooltip);
  - o item **não** mostra o texto do nome da categoria abaixo do nome.
- [X] T008 [P] [US1] Reescrever os testes da seção de gastos individuais: substituir `tests/unit/components/present-part-panel.test.tsx` por casos em `tests/unit/components/planning-lists.test.tsx` (ou num arquivo novo `tests/unit/components/expense-section.test.tsx`):
  - não existe o seletor `parts.select`;
  - "Gastos essenciais" aparece antes de "Gastos livres";
  - cada parte mostra o `PartBudget` dela;
  - a linha bloqueada "Gastos do Casal" aparece na parte certa quando `coupleShare` é maior que 0;
  - o `wishPicker` aparece só na parte livre.

  Remover `present-part-panel.test.tsx`.

### Implementation for User Story 1

- [X] T009 [US1] Criar o Client Component `src/features/couple-planning/components/plan-items-group.tsx`, extraído do corpo de `src/features/couple-planning/components/couple-plan-page/couple-plan-group.tsx` (research R3). Comentário `"use client"`: "gravação na hora com carregamento e erro".
  - Props: `{ group?; title; dotClass; nameLabel; categoryMode; categories; items: { id; name; amountCents; categoryName }[]; emptyMessage; totalLabel; wishPicker?: ReactNode; onCreate(item: NewPlannedItem): Promise<ActionResult<unknown>>; onUpdate(id, values: { name; amountCents }): Promise<ActionResult<unknown>>; deleteAction(id): Promise<ActionResult<unknown>> }`.
  - Cabeçalho: `<div className="flex items-center justify-between gap-2">`, com o `h4` (`min-w-0`, ponto + título) e o `wishPicker`.
  - Mantém o `save()` com `runAction`, `aria-busy`, a mensagem de erro e o total.
  - A T005 deve passar.
- [X] T010 [US1] Reduzir `CouplePlanGroup` (`src/features/couple-planning/components/couple-plan-page/couple-plan-group.tsx`) a um wrapper que monta `PlanItemsGroup` com `createCouplePlannedItem`, `updateCouplePlannedItem` e `deleteCouplePlannedItem` (mesmos argumentos de hoje). `tests/unit/components/couple-plan-page.test.tsx` deve continuar passando; ajustar só seletores de posição do picker, se preciso
- [X] T011 [US1] Criar o Client Component `src/features/expenses/components/personal-plan-group.tsx`. Comentário `"use client"`: "gravação na hora com carregamento e erro".
  - Props: `{ part: PresentPart; categories; expenses: ExpenseItem[]; wishPicker?: ReactNode; leading?: ReactNode }`.
  - Monta `PlanItemsGroup` com:
    - `title` de `partName`/`partTotalLabel` de `src/lib/part-labels.ts` (ou chaves equivalentes já usadas no casal, como `couplePlanning.expenses.essentials`/`free`, para o texto ficar idêntico);
    - `dotClass` de `PART_DOT_CLASSES[part]`;
    - `categoryMode="required"`.
  - Liga as actions individuais conforme a T006.
  - `leading` é renderizado antes da lista; recebe a `CoupleShareRow`.
  - A T006 deve passar.
- [X] T012 [US1] Reescrever `src/features/expenses/components/expense-section.tsx` (Server Component):
  - mantém o título, `PlannedAmount`, `PresentSplitSlider` e `OverBudgetAlert`;
  - troca o `PresentPartPanel` por um bloco por parte, para `PRESENT_PARTS` na ordem essenciais → livres;
  - cada bloco tem `PartBudget` (part, revenueCents, plannedCents) e `PersonalPlanGroup` com `expenses` filtrados pela parte;
  - o `leading` do grupo é a `CoupleShareRow` com `coupleShare.essentialsCents` ou `freeCents`, só quando maior que 0, com o mesmo texto de hoje (`planning.coupleShare.name`/`locked`);
  - o `wishPicker` vai só na parte `free`.

  Se o `PartBudget` for Client Component dependente de `useAllocation`, mantê-lo dentro do `AllocationProvider` (já é, pela página). A T008 deve passar
- [X] T013 [US1] Remover os arquivos sem uso:
  - `src/features/expenses/components/present-part-panel.tsx`;
  - `src/features/expenses/components/expense-list.tsx`, se nada mais importar;
  - o modo `edit` de `src/features/expenses/components/expense-form.tsx` ou o arquivo inteiro, se nada mais importar (conferir com `grep -rn "ExpenseForm\|ExpenseList\|PresentPartPanel" src`);
  - a chave `"planning.part"` de `useLocaleSwitchCarry`, se ficar órfã.

  Ajustar ou remover os testes correspondentes (`expense-form.test.tsx`). `npx tsc --noEmit` deve passar
- [X] T014 [US1] Em `src/features/couple-planning/components/planned-item-list.tsx`:
  - remover o `<span>` com `categoryDisplayName(...)` abaixo do nome;
  - trocar `CategoryIcon` por `CategoryIconTooltip` (`src/components/category-icon-tooltip.tsx`) quando `showIcons`;
  - remover o import de `categoryDisplayName`, se ficar sem uso.

  A T007 deve passar
- [X] T015 [US1] Commit `feat(planning): planejamento individual com gastos essenciais e livres em sequência, igual ao do casal [T005-T014]`

**Checkpoint**: US1 funcional e testável sozinha

---

## Phase 4: User Story 2 - Desejos com categoria (Priority: P1)

**Goal**: todo desejo tem categoria obrigatória, mostrada na lista, e o gasto criado do desejo herda
essa categoria.

**Independent Test**: cadastrar um desejo "Vestuário", ver o ícone na lista e adicioná-lo ao
planejamento (página do mês e etapa). O gasto deve ter a categoria "Vestuário".

### Tests for User Story 2

- [X] T016 [P] [US2] Atualizar `tests/unit/schemas/wishlist.schemas.test.ts`:
  - `createWishSchema` e `createWishUpdateSchema` recusam `categoryId` ausente ou vazio com `validation.categoryMissing`;
  - aceitam um uuid válido.
- [X] T017 [P] [US2] Atualizar `tests/integration/wishlist.actions.test.ts`:
  - `createWish` e `updateWish` (individual e casal) sem `categoryId` → `fieldErrors.categoryId = "validation.categoryMissing"` e nada gravado;
  - com uuid inexistente → mesmo erro;
  - com categoria válida → grava `category_id`;
  - `updateWish` troca a categoria;
  - `addWishToPlanning` (individual e casal) cria o gasto livre com o `categoryId` do desejo, não "Outros";
  - remover os casos que dependiam de "Outros".
- [X] T018 [P] [US2] Atualizar `tests/integration/wishlist.migration.test.ts`:
  - `wishes.category_id` e `couple_wishes.category_id` existem e são `NOT NULL`;
  - a FK recusa um uuid inexistente;
  - apagar uma categoria em uso é recusado (`RESTRICT`);
  - a categoria "Vestuário" existe.
- [X] T019 [P] [US2] Atualizar `tests/integration/wishlist.queries.test.ts`: `getWishes` devolve `categoryId` e `categoryName` em cada `WishItem`, nos escopos individual e casal
- [X] T020 [P] [US2] Atualizar `tests/unit/components/wish-form.test.tsx`:
  - o campo de categoria (`wishlist.form.category`) existe;
  - salvar sem categoria mostra o erro e não chama a action;
  - salvar com categoria envia `categoryId`;
  - no modo edição, a categoria atual vem selecionada.
- [X] T021 [P] [US2] Atualizar `tests/unit/components/wish-list.test.tsx`: cada item mostra o botão do ícone da categoria com nome acessível igual ao nome traduzido da categoria
- [X] T022 [P] [US2] Atualizar `tests/unit/components/expenses-step.test.tsx` (ou o teste do `PlannedGroup`): escolher um desejo no `WishPicker` da etapa acrescenta ao rascunho um item com `categoryId` e `categoryName` do desejo, não de "Outros"

### Implementation for User Story 2

- [X] T023 [US2] Atualizar `prisma/schema.prisma` conforme [data-model.md](data-model.md), com comentários em português:
  - `Wish` e `CoupleWish` ganham `categoryId String @map("category_id") @db.Uuid` e `category Category @relation(fields: [categoryId], references: [id], onDelete: Restrict)`;
  - `Category` ganha `wishes Wish[]` e `coupleWishes CoupleWish[]`.

  Rodar `npx prisma generate`, que **não** toca o banco
- [X] T024 [US2] Escrever à mão `prisma/migrations/20261206000000_wish_categories/migration.sql` (timestamp maior que `20261205000000_wishlist`), no padrão de `prisma/migrations/20261205000000_wishlist/migration.sql`, conforme [data-model.md](data-model.md) § Migração, em ordem:
  1. `INSERT INTO "categories" ("name") VALUES ('Vestuário'), ('Outros') ON CONFLICT ("name") DO NOTHING;` Conferir no schema se `categories` tem outras colunas obrigatórias sem default.
  2. `ALTER TABLE "wishes" ADD COLUMN "category_id" UUID;` e o mesmo em `"couple_wishes"`.
  3. `UPDATE … SET "category_id" = (SELECT "id" FROM "categories" WHERE "name" = 'Outros');` nas duas tabelas.
  4. `ALTER COLUMN "category_id" SET NOT NULL` nas duas.
  5. `ADD CONSTRAINT "wishes_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE` e o equivalente `"couple_wishes_category_id_fkey"`.

  Comentários em português. **Não aplicar**: listar o arquivo no relatório final para o usuário autorizar `npm run db:deploy`
- [X] T025 [US2] Em `src/features/wishlist/schemas.ts`:
  - acrescentar `categoryId: z.string({ error: "validation.categoryMissing" }).min(1, "validation.categoryMissing").uuid(...)` a `createWishSchema`, seguindo o padrão usado em `src/features/expenses/schemas.ts` para `categoryId`;
  - `createWishUpdateSchema` herda.

  A T016 deve passar
- [X] T026 [US2] Em `src/features/wishlist/queries.ts`:
  - incluir `categoryId` e `category: { select: { name: true } }` em `WISH_SELECT`, nas leituras individual e casal;
  - mapear para `WishItem.categoryId` e `WishItem.categoryName`, conforme [contracts/server-actions.md](contracts/server-actions.md).

  A T019 deve passar no tipo
- [X] T027 [US2] Em `src/features/wishlist/actions.ts`:
  - `createWish` e `updateWish` validam `categoryExists(categoryId)` (`src/lib/category.ts`); se a categoria não existir, devolvem `fieldError("categoryId", MISSING_CATEGORY_MESSAGE)`, e se existir, gravam `categoryId`;
  - `addWishToPlanning` lê o `categoryId` do desejo (já filtrado pelo dono) e o usa no gasto, nos dois escopos, em vez de `getOtherCategoryId()`.

  Se `getOtherCategoryId` (em `src/lib/category.ts`) e `OTHER_CATEGORY_NAME` (em `src/lib/category-style.ts`) ficarem sem uso em `src/`, removê-los e ajustar os testes deles. A T017 deve passar no tipo
- [X] T028 [US2] Em `src/features/couple-planning/components/planned-group.tsx`, no `onPick` do `WishPicker`, usar `categoryId: wish.categoryId` e `categoryName: wish.categoryName` em vez de procurar "Outros". Conferir se as actions das etapas (`savePersonalPlannedExpenses` e `saveCouplePlannedExpenses`) aceitam qualquer categoria válida para o item com `wishId`; se exigirem "Outros", remover essa exigência. A T022 deve passar
- [X] T029 [US2] Em `src/features/wishlist/components/wish-form.tsx`:
  - acrescentar o campo de categoria obrigatório com `Controller` + `CategorySelect` (`src/features/planning/components/category-select.tsx`), rótulo `wishlist.form.category`, `FormFieldError` e `aria-describedby`;
  - nova prop `categories: CategoryOption[]`;
  - no modo edição, `defaultValues.categoryId = wish.categoryId`;
  - enviar `categoryId` à action;
  - no mesmo arquivo, remover o parágrafo `wishlist.urlHint` e o `aria-describedby` que aponta para ele (FR-027);
  - remover a chave `wishlist.urlHint` dos dois dicionários, se não houver outro uso.

  A T020 deve passar
- [X] T030 [US2] Em `src/features/wishlist/components/wish-list.tsx`, colocar `CategoryIconTooltip categoryName={wish.categoryName}` como primeiro elemento do `<li>`. Passar `categories` adiante até o `WishForm` de edição. Fazer o mesmo em `wish-panel.tsx`. A T021 deve passar
- [X] T031 [US2] Em `src/app/[lang]/wishlist/page.tsx`, buscar `getCategoryOptions()` (`src/features/planning/categories.ts`) junto das outras leituras e passar `categories` aos dois `WishPanel`
- [X] T032 [US2] Commits:
  - `feat(db): categoria nos desejos e categoria Vestuário [T023-T024]`
  - `feat(wishlist): categoria obrigatória nos desejos, herdada pelo gasto criado [T016-T022, T025-T031]`

**Checkpoint**: US2 completa nos tipos e nos testes unitários. Integração e migração ficam pendentes
da autorização do usuário

---

## Phase 5: User Story 3 - Alternar tema claro e escuro (Priority: P2)

**Goal**: controle no cabeçalho que troca o tema com transição suave e lembra a escolha no
navegador, sem piscar ao carregar.

**Independent Test**: clicar no controle, ver o cross-fade e recarregar. O tema escolhido aparece
desde o primeiro quadro. Sem escolha salva, o app segue o sistema.

### Tests for User Story 3

- [X] T033 [P] [US3] Escrever `tests/unit/lib/theme.test.ts` (deve falhar):
  - `THEME_STORAGE_KEY === "theme"`;
  - `parseTheme("dark"|"light")` devolve o valor, e qualquer outro valor devolve `null`;
  - `resolveTheme(stored, systemPrefersDark)` usa `stored` quando válido e, se não, o sistema;
  - executar `THEME_INIT_SCRIPT` num jsdom com `localStorage.theme = "dark"` deixa `data-theme="dark"` no `<html>`;
  - sem valor salvo e com `matchMedia` escuro, o resultado é `"dark"`;
  - com `localStorage` lançando erro, não quebra e segue o sistema.
- [X] T034 [P] [US3] Escrever `tests/unit/components/theme-toggle.test.tsx` (deve falhar):
  - com `data-theme="light"`, o botão tem nome `theme.toggleToDark`;
  - clicar muda `data-theme` para `"dark"`, grava `localStorage.theme = "dark"` e o nome vira `theme.toggleToLight`;
  - sem `document.startViewTransition`, a classe `theme-transition` é aplicada e removida depois de cerca de 300 ms (usar fake timers);
  - com `prefers-reduced-motion: reduce` (mock do `matchMedia`), não usa `startViewTransition` nem a classe;
  - com `localStorage.setItem` lançando erro, o tema troca mesmo assim.
- [X] T035 [P] [US3] Trocar o marcador do bloco escuro, de `"\n@media (prefers-color-scheme: dark) {"` para `'\n:root[data-theme="dark"] {'`, em:
  - `tests/unit/design/contrast.test.ts`;
  - `tests/unit/specs/004-visual-redesign.spec.test.ts`;
  - `tests/unit/specs/007-planning-adjustments.spec.test.ts`.

  Se algum desses testes afirma que o tema segue `prefers-color-scheme`, atualizar a afirmação para o `data-theme` e citar a spec 022.

### Implementation for User Story 3

- [X] T036 [US3] Criar `src/lib/theme.ts` (puro, sem `"use client"`), research R1:
  - `THEME_STORAGE_KEY = "theme"`, `type Theme = "light" | "dark"`;
  - `parseTheme(value: unknown): Theme | null`;
  - `resolveTheme(stored: Theme | null, systemPrefersDark: boolean): Theme`;
  - `THEME_TRANSITION_MS = 300`;
  - `THEME_INIT_SCRIPT`: string de IIFE minificada que, dentro de `try/catch`:
    - lê `localStorage.theme`;
    - se o valor for válido, aplica-o em `document.documentElement.dataset.theme`; se não, aplica o resultado de `matchMedia("(prefers-color-scheme: dark)").matches`;
    - registra `addEventListener("change", …)` no `matchMedia`, que reaplica o tema do sistema só se não houver valor salvo válido;
    - no `catch`, aplica o tema do sistema, se possível.

  Comentários em português. A T033 deve passar
- [X] T037 [US3] Em `src/app/[lang]/layout.tsx`:
  - acrescentar `suppressHydrationWarning` e `data-theme="light"` no `<html>`;
  - criar o `<head>` com `<script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />`, conforme a seção "Themes" do guia do Next;
  - comentário em português citando o guia e a FR-005.

  Conferir que o `<head>` explícito não conflita com o `generateMetadata`; o Next mescla os dois
- [X] T038 [US3] Em `src/app/globals.css`:
  1. `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));` e atualizar o comentário acima.
  2. Trocar `@media (prefers-color-scheme: dark) { :root { … } }` por `:root[data-theme="dark"] { … color-scheme: dark; }`, sem mudar nenhum valor.
  3. No `html` de `@layer base`, trocar `color-scheme: light dark` por `color-scheme: light`.
  4. Acrescentar:
     - `::view-transition-old(root), ::view-transition-new(root) { animation-duration: 300ms; }`;
     - `html.theme-transition, html.theme-transition *, html.theme-transition *::before, html.theme-transition *::after { transition: color 300ms, background-color 300ms, border-color 300ms, fill 300ms, stroke 300ms !important; }`;
     - `@media (prefers-reduced-motion: reduce) { ::view-transition-old(root), ::view-transition-new(root) { animation: none; } }`.

  Conferir com `grep -n "prefers-color-scheme" src` que nada mais depende da media query. A T035 deve passar
- [X] T039 [US3] Criar o Client Component `src/components/theme-toggle.tsx`. Comentário `"use client"`: "lê e grava localStorage e altera o atributo do <html>".
  - Lê o tema com `useSyncExternalStore`: `subscribe` com `MutationObserver` em `attributes: ["data-theme"]` do `<html>`, `getSnapshot` = `parseTheme(document.documentElement.dataset.theme) ?? "light"` e `getServerSnapshot` = `"light"`.
  - O clique calcula o próximo tema e:
    - grava `localStorage` em `try/catch`;
    - aplica no atributo: com reduced motion, direto; com `document.startViewTransition`, dentro dele; se não, adiciona `theme-transition` no `<html>`, aplica e remove a classe depois de `THEME_TRANSITION_MS`.
  - É um `Button variant="ghost" size="icon"` (44 px) com `aria-label` `t("theme.toggleToDark")` ou `t("theme.toggleToLight")`, e ícone `Moon` (tema claro) ou `Sun` (tema escuro) com `aria-hidden`.

  A T034 deve passar
- [X] T040 [US3] Em `src/features/planning/components/app-header.tsx`, renderizar `<ThemeToggle />` antes do `<LanguageSwitcher />`, na `div` da direita. Conferir a 360 px que o cabeçalho não rola na horizontal (FR-007). Se `CoupleHeader` ou outro cabeçalho logado tiver o `LanguageSwitcher` (`grep -rn "LanguageSwitcher" src`), acrescentar o `ThemeToggle` lá também
- [X] T041 [US3] Commit `feat(theme): alternância de tema claro e escuro com transição suave [T033-T040]`

**Checkpoint**: US3 funcional sozinha

---

## Phase 6: User Story 4 - "Adicionar da lista de desejos" discreto e alinhado (Priority: P2)

**Goal**: o gatilho do seletor de desejos vira texto pequeno com ícone, na linha do título "Gastos
livres", à direita.

**Independent Test**: em `/planning/couple`, `/planning` e nas etapas de gastos, o gatilho fica à
direita do título, sem fundo nem borda, e clareia no hover. O menu abre como antes.

**Depende de**: US1 (T009, cabeçalho com slot no `PlanItemsGroup`)

### Tests for User Story 4

- [X] T042 [P] [US4] Atualizar `tests/unit/components/wish-picker.test.tsx`:
  - o gatilho (`wishlist.picker.trigger`) não tem as classes de `Button variant="outline"` (ex.: não contém `border`);
  - tem `text-muted-foreground`, `hover:text-foreground` e `min-h-11`;
  - abrir o menu continua listando os desejos com nome e valor.

### Implementation for User Story 4

- [X] T043 [US4] Em `src/features/wishlist/components/wish-picker.tsx`, trocar o `Button variant="outline"` do `DropdownMenuTrigger asChild` por um `<button type="button">` com:
  - `className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"`;
  - `Gift` em `size-4`, o texto e `ChevronDown` em `size-3.5`, todos com `aria-hidden` nos ícones.

  No `DropdownMenuContent`, usar `align="end"`. A T042 deve passar
- [X] T044 [US4] Em `src/features/couple-planning/components/planned-group.tsx` (etapas):
  - mover o `WishPicker` do fim para o cabeçalho do grupo: `flex items-center justify-between gap-2`, com o título `min-w-0` à esquerda e o picker à direita, como no `PlanItemsGroup` (T009);
  - em `src/features/wishlist/components/planning-wish-picker.tsx`, remover o `flex flex-col gap-2` que forçava largura total, se ainda houver, mantendo a mensagem de erro abaixo do cabeçalho do grupo.

  Ajustar `tests/unit/components/expenses-step.test.tsx` só nos seletores de posição
- [X] T045 [US4] Commit `feat(couple-planning): seletor de desejos discreto na linha do título dos gastos livres [T042-T044]`

---

## Phase 7: User Story 5 - Datas no formato brasileiro nos formulários de gasto (Priority: P2)

**Goal**: na Home, em `/control` e em `/control/couple`, a data do gasto real aparece e é digitada no
formato do idioma (DD/MM/AAAA em pt-BR).

**Independent Test**: em pt-BR, o formulário mostra `05/12/2026`, e digitar `03122026` grava o dia 3.
Em en-US, mostra `12/05/2026`. `31/02/2026` dá erro.

### Tests for User Story 5

- [X] T046 [P] [US5] Escrever `tests/unit/lib/date-input.test.ts` (deve falhar):
  - `dateInputPattern("pt-BR") === "DD/MM/AAAA"` e `dateInputPattern("en-US") === "MM/DD/YYYY"`;
  - `formatDateInput("2026-12-05", "pt-BR") === "05/12/2026"` e `formatDateInput("2026-12-05", "en-US") === "12/05/2026"`;
  - `parseDateInput("03/04/2026", "pt-BR") === "2026-04-03"` e `parseDateInput("04/03/2026", "en-US") === "2026-04-03"`;
  - `parseDateInput` devolve `null` para `"31/02/2026"`, `"3/4/26"`, `""` e `"aa/bb/cccc"`;
  - `maskDateInput("03122026") === "03/12/2026"`, `maskDateInput("0312") === "03/12"` e `maskDateInput("03/1") === "03/1"`.
- [X] T047 [P] [US5] Escrever `tests/unit/components/date-field.test.tsx` (deve falhar):
  - em pt-BR, o valor inicial ISO aparece como `DD/MM/AAAA` e o placeholder é o padrão;
  - digitar números insere as barras;
  - o botão `control.datePicker` existe, tem 44 px (`size-11`) e chama `showPicker` no input nativo escondido (mock);
  - mudar o input nativo preenche o texto formatado;
  - em en-US, o valor aparece como `MM/DD/YYYY`.
- [X] T048 [P] [US5] Atualizar `tests/unit/components/actual-expense-form.test.tsx`:
  - o campo de data em pt-BR mostra a data de hoje como `DD/MM/AAAA`;
  - enviar com `03/12/2026` chama a action com `spentOn: "2026-12-03"`;
  - `31/02/2026` mostra `validation.dateInvalid` e não chama a action;
  - data fora do mês mostra a mensagem que já existe;
  - no modo edição, a data do gasto aparece formatada.

### Implementation for User Story 5

- [X] T049 [US5] Criar `src/lib/date-input.ts` (puro) com:
  - `dateInputPattern(locale)`;
  - `formatDateInput(iso, locale)`;
  - `parseDateInput(text, locale): string | null`, que exige `\d{2}/\d{2}/\d{4}` e valida o dia real do calendário em UTC;
  - `maskDateInput(raw)`: só dígitos, até 8, com barras depois do 2º e do 4º.

  A ordem dia/mês vem do idioma (`pt-BR` → DMY, `en-US` → MDY). Comentários em português. A T046 deve passar
- [X] T050 [US5] Criar o Client Component `src/components/date-field.tsx`. Comentário `"use client"`: "máscara de digitação e abertura do calendário nativo (showPicker)".
  - Props: `{ id; value: string (texto exibido); onChange(text); onBlur; min?: string (ISO); max?: string (ISO); invalid?; describedBy? }`.
  - Renderiza:
    - um `Input` de texto com `inputMode="numeric"`, `placeholder={dateInputPattern(locale)}`, `maxLength={10}` e `onChange` aplicando `maskDateInput`;
    - um `Button variant="ghost" size="icon"` com `CalendarDays` e `aria-label={t("control.datePicker")}`, que chama `nativeRef.current?.showPicker()`;
    - um `<input type="date" className="sr-only" tabIndex={-1} aria-hidden min max>`, cujo `onChange` chama `onChange(formatDateInput(e.target.value, locale))`.

  A T047 deve passar
- [X] T051 [US5] Em `src/features/control/components/actual-expense-form.tsx`:
  - trocar o `<Input type="date" {...register("spentOn")}>` por `Controller` + `DateField`;
  - o valor do formulário passa a ser o texto no formato do idioma: `defaultValues.spentOn = formatDateInput(isoAtual, locale)` na criação e na edição;
  - no esquema de formulário da tela, validar o texto com `parseDateInput`: vazio → `validation.dateRequired`, `null` → `validation.dateInvalid`, fora de `min`/`max` → mensagem que já existe;
  - no envio, converter com `parseDateInput` e mandar `spentOn` ISO à action;
  - `src/features/control/schemas.ts` (servidor) não muda;
  - manter `dateHint` e o `aria-describedby` com o hint.

  A T048 deve passar
- [X] T052 [US5] Commit `feat(control): data do gasto no formato do idioma (DD/MM/AAAA em português) [T046-T051]`

---

## Phase 8: User Story 6 - Gráficos sem o botão "Juntos" (Priority: P3)

**Goal**: sem o botão "Juntos"; a visão conjunta é o estado sem pessoa selecionada.

**Independent Test**: na Home do casal e em `/control/couple`, não há "Juntos". Clicar numa pessoa
filtra, clicar de novo volta, e clicar na outra troca.

- [X] T053 [P] [US6] Atualizar `tests/unit/components/couple-month-overview.test.tsx` e `tests/unit/components/series-usage-bar.test.tsx`:
  - não existe botão com o nome `couple.home.together`;
  - clicar numa pessoa chama `onSelect(userId)` e ela fica `aria-pressed="true"`;
  - clicar de novo chama `onSelect(null)`;
  - clicar na outra chama `onSelect(outroId)`.

  Em `couple-people-chart.test.tsx`, com `activeUserId = null`, a série Juntos continua presente.
- [X] T054 [US6] Em `src/features/couple-home/components/couple-month-overview.tsx`, parar de montar e passar `together` ao `SeriesUsageBar` e simplificar o `toggle` para `onSelect(key === activeUserId ? null : key)`. Em `src/features/control/components/series-usage-bar.tsx`, remover a prop `together` e o tipo `UsageLegendOnly`, se não houver outro uso (`grep -rn "together=" src`). A T053 deve passar
- [X] T055 [US6] Commit `feat(control): gráficos por pessoa sem o botão Juntos [T053-T054]`

---

## Phase 9: User Story 7 - Ajustes finos no cabeçalho, listagens e formulários (Priority: P3)

**Goal**: cabeçalho sem ícones nem linha rosa, botão "Adicionar" alinhado, indicadores do Controle
mais discretos, link de desejo sem sublinhado e ícones de categoria com tooltip e sem cursor de
clique.

**Independent Test**: percorrer o roteiro do [quickstart.md](quickstart.md), passos 1, 11 e 17 a
20.

### Tests for User Story 7

- [X] T056 [P] [US7] Atualizar `tests/unit/components/app-header.test.tsx`:
  - os links "Planejamento" e "Lista de Desejos" não contêm `svg`;
  - o link ativo tem `aria-current="page"`, `font-semibold` e não tem `border-b-2` nem `border-primary`;
  - o inativo tem `font-normal`;
  - o botão do tema (`theme.toggleToDark` ou `theme.toggleToLight`) vem antes do seletor de idioma.

  Se `tests/unit/specs/021-wishlist.spec.test.ts` afirma a borda do link ativo, atualizar citando a FR-002 da spec 022.
- [X] T057 [P] [US7] Atualizar `tests/unit/components/category-icon-tooltip.test.tsx`: o botão tem a classe `cursor-default`, e o tooltip continua abrindo com foco e com toque
- [X] T058 [P] [US7] Atualizar `tests/unit/components/actual-expense-list.test.tsx`:
  - "Pago por {nome}" não tem `font-medium` nem `text-foreground`;
  - o indicador "Gasto do casal" tem um `svg` com `size-3` e `text-primary`, e o texto não tem `text-brand-ink` nem `font-medium`.
- [X] T059 [P] [US7] Atualizar `tests/unit/components/wish-list.test.tsx`: o link do nome não tem `underline` e continua com `target="_blank"` e o texto `sr-only` `wishlist.opensInNewTab`
- [X] T060 [P] [US7] Acrescentar em `tests/unit/components/planned-item-list.test.tsx` e no teste do `PlannedItemForm` (`expenses-step.test.tsx` ou um arquivo novo `planned-item-form.test.tsx`):
  - o botão "Adicionar" não tem `tablet:mt-6.5`;
  - está numa coluna com um espaçador `aria-hidden` com as classes do rótulo (`text-sm leading-none`);
  - o mesmo vale para "Salvar"/"Cancelar" da edição.
- [X] T061 [P] [US7] Atualizar `tests/unit/components/goal-list.test.tsx` ou `planning-lists.test.tsx`: o ícone da meta é um `CategoryIconTooltip` (botão com nome acessível da categoria)

### Implementation for User Story 7

- [X] T062 [US7] Em `src/features/planning/components/app-header.tsx`:
  - remover `Icon` de `NAV_LINKS`, o import de `CalendarRange` e `Gift` e o `<Icon>`;
  - nas classes do link: base `inline-flex min-h-11 items-center justify-center px-3 text-sm transition-colors`; ativo `font-semibold text-foreground`; inativo `font-normal text-muted-foreground hover:text-foreground`;
  - remover `border-b-2`, `border-primary` e `border-transparent`;
  - atualizar o JSDoc ("peso e `aria-current`, nunca só a cor").

  A T056 deve passar, junto com a T040
- [X] T063 [US7] Em `src/components/category-icon-tooltip.tsx`, acrescentar `cursor-default` às classes do `button` e um comentário ("não é clicável: só mostra o nome, FR-028 da spec 022"). A T057 deve passar
- [X] T064 [US7] Trocar `CategoryIcon` por `CategoryIconTooltip` nos usos restantes, conferindo com `grep -rn "<CategoryIcon " src`. Hoje são `src/features/goals/components/goal-list.tsx` e o que sobrar de `expense-list.tsx`. A T061 deve passar
- [X] T065 [US7] Em `src/features/control/components/actual-expense-list.tsx`:
  - "Pago por": remover `font-medium text-foreground` do `span`, mantendo o ponto de cor com o nome;
  - "Gasto do casal": trocar `Heart` (preenchido, `size-3.5`) por `HeartHandshake` com `className="size-3 shrink-0 text-primary"` e `aria-hidden`; o `span` do texto perde `font-medium text-brand-ink`.

  A T058 deve passar
- [X] T066 [US7] Em `src/features/wishlist/components/wish-list.tsx`, remover `underline underline-offset-4` do link do nome, mantendo `hover:text-primary`, o ícone `ExternalLink` e o `sr-only`. A T059 deve passar
- [X] T067 [US7] Alinhar o botão "Adicionar" (research R5):
  - em `src/features/couple-planning/components/planned-item-form.tsx`, envolver o `Button` numa `div` `flex flex-col gap-1.5` com `<span aria-hidden="true" className="hidden text-sm leading-none tablet:block">&nbsp;</span>` antes do botão;
  - remover `tablet:mt-6.5`;
  - em `planned-item-list.tsx` (`EditRow`), fazer o mesmo com o grupo "Cancelar"/"Salvar", trocando `tablet:mt-6.5`.

  Conferir no navegador, em largura de tablet, que as bordas batem. A T060 deve passar
- [X] T068 [US7] Commit `feat(header): cabeçalho sem ícones nem linha rosa; ajustes de listagens, tooltip e alinhamento [T056-T067]`

---

## Phase 10: Polish & Cross-Cutting Concerns

> **Notas da implementação (2026-12-05)**:
> - T070: `npm run test:unit` → 170 arquivos, 1452 testes verdes; `npx tsc --noEmit`, `npm run lint`
>   e `next build` sem erros.
> - T071 **pendente**: o roteiro manual não foi executado nesta sessão (sem navegador disponível, e a
>   migração `20261206000000_wish_categories` ainda não está aplicada no banco remoto, então
>   `/wishlist` e os seletores falhariam ao ler `category_id`).
> - T035: além dos 3 testes listados, outros 5 também procuravam o bloco escuro pela media query
>   (`user-colors`, `part-colors`, specs 005, 006 e 013) e foram atualizados.
> - T025: a categoria vazia usa `validation.categoryRequired` (padrão dos gastos) e a inexistente,
>   `validation.categoryMissing`, em vez de só `categoryMissing` como no contrato.
> - US7: `tests/unit/design/cursor.test.ts` (feature 008) proibia `cursor-default`; o ícone de
>   categoria ficou registrado como exceção (FR-028).

- [X] T069 Escrever o teste rastreável `tests/unit/specs/022-general-adjustments.spec.test.ts`, no padrão de `tests/unit/specs/021-wishlist.spec.test.ts`, com um caso por grupo de requisito:
  - FR-005: `resolveTheme`;
  - FR-008/009: `formatDateInput` e `parseDateInput` em pt-BR e en-US;
  - FR-029: `getCategoryStyle("Vestuário").key === "clothing"` e os tokens `--category-clothing` nos dois blocos do `globals.css`;
  - FR-022: schema de desejo exige `categoryId`;
  - FR-002/FR-001: o `AppHeader` não usa ícones (leitura do módulo ou render).
- [X] T070 Rodar `npm run test:unit`, `npx tsc --noEmit` e `npm run lint`. Corrigir só o que esta feature quebrou, comparando com a linha de base da T001
- [ ] T071 Rodar o roteiro manual do [quickstart.md](quickstart.md) com `npm run dev`, nos dois temas, a 360 px e em tela larga, exceto os passos que dependem da migração (13 a 16) enquanto ela não for aplicada. Registrar divergências como nota neste arquivo
- [X] T072 Commit `test(tests): teste rastreável da spec 022 e fechamento das tarefas [T069-T071]`. No relatório final ao usuário, pedir autorização para aplicar `prisma/migrations/20261206000000_wish_categories` (`npm run db:deploy`) e rodar `npm run db:seed` e os testes de integração no ambiente de teste

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências.
- **Foundational (Phase 2)**: depende da Setup. T002, T003 e T004 em paralelo. Bloqueia as
  histórias.
- **US1 (Phase 3)**: depende da Phase 2. É o MVP.
- **US2 (Phase 4)**: depende da Phase 2 (Vestuário e textos). A T030 usa o `CategoryIconTooltip`,
  sem dependência de código da US1. Pode correr em paralelo com a US1, exceto a T028
  (`planned-group.tsx`), que deve vir depois da T044 se a US4 já tiver começado, para evitar
  conflito.
- **US3 (Phase 5)**: depende só da T002. É independente das outras. A T040 e a T062 mexem no mesmo
  arquivo (`app-header.tsx`): faça-as em sequência.
- **US4 (Phase 6)**: depende da US1 (T009, cabeçalho do `PlanItemsGroup`).
- **US5 (Phase 7)**: depende só da T002.
- **US6 (Phase 8)**: sem dependência além da Setup.
- **US7 (Phase 9)**:
  - a T067 mexe em `planned-item-form.tsx` e `planned-item-list.tsx`: depois da T014 (US1);
  - a T066 e a T059 mexem em `wish-list.tsx`: depois da T030 (US2);
  - a T062 depois da T040.
- **Polish (Phase 10)**: depende de todas.

### Within Each User Story

- Testes primeiro, vendo-os falhar. Depois funções puras e schemas → queries e actions →
  componentes → páginas.
- Commit ao fim de cada história.

### Parallel Opportunities

- Phase 2: T002, T003 e T004.
- US1: T005 a T008 em paralelo.
- US2: T016 a T022 em paralelo.
- US3: T033 a T035 em paralelo; a US3 inteira em paralelo com US1, US2, US5 e US6.
- US5: T046 a T048 em paralelo; a US5 inteira em paralelo com outras histórias.
- US6: em paralelo com qualquer história.
- US7: T056 a T061 em paralelo.

---

## Parallel Example: User Story 1

```text
# Testes da US1 juntos (arquivos diferentes):
T005 tests/unit/components/plan-items-group.test.tsx
T006 tests/unit/components/personal-plan-group.test.tsx
T007 tests/unit/components/planned-item-list.test.tsx
T008 tests/unit/components/expense-section.test.tsx (substitui present-part-panel.test.tsx)
```

## Parallel Example: User Story 2

```text
T016 tests/unit/schemas/wishlist.schemas.test.ts
T017 tests/integration/wishlist.actions.test.ts
T018 tests/integration/wishlist.migration.test.ts
T019 tests/integration/wishlist.queries.test.ts
T020 tests/unit/components/wish-form.test.tsx
T021 tests/unit/components/wish-list.test.tsx
T022 tests/unit/components/expenses-step.test.tsx
```

## Parallel Example: histórias independentes

```text
US3 (tema)    T033–T041   src/lib/theme.ts, src/components/theme-toggle.tsx, layout, globals.css
US5 (datas)   T046–T052   src/lib/date-input.ts, src/components/date-field.tsx, actual-expense-form
US6 (gráfico) T053–T055   couple-month-overview, series-usage-bar
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 e Phase 2.
2. US1: `/planning` igual ao casal. Validar com o passo 9–10 do quickstart.
3. Parar e validar.

### Incremental Delivery

1. US1 → US2 (desejos com categoria; a migração fica aguardando autorização).
2. US3 (tema) e US5 (datas), independentes, em qualquer ordem.
3. US4 (picker discreto, depois da US1).
4. US6 e US7 (ajustes finos).
5. Polish: teste rastreável, suíte completa e roteiro manual.

### Notes

- A migração da US2 é a única ação irreversível. Ela fica escrita e versionada, mas só é aplicada
  com autorização.
- Sem os testes exigidos pelo Princípio II, a feature não é considerada concluída.
