---

description: "Task list for feature 021-wishlist"
---

# Tasks: Lista de Desejos

**Input**: Design documents from `/specs/021-wishlist/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md,
contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II):
- Todo comportamento novo tem teste unitário.
- A spec tem um teste rastreável a ela (T055).
- Toda Server Action nova ou alterada tem teste de integração, incluindo o caso sem sessão.
- Escreva os testes antes e veja-os falhar.
- Não há Supabase local: os testes de integração ficam escritos, mas não rodam aqui. Registre isso
  no commit e no relatório.
- **Nunca** rodar `prisma migrate dev/deploy` (o `.env.local` aponta para o banco remoto). A
  migração é só escrita, e `npx prisma generate` atualiza os tipos.

**Organization**: tarefas agrupadas pelas histórias da spec, na ordem de prioridade:
- US1 e US2 (P1, individual), depois US3 e US4 (P2, casal), depois US5 (P3, cabeçalho).
- A migração única (tabelas novas e colunas de origem) fica na Phase 2, porque todas as histórias
  dependem dela.
- Até a US5, a página `/wishlist` é aberta pelo endereço e pelo link do seletor.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US5)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar `021-wishlist`.
- **Next.js 16**: antes de escrever rotas, Server Actions, Server/Client Components, `Link` ou
  chamar `revalidatePath`, ler os guias correspondentes em `node_modules/next/dist/docs/`
  (AGENTS.md).
- **`"use server"`**: arquivos com `"use server"` só exportam Server Actions. Helpers compartilhados
  (ex.: `resolveConfirmedPlanning`) ficam em módulos com `import "server-only"`, nunca exportados de
  um arquivo de actions.
- **Idioma**: identificadores em inglês, comentários em português. Todo texto vem dos dicionários
  (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, mesma chave nos dois). Todo `"use client"` novo
  leva um comentário justificando (Princípio III).
- **Visual**: só tokens do tema, nada de `#hex`, `bg-[...]` ou paleta bruta. Alvos ≥ 44 px
  (`min-h-11`), layout a partir de 360 px, temas claro e escuro, contraste AA. A informação nunca é
  passada só por cor.
- **Dados**: todo acesso parte do `userId` autenticado. Para o casal, o dono é o `coupleId` de
  `getCoupleContext(userId)`. O cliente nunca envia `userId` nem `coupleId`. Valores em centavos
  inteiros na aplicação e `Decimal(12,2)` no banco (`centsToDecimalString`/`decimalToCents`).
- **Commits**: formato `tipo(escopo): descrição [T###]`, escopos `wishlist`, `planning`,
  `couple-planning`, `header`, `db`, `i18n`, `tests` e `docs`. Antes de cada commit, os testes
  unitários afetados, `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Phase 1: Setup

**Purpose**: conferir o ambiente e registrar a linha de base

- [X] T001 Conferir `git branch --show-current` = `021-wishlist` e rodar `npm run test:unit` para registrar a linha de base (anotar falhas preexistentes). Ler em `node_modules/next/dist/docs/` os guias de Server Actions, `revalidatePath`, `Link` e Server/Client Components

---

## Phase 2: Foundational (bloqueia todas as histórias)

**Purpose**: schema e migração, rotas, códigos de erro, textos, schemas de validação e a categoria
"Outros"

- [X] T002 Atualizar `prisma/schema.prisma` conforme [data-model.md](data-model.md), com comentários em português em cada model:
  - Model `Wish` (`@@map("wishes")`): `id String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid`, `userId String @map("user_id") @db.Uuid`, `name String @db.VarChar(100)`, `amount Decimal @db.Decimal(12, 2)`, `url String? @db.VarChar(2048)`, `createdAt`/`updatedAt` `@db.Timestamptz(6)`, `expenses Expense[]`, `@@index([userId, createdAt])`.
  - Model `CoupleWish` (`@@map("couple_wishes")`): `id`, `coupleId String @map("couple_id") @db.Uuid` com `couple Couple @relation(fields: [coupleId], references: [id], onDelete: Cascade)`, `createdBy String? @map("created_by") @db.Uuid`, `name`/`amount`/`url`/`createdAt`/`updatedAt` iguais a `Wish`, `expenses CoupleExpense[]` e `@@index([coupleId, createdAt])`. Em `Couple`, a relação `wishes CoupleWish[]`.
  - Em `Expense`: `wishId String? @map("wish_id") @db.Uuid` e `wish Wish? @relation(fields: [wishId], references: [id], onDelete: SetNull)`.
  - Em `CoupleExpense`: `coupleWishId String? @map("couple_wish_id") @db.Uuid` e `coupleWish CoupleWish? @relation(fields: [coupleWishId], references: [id], onDelete: SetNull)`.
  - Comentário dizendo que os índices únicos parciais ficam só no SQL.
  - Rodar `npx prisma generate` (não rodar migrate).
- [X] T003 Escrever `prisma/migrations/20261205000000_wishlist/migration.sql`. Gerar a base com `npx prisma migrate diff` a partir do schema anterior (sem aplicar) e completar à mão, no padrão de `prisma/migrations/20261118000000_couple_home/migration.sql`:
  - FK `wishes.user_id → auth.users(id) ON DELETE CASCADE` e FK `couple_wishes.created_by → auth.users(id) ON DELETE SET NULL`.
  - CHECKs `wishes_amount_check` e `couple_wishes_amount_check`: `"amount" > 0 AND "amount" <= 999999999.99`.
  - CHECK `url ~* '^https?://'` (quando não nulo) nas duas tabelas.
  - CHECK `expenses_wish_only_free`: `"wish_id" IS NULL OR "part" = 'free'`.
  - CHECK `couple_expenses_wish_only_free`: `"couple_wish_id" IS NULL OR "group" = 'free'`.
  - Índice único parcial `expenses_user_month_wish_key` em `("user_id", "month", "wish_id") WHERE "wish_id" IS NOT NULL`.
  - Índice único parcial `couple_expenses_planning_wish_key` em `("couple_planning_id", "couple_wish_id") WHERE "couple_wish_id" IS NOT NULL`.
  - `ENABLE ROW LEVEL SECURITY` nas duas tabelas novas.
  - Políticas `wishes_select_own` (`FOR SELECT TO authenticated USING ("user_id" = auth.uid())`) e `couple_wishes_select_member` (`USING ("couple_id" = public.my_couple_id())`), sem políticas de escrita.
- [X] T004 [P] Em `src/lib/app-routes.ts`, adicionar `WISHLIST_PATH = "/wishlist"` e `WISHLIST_ROUTE = "/[lang]/wishlist"`, com comentário
- [X] T005 [P] Em `src/lib/action-result.ts`, adicionar `{ code: "WISH_ALREADY_PLANNED" }` e `{ code: "WISH_NOT_FOUND" }` ao `ActionError`, com comentários. Em `src/lib/handle-action-result.ts`, mapear os dois para `errors.WISH_ALREADY_PLANNED` e `errors.WISH_NOT_FOUND`. Atualizar `tests/unit/lib/handle-action-result.test.ts` com os dois códigos
- [X] T006 [P] Acrescentar em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts` (mesmas chaves) os textos de [contracts/ui.md](contracts/ui.md) § "Textos novos":
  - `nav.*` e `wishlist.*` (título, abas, formulário, vazios, selo "No planejamento deste mês" / "In this month's plan", "(abre em nova aba)", toasts, seletor, erros de link).
  - `errors.WISH_ALREADY_PLANNED` ("Este desejo já está no planejamento deste mês.") e `errors.WISH_NOT_FOUND` ("Um desejo da lista não existe mais. A lista foi atualizada.").
  - `wishlist.errors.notFound` ("Este desejo não existe mais.").
