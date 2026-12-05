# Contract: Interface (021)

Não há referência em `docs/design/` para a Lista de Desejos. A página segue o padrão de cards e
listas do Planejamento (`ExpenseList`, `ExpenseForm`) e as abas da Home.

## Cabeçalho (`AppHeader`)

```
[logo]   Planejamento  Lista de Desejos            [idioma] [avatar]     (≥ tablet)

[logo]                                   [idioma] [avatar]               (< tablet)
[ Planejamento ][ Lista de Desejos ]   ← segunda linha, largura total
```

- `<nav aria-label="Navegação principal">` com dois `<Link>`: `localizePath("/")` e
  `localizePath("/wishlist")`. Ícones `CalendarRange` e `Gift`.
- Link atual: `aria-current="page"`, `font-semibold text-foreground` e borda inferior de 2px com o
  token da marca. O indicador não depende só da cor (FR-002).
- Alvos `min-h-11`. Em 360 px, a linha de links divide a largura em duas colunas.
- Prop `current`: `"planning"` (padrão) | `"wishlist"` | `null` (Configurações).

## Página `/wishlist`

```
<AppHeader current="wishlist" />
<main>
  <h1>Lista de Desejos</h1>
  <WishlistShell initialView=…>          ← HomeViewTabs (Casal | Individual), ?view=
    painel Casal:      NoPartnerCard  |  WishPanel scope="couple"
    painel Individual: WishPanel scope="individual"
  </WishlistShell>
</main>
```

### `WishPanel` (Server Component)

- Card com `WishForm mode="create"`: Nome, Valor e Link (opcional, com o texto de ajuda "Ao clicar
  no desejo, o link abre em uma nova aba"). Tem o botão "Adicionar desejo".
- Lista `WishList` (`<ul>`), do mais recente para o mais antigo. Cada linha tem:
  - o nome, que é um `<a href target="_blank" rel="noopener noreferrer">` quando há link, com o
    ícone `ExternalLink` e o texto oculto "(abre em nova aba)". Sem link, é texto simples, sem
    sublinhado nem cursor de link;
  - o selo "No planejamento deste mês" (texto, fundo `muted`, ícone `CalendarCheck`) quando
    `plannedThisMonth`;
  - o valor (`formatMoney`, `tabular-nums`);
  - as ações: `WishForm mode="edit"` (botão lápis que abre a edição na própria linha, como
    `ExpenseForm`) e `DeleteConfirmDialog` (lixeira e confirmação).
- O endereço do link nunca é mostrado (FR-009).
- Vazio: "Sua lista de desejos está vazia." ou "A lista de desejos do casal está vazia.".

### `WishForm` (Client Component, React Hook Form)

- Schema `createWishSchema(locale)` com `zodResolver`. Mostra os erros com `FormFieldError`.
- Envia `createWish` ou `updateWish` com `scope` e trata o resultado com `runAction`: toast de
  sucesso ou erro. Com `NOT_FOUND`, mostra o toast "Este desejo não existe mais" e chama
  `router.refresh()`.

## `WishPicker` (Client Component), nas quatro telas

```
[🎁 Adicionar da lista de desejos ▾]
  ┌───────────────────────────────────────────┐
  │ Camisa listrada                 R$ 120,00 │
  │ Tênis de corrida                R$ 450,00 │
  │   No planejamento deste mês   (desabilitado)
  └───────────────────────────────────────────┘
```

- Props: `wishes: WishItem[]` (com `plannedThisMonth` vindo do servidor), `draftWishIds?: string[]`
  (etapas: os `wishId` já no rascunho), `onPick(wish)` e `pending?`.
- O item fica desabilitado quando `plannedThisMonth` (telas do mês) ou quando o id está em
  `draftWishIds` (etapas: o rascunho manda, porque é ele que será gravado).
- Lista vazia: o texto "Nenhum desejo na lista." e um link "Ir para a Lista de Desejos"
  (`/wishlist?view=couple` ou `?view=individual`).
- Onde aparece:
  1. `/planning`: em `PresentPartPanel`, abaixo do `ExpenseForm`, só quando a parte selecionada é
     `free`. O `onPick` chama `addWishToPlanning({ scope: "individual" })`.
  2. `/planning/couple`: em `CouplePlanGroup` do grupo `free` (prop opcional `wishes`). O `onPick`
     chama `addWishToPlanning({ scope: "couple", month })`.
  3. e 4. `/personal-planning/expenses` e `/couple-planning/expenses`: em `PlannedGroup` do grupo
     `free`, via prop `wishes` de `ExpensesStep`. O `onPick` faz `append({ name, amountCents,
     categoryId: outros.id, categoryName: "Outros", wishId })`, e o form fica "sujo" (aviso de saída
     sem salvar).
- Na etapa, o código `WISH_NOT_FOUND` mostra a mensagem de erro do formulário e chama
  `router.refresh()`.

## Textos novos (pt-BR, com en-US equivalente)

`nav.planning` "Planejamento", `nav.wishlist` "Lista de Desejos", `nav.label`,
`wishlist.title`, `wishlist.tabsLabel`, `wishlist.form.{name,amount,url,urlHint,add,save,cancel}`,
`wishlist.empty.{individual,couple}`, `wishlist.plannedBadge` "No planejamento deste mês",
`wishlist.opensInNewTab`, `wishlist.toast.{created,updated,deleted}`,
`wishlist.picker.{trigger,empty,goToList}`, `wishlist.errors.{urlInvalid,urlTooLong}`,
`errors.{WISH_ALREADY_PLANNED,WISH_NOT_FOUND}`.
