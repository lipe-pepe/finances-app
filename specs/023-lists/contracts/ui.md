# Contract: Interface

**Feature**: 023-lists. Só tokens do tema. Alvos ≥ 44 × 44 px. Sem rolagem horizontal a partir
de 360 px. Temas claro e escuro.

## Cabeçalho (`AppHeader`)

`AppHeaderSection = "planning" | "lists"`. O link é "Listas" / "Lists" (`nav.lists`) e leva a
`LISTS_PATH`. O resto não muda (feature 022).

## Página `/[lang]/lists`

```text
Listas                                   ← h1 (lists.title); <title> = lists.pageTitle
[ Casal | Individual ]                   ← HomeViewTabs, ?view= (sem mudança)
┌ Card #pending ─────────────────────────────────────────────┐
│ Lista de Pendências                     ← h2               │
│ Gastos essenciais que estão por vir.    ← text-muted       │
│ [Nome          ][Valor   ][Categoria ▾]                    │
│ [Link                              ][+ Adicionar]          │
│ lista (ícone categoria · nome/link · selo · valor · ✎ 🗑)  │
└────────────────────────────────────────────────────────────┘
┌ Card #wish ── Lista de Desejos / "Coisas que você quer comprar." ┐
┌ Card #goal ── Lista de Metas / "Objetivos para guardar dinheiro aos poucos." ┐
│ [Nome          ][Valor total][Categoria (opcional) ▾]      │
│ [+ Adicionar]                                              │
│ lista: sem link; item sem categoria usa o ícone "sem categoria" │
└────────────────────────────────────────────────────────────┘
```

- Cada `Card` tem `id={kind}` e `aria-labelledby` no `h2`, para o link "ir para a lista" dos
  seletores (`/lists?view={scope}#{kind}`).
- Sem parceiro, a aba Casal mostra só o `NoPartnerCard`, como hoje.
- Lista vazia: `lists.sections.{kind}.empty.{scope}`, junto do formulário.

**Placeholders** (`lists.form.{kind}.*`):

| Lista | Nome | Link |
|---|---|---|
| Pendências | Conserto do carro | mecanica.com |
| Desejos | Camisa nova | loja.com/camisa |
| Metas | Apartamento | — |

Em en-US: "Car repair" / "mechanic.com", "New shirt" / "store.com/shirt", "Apartment".

**Rótulo do valor**: "Valor (R$)" nas pendências e nos desejos; "Valor total (R$)" nas metas, no
formulário, na edição e no seletor.

**Edição**: no próprio item, com o mesmo `ListItemForm` (`mode="edit"`) e o mesmo layout.

## Seletor `ListPicker` (as quatro telas de planejamento)

```text
● Gastos essenciais            ☰ Adicionar da lista de pendências ▾
● Gastos livres                ☰ Adicionar da lista de desejos ▾
● Metas                        ☰ Adicionar da lista de metas ▾
```

- Fica na linha do título do grupo, à direita, com o visual discreto da feature 022. O ícone `List`
  é o mesmo nos três, e não há mais ícone de presente (FR-015).
- Cada opção do menu mostra o nome e o valor; nas metas, o valor vem com o rótulo "Valor total".
  Um item já planejado no mês, ou já no rascunho, aparece desabilitado com o selo
  `lists.plannedBadge`, com texto e ícone.
- Sem itens na lista, o menu mostra `lists.picker.empty.{kind}` e o link
  `lists.picker.goToList` → `/lists?view={scope}#{kind}`.

| Tela | Pendências / Desejos | Metas |
|---|---|---|
| `/planning` (individual) | `PlanningListPicker` em `PersonalPlanGroup` → `addListItemToPlanning` | `GoalComposer`: preenche `GoalForm` |
| `/planning/couple` | `PlanningListPicker` em `CouplePlanGroup` → `addListItemToPlanning` | `PlanItemsGroup`: preenche `PlannedItemForm` |
| `/personal-planning/expenses` | `PlannedGroup`: `append` no rascunho | `PlannedGroup`: preenche `PlannedItemForm` |
| `/couple-planning/expenses` | idem | idem |

## Formulário de meta preenchido pela lista

```text
[Apartamento     ][          ][Moradia ▾]   ← valor vazio e com foco
(☰ Da Lista de Metas: Apartamento  ×)       ← chip; × desfaz o vínculo
[+ Adicionar]
```

- Escolher um item faz `reset` de nome e categoria, deixa o valor vazio e põe o foco no valor.
- Enviar sem valor mostra o erro normal de valor obrigatório.
- Enviar com sucesso limpa os campos e o vínculo.
- Escolher outro item troca o vínculo e os campos.
- O chip anuncia o vínculo (`aria-live="polite"`). O botão × tem o rótulo
  `lists.goalLink.remove` e alvo de 44 px.
- Formulário de edição de meta: o seletor não interfere.

## "Total" nas metas planejadas

```text
☰  Apartamento                         R$ 1.500,00  ✎ 🗑
   Total: R$ 300.000,00                ← text-sm text-muted-foreground
```

Aparece em `GoalList` (`/planning`) e em `PlannedItemList` (página do casal e etapas) quando
`listItemTotalCents` não é nulo. O texto vem de `lists.goalTotal` ("Total: {amount}") com
`formatMoney`.