- [X] T007 [P] Em `src/lib/category-style.ts`, exportar `OTHER_CATEGORY_NAME = "Outros"` e usá-la na chave do mapa já existente. Em `src/lib/category.ts`, adicionar `getOtherCategoryId(): Promise<string | null>`, com `cache` do React, que busca `prisma.category.findUnique({ where: { name: OTHER_CATEGORY_NAME } })` (research R4). Teste em `tests/unit/lib/category-style.test.ts` para a constante
- [X] T008 [P] Escrever `tests/unit/schemas/wishlist.schemas.test.ts` (deve falhar):
  - `wishUrlSchema`: `""` e espaços → `null`; `https://a.com/x` mantido; `HTTP://a.com` aceito; `loja.exemplo/camisa` → `https://loja.exemplo/camisa`; `loja.com:8080/x` → `https://loja.com:8080/x`; `javascript:alert(1)`, `mailto:a@b.com`, `ftp://a.com` e `data:text/html,x` recusados com `wishlist.errors.urlInvalid`; `semponto` recusado; mais de 2048 caracteres recusado com `wishlist.errors.urlTooLong`.
  - `createWishSchema("pt-BR")`: nome obrigatório e ≤ 100 após `trim` (`nameSchema`); valor `"120,00"` → `12000`; `"0"` → `validation.amountPositive`; `scope` só `individual`/`couple`.
  - `createWishSchema("en-US")` com `"120.00"`.
  - `addWishToPlanningSchema` exige `wishId` uuid e `month` `YYYY-MM-01`.
- [X] T009 Implementar `src/features/wishlist/schemas.ts` (research R5 e R6): `wishScopeSchema`, `wishUrlSchema`, `createWishSchema(locale)` (`{ scope, name: nameSchema, amount: createAmountSchema(locale), url: wishUrlSchema.optional() }`), `createWishUpdateSchema(locale)` (+ `id: idSchema`), `wishDeleteSchema` (`{ scope, id }`), `addWishToPlanningSchema` (`{ scope, wishId: idSchema, month: monthSchema }`) e os tipos `z.input`. A T008 deve passar
- [X] T010 Mover `resolveConfirmedPlanning` de `src/features/couple-planning/actions.ts` para um módulo novo, `src/features/couple-planning/planning-access.ts` (`import "server-only"`), exportada de lá. Atualizar os imports de `createCouplePlannedItem`, `updateCouplePlannedItem` e `deleteCouplePlannedItem`, sem mudar o comportamento. Rodar `tests/integration/couple-plan-page.actions.test.ts` em modo de tipo (`npx tsc --noEmit`)

**Checkpoint**: tipos gerados, migração escrita, rotas, códigos, textos e schemas prontos.

---

