# Research: Lista de Desejos (021)

Decisões técnicas da feature. Cada item diz o que foi escolhido, por quê e o que foi descartado.

## R1. Duas tabelas: `wishes` e `couple_wishes`

- **Decision**: desejo individual em `wishes` (dono `user_id`) e desejo do casal em `couple_wishes`
  (dono `couple_id`, mais `created_by`).
- **Rationale**: segue o padrão do projeto (`expenses`/`couple_expenses`,
  `actual_expenses`/`couple_actual_expenses`). O RLS e o filtro do Prisma ficam simples, um dono por
  tabela. A ligação do gasto com o desejo também fica tipada: `expenses.wish_id → wishes` e
  `couple_expenses.couple_wish_id → couple_wishes`.
- **Alternatives**: uma tabela com `user_id` ou `couple_id` (CHECK de exatamente um). Foi descartada
  porque exigiria políticas com `OR` e uma FK do gasto que aceitaria um desejo do dono errado.

## R2. Desfazer e refazer o casal sem regra nova

- **Decision**: `couple_wishes.couple_id` aponta para `couples`, com `ON DELETE CASCADE`. Nenhuma
  política ou ação nova trata a dissolução.
- **Rationale**: a feature 020 desfaz o casal apagando os membros e mantendo a linha de `couples`, e
  a reativação reaproveita o mesmo `couple_id`. O acesso parte de `getCoupleContext(userId)`, que
  devolve null sem 2 membros, e do RLS por `my_couple_id()`. Com isso os desejos somem ao desfazer e
  voltam ao refazer sozinhos (FR-029).
- **Alternatives**: copiar os desejos para as pessoas ao desfazer. Foi descartada porque contraria a
  regra da 020.

## R3. Origem do gasto e bloqueio de repetição no mês (FR-033, FR-034)

- **Decision**:
  - `expenses.wish_id uuid NULL` com FK para `wishes(id) ON DELETE SET NULL`, mais o índice único
    parcial `(user_id, month, wish_id) WHERE wish_id IS NOT NULL`.
  - `couple_expenses.couple_wish_id uuid NULL` com FK para `couple_wishes(id) ON DELETE SET NULL`,
    mais o índice único parcial `(couple_planning_id, couple_wish_id) WHERE couple_wish_id IS NOT
    NULL`. O planejamento do casal já é por mês.
  - Um CHECK garante que só gastos `free` tenham origem (`part = 'free'` em `expenses` e
    `"group" = 'free'` em `couple_expenses`).
- **Rationale**: o selo é uma consulta direta, "gastos do mês atual com origem não nula". O índice
  único resolve a corrida entre as duas pessoas do casal (edge case): a segunda inserção dá P2002,
  e a action devolve `WISH_ALREADY_PLANNED`. `SET NULL` mantém o gasto quando o desejo é excluído.
  Editar o gasto não toca na origem, então o selo continua enquanto o gasto existir.
- **Alternatives**: marcar no desejo o "último mês planejado". Foi descartada porque não sabe
  quando o gasto é excluído nem quando o mês vira.

## R4. Categoria "Outros"

- **Decision**: constante `OTHER_CATEGORY_NAME = "Outros"` em `src/lib/category-style.ts`, onde o
  nome já mapeia o ícone. No servidor, `getOtherCategoryId()` (em `src/lib/category.ts`, com
  `cache`) busca a categoria pelo nome único. Nas etapas de novo planejamento, o cliente acha o id
  na lista `categories` que a página já recebe. Se a categoria não existir, a action devolve
  `fieldError("categoryId", MISSING_CATEGORY_MESSAGE)` e o seletor mostra o erro.
- **Rationale**: `categories.name` é único e "Outros" vem do seed. Assim nenhum id é guardado no
  código.
- **Alternatives**: uma coluna `is_default` em `categories`. Foi descartada por ser schema a mais
  para um único valor.

## R5. Link: normalização e segurança

