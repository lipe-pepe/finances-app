# Research: Listas (Pendências, Desejos e Metas)

**Feature**: 023-lists | **Date**: 2026-12-07

Não havia `NEEDS CLARIFICATION` no Technical Context. As decisões abaixo saem da leitura do código
das features 021 (lista de desejos) e 022 (categorias nos desejos) e das clarificações da spec.

## R1. Uma tabela por dono, com o tipo da lista numa coluna

- **Decision**: as tabelas `wishes` e `couple_wishes` são renomeadas para `list_items` e
  `couple_list_items` e ganham a coluna `kind` (enum `list_kind`: `pending`, `wish`, `goal`). Os
  desejos existentes recebem `kind = 'wish'`. Os modelos Prisma passam a ser `ListItem` e
  `CoupleListItem`.
- **Rationale**: as três listas têm os mesmos campos, regras, dono, RLS, ordem, selo e bloqueio
  (FR-006). Uma tabela por dono com `kind` reaproveita tudo isso sem duplicar actions, queries,
  políticas e testes. O nome `wishes` para guardar pendências e metas violaria a clareza dos nomes
  em inglês (Princípio I).
- **Alternatives considered**:
  - Manter `wishes`/`couple_wishes` e só acrescentar `kind`: menos arquivos tocados, mas o nome
    ficaria errado para dois terços dos dados, e o código continuaria falando de "wish" para
    pendências.
  - Quatro tabelas novas (`pending_items`, `goal_items` e as do casal): triplicaria actions,
    queries, RLS e testes de algo que se comporta igual.

## R2. Diferenças entre os tipos: CHECKs no banco e schema por tipo

- **Decision**:
  - `category_id` passa a aceitar nulo, com `CHECK (kind = 'goal' OR category_id IS NOT NULL)`:
    categoria obrigatória em pendências e desejos e opcional em metas (FR-008a).
  - `CHECK (kind <> 'goal' OR url IS NULL)`: meta não tem link (FR-007).
  - O CHECK de URL `^https?://` continua.
  - Na aplicação, `createListItemSchema(locale, kind)` monta o schema do tipo: sem `url` em metas e
    `categoryId` opcional (com `NO_CATEGORY`) só em metas.
- **Rationale**: o banco segura as regras que são da linha, e a validação na tela e no servidor usa
  o mesmo schema (Princípio IV, FR-020 da 021).
- **Alternatives considered**: trigger por tipo, que seria mais código sem ganho, já que um CHECK
  expressa a regra.

## R3. O tipo do item combina com a seção do planejamento: no servidor

- **Decision**: o CHECK `expenses_wish_only_free` (e o do casal) sai. No lugar, as actions buscam o
  item pelo `id`, pelo dono **e pelo `kind`** esperado: `pending` para essenciais, `wish` para
  livres, `goal` para metas. Um item de outro tipo responde `LIST_ITEM_NOT_FOUND`, o mesmo de um
  item alheio. Nas etapas, `refineListItemIds` só confere repetição dentro de cada grupo; o tipo é
  conferido na action, junto com a posse.
- **Rationale**: um CHECK não enxerga outra tabela. Um trigger de verificação cruzada custaria uma
  leitura por linha a cada salvamento de etapa, que recria todos os itens do mês. A action já faz a
  consulta de posse, e acrescentar `kind` ao filtro não custa nada.
- **Alternatives considered**: trigger `BEFORE INSERT` em `expenses`, `couple_expenses`, `goals` e
  `couple_goals`. Rejeitado pelo custo e porque a escrita só passa pelas Server Actions (as tabelas
  de lista só têm RLS de leitura).

## R4. Origem e "Total" nas metas

- **Decision**:
  - `goals` ganha `list_item_id` (FK para `list_items`, `ON DELETE SET NULL`) e
    `list_item_total DECIMAL(12,2)`.
  - `couple_goals` ganha `couple_list_item_id` (FK para `couple_list_items`, `SET NULL`) e
    `list_item_total`.
  - Um CHECK garante que o total só existe com origem gravada na criação:
    `list_item_total IS NULL OR list_item_total > 0`. Não se exige `list_item_id` não nulo junto,
    porque o item pode ser excluído depois (`SET NULL`) e o "Total" continua (clarificação Q2).
  - Índices únicos parciais, como nos gastos: `goals (user_id, month, list_item_id) WHERE
    list_item_id IS NOT NULL` e `couple_goals (couple_planning_id, couple_list_item_id) WHERE
    couple_list_item_id IS NOT NULL`.
- **Rationale**: o "Total" é uma fotografia do valor no momento da gravação (FR-019). Por isso fica
  na meta, não é lido do item. O vínculo serve ao selo e ao bloqueio, como nos gastos (FR-018).
- **Alternatives considered**: ler o total do item a cada exibição. Rejeitado pela clarificação Q2,
  porque mudaria metas de meses passados e sumiria com a exclusão do item.

## R5. De onde vem o valor do "Total"