## Phase 3: User Story 1 - Gerenciar a lista de desejos individual (Priority: P1) 🎯 MVP

**Goal**: a página `/wishlist` com as abas. A aba Individual cadastra, lista, abre o link numa nova
aba, edita e exclui desejos. A aba Casal fica com o `NoPartnerCard` ou com um painel vazio até a
US3.

**Independent Test**: um usuário sem parceiro abre `/pt-BR/wishlist?view=individual`, cadastra,
edita, abre o link e exclui desejos; outro usuário não os vê.

### Tests for User Story 1

- [X] T011 [P] [US1] Escrever `tests/integration/wishlist.actions.test.ts` (parte individual), no padrão de `tests/integration/expenses.actions.test.ts`:
  - `createWish`, `updateWish` e `deleteWish` sem sessão → `UNAUTHENTICATED`.
  - Criar grava `user_id` do autenticado, o valor em `Decimal` e o link normalizado.
  - Link `javascript:` → `VALIDATION`.
  - Editar ou excluir um desejo de outro usuário → `NOT_FOUND`, sem mudar nada.
  - Excluir um desejo deixa os gastos de origem com `wish_id` nulo.
- [X] T012 [P] [US1] Escrever `tests/integration/wishlist.queries.test.ts` (parte individual): `getWishes(userId, "individual", month)` devolve só os desejos do usuário, do mais recente ao mais antigo, com `amountCents`, e `plannedThisMonth` verdadeiro só quando há um `expense` do mês com aquele `wish_id`
- [X] T013 [P] [US1] Escrever `tests/integration/wishlist.rls.test.ts`, no padrão de `tests/integration/couple-home.rls.test.ts`:
  - `wishes`: o dono lê; outro usuário não lê; INSERT, UPDATE e DELETE pelo cliente são negados.
  - `couple_wishes`: membros leem; terceiro não lê; casal desfeito (sem membros) não lê; escrita pelo cliente negada.
- [X] T014 [P] [US1] Escrever `tests/integration/wishlist.migration.test.ts`, no padrão de `tests/integration/couple-settings.migration.test.ts`: as tabelas e colunas existem; os CHECKs de valor, link e "só livre" recusam dados inválidos; os índices únicos parciais recusam o mesmo `wish_id` no mesmo mês e aceitam em meses diferentes; o `SET NULL` funciona ao excluir o desejo
- [X] T015 [P] [US1] Escrever `tests/unit/components/wish-list.test.tsx`:
  - Desejo com link: o nome é um `<a>` com o `href` normalizado, `target="_blank"` e `rel="noopener noreferrer"`, e o texto oculto "(abre em nova aba)".
  - O endereço não aparece como texto.
  - Desejo sem link: não há `<a>`.
  - O valor aparece formatado.
  - O selo "No planejamento deste mês" aparece só com `plannedThisMonth`.
  - Há os botões de editar e excluir.
  - Com a lista vazia, aparece a mensagem de vazio da aba.
- [X] T016 [P] [US1] Escrever `tests/unit/components/wish-form.test.tsx`, no padrão de `tests/unit/components/expense-form.test.tsx`:
  - Criar chama `createWish` com `{ scope, name, amount, url, locale }`; os erros de campo aparecem (nome vazio, valor zero, link inválido).
  - Sucesso mostra o toast e limpa o formulário.
  - O modo editar já vem preenchido e "Cancelar" não chama a action.
  - `NOT_FOUND` mostra "Este desejo não existe mais" e chama `router.refresh()`.
- [X] T017 [P] [US1] Atualizar `tests/unit/components/home-view-tabs.test.tsx`: com `ariaLabel`, o `tablist` usa esse rótulo; sem ele, continua `home.tabsLabel`

### Implementation for User Story 1

- [X] T018 [US1] Implementar `src/features/wishlist/queries.ts` (`import "server-only"`): tipo `WishItem` ([data-model.md](data-model.md)) e `getWishes(userId, scope, month)`, conforme [contracts/server-actions.md](contracts/server-actions.md). A parte individual lê `wish.findMany({ where: { userId }, orderBy: { createdAt: "desc" } })` e as origens `expense.findMany({ where: { userId, month: toDbDate(month), wishId: { not: null } }, select: { wishId: true } })`. Com `scope = "couple"`, devolve `null` por enquanto (a US3 completa). A T012 (individual) deve passar no tipo
- [X] T019 [US1] Implementar em `src/features/wishlist/actions.ts` (`"use server"`) `createWish`, `updateWish` e `deleteWish` para `scope = "individual"`, com `authenticatedAction`, `createWishSchema(inputLocale(input))`, `centsToDecimalString` e `updateMany`/`deleteMany` com `{ id, userId }` (0 linhas → `NOT_FOUND`). Para `scope = "couple"`, devolver `fieldError("scope", "couple.errors.notPaired")` por enquanto. Revalidar conforme research R13: `WISHLIST_ROUTE`, `PLANNING_ROUTE`, `COUPLE_PLAN_PAGE_ROUTE`, e `PERSONAL_PLANNING_ROUTE`/`COUPLE_PLANNING_ROUTE` com `"layout"`. A T011 (individual) deve passar no tipo
- [X] T020 [US1] Em `src/features/home/components/home-view-tabs.tsx`, adicionar a prop opcional `ariaLabel?: string`, que tem prioridade sobre `t("home.tabsLabel")`. A T017 deve passar
- [X] T021 [P] [US1] Criar o Client Component `src/features/wishlist/components/wish-form.tsx` (`"use client"` justificado: formulário RHF), conforme [contracts/ui.md](contracts/ui.md) § WishForm:
  - Props `{ mode: "create" | "edit"; scope; wish?: WishItem }`.
  - Campos Nome, Valor (no formato do idioma, como `ExpenseForm`) e Link (com o texto de ajuda); `zodResolver(createWishSchema(locale))` e `FormFieldError`.
  - Envia com `runAction`, mostra os toasts e trata o `NOT_FOUND` com `router.refresh()`.
  - O modo editar abre na própria linha, como `ExpenseForm mode="edit"`.
  - A T016 deve passar.
