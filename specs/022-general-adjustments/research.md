# Research: Ajustes gerais

**Feature**: [spec.md](spec.md) · **Plano**: [plan.md](plan.md)

Cada item tem a decisão, o motivo e as alternativas descartadas. Os caminhos citados existem hoje no
código (levantados em 2026-12-05).

---

## R1. Tema claro/escuro escolhido pela pessoa, sem piscar

**Decision**:

- O tema passa a ser um atributo `data-theme="light" | "dark"` no `<html>`.
  - O `@custom-variant dark` de `src/app/globals.css` muda de `@media (prefers-color-scheme: dark)`
    para `&:where([data-theme=dark], [data-theme=dark] *)`.
  - O bloco de tokens escuros sai de `@media (prefers-color-scheme: dark) { :root {…} }` e passa a
    ser `:root[data-theme="dark"] {…}`, com `color-scheme: dark`. O `html` deixa de ter
    `color-scheme: light dark` e usa `light` no padrão.
- Um script inline no `<head>` do layout raiz (`src/app/[lang]/layout.tsx`) roda antes da primeira
  pintura. Esse é o padrão "Themes" do guia `node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md`.
  - Ele lê `localStorage["theme"]`. Se o valor for válido, aplica-o; se não, aplica o resultado de
    `matchMedia("(prefers-color-scheme: dark)")`.
  - Ele registra um ouvinte do `matchMedia` que acompanha a mudança do sistema enquanto não houver
    escolha salva.
  - O `<html>` recebe `suppressHydrationWarning`. Tudo fica dentro de `try/catch`, porque sem
    `localStorage` o tema segue o sistema (edge case da spec).
- O script e as regras puras ficam em `src/lib/theme.ts`: chave, valores válidos, `resolveTheme` e a
  string do script. Assim a lógica é testável sem DOM.
