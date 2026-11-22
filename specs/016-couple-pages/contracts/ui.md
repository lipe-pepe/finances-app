# Contract: Interface das páginas do casal

Textos novos nas chaves indicadas, em `pt-BR` e `en-US` (FR-018). Os valores de exemplo são pt-BR.

## Planejamento do casal — `/{lang}/planning/couple[?tab=present|future]`

- Sem mudança visual (spec 015, FR-015c). `?tab=future` abre Momento Futuro; ausente, `present` ou
  qualquer outro valor (inclusive repetido) abre Momento Presente; a página nunca quebra (FR-001).
- Trocar de aba usa `history.replaceState` com `buildCouplePlanTabUrl` (FR-004).
- `parseCouplePlanTab`, `COUPLE_PLAN_TABS` e `CouplePlanTab` vêm de `src/lib/couple-plan-tab.ts`.

## Controle do casal — `/{lang}/control/couple`

Server Component; `AppHeader` + `main` com o mesmo layout do Controle individual.

| Estado | O que aparece |
|--------|---------------|
| sem casal | redireciona para `/{lang}/?view=individual` |
| casal, mês não confirmado | título da página + `UnplannedMonthCard` com destino ao fluxo do casal |
| casal, mês confirmado | título + `CoupleControlDashboard` à esquerda; card "Registrar gasto do casal" com `ActualExpenseForm target="couple"` à direita (≥ 720 px); abaixo de 720 px, `RegisterExpenseButton target="couple"` abrindo o painel |

Título: `coupleControl.title` → "Controle do casal".

### CoupleControlDashboard (cliente)

Mesmo desenho do `ControlDashboard`, nesta ordem:

1. Cabeçalho: mês (`formatMonth(today)`), **filtro de quem pagou** e seletor de categoria.
2. `MonthOverview` com os gastos filtrados por quem pagou e categoria, os limites do casal e
   `percentBase="limit"`.
3. Lista "Gastos do mês" (`ActualExpenseList` com `couple={{ people }}`).

Ordem dos filtros: quem pagou → categoria → parte. Os limites nunca mudam com os filtros.

### PayerFilter (cliente)

- `role="group"` com `aria-label` = `coupleControl.payerLabel` ("Quem pagou").
- Três botões alternáveis (`aria-pressed`), mínimo 44 × 44 px: `coupleControl.allPayers` ("Todos"),
  o usuário e o outro membro. Cada pessoa: ponto com `USER_COLOR_BG_CLASSES[color]`
  (`aria-hidden`) + primeiro nome; o nome sempre visível.
- Começa em "Todos"; não vai para o endereço; sobrevive à troca de idioma.

### ActualExpenseList no modo casal (`couple` presente)

- Cada linha: ícone da categoria, nome, data, categoria (com "Todos"), parte e o **selo de quem
  pagou**: ponto na cor da pessoa + `coupleControl.paidBy` ("Pago por {name}") — nunca só a cor
  (FR-010). Sem o coração.
- Todas as linhas têm lápis e lixeira (qualquer membro, FR-012). O lápis abre a edição inline
  (desktop) ou o painel (celular, `openEdit` liberado no alvo casal). Salvar chama
  `updateCoupleActualExpense`; apagar chama `deleteCoupleActualExpense` após o diálogo de confirmação
  existente.
- `NOT_FOUND` na edição ou exclusão: mensagem genérica e `router.refresh()`.
- Lista vazia: `control.empty` (o mesmo texto do individual).

Sem `couple` (Controle individual): comportamento atual, com coração e sem edição para gastos do
casal (FR-015).

### PartUsageBar

Novo prop `percentBase?: "revenue" | "limit"` (padrão `"revenue"`). Com `"limit"`: tooltip
`parts.percentOfLimit` ("{part} · {percentage}% do limite") e nome acessível `parts.toggleOfLimit`
("{part}, {percentage}% do limite, gasto {spent}").

## Aba Casal da Home

`HomeShortcuts` com `planningHref={COUPLE_PLAN_PAGE_PATH}` e `controlHref={COUPLE_CONTROL_PATH}`:
"Acessar planejamento" → `/{lang}/planning/couple`; "Ver controle completo" → `/{lang}/control/couple`
(FR-017). Na aba Individual, os destinos continuam os individuais.