- **Decision**: `wishUrlSchema` (Zod) faz, em ordem:
  1. `trim`;
  2. vazio vira `null`;
  3. começa com `http://` ou `https://` (sem diferença de maiúsculas): mantém;
  4. começa com um esquema (`^[a-z][a-z0-9+.-]*:` seguido de algo que não é dígito, ex.:
     `javascript:`, `mailto:`, `ftp:`): recusa com `wishlist.errors.urlInvalid`;
  5. senão, prefixa `https://`;
  6. `new URL()` precisa funcionar, e o host precisa ter ponto ou ser `localhost`;
  7. no máximo 2048 caracteres.

  Na tela, o desejo com link é um `<a target="_blank" rel="noopener noreferrer">`, e o texto do
  link é o nome do desejo.
- **Rationale**: atende o edge case do link sem protocolo e impede `javascript:`, porque o schema
  roda de novo no servidor. `noopener` evita que a aba aberta controle a página do app.
  `loja.com:8080/x` é tratado como host com porta, pois depois dos `:` vem dígito.
- **Alternatives**: aceitar qualquer string e validar só no render. Foi descartada porque deixaria
  dado inválido no banco.

## R6. Valor e nome

- **Decision**: reaproveitar `nameSchema` (1–100 caracteres) e `createAmountSchema(locale)` (string
  no formato do idioma, convertida para centavos, entre 0 e `MAX_AMOUNT_CENTS`). No banco ficam
  `VARCHAR(100)` e `DECIMAL(12,2)`, com CHECK `> 0 AND <= 999999999.99`, como `actual_expenses`.
- **Rationale**: o desejo vira gasto sem conversão (FR-017 e FR-018 iguais aos dos gastos).

## R7. Ações de escrita: Server Actions, sem RLS de escrita

- **Decision**: toda escrita passa por Server Actions em `src/features/wishlist/actions.ts`, com
  `authenticatedAction`. O RLS só libera leitura: `wishes` para o dono e `couple_wishes` para os
  membros via `my_couple_id()`. Não há políticas de INSERT, UPDATE nem DELETE (padrão de
  `couple_actual_expenses`).
- **Rationale**: Princípio V. O Prisma ignora o RLS, então cada ação filtra pelo dono, `userId` ou
  `coupleId` de `getCoupleContext`. O `updateMany`/`deleteMany` com o dono no `where` devolve
  `NOT_FOUND` para desejo alheio ou já excluído (edge case da exclusão concorrente).

## R8. Adicionar ao planejamento: uma action por tela gravada na hora, o rascunho no cliente

- **Decision**:
  - **Telas do mês** (`/planning` e `/planning/couple`): a action
    `addWishToPlanning({ scope, wishId, month })` cria o gasto livre com nome, valor, "Outros" e a
    origem. O caso individual repete as regras de `createExpense` (mês atual). O casal repete as de
    `createCouplePlannedItem`: `resolveConfirmedPlanning`, `position` no fim do grupo `free`.
  - **Etapas de novo planejamento** (`/personal-planning/expenses` e `/couple-planning/expenses`):
    o seletor faz `append` no `useFieldArray` do grupo `free` com `wishId`. Os schemas de item
    (`coupleExpenseItemSchema`) ganham `wishId: uuid | null` opcional. `savePersonalPlannedExpenses`
    e `saveCouplePlannedExpenses` conferem que todo `wishId` é do dono, que só aparece em `free` e
    que não se repete. Depois gravam a origem no `createMany`.
- **Rationale**: FR-024 manda seguir a forma de gravar de cada tela. A etapa recria todos os itens
  ao salvar, então a origem precisa viajar no rascunho, como `categoryId` já viaja.
- **Alternatives**: gravar o desejo direto no banco também nas etapas. Foi descartada porque
  quebraria o rascunho e o aviso de saída sem salvar.

## R9. "Copiar dados anteriores" e a origem

- **Decision**: as listas lidas para a etapa (`readExpensesLists` e a leitura do individual) passam
  a trazer `wishId`. Ao copiar o mês anterior, a origem vai junto, e o desejo excluído já é `null`
  pelo `SET NULL`.