- [X] T022 [US1] Criar o Server Component `src/features/wishlist/components/wish-list.tsx`, conforme [contracts/ui.md](contracts/ui.md) § WishPanel:
  - Cada linha: nome como `<a target="_blank" rel="noopener noreferrer">` com o ícone `ExternalLink` e o texto `sr-only` `wishlist.opensInNewTab` quando há link; texto simples sem link.
  - O selo com o ícone `CalendarCheck` e o texto `wishlist.plannedBadge`, o valor com `formatMoney` e `tabular-nums`.
  - As ações `WishForm mode="edit"` e `DeleteConfirmDialog` com `deleteWish.bind(null, { scope, id })`.
  - Nomes longos quebram linha (`break-words`), sem rolagem horizontal.
  - A T015 deve passar.
- [X] T023 [US1] Criar o Server Component `src/features/wishlist/components/wish-panel.tsx` (props `{ scope; wishes: WishItem[] }`): um card com `WishForm mode="create"` e, abaixo, `WishList`. Usa `wishlist.empty.individual` ou `wishlist.empty.couple` conforme o `scope`
- [X] T024 [US1] Criar o Client Component `src/features/wishlist/components/wishlist-shell.tsx` (`"use client"` justificado: guarda a aba selecionada): props `{ initialView; couple: ReactNode; individual: ReactNode }`. Usa `HomeViewTabs` com `ariaLabel={t("wishlist.tabsLabel")}` e mostra o painel da aba (research R11)
- [X] T025 [US1] Criar `src/app/[lang]/wishlist/page.tsx` (Server Component):
  - `requireUserId`, `getCurrentPlanningMonth(new Date())`, `getCouple(userId)` e `getWishes(userId, "individual", month)`.
  - `parseHomeView(params[VIEW_PARAM], hasCouple)`.
  - `<AppHeader />`, `<main>` no padrão da Home, `h1` com `wishlist.title` e `WishlistShell`. O painel Casal é `NoPartnerCard` sem casal e `WishPanel scope="couple"` com casal (lista preenchida na US3); o Individual é `WishPanel scope="individual"`.
  - `generateMetadata` com `t("wishlist.title")`, no padrão de `src/app/[lang]/settings/profile/page.tsx`.

**Checkpoint**: US1 completa e testável sozinha, pelo endereço `/wishlist`.

---

## Phase 4: User Story 2 - Adicionar um desejo individual ao planejamento (Priority: P1)

**Goal**: o seletor "Adicionar da lista de desejos" nos gastos livres de `/planning` (grava na hora)
e de `/personal-planning/expenses` (rascunho), com o selo e o bloqueio no mês.

**Independent Test**: com desejos individuais, adicionar um em `/planning` (parte Gastos livres) e
outro na etapa de gastos do novo planejamento individual. Conferir o gasto "Outros", o selo na
lista, o desejo desabilitado no seletor e o selo sumindo ao excluir o gasto.

### Tests for User Story 2

- [X] T026 [P] [US2] Escrever `tests/unit/components/wish-picker.test.tsx`:
  - O gatilho "Adicionar da lista de desejos" abre o menu com nome e valor de cada desejo.
  - Escolher chama `onPick` com o desejo.
  - O desejo com `plannedThisMonth`, ou com o id em `draftWishIds`, aparece desabilitado e com o texto "No planejamento deste mês", e não chama `onPick`.
  - A lista vazia mostra "Nenhum desejo na lista." e o link para `/pt-BR/wishlist?view=individual` (ou `couple`, conforme o `scope`).
  - Os itens têm `min-h-11`.
  - O teclado funciona: setas e Enter.
- [X] T027 [P] [US2] Acrescentar a `tests/integration/wishlist.actions.test.ts` os casos de `addWishToPlanning` individual:
  - Sem sessão → `UNAUTHENTICATED`.
  - Cria um `expense` do mês atual com `part = "free"`, a categoria "Outros", o nome e o valor do desejo e `wish_id`.
  - O desejo continua em `wishes`.
  - A segunda vez no mesmo mês → `WISH_ALREADY_PLANNED`.
  - Desejo de outro usuário → `NOT_FOUND`.
  - Mês diferente do atual → `MONTH_CHANGED`.
  - Sem a categoria "Outros" → erro de campo `categoryId`.
