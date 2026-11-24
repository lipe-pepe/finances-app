# Contract: Interface

**Feature**: `012-couple-new-planning` | Design: `docs/design/new-planning/` (divergências em
[research.md](../research.md), R11)

Componentes em `src/features/couple-planning/components/`. Textos em `couplePlanning.*` nos dois
dicionários (feature 008). Todos os Client Components têm o comentário que justifica o
`"use client"` (Princípio III).

| Componente | Tipo | Responsabilidade |
|---|---|---|
| `CouplePlanningLayout` | Server | `AppHeader`, título "Planejamento de <mês>", `PlanningStepper`, área da etapa |
| `PlanningStepper` | Server | `<ol>` com 3 etapas; atual `aria-current="step"`, contorno da marca e número; concluídas com check e `Link`; futuras em cinza, sem link; linha na cor da marca até a atual |
| `StepFooter` | Client | aviso com ícone de informação + botões da etapa; botão em carregamento (`aria-busy`, desativado) durante o envio |
| `IncomeStep` | Client | formulário RHF da etapa (R2): dois `PersonIncomeBlock`, `CoupleIncomeTotal`, guard de não salvos, Salvar → `saveCoupleIncomes` → `reset` → `router.push(expenses)` |
| `PersonIncomeBlock` | Client | avatar (contorno cinza, R11), primeiro nome, `CopyPreviousButton`, formulário de ganho (Nome, Valor, Adicionar verde), `PlannedItemList` sem ícones, "Receita total" |
| `CoupleIncomeTotal` | Client | card de borda verde: total, frase, `ProportionBar` e legenda "<nome> <n>% · <valor>" |
| `ProportionBar` | Client | barra com um trecho por pessoa (`tone` por prop; hoje dois cinzas, R11), `role="img"` com `aria-label` com nomes e porcentagens |
| `ExpensesStep` | Client | formulário RHF da etapa: `MomentCard` Presente (essenciais, livres) e Futuro (metas), guard, Salvar → `saveCouplePlannedExpenses` → `router.push(review)` |
| `MomentCard` | Client | faixa da cor do momento (laranja / azul), descrição, `CopyPreviousButton` (substitui as listas do card) |
| `PlannedGroup` | Client | ponto de cor do grupo, formulário (Nome, Valor, Categoria [opcional nas metas], Adicionar), `PlannedItemList` com ícone da categoria, total |
| `PlannedItemList` | Client | itens com **Editar** (Nome e Valor no próprio item, Cancelar e Salvar) e **Apagar**; vazio → frase do bloco |
| `CopyPreviousButton` | Client | botão só texto + ícone; sem dados anteriores → aviso `role="status"` no bloco |
| `ReviewStep` | Client | cards de renda e de planejado (com **Editar** como links), "Divisão entre o casal", alerta "Planejado acima da renda", Voltar (link) e Confirmar → `confirmCouplePlanning` → `router.push("/?view=couple")` |
| `CoupleSplitCard` | Server | faixa (cinza, R11), porcentagem, "Parte de <nome> no planejado", "Restante da renda de <nome>" (negativo em vermelho e com "−") |
| `UnsavedChangesDialog` | Client | `AlertDialog` do guard (R6): título, texto, "Sair sem salvar" e "Continuar editando" |
| `CouplePlanningCard` (em `features/couple/components`) | Client | na aba Casal, abaixo do casal: "Faça o planejamento de <mês>" + **Planejar**, ou **Acessar planejamento** (R10) |

## Acessibilidade e layout

- Indicador de etapas: `nav` com `aria-label` "Etapas do planejamento"; etapas futuras com
  `aria-disabled="true"`.
- Erros de salvamento e avisos de cópia: `role="alert"` / `role="status"`.
- Formulários com `Label` e `FormFieldError` (padrão do projeto); botões com alvo ≥ 44 × 44 px.
- Desktop: blocos de pessoa lado a lado e formulários em uma linha; < `tablet`: empilhados, com
  quebra de linha; sem rolagem horizontal a partir de 360 px; claro e escuro.