- **Rationale**: o gasto copiado continua sendo "o gasto que veio daquele desejo". Com a origem, o
  desejo fica desabilitado no seletor e não duplica no novo mês (FR-034).

## R10. Seletor no planejamento: `DropdownMenu`

- **Decision**: o componente cliente `WishPicker` usa o `DropdownMenu` que já existe
  (`src/components/ui/dropdown-menu.tsx`, Radix). O gatilho é um botão "Adicionar da lista de
  desejos" com ícone `Gift`. Cada item mostra nome e valor. O desejo já planejado aparece
  `disabled`, com o texto "No planejamento deste mês". A lista vazia mostra um item com o texto e um
  link para `/wishlist`. O conteúdo tem altura máxima e rolagem.
- **Rationale**: o Radix Menu já dá teclado (setas, Enter, Esc), foco, itens desabilitados e alvos
  `min-h-11`, e um toque escolhe o desejo (SC-002: abrir + escolher = 2 toques).
- **Alternatives**: `Sheet` ou `Select`. O `Sheet` é pesado para uma lista curta. O `Select` guarda
  um valor, e aqui a escolha é uma ação.

## R11. Página `/wishlist` e abas

- **Decision**: rota `src/app/[lang]/wishlist/page.tsx` (Server Component). As abas reaproveitam
  `HomeViewTabs` e a regra `parseHomeView` com `?view=` (FR-005), num shell cliente mínimo,
  `WishlistShell`, que só guarda a aba. Os dois painéis são renderizados no servidor e passados como
  `ReactNode`, como `PlanningTabs`. `HomeViewTabs` ganha `ariaLabel` opcional. `leading` fica vazio
  porque não há mês.
- **Rationale**: mesmo visual, teclado e endereço das abas da Home sem duplicar o componente
  (Princípio III: o cliente só troca a aba).

## R12. Links do cabeçalho

- **Decision**: `AppHeader` ganha a prop `current?: "planning" | "wishlist" | null`, padrão
  `"planning"`. A página `/wishlist` passa `"wishlist"` e as Configurações passam `null`. Os links
  são `<Link>` com `aria-current="page"` no atual e um indicador além da cor (sublinhado grosso e
  peso semibold). Abaixo de `tablet`, a `<nav>` vai para uma segunda linha de largura total
  (`order-last w-full`), com os dois links lado a lado e alvos `min-h-11`.
- **Rationale**: o cabeçalho é Server Component e não usa `usePathname` (Princípio III). As 15
  páginas que já usam `<AppHeader />` ficam com "Planejamento" ativo sem mudança, e só as páginas
  fora da área de planejamento passam a prop.
- **Alternatives**: detectar a rota no cliente. Foi descartada por exigir `"use client"` no
  cabeçalho.

## R13. Revalidação

- **Decision**: nova `WISHLIST_PATH = "/wishlist"` e `WISHLIST_ROUTE = "/[lang]/wishlist"`.
  - Criar, editar e excluir desejo revalida `WISHLIST_ROUTE`, `PLANNING_ROUTE`,
    `COUPLE_PLAN_PAGE_ROUTE` e, com `"layout"`, `PERSONAL_PLANNING_ROUTE` e `COUPLE_PLANNING_ROUTE`,
    porque os seletores mostram a lista.
  - `addWishToPlanning` revalida o mesmo que `createExpense` e `createCouplePlannedItem`, mais
    `WISHLIST_ROUTE` (selo).
  - Salvar as etapas passa a revalidar também `WISHLIST_ROUTE`.

## R14. Ordem e volume

- **Decision**: lista por `created_at DESC`, sem paginação, com índices `(user_id, created_at)` e
  `(couple_id, created_at)`. O total de cada aba não é exibido (não pedido).
- **Rationale**: o volume é pessoal, dezenas de itens.

## R15. Next.js desta versão

- **Decision**: antes de implementar a rota nova e o `Link` com `aria-current`, consultar
  `node_modules/next/dist/docs/` (AGENTS.md). Nenhuma API nova é usada além das que o projeto já usa
  (`searchParams` como Promise, Server Actions e `revalidatePath`).