- [X] T028 [P] [US2] Atualizar `tests/integration/personal-planning.actions.test.ts` (`savePersonalPlannedExpenses`):
  - `free` com `wishId` grava `wish_id`.
  - `wishId` de outro usuário → `WISH_NOT_FOUND`.
  - `wishId` repetido → `VALIDATION`.
  - `wishId` em `essentials` é recusado.
  - Salvar de novo (recria os itens) mantém a origem.
- [X] T029 [P] [US2] Atualizar `tests/unit/schemas/personal-planning.schemas.test.ts` e `tests/unit/schemas/couple-planning.test.ts`: o item de gasto aceita `wishId` uuid ou `null`, ou sem o campo; recusa um `wishId` inválido; o schema da etapa recusa `wishId` fora de `free` e repetido em `free`
- [X] T030 [P] [US2] Atualizar `tests/unit/components/present-part-panel.test.tsx`: com `wishPicker`, o seletor aparece só quando a parte selecionada é "Gastos livres"
- [X] T031 [P] [US2] Atualizar `tests/unit/components/expenses-step.test.tsx`:
  - Com `wishes`, o seletor aparece só no grupo Gastos livres.
  - Escolher um desejo acrescenta o item com o nome, o valor e a categoria "Outros".
  - O desejo fica desabilitado enquanto o item está no rascunho e volta a ficar disponível ao remover o item.
  - O formulário fica "sujo" (aviso de saída sem salvar).
  - Salvar envia `wishId` só nos itens de `free`.
  - `WISH_NOT_FOUND` mostra o erro e chama `router.refresh()`.

### Implementation for User Story 2

- [X] T032 [US2] Em `src/features/couple-planning/schemas.ts`, adicionar ao item de gasto `wishId: z.uuid("validation.idInvalid").nullable().optional()`. Em `expensesStepSchema` (casal) e `personalExpensesStepSchema` (`src/features/personal-planning/schemas.ts`), adicionar um `superRefine` que recusa `wishId` em `essentials` e `goals` e `wishId` repetido em `free` (mensagem `validation.idInvalid`, caminho `free`). A T029 deve passar
- [X] T033 [US2] Implementar `addWishToPlanning` em `src/features/wishlist/actions.ts` para `scope = "individual"`, conforme [contracts/server-actions.md](contracts/server-actions.md):
  - `addWishToPlanningSchema` e `isCurrentMonth(month)` (senão `MONTH_CHANGED`).
  - Lê o desejo com `{ id, userId }` (senão `NOT_FOUND`) e chama `getOtherCategoryId()` (senão `fieldError("categoryId", MISSING_CATEGORY_MESSAGE)`).
  - `expense.create({ userId, month, part: "free", name, amount, categoryId, wishId })`.
  - Captura `Prisma.PrismaClientKnownRequestError` com `code === "P2002"` e devolve `WISH_ALREADY_PLANNED`.
  - Revalida `PLANNING_ROUTE`, `CONTROL_ROUTE`, `HOME_ROUTE` e `WISHLIST_ROUTE`.
  - A T027 deve passar no tipo.
- [X] T034 [US2] Em `src/features/expenses/actions.ts`, fazer `updateExpense` e `deleteExpense` revalidarem também `WISHLIST_ROUTE`. Não mudar a origem ao editar
- [X] T035 [US2] Em `src/features/personal-planning/actions.ts` (`savePersonalPlannedExpenses`):
  - Conferir a posse dos `wishId` de `free` com `prisma.wish.count({ where: { id: { in }, userId } })`; se a contagem for diferente, devolver `WISH_NOT_FOUND`.
  - Gravar `wishId` no `createMany` dos itens livres (nulo nos essenciais).
  - Revalidar também `WISHLIST_ROUTE`.
  - A T028 deve passar no tipo.
- [X] T036 [US2] Em `src/features/personal-planning/queries.ts` (`getPersonalExpensesStep`), selecionar `wishId` e devolvê-lo nos itens de `current` e `previous` (research R9). Ajustar o tipo `CoupleExpensesLists` (ou o tipo do item) em `src/features/couple-planning/queries.ts` para ter `wishId: string | null`
- [X] T037 [US2] Criar o Client Component `src/features/wishlist/components/wish-picker.tsx` (`"use client"` justificado: menu interativo e ação no clique), conforme [contracts/ui.md](contracts/ui.md) § WishPicker:
  - Usa o `DropdownMenu` de `src/components/ui/dropdown-menu.tsx`, com gatilho `Button variant="outline"`, ícone `Gift` e `min-h-11`.
  - Itens com nome e valor (`formatMoney`) e `min-h-11`; o item fica `disabled` com `plannedThisMonth` ou com o id em `draftWishIds`, e mostra o texto do selo.
  - O conteúdo tem `max-h-80 overflow-y-auto`.
  - A lista vazia tem o texto e um link (`useLocalizedPath`) para `WISHLIST_PATH` com `?view=`.
  - Props `{ scope; wishes; draftWishIds?; onPick; pending? }`.
  - A T026 deve passar.
- [X] T038 [US2] Em `src/features/couple-planning/components/planned-group.tsx`:
  - `ExpensesStepItem` ganha `wishId: string | null`.
  - Prop opcional `wishPicker?: { scope; wishes: WishItem[] }`; quando presente, renderiza `WishPicker` abaixo do `PlannedItemForm`, com `draftWishIds` vindo do `useWatch` do grupo.
  - O `onPick` faz `append({ name, amountCents, categoryId: id de "Outros" achado em categories por OTHER_CATEGORY_NAME, categoryName: OTHER_CATEGORY_NAME, wishId })`.
  - O `append` do `PlannedItemForm` passa `wishId: null`.