- **Decision**:
  - Nas telas do mês (`/planning` e `/planning/couple`), a action de criar meta recebe só
    `listItemId`. O servidor lê o item (dono + `kind = 'goal'`) e grava `list_item_total` com o
    valor atual dele. O valor digitado continua sendo o da parcela.
  - Nas etapas de novo planejamento, que apagam e recriam tudo ao salvar, a meta do rascunho leva
    `listItemId` e `listItemTotalCents`. Isso cobre a meta escolhida agora, a meta que já estava
    gravada e a meta copiada do mês anterior (FR-018a). A action confere posse e tipo do item. O
    total é validado como valor (inteiro de 1 até o máximo) e gravado como veio.
- **Rationale**: nas etapas, o total de uma meta copiada é o da meta original, não o atual do item.
  Então o rascunho precisa carregá-lo. O dado afeta só a exibição do próprio dono, e o valor é
  validado no servidor.
- **Alternatives considered**: o servidor recalcular o total nas etapas. Rejeitado, porque
  perderia a fotografia das metas copiadas e das já gravadas.

## R6. Endereço `/lists` e redirecionamento de `/wishlist`

- **Decision**: a página passa para `src/app/[lang]/lists/page.tsx`. O endereço antigo vai por
  `redirects()` em `next.config.ts`: `{ source: "/:lang/wishlist", destination: "/:lang/lists",
  permanent: true }`, igual ao redirecionamento de `/profile` da feature 020. A documentação do
  Next (`node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/redirects.md`)
  confirma que a query (`?view=`) é repassada ao destino (FR-002). Sem idioma no endereço, o
  `proxy.ts` acrescenta o idioma antes.
- **Rationale**: o padrão já existe no projeto e não precisa de página só para redirecionar.
- **Alternatives considered**: manter `wishlist/page.tsx` chamando `redirect()`. Seria mais um
  arquivo e uma renderização.

## R7. Pasta e nomes no código

- **Decision**: `src/features/wishlist` vira `src/features/lists`. Nomes novos:
  - `ListKind` (`"pending" | "wish" | "goal"`)
  - `ListScope` (antes `WishScope`)
  - `ListItem` (tipo da tela, antes `WishItem`)
  - `getListItems`, `createListItem`, `updateListItem`, `deleteListItem`
  - `addListItemToPlanning` (pendências e desejos)
  - Componentes `ListsShell`, `ListsPanel`, `ListSection`, `ListItemForm`, `ListItemList`,
    `ListPicker` e `PlanningListPicker`
  - Rotas `LISTS_PATH = "/lists"` e `LISTS_ROUTE = "/[lang]/lists"`
  - Códigos de erro `LIST_ITEM_ALREADY_PLANNED` e `LIST_ITEM_NOT_FOUND`
  - Campos de origem `listItemId` no rascunho e nas actions, e `listItemTotalCents` nas metas
- **Rationale**: o nome segue o que a coisa passa a ser (Princípio I). Como a feature mexe em
  todos esses arquivos de qualquer jeito, renomear agora custa pouco a mais.

## R8. Um seletor só, com o tipo e o comportamento escolhidos por quem usa

- **Decision**: `ListPicker` recebe `kind`, `scope`, `items`, `draftIds?` e `onPick`.
  - O texto do gatilho vem de `lists.picker.trigger.{kind}`.
  - O ícone é sempre `List` (lucide-react), e `Gift` sai (FR-015).
  - Nas metas, o valor no menu aparece como "Valor total" (`lists.picker.totalAmount`, FR-008).
  - O link de lista vazia vai para `/lists?view={scope}#{kind}`, levando à seção certa (FR-020).
    Cada seção tem `id` igual ao tipo.
  - Quem usa decide o que acontece ao escolher. `PlanningListPicker` grava na hora (pendência ou
    desejo, telas do mês). `PlannedGroup` acrescenta ao rascunho (etapas). Nas metas, a escolha
    preenche o formulário (R9).
- **Rationale**: é o mesmo componente da 021, só sem o tipo fixo; o visual fica idêntico (FR-013).

## R9. Escolher uma meta preenche o formulário

- **Decision**: os dois formulários de nova meta ganham a prop `prefill`. Um é o `GoalForm`, em
  `/planning`. O outro é o `PlannedItemForm`, usado nas metas da página do casal e nas duas etapas.
  A prop tem o formato `{ token, name, categoryId, listItem: { id, name, totalCents } }`.
  - A cada `token` novo, o formulário faz `reset({ name, amount: "", categoryId })` e
    `setFocus("amount")`.
  - Guarda o vínculo num estado do formulário e mostra um chip "Da Lista de Metas: <nome> ×".
  - Clicar no × desfaz o vínculo sem apagar os campos.
  - Enviar com sucesso limpa tudo, inclusive o vínculo.
  - Escolher outro item troca o vínculo (FR-018).
  - O chip deixa o vínculo visível e removível. A spec fala em "limpar o formulário", e o
    `PlannedItemForm` não tem botão de limpar.
  - O `token` (contador) permite escolher o mesmo item duas vezes seguidas.
  - O estado de prefill fica num wrapper cliente pequeno que contém o seletor e o formulário:
    `GoalComposer` em `/planning`. Em `PlanItemsGroup` e `PlannedGroup`, o próprio componente, que
    já é cliente, guarda esse estado.
