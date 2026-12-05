# Implementation Plan: Ajustes gerais

**Branch**: `022-general-adjustments` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/022-general-adjustments/spec.md`

## Summary

Um pacote de ajustes visuais e de fluxo, com uma única mudança de dados.

- **Tema claro/escuro**: o tema passa a ser o atributo `data-theme` no `<html>`.
  - Um script inline no `<head>` aplica, antes da primeira pintura, o tema salvo no `localStorage`
    ou, sem ele, o do sistema. É o padrão do guia do Next instalado.
  - O `ThemeToggle`, no cabeçalho, troca o tema com cross-fade (View Transitions, com transição CSS
    como alternativa) e respeita "reduzir movimento".
- **Datas**: o formulário de gasto real ganha um `DateField` de texto no padrão do idioma
  (DD/MM/AAAA em pt-BR). Um botão abre o calendário nativo escondido, e a action continua recebendo
  ISO.
- **`/planning`**: troca o seletor de parte por "Gastos essenciais" e "Gastos livres" em sequência.
  Usa o mesmo grupo de formulário e lista da página do casal, extraído de `CouplePlanGroup` para
  `PlanItemsGroup`.
- **Desejos**: ganham `category_id NOT NULL` (migração manual, desejos antigos em "Outros"), e o
  gasto criado de um desejo herda a categoria.
- **Ajustes menores**:
  - o "Adicionar da lista de desejos" fica discreto na linha do título;
  - o botão "Adicionar" fica alinhado aos campos;
  - os gráficos perdem o botão "Juntos";
  - o cabeçalho perde ícones e a linha rosa;
  - os indicadores do Controle mudam de estilo;
  - os ícones de categoria ganham tooltip em todo lugar e perdem o cursor de clique;
  - entra a categoria "Vestuário".

## Technical Context

**Language/Version**: TypeScript 5 / Node.js (Next.js 16.4 App Router, React 19.3)

**Primary Dependencies**: Next.js, React Hook Form + Zod, Tailwind CSS 4 + shadcn/ui (DropdownMenu,
Tooltip e Select, já instalados), lucide-react (`Moon`, `Sun`, `Shirt`, `HeartHandshake` e
`CalendarDays`), Prisma Client. **Nenhuma dependência nova.**

**Storage**: Supabase PostgreSQL via Prisma. Colunas novas `wishes.category_id` e
`couple_wishes.category_id`, com FK `RESTRICT`, e uma linha nova em `categories` ("Vestuário"). A
preferência de tema fica em `localStorage`, fora do banco.

**Testing**: Vitest (unitários, componentes e integração)

**Target Platform**: web, celular a partir de 360 px, temas claro e escuro, pt-BR e en-US

**Project Type**: aplicação web (Next.js full-stack)

**Performance Goals**:

- O script de tema é síncrono e pequeno (menos de 1 KB) e não bloqueia de forma perceptível.
- A transição de tema dura no máximo cerca de 300 ms.
- `/wishlist` faz uma leitura a mais (categorias, já em cache por requisição).

**Constraints**:

- O tema não pode piscar ao carregar (SC-004).
- A cor nunca é o único sinal: o link ativo também fica em negrito, e a pessoa selecionada no gráfico
  tem `aria-pressed`.
- Alvos de 44 px e contraste AA nos dois temas.
- A migração não pode ser aplicada sem autorização (banco remoto).

**Scale/Scope**: cerca de 30 arquivos alterados, cerca de 8 novos e 1 migração.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|---|---|---|
| I. Idioma no código | Identificadores em inglês (`ThemeToggle`, `DateField`, `PlanItemsGroup`, `category_id`, `clothing`) e comentários em português | ✅ |
| II. Testes | Unitários para `theme.ts`, `date-input.ts` e os componentes novos ou alterados. Teste rastreável `tests/unit/specs/022-general-adjustments.spec.test.ts`. Integração de `createWish`, `updateWish` e `addWishToPlanning` (categoria) e da migração ([research R11](research.md)) | ✅ |
| III. SSR primeiro | Páginas e `ExpenseSection` continuam no servidor. Os novos `"use client"`, cada um com justificativa, são três: `ThemeToggle` (localStorage e DOM), `DateField` (máscara e `showPicker`) e `PersonalPlanGroup`/`PlanItemsGroup` (gravação com carregamento, como o `CouplePlanGroup` atual). O script de tema é inline, não um componente cliente | ✅ |
| IV. React Hook Form | `DateField` entra via `Controller` no formulário existente. `WishForm` ganha a categoria via `Controller`. `PlannedItemForm` já é RHF. A validação de categoria e data se repete no servidor | ✅ |
| V. Supabase/Prisma | Migração no `prisma/migrations/`, sem `db push`. FK e `NOT NULL` no SQL. RLS sem mudança (as políticas de leitura cobrem a coluna nova; a escrita é só por actions, que filtram pelo dono). O `auth` não é tocado | ✅ |
| VI. Design system | Só tokens: `--category-clothing*` novos nos dois temas e testados no `contrast.test.ts`; hover em `text-foreground`; coração em `text-primary`. O tema passa a ser escolhido pela pessoa e os dois continuam cobertos. O link ativo não depende só de cor (negrito) | ✅ |

**Divergência registrada** (Princípio VI, referência visual): no `/planning` individual, cada parte
mantém o `PartBudget` e a linha "Gastos do Casal", que o `/planning/couple` não tem. Detalhes em
[research R3](research.md).

**Re-check pós-design**: sem violações. Complexity Tracking não se aplica.

## Project Structure

### Documentation (this feature)

```text
specs/022-general-adjustments/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── server-actions.md
│   └── ui.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma                                   # Wish/CoupleWish.categoryId, relações em Category
├── seed.ts                                         # + "Vestuário"
└── migrations/<timestamp>_wish_categories/migration.sql   # NOVO