- [X] T039 [US2] Em `src/features/couple-planning/components/expenses-step.tsx`:
  - Prop opcional `wishes?: { scope; items: WishItem[] }`, repassada só ao grupo `free`.
  - Os `defaultValues` e o "Copiar dados anteriores" levam o `wishId`.
  - O `strip` envia `wishId` só em `free`.
  - `WISH_NOT_FOUND` (via `onErrorCode`) mostra a mensagem e chama `router.refresh()`.
  - A T031 deve passar.
- [X] T040 [US2] Em `src/app/[lang]/personal-planning/expenses/page.tsx`, buscar `getWishes(userId, "individual", month)` e passar `wishes={{ scope: "individual", items }}` ao `ExpensesStep`
- [X] T041 [US2] Na tela `/planning`:
  - Em `src/features/expenses/components/present-part-panel.tsx`, adicionar a prop opcional `wishPicker?: ReactNode`, renderizada abaixo do `ExpenseForm` só quando `selectedPart === "free"`.
  - Criar o Client Component `src/features/wishlist/components/planning-wish-picker.tsx` (`"use client"` justificado: chama a action e mostra o toast). Ele envolve o `WishPicker` com `onPick → runAction(() => addWishToPlanning({ scope, wishId, month }))` e mostra `pending` e os erros (`WISH_ALREADY_PLANNED`).
  - Em `src/features/expenses/components/expense-section.tsx` e `src/app/[lang]/planning/page.tsx`, buscar `getWishes(userId, "individual", month)` e repassar `<PlanningWishPicker scope="individual" month wishes />`.
  - A T030 deve passar.

**Checkpoint**: US1 e US2 completas. O fluxo individual inteiro funciona.

---

## Phase 5: User Story 3 - Lista de desejos do casal (Priority: P2)

**Goal**: a aba Casal da `/wishlist`, com os desejos compartilhados pelas duas pessoas, e o
`NoPartnerCard` sem parceiro.

**Independent Test**: no casal A+B, A cadastra na aba Casal e B vê, edita e exclui. C (sem
parceiro) vê o card de convite. Desfazer a parceria esconde os desejos, e refazer o casal faz eles
voltarem.

### Tests for User Story 3

- [X] T042 [P] [US3] Acrescentar a `tests/integration/wishlist.actions.test.ts` a parte do casal:
  - `createWish` com `scope = "couple"` grava `couple_id` do casal do usuário e `created_by`.
  - O parceiro edita e exclui; um terceiro recebe `NOT_FOUND`.
  - Sem casal → erro de campo `couple.errors.notPaired`.
  - Depois de `dissolveCouple`, `updateWish` dá `NOT_FOUND`; depois do aceite que reativa o casal (feature 020), o desejo volta a ser editável.
- [X] T043 [P] [US3] Acrescentar a `tests/integration/wishlist.queries.test.ts` a parte do casal: `getWishes(userId, "couple", month)` devolve os desejos do casal para os dois membros, `null` sem casal ou com o casal desfeito, e `plannedThisMonth` pelas origens em `couple_expenses` do planejamento do casal no mês

### Implementation for User Story 3

- [X] T044 [US3] Completar `getWishes` para `scope = "couple"` em `src/features/wishlist/queries.ts`: `getCoupleContext(userId)` (null → `null`), `coupleWish.findMany({ where: { coupleId }, orderBy: { createdAt: "desc" } })` e as origens `coupleExpense.findMany({ where: { couplePlanning: { coupleId, month }, coupleWishId: { not: null } }, select: { coupleWishId: true } })`. A T043 deve passar no tipo
- [X] T045 [US3] Completar `createWish`, `updateWish` e `deleteWish` para `scope = "couple"` em `src/features/wishlist/actions.ts`: o dono é `coupleId` de `getCoupleContext(userId)` (sem casal → `fieldError("scope", "couple.errors.notPaired")`) e `createdBy = userId`; `updateMany`/`deleteMany` usam `{ id, coupleId }`. A T042 deve passar no tipo
- [X] T046 [US3] Em `src/app/[lang]/wishlist/page.tsx`, buscar `getWishes(userId, "couple", month)` quando há casal e passar a lista ao `WishPanel scope="couple"`. Sem casal, mantém o `NoPartnerCard` (FR-008), sem formulário

**Checkpoint**: lista do casal funcionando; US1 e US2 intactas.

---

## Phase 6: User Story 4 - Adicionar um desejo do casal ao planejamento do casal (Priority: P2)

**Goal**: o seletor com os desejos do casal em `/planning/couple` (grava na hora) e em
`/couple-planning/expenses` (rascunho).

**Independent Test**: adicionar um desejo do casal nas duas telas. Conferir o gasto livre do casal
em "Outros", o selo para A e B, o bloqueio no mês e a corrida (só um gasto criado).

### Tests for User Story 4