- O controle `ThemeToggle` (`src/components/theme-toggle.tsx`, cliente) fica no `AppHeader`, ao lado
  do `LanguageSwitcher`.
  - Lê o tema atual do atributo com `useSyncExternalStore`, usando um `MutationObserver` no `<html>`.
    Isso segue a seção "Syncing with React state" do mesmo guia.
  - Ao clicar, grava em `localStorage` e troca o atributo.
  - Mostra o ícone `Moon` no tema claro e `Sun` no escuro. O nome acessível diz a ação ("Ativar
    tema escuro" ou "Ativar tema claro"). O alvo tem 44 × 44 px.
- A transição usa `document.startViewTransition`, um cross-fade de cerca de 300 ms ajustado por
  `::view-transition-old(root)` e `::view-transition-new(root)` no CSS.
  - Navegador sem View Transitions: a classe temporária `theme-transition` no `<html>` liga
    `transition` de `color`, `background-color`, `border-color`, `fill` e `stroke` por 300 ms e é
    removida depois.
  - Com `prefers-reduced-motion: reduce`, a troca é direta (FR-004).
- Os testes que acham o bloco escuro pelo texto `@media (prefers-color-scheme: dark) {` passam a
  procurar `:root[data-theme="dark"] {`:
  - `tests/unit/design/contrast.test.ts`
  - `tests/unit/specs/004-visual-redesign.spec.test.ts`
  - `tests/unit/specs/007-planning-adjustments.spec.test.ts`

**Rationale**: o guia oficial do Next instalado recomenda o script inline para evitar o flash sem
tirar o pré-render estático. Ler um cookie no layout tornaria tudo dinâmico. Guardar no navegador foi
a decisão da clarificação. O `AppLogo` já usa `dark:`, então troca junto, sem código novo.

**Alternatives considered**:

- `next-themes`: dependência nova para algo que cabe em cerca de 30 linhas.
- Cookie lido no servidor: deixa o layout dinâmico.
- Classe `.dark`: equivalente ao atributo, mas o atributo deixa explícito também o tema claro, que o
  script precisa fixar.
- Transição global permanente (`* { transition }`): deixa lentas as outras interações.

---

## R2. Data DD/MM/AAAA nos formulários de gasto real

**Decision**:

- O `<Input type="date">` de `src/features/control/components/actual-expense-form.tsx` vira um
  componente `DateField` (`src/components/date-field.tsx`, cliente). Esse formulário é usado na Home,
  em `/control` e em `/control/couple`.
  - Um campo de texto mostra e recebe a data no padrão do idioma do app: pt-BR `DD/MM/AAAA`,
    en-US `MM/DD/YYYY`. Ele tem `inputMode="numeric"`, máscara que insere as barras e placeholder
    com o padrão.
  - Um botão de calendário (ícone, 44 px, nome acessível "Escolher data") chama `showPicker()` num
    `<input type="date">` escondido (`sr-only`, `tabIndex={-1}`, `aria-hidden`) com `min` e `max`
    do mês. A data escolhida preenche o texto.
- As funções puras ficam em `src/lib/date-input.ts`: `dateInputPattern(locale)`,
  `formatDateInput(iso, locale)` e `parseDateInput(text, locale) → iso | null`. `parseDateInput`
  rejeita data inexistente (31/02) e formato incompleto.
- O contrato com o servidor não muda: o formulário converte para ISO `YYYY-MM-DD` antes de chamar a
  action. O `spentOn` de `src/features/control/schemas.ts` continua validando ISO e o intervalo do
  mês (FR-009). Na tela, o esquema do formulário valida o texto pelo idioma, com as mensagens já
  existentes `validation.dateRequired` e de fora do mês, e uma nova `validation.dateInvalid`.
- O texto de ajuda `dateHint` continua.

**Rationale**: o formato do `<input type="date">` nativo é decidido pelo navegador e não pode ser
forçado. É essa a causa do "mês primeiro". Com um campo de texto, o formato fica sob controle do app.
O `input` nativo escondido mantém o calendário sem dependência nova.

**Alternatives considered**:

- `react-day-picker` com o `Calendar` do shadcn num `Popover`: visual próprio, mas é dependência
  nova e mais código.
- Mudar `lang` do input: os navegadores ignoram.
- Só texto, sem calendário: piora a escolha no celular.

---

## R3. `/planning` com gastos essenciais e livres em sequência, igual a `/planning/couple`

**Decision**:

- O corpo de `CouplePlanGroup` (`src/features/couple-planning/components/couple-plan-page/couple-plan-group.tsx`)
  vira um componente de apresentação reutilizável, `PlanItemsGroup`, em
  `src/features/couple-planning/components/plan-items-group.tsx`. Ele mostra título com ponto,
  `wishPicker` opcional na linha do título, `PlannedItemForm`, `PlannedItemList` com
  `DeleteConfirmDialog`, a mensagem de erro e o total. Recebe as gravações por props:
  `onCreate(item)`, `onUpdate(id, values)` e `deleteAction(id)`, todas `() => Promise<ActionResult>`.
- `CouplePlanGroup` passa a só ligar as actions do casal ao `PlanItemsGroup`.
- Um novo `PersonalPlanGroup` (`src/features/expenses/components/personal-plan-group.tsx`) liga as
  actions individuais já existentes:
  - `createExpense` com `{ name, amountCents, categoryId, part }`;
  - `updateExpense` com nome e valor novos, mantendo `categoryId` e `part` do gasto;
  - `deleteExpense`.
- O `ExpenseSection` (`src/features/expenses/components/expense-section.tsx`) troca o
  `PresentPartPanel` por duas partes em sequência, essenciais e depois livres. Cada uma tem:
  - o `PartBudget` da parte, que continua;
  - a linha bloqueada `CoupleShareRow`, quando há parte do casal maior que 0;
  - o `PersonalPlanGroup`.
- Deixam de ser usados e são removidos, com os testes deles: `PresentPartPanel`, o modo `edit` do
  `ExpenseForm` (se mais nada o usar), `ExpenseList` e a chave `planning.part` de
  `useLocaleSwitchCarry`.
- Itens da listagem: igual ao casal. São ícone com tooltip, nome e valor; editar muda nome e valor,
  e apagar pede confirmação.
- **Divergência registrada**: o individual mantém o `PartBudget` de cada parte e a linha "Gastos do
  Casal", que o casal não tem. São informações do orçamento individual (features 006, 007 e 015),
  não do formulário nem da listagem.
- **Consequência**: no individual, editar um gasto deixa de permitir trocar categoria e parte, como
  já é no casal. Para isso, apaga-se e cadastra-se de novo.

**Rationale**: o pedido é "idêntico ao do casal" para formulários e itens. Reaproveitar o mesmo
componente garante isso e evita duas cópias.

**Alternatives considered**:

- Manter `ExpenseForm` e `ExpenseList` e só reestilizar: duas implementações que voltariam a
  divergir.
- Mover o individual para a action do casal: são tabelas e regras diferentes.

---

## R4. "Adicionar da lista de desejos" discreto, na linha do título

**Decision**:

- O gatilho do `WishPicker` (`src/features/wishlist/components/wish-picker.tsx`) deixa de ser
  `Button variant="outline"` e vira um `button` de texto com:
  - `inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground`;
  - `hover:text-foreground focus-visible:text-foreground` e anel de foco visível;
  - ícone `Gift` em `size-4` e `ChevronDown` em `size-3.5`;
  - nenhum fundo nem borda.
- O menu (`DropdownMenuContent`) fica igual, com `align="end"` para abrir alinhado à direita do
  gatilho.
- Posição: os grupos de gastos livres passam a ter o cabeçalho
  `flex items-center justify-between gap-2`, com o título à esquerda e o `wishPicker` à direita.
  - Vale para `PlanItemsGroup` (R3), nas páginas `/planning` e `/planning/couple`.
  - Vale para `PlannedGroup` (`src/features/couple-planning/components/planned-group.tsx`), nas
    etapas `/personal-planning/expenses` e `/couple-planning/expenses`.
  - Em tela estreita, o título quebra linha (`min-w-0`) antes do gatilho sair da tela.
- "Branco no hover" é `text-foreground`: branco no tema escuro e tinta escura no claro, onde branco
  não teria contraste.

**Rationale**: atende ao pedido, mantém o alvo de 44 px e o foco visível, e usa só tokens.

---

## R5. Botão "Adicionar" alinhado aos campos

**Decision**:

- Causa: o botão tem `tablet:mt-6.5` (26 px), mas o rótulo tem `text-sm leading-none` (14 px) mais
  `gap-1.5` (6 px), o que soma 20 px. Botão e campos já têm `h-11`.
- Correção em `PlannedItemForm` e no `EditRow` de `PlannedItemList`: o botão fica numa coluna
  `flex flex-col gap-1.5` com um rótulo-espaçador invisível.
  - O espaçador é `<span aria-hidden className="invisible text-sm leading-none">` com o mesmo
    texto de altura.
  - O espaçador e o `mt` só existem a partir de `tablet:`.
  - O alinhamento acompanha o rótulo se o tamanho da fonte mudar.

**Alternatives considered**: trocar para `tablet:mt-5`. Funciona hoje, mas é um número mágico que
quebra se o rótulo mudar.

---

## R6. Listagens só com o nome e ícones de categoria sempre com tooltip

**Decision**:

- `PlannedItemList` perde a linha com o nome da categoria. O `CategoryIcon` vira
  `CategoryIconTooltip`.
- `CategoryIconTooltip` também substitui o `CategoryIcon` em:
  - `goal-list.tsx`;
  - `wish-list.tsx` (novo, R8);
  - qualquer outro uso restante (`expense-list.tsx` sai em R3).
- `CategoryIconTooltip` (`src/components/category-icon-tooltip.tsx`) ganha `cursor-default` no
  botão. A regra `cursor: pointer` de `@layer base` em `globals.css` perde para o utilitário.

---

## R7. Gráficos sem o botão "Juntos"

**Decision**:

- `CoupleMonthOverview` (`src/features/couple-home/components/couple-month-overview.tsx`), usado na
  Home do casal e no `/control/couple`, deixa de passar `together` ao `SeriesUsageBar`. A prop
  `together` e o tipo `UsageLegendOnly` saem de
  `src/features/control/components/series-usage-bar.tsx` se não houver outro uso.
- O `toggle` já devolve `null` ao clicar na pessoa ativa. Sem pessoa ativa, o `CouplePeopleChart`
  já desenha as duas pessoas e a curva Juntos.
- O `aria-pressed` nos nomes continua como sinal de seleção não só por cor (FR-012).

---

## R8. Desejos com categoria

**Decision**:

- `wishes.category_id` e `couple_wishes.category_id` são `uuid NOT NULL`, com FK para `categories`
  `ON DELETE RESTRICT`, igual a `expenses` e `couple_expenses`. Detalhes em
  [data-model.md](data-model.md).
  - Com `RESTRICT`, uma categoria em uso não pode ser apagada. Assim, o edge case "categoria deixa
    de existir" não acontece, como nos gastos.
- Migração escrita à mão em `prisma/migrations/<timestamp>_wish_categories/migration.sql`:
  1. Insere "Vestuário" e "Outros" com `ON CONFLICT (name) DO NOTHING`.
  2. Adiciona as colunas como `NULL`.
  3. Preenche os desejos existentes com o id de "Outros".
  4. Aplica `SET NOT NULL` e as FKs.
  - Nada é aplicado sem pedir: a memória do projeto diz que o `.env.local` aponta para o banco
    remoto.
- Actions e schemas (`src/features/wishlist/`):
  - `createWishSchema` e o schema de edição recebem `categoryId` obrigatório (`validation.categoryMissing`).
  - `createWish` e `updateWish` validam com `categoryExists`.
  - `addWishToPlanning` usa `wish.categoryId` em vez de `getOtherCategoryId()`. Se `getOtherCategoryId`
    e `OTHER_CATEGORY_NAME` ficarem sem uso, saem.
  - `WishItem` (queries) ganha `categoryId` e `categoryName`.
  - Nas etapas, o `PlannedGroup` usa `wish.categoryId` e `wish.categoryName` no `append`, em vez de
    procurar "Outros".
- Tela:
  - `WishForm` ganha o `CategorySelect` obrigatório.
  - `WishForm` perde o parágrafo `wishlist.urlHint`, "Ao clicar no desejo…", e o `aria-describedby`
    dele.
  - `WishList` mostra o `CategoryIconTooltip` no início do item.
  - O link do nome perde `underline underline-offset-4`; o ícone `ExternalLink` e o texto `sr-only`
    continuam.
  - A página `/wishlist` passa a buscar as categorias (`getCategoryOptions` de `src/features/planning/categories.ts`).

---

## R9. Categoria "Vestuário"

**Decision**:

- Entra no `CATEGORY_NAMES` de `prisma/seed.ts` e na migração de R8.
- Em `src/lib/category-style.ts`, a chave é `clothing` e o ícone é `Shirt` (lucide).
- Novos tokens `--category-clothing` e `--category-clothing-soft` nos dois temas, mapeados em
  `@theme inline`.
  - A cor é anil: claro `#4338ca` sobre `#e0e7ff`; escuro no mesmo padrão dos outros tokens
    escuros.
  - Ficam incluídos em `tests/unit/design/contrast.test.ts`.
- Nome traduzido: `categories.clothing`, "Vestuário" em pt-BR e "Clothing" em en-US.

---

## R10. Cabeçalho e indicadores das listagens do Controle

**Decision**:

- `AppHeader` (`src/features/planning/components/app-header.tsx`):
  - `NAV_LINKS` perde `Icon`.
  - O link ativo perde `border-b-2 border-primary` e fica `font-semibold text-foreground`.
  - O inativo fica `font-normal text-muted-foreground hover:text-foreground`.
  - `aria-current="page"` continua (FR-002, clarificação 3).
  - O `ThemeToggle` (R1) entra antes do `LanguageSwitcher`.
- `ActualExpenseList` (`src/features/control/components/actual-expense-list.tsx`):
  - "Pago por": sai `font-medium text-foreground`, e o texto herda `text-sm text-muted-foreground`
    da linha. O ponto da cor da pessoa continua, sempre com o nome.
  - "Gasto do casal": o ícone `Heart` preenchido vira `HeartHandshake` em `size-3` e `text-primary`,
    o mesmo token do botão "Registrar gasto" (`Button` padrão, `bg-primary`). O texto perde
    `font-medium text-brand-ink` e herda a cor da linha. O ícone é gráfico ao lado de texto, então
    precisa de 3:1, que `--primary` atende nos dois temas.

**Alternatives considered** para o ícone: `Heart` sem preenchimento (é o mesmo desenho, e o pedido
foi outro ícone) e `HeartPlus` (sugere "adicionar").

---

## R11. Testes (Princípio II)

- Unitários novos:
  - `tests/unit/lib/date-input.test.ts`;
  - `tests/unit/lib/theme.test.ts`;
  - `tests/unit/components/theme-toggle.test.tsx`;
  - `tests/unit/components/date-field.test.tsx`;
  - `tests/unit/components/plan-items-group.test.tsx`;
  - `tests/unit/components/personal-plan-group.test.tsx`.
- Unitários atualizados:
  - `app-header`, `wish-form`, `wish-list`, `wish-picker`,
    `expenses-step`, `couple-plan-page`, `planned-item-list`, `actual-expense-form`,
    `actual-expense-list`, `series-usage-bar` e `couple-month-overview`;
  - `category-icon-tooltip`, que passa a verificar `cursor-default`;
  - `category-icon`, que passa a cobrir "Vestuário";
  - os testes de design e de spec citados em R1;
  - os schemas de desejo.
- Removidos com o código: `present-part-panel.test.tsx` e os casos de `ExpenseList` e `ExpenseForm`
  edit que deixarem de existir.
- Teste rastreável da spec: `tests/unit/specs/022-general-adjustments.spec.test.ts`.
- Integração:
  - `tests/integration/wishlist.actions.test.ts`: categoria obrigatória e inexistente, e
    `addWishToPlanning` herdando a categoria, nos escopos individual e casal;
  - `tests/integration/wishlist.migration.test.ts`: colunas `NOT NULL`, FK, "Vestuário" presente e
    desejos antigos em "Outros".
  - Esses testes rodam só no ambiente de teste, não nesta máquina.