src/app/
├── globals.css                                     # dark variant por data-theme, bloco escuro, transição, tokens clothing
└── [lang]/
    ├── layout.tsx                                  # script de tema no <head>, suppressHydrationWarning
    └── wishlist/page.tsx                           # busca categorias

src/lib/
├── theme.ts                                        # NOVO: chave, resolveTheme, script inline
├── date-input.ts                                   # NOVO: padrão, format e parse por idioma
├── category-style.ts                               # + clothing/Shirt
└── category.ts                                     # getOtherCategoryId removido se sem uso

src/components/
├── theme-toggle.tsx                                # NOVO (cliente)
├── date-field.tsx                                  # NOVO (cliente)
└── category-icon-tooltip.tsx                       # cursor-default

src/features/
├── planning/components/app-header.tsx              # sem ícones nem borda; ThemeToggle
├── control/components/
│   ├── actual-expense-form.tsx                     # DateField; converte para ISO
│   ├── actual-expense-list.tsx                     # "Pago por" e "Gasto do casal"
│   └── series-usage-bar.tsx                        # sem a prop together
├── couple-home/components/couple-month-overview.tsx  # não passa together
├── couple-planning/components/
│   ├── plan-items-group.tsx                        # NOVO: extraído de CouplePlanGroup
│   ├── couple-plan-page/couple-plan-group.tsx      # só liga as actions do casal
│   ├── planned-group.tsx                           # picker no título; categoria do desejo
│   ├── planned-item-form.tsx                       # alinhamento do "Adicionar"
│   └── planned-item-list.tsx                       # sem nome da categoria; tooltip; alinhamento da edição
├── expenses/components/
│   ├── expense-section.tsx                         # duas partes em sequência
│   ├── personal-plan-group.tsx                     # NOVO: liga as actions individuais
│   ├── present-part-panel.tsx                      # REMOVIDO
│   └── expense-list.tsx                            # REMOVIDO (se sem uso)
├── goals/components/goal-list.tsx                  # CategoryIconTooltip
└── wishlist/
    ├── schemas.ts / actions.ts / queries.ts        # categoryId
    └── components/
        ├── wish-form.tsx                           # CategorySelect; sem urlHint
        ├── wish-list.tsx                           # ícone; link sem sublinhado
        └── wish-picker.tsx                         # gatilho discreto

src/i18n/dictionaries/{pt-BR,en-US}.ts               # textos novos (contracts/ui.md)

tests/
├── unit/{lib,components,design,specs,schemas}/...  # research R11
└── integration/wishlist.{actions,migration}.test.ts
```

**Structure Decision**: aplicação Next.js única, organizada por feature em `src/features/*`, que é
o padrão já usado. Os componentes genéricos novos (`ThemeToggle` e `DateField`) ficam em
`src/components/`, e a lógica pura em `src/lib/`.

## Complexity Tracking

Não se aplica: sem violações.