- [X] T047 [P] [US4] Acrescentar a `tests/integration/wishlist.actions.test.ts` o `addWishToPlanning` com `scope = "couple"`:
  - Cria um `couple_expenses` em `group = "free"`, com `position` no fim, "Outros" e `couple_wish_id`.
  - Planejamento não confirmado → o mesmo erro de `createCouplePlannedItem`.
  - A segunda vez (inclusive com duas chamadas em `Promise.all`, uma de A e outra de B) → exatamente um gasto e um `WISH_ALREADY_PLANNED`.
  - Desejo de outro casal → `NOT_FOUND`.
- [X] T048 [P] [US4] Atualizar `tests/integration/couple-planning.actions.test.ts` (`saveCouplePlannedExpenses`): `free` com `wishId` grava `couple_wish_id`; `wishId` de outro casal ou individual → `WISH_NOT_FOUND`; repetido → `VALIDATION`. Atualizar `tests/unit/components/couple-plan-page.test.tsx`: com `wishes`, o seletor aparece só no grupo Gastos livres e chama `addWishToPlanning` com `scope: "couple"` e o mês

### Implementation for User Story 4

- [X] T049 [US4] Completar `addWishToPlanning` para `scope = "couple"` em `src/features/wishlist/actions.ts`:
  - Lê o desejo com `{ id, coupleId }` e chama `resolveConfirmedPlanning(userId, month)` de `src/features/couple-planning/planning-access.ts`.
  - `coupleExpense.create` no grupo `free`, com `position = (max ?? -1) + 1`, "Outros" e `coupleWishId`.
  - P2002 → `WISH_ALREADY_PLANNED`.
  - Revalida como `revalidateCouplePlanPage()`, mais `WISHLIST_ROUTE`.
  - Em `src/features/couple-planning/actions.ts`, `updateCouplePlannedItem` e `deleteCouplePlannedItem` passam a revalidar também `WISHLIST_ROUTE`.
  - A T047 deve passar no tipo.
- [X] T050 [US4] Em `src/features/couple-planning/actions.ts` (`saveCouplePlannedExpenses`):
  - Conferir a posse com `prisma.coupleWish.count({ where: { id: { in }, coupleId } })`; se a contagem for diferente, devolver `WISH_NOT_FOUND`.
  - Gravar `coupleWishId` no `createMany` dos itens livres.
  - Revalidar `WISHLIST_ROUTE`.
  - Em `src/features/couple-planning/queries.ts` (`readExpensesLists`), selecionar `coupleWishId` e devolvê-lo como `wishId`.
  - A T048 (actions) deve passar no tipo.
- [X] T051 [US4] Ligar o seletor do casal nas duas telas:
  - Em `src/app/[lang]/couple-planning/expenses/page.tsx`, buscar `getWishes(userId, "couple", month)` e passar `wishes={{ scope: "couple", items }}` ao `ExpensesStep`.
  - Em `src/features/couple-planning/components/couple-plan-page/couple-plan-group.tsx`, adicionar a prop opcional `wishPicker?: ReactNode`, renderizada abaixo do `PlannedItemForm`.
  - Em `couple-plan-tabs.tsx`, passar `<PlanningWishPicker scope="couple" month wishes />` só ao grupo `free`.
  - Em `src/app/[lang]/planning/couple/page.tsx` (ou `getCouplePlanPageData`), buscar os desejos do casal.
  - A T048 (componente) deve passar.

**Checkpoint**: as quatro telas têm o seletor.

---

## Phase 7: User Story 5 - Navegação no cabeçalho (Priority: P3)

**Goal**: os links "Planejamento" e "Lista de Desejos" no cabeçalho, com o link atual marcado.

**Independent Test**: os links levam a `/` e `/wishlist`. O atual tem `aria-current="page"` e um
indicador além da cor. Em 360 px, nada rola na horizontal.

- [X] T052 [P] [US5] Atualizar `tests/unit/components/app-header.test.tsx`:
  - Há uma `nav` com `aria-label` e os links "Planejamento" (`/pt-BR`) e "Lista de Desejos" (`/pt-BR/wishlist`), em en-US "Planning" e "Wishlist".
  - Sem prop, "Planejamento" tem `aria-current="page"`; com `current="wishlist"`, só a Lista de Desejos tem; com `current={null}`, nenhum tem.
  - Os links têm `min-h-11`.
- [X] T053 [US5] Em `src/features/planning/components/app-header.tsx`, conforme [contracts/ui.md](contracts/ui.md) § Cabeçalho e research R12:
  - Prop `current?: "planning" | "wishlist" | null`, padrão `"planning"`.
  - `<nav aria-label={t("nav.label")}>` com dois `Link` (`localizePath(HOME_PATH)` e `localizePath(WISHLIST_PATH)`), com os ícones `CalendarRange` e `Gift`.
  - O atual tem `aria-current="page"`, `font-semibold text-foreground` e uma borda inferior de 2px com um token da marca; os outros, `text-muted-foreground`.
  - Abaixo de `tablet`, a `nav` vai para `order-last w-full`, com dois links de largura igual.
  - Atualizar o comentário do componente (deixa de valer "acessados pelos atalhos da Home").
  - A T052 deve passar.
- [X] T054 [US5] Passar `current="wishlist"` em `src/app/[lang]/wishlist/page.tsx` e `current={null}` em `src/features/settings/components/settings-shell.tsx`. Atualizar `tests/unit/components/settings-shell.test.tsx` se ele conferir o cabeçalho