- **Rationale**: o RHF continua dono do formulário (Princípio IV), sem `useState` por campo.
  `reset` e `setFocus` são a API do RHF para isso.
- **Alternatives considered**: abrir um diálogo pedindo o valor. Rejeitado, porque a spec pede o
  formulário da própria seção.

## R10. "Total: <valor>" nas listas de metas

- **Decision**:
  - `GoalItem` (planejamento individual), `CouplePlanPageItem` e `CoupleGoalItem` (etapas) ganham
    `listItemId` e `listItemTotalCents: number | null`.
  - `GoalList` (servidor) e `PlannedItemList` (cliente) mostram, abaixo do nome,
    `<span class="text-sm text-muted-foreground">` com `t("lists.goalTotal", { amount })`, quando
    o total existe.
  - `formatMoney` já usa a moeda e o formato do perfil.
- **Rationale**: FR-019; `muted-foreground` é o token de texto secundário e já passa AA nos dois
  temas.

## R11. Selo e bloqueio nas três listas

- **Decision**: `getListItems(userId, scope, month)` devolve `Record<ListKind, ListItem[]>` com
  `plannedThisMonth`. A origem vem de três leituras em paralelo:
  - gastos com `list_item_id` no mês (pendências e desejos)
  - metas com `list_item_id` no mês
  - a lista em si
  
  No casal, as mesmas leituras pelo `couple_planning` do mês. Os seletores e as etapas continuam com
  a regra da 021: nas etapas, manda o rascunho (`draftIds`).
- **Rationale**: a página mostra as três listas de uma vez, e uma leitura de itens por dono serve
  às três seções.

## R12. Página `/lists`

- **Decision**: as abas Casal e Individual de hoje (`ListsShell`, antes `WishlistShell`), e em cada
  aba as três `ListSection` em sequência: pendências, desejos, metas (FR-003). Cada seção é um
  `Card` com `h2`, a descrição (`lists.sections.{kind}.description`), o `ListItemForm` e o
  `ListItemList`.
  - Layout do formulário (FR-011): grade `tablet:grid-cols-[1fr_9rem_12rem]` para Nome, Valor e
    Categoria. Abaixo, linha `tablet:flex-row` com Link (`flex-1`) e o botão. Nas metas, só o
    botão, alinhado ao início.
  - Abaixo de `tablet`, tudo empilha.
- **Rationale**: a página continua com as abas da Home (021, FR-005), e o layout pedido cabe na
  grade usada nos formulários atuais.

## R13. Textos e idiomas

- **Decision**: o namespace `wishlist.*` vira `lists.*`, com subchaves por tipo:
  - `lists.sections.{kind}.{title,description,empty.{scope}}`
  - `lists.form.{kind}.{namePlaceholder,urlPlaceholder,amount,add}`
  - `lists.picker.trigger.{kind}`
  
  `nav.wishlist` vira `nav.lists` ("Listas" / "Lists"). Os textos ficam em pt-BR e en-US (FR-021).
  As descrições em pt-BR são as da clarificação Q1. Em en-US:
  - "Essential expenses coming up."
  - "Things you want to buy."
  - "Goals to save money for little by little."
- **Rationale**: um namespace por tipo evita `if` de texto nos componentes.

## R14. Migração e ambiente

- **Decision**: uma migração escrita à mão,
  `prisma/migrations/20261207000000_lists/migration.sql`, com:
  - `CREATE TYPE list_kind`
  - `ALTER TABLE … RENAME TO`
  - `RENAME COLUMN` (`wish_id` → `list_item_id`, `couple_wish_id` → `couple_list_item_id`)
  - `RENAME CONSTRAINT` e `ALTER INDEX … RENAME` para os nomes que o Prisma geraria (sem
    divergência no próximo `migrate diff`)
  - `ALTER POLICY … RENAME`
  - a coluna `kind` preenchida com `'wish'`
  - os CHECKs novos, as colunas novas em `goals` e `couple_goals`, os FKs e os índices parciais
  
  O schema Prisma é ajustado para bater exatamente (conferido com `prisma migrate diff` contra o
  schema, sem banco).
- **Rationale**: renomear preserva os dados e os vínculos dos desejos (FR-010, SC-005). O RLS segue
  a tabela renomeada.
- **Ambiente**: não há Supabase local. A migração e os testes de integração não rodam aqui e **não**
  devem ser aplicados no banco remoto sem pedir ao usuário. A validação local é `prisma validate`,
  `prisma generate`, o `migrate diff` sem banco, `tsc`, lint e os testes unitários.