**Checkpoint**: todas as histórias completas.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T055 Escrever o teste rastreável `tests/unit/specs/021-wishlist.spec.test.tsx`, no padrão de `tests/unit/specs/020-settings-page.spec.test.tsx`, cobrindo:
  - FR-001 e FR-002: os links e o `aria-current`.
  - FR-009 e FR-010: link em nova aba, sem endereço visível.
  - FR-017 a FR-019: nome, valor e link (normalização, `javascript:` recusado).
  - FR-021 e FR-022: o seletor só nos gastos livres.
  - FR-023: o item criado no rascunho com "Outros".
  - FR-033 e FR-034: selo e item desabilitado.
- [ ] T056 [P] Rodar `npx vitest run tests/unit/design tests/unit/i18n` (tokens sem valores à mão e as mesmas chaves nos dois idiomas) e corrigir o que os componentes novos quebrarem
- [ ] T057 [P] Conferir que todo `"use client"` novo (`wish-form.tsx`, `wish-picker.tsx`, `planning-wish-picker.tsx` e `wishlist-shell.tsx`) tem o comentário de justificativa; que `wish-list.tsx`, `wish-panel.tsx`, `app-header.tsx` e a página não usam `"use client"`; e que `src/features/wishlist/actions.ts` só exporta Server Actions
- [ ] T058 Rodar `npm run test:unit`, `npx tsc --noEmit` e `npm run lint`; todos devem passar. Registrar que os testes de integração foram escritos, mas não rodados (sem Supabase local), e que a migração não foi aplicada
- [ ] T059 Seguir o roteiro manual de [quickstart.md](quickstart.md) (passos 1–9) com `npm run dev`, nos dois idiomas, nos temas claro e escuro e em 360 px, só se houver banco migrado disponível; senão, registrar no relatório que a validação manual depende da migração
- [ ] T060 Marcar as tarefas concluídas neste arquivo e commitar no formato `tipo(escopo): descrição [T###]`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências.
- **Foundational (Phase 2)**: depende da Setup. T002 → T003; T008 → T009. T004–T007 e T010 em
  paralelo depois da T002. Bloqueia todas as histórias.
- **US1 (Phase 3)**: depende da Phase 2. É o MVP.
- **US2 (Phase 4)**: depende da US1 (`getWishes`, actions e `/wishlist` para o link do seletor vazio).
- **US3 (Phase 5)**: depende da US1 (página, painel e actions com `scope`). Pode correr em paralelo
  com a US2.
- **US4 (Phase 6)**: depende da US2 (`WishPicker`, `PlanningWishPicker`, schemas com `wishId` e
  `ExpensesStep`) e da US3 (`getWishes` do casal).
- **US5 (Phase 7)**: depende só da T004 e da T006; pode ser feita a qualquer momento depois da
  Phase 2. A T054 precisa da T025.
- **Polish (Phase 8)**: depende de todas.

### Within Each User Story

- Testes primeiro, vendo-os falhar; depois schemas e queries → actions → componentes → páginas.
- Commit ao fim de cada tarefa ou grupo coeso.

### Parallel Opportunities

- Phase 2: T004, T005, T006, T007, T008 e T010 em paralelo depois da T002.
- US1: T011 a T017 em paralelo; T021 em paralelo com T018 e T019.
- US2: T026 a T031 em paralelo.
- US3: T042 e T043 em paralelo; a US3 inteira em paralelo com a US2.
- US4: T047 e T048 em paralelo.
- US5: T052 em paralelo com qualquer história.
- Polish: T056 e T057 em paralelo.

---

## Parallel Example: User Story 1

```text
# Testes da US1 juntos (arquivos diferentes):
T011 tests/integration/wishlist.actions.test.ts
T012 tests/integration/wishlist.queries.test.ts
T013 tests/integration/wishlist.rls.test.ts
T014 tests/integration/wishlist.migration.test.ts
T015 tests/unit/components/wish-list.test.tsx
T016 tests/unit/components/wish-form.test.tsx
T017 tests/unit/components/home-view-tabs.test.tsx

# Depois, em paralelo:
T018 src/features/wishlist/queries.ts
T021 src/features/wishlist/components/wish-form.tsx
```

## Parallel Example: User Story 2

```text
T026 tests/unit/components/wish-picker.test.tsx
T027 tests/integration/wishlist.actions.test.ts (addWishToPlanning individual)
T028 tests/integration/personal-planning.actions.test.ts
T029 tests/unit/schemas/personal-planning.schemas.test.ts + couple-planning.test.ts
T030 tests/unit/components/present-part-panel.test.tsx
T031 tests/unit/components/expenses-step.test.tsx
```

---

## Implementation Strategy

### MVP First

1. Phase 1 + Phase 2.
2. Phase 3 (US1): a página `/wishlist` com a lista individual. **Parar e validar.**

### Incremental Delivery

1. US1 → lista individual (cadastrar, editar, excluir, link).
2. US2 → desejo individual vira gasto livre nas duas telas individuais, com selo e bloqueio.
3. US3 → lista do casal compartilhada.
4. US4 → desejo do casal vira gasto livre nas duas telas do casal.
5. US5 → links no cabeçalho.
6. Polish → teste rastreável, gates e roteiro manual.
