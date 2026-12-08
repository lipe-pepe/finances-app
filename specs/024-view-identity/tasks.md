---

description: "Tarefas da feature 024 — Identidade do casal e do individual, navegação e ajustes gerais"
---

# Tasks: Identidade do casal e do individual, navegação e ajustes gerais

**Input**: Design documents from `specs/024-view-identity/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: obrigatórios pela constituição (Princípio II). Escreva os testes de cada história primeiro e
veja-os falhar.

**Organization**: por história de usuário, na ordem de prioridade: US1 e US2 (P1), US3 e US4 (P2), US5 e
US6 (P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US6)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar `024-view-identity`.
- **Next.js 16**: antes de mexer em rotas ou componentes, ler o guia correspondente em
  `node_modules/next/dist/docs/` (AGENTS.md). Para `replaceState` e `useSearchParams`:
  `01-app/01-getting-started/04-linking-and-navigating.md` e
  `01-app/03-api-reference/04-functions/use-search-params.md`.
- **Idioma**: identificadores em inglês e comentários em português. Todo texto novo entra em
  `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com a mesma chave. Todo `"use client"` novo leva um
  comentário com a justificativa.
- **Visual**: componentes usam só tokens; valores hexadecimais ficam em `src/app/globals.css`. Alvos de no
  mínimo 44 px, a partir de 360 px, nos dois temas.
- **Valores exatos**: cores, tokens e textos estão em [contracts/ui.md](contracts/ui.md); rotas e destinos,
  em [contracts/routes.md](contracts/routes.md). Não escolher outros.
- **Testes de specs antigas**: quando uma regra foi substituída por esta spec, adaptar o teste e citar a
  feature 024 no comentário. Não apagar o que continua valendo.
- **Banco**: a migração é escrita e versionada, mas **não é aplicada** sem autorização explícita do
  usuário (o `.env.local` aponta para o banco remoto).
- **Commits**: `tipo(escopo): descrição [T###]`. Antes de cada um, os testes unitários afetados,
  `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Phase 1: Setup

- [X] T001 Criar a branch `024-view-identity` a partir da `main`, commitar os documentos de `specs/024-view-identity/` e registrar a linha de base de `npm run test:unit`, `npx tsc --noEmit` e `npm run lint` numa seção "Notas da implementação" em `specs/024-view-identity/tasks.md`
- [X] T002 Emendar o Princípio VI em `.specify/memory/constitution.md` com o texto de research R10: versão 1.5.0, data da emenda e Sync Impact Report atualizados. Bloqueia toda tarefa de cor

---

## Phase 2: Foundational (bloqueia todas as histórias)

**Purpose**: a aba atual com fonte única no endereço e os utilitários de rota (research R2, R3 e R5). As
constantes antigas continuam existindo até a T031.

- [X] T003 [P] Criar `tests/setup/search-params.ts`, um mock de `next/navigation` em que `useSearchParams` e `usePathname` acompanham `window.location` e reagem a `history.replaceState`, com uma função para definir o endereço inicial do teste
- [X] T004 [P] Testar em `tests/unit/lib/app-routes.test.ts` a função `withView`: `/` com `couple` → `/?view=couple`, `/planning` com `individual` → `/planning?view=individual`, e a versão localizada da Home sem barra dupla
- [X] T005 [P] Testar em `tests/unit/lib/replace-search-param.test.ts` que só o parâmetro pedido muda, que `null` o remove, e que caminho, demais parâmetros, hash e `history.state` são mantidos
- [X] T006 Testar em `tests/unit/components/view-provider.test.tsx`: sem `?view=` válido abre `couple` com casal e `individual` sem casal; `setView` grava sempre o valor, inclusive `individual`; o endereço alterado por fora troca a aba; `fixedView` ignora o endereço; `data-accent` é `brand` no casal e a cor do perfil no individual, com `light_blue` virando `light-blue` (depende de T003)
- [X] T007 [P] Adicionar `withView(path, view)` em `src/lib/app-routes.ts`
- [X] T008 [P] Criar `replaceSearchParam(name, value)` em `src/lib/replace-search-param.ts`
- [X] T009 Criar `ViewProvider` e `useView` em `src/features/view/components/view-provider.tsx`: lê `useSearchParams`, aplica `parseHomeView`, expõe `{ view, setView }` e renderiza `<div data-accent className="contents">` (depende de T008)
- [X] T010 Criar `ViewScope` (servidor) em `src/features/view/components/view-scope.tsx`: recebe `hasCouple` ou `fixedView`, lê a cor com `getProfile` e envolve os filhos com `ViewProvider` (depende de T009)
- [X] T011 Alterar `src/features/home/components/home-view-tabs.tsx` para ler e trocar a aba por `useView`, sem as props `view` e `onSelect` e sem `syncAddress`; atualizar `tests/unit/components/home-view-tabs.test.tsx` (depende de T009)
- [X] T012 Alterar `src/features/home/components/home-shell.tsx` para usar `useView` no lugar de `initialView` e envolver cabeçalho e conteúdo de `src/app/[lang]/page.tsx` com `ViewScope`; atualizar `tests/unit/components/home-shell.test.tsx` (depende de T010 e T011)
- [X] T013 Criar `ViewPanels` em `src/features/view/components/view-panels.tsx` (props `couple`, `individual`, `leading`, `ariaLabel`), usá-lo com `ViewScope` em `src/app/[lang]/lists/page.tsx`, apagar `src/features/lists/components/lists-shell.tsx` e cobrir em `tests/unit/components/view-panels.test.tsx` (depende de T010 e T011)

**Checkpoint**: Home e Listas funcionam como antes, e recarregar em "Individual" mantém a aba (FR-006).

---

## Phase 3: User Story 1 - Planejamento e Controle com abas (Priority: P1) 🎯 MVP

**Goal**: `/planning` e `/control` com as abas Casal e Individual, título e "Voltar" conforme a aba.

**Independent Test**: passos 1 a 7 do [quickstart](quickstart.md), sem conferir as cores nem os links do
cabeçalho.

### Tests for User Story 1

- [X] T014 [P] [US1] Testar em `tests/unit/components/view-title.test.tsx` e `tests/unit/components/view-back-link.test.tsx` que título e destino do "Voltar" acompanham a aba depois de uma troca
- [X] T015 [P] [US1] Atualizar `tests/unit/components/planning-tabs.test.tsx` e `tests/unit/components/couple-plan-page.test.tsx`: `?tab=` é lido do endereço, trocar de parte mantém `view`, e `tab=income` no casal abre o Momento Presente
- [X] T016 [P] [US1] Atualizar `tests/unit/components/couple-control-dashboard.test.tsx`: `?chart=` é lido do endereço e trocar a visão mantém `view`
- [X] T017 [P] [US1] Criar `tests/unit/components/planning-page.test.tsx` com os três estados da aba Casal de `/planning` (sem casal, não confirmado, confirmado), sem `redirect`, e com as abas sempre presentes (FR-008)
- [X] T018 [P] [US1] Criar `tests/unit/components/control-page.test.tsx` com os mesmos três estados em `/control` e o formulário de registro gravando no alvo da aba (`couple` ou `individual`)
- [X] T019 [P] [US1] Atualizar `tests/unit/lib/home-view.test.ts` e `tests/unit/lib/planning-flow.test.ts` com os destinos de [contracts/routes.md](contracts/routes.md) e sem o caso `couple-page`
- [X] T020 [P] [US1] Atualizar as rotas revalidadas em `tests/integration/couple-home.actions.test.ts` e `tests/integration/lists.actions.test.ts`: `/[lang]/planning` e `/[lang]/control` no lugar das rotas do casal

### Implementation for User Story 1

- [X] T021 [P] [US1] Adicionar em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts` os títulos "Planejamento individual"/"Individual plan" e "Controle individual"/"Individual control" e os rótulos das listas de abas; manter `couplePlanPage.title` e `coupleControl.title`
- [X] T022 [P] [US1] Criar `src/features/view/components/view-title.tsx` (props `couple`, `individual`, `subtitle`; `h2` da aba atual)
- [X] T023 [P] [US1] Criar `src/features/view/components/view-back-link.tsx`, com o visual de `src/components/back-link.tsx` e destino `withView(HOME_PATH, view)`
- [X] T024 [US1] Alterar `src/features/planning/components/planning-tabs.tsx` e `src/features/couple-planning/components/couple-plan-page/couple-plan-tabs.tsx` para derivar a parte de `useSearchParams` e trocá-la com `replaceSearchParam`; remover `buildPlanningTabUrl` de `src/lib/planning-tab.ts` e `buildCouplePlanTabUrl` de `src/lib/couple-plan-tab.ts`, com os testes correspondentes em `tests/unit/lib/`
- [X] T025 [US1] Fazer o mesmo com `?chart=` em `src/features/couple-control/components/couple-control-dashboard.tsx`; remover `buildCoupleChartViewUrl` de `src/lib/couple-chart-view.ts` e ajustar `tests/unit/lib/couple-chart-view.test.ts`
- [X] T026 [US1] Reescrever `src/app/[lang]/planning/page.tsx`: carregar em paralelo os dados das duas abas, com `ViewScope`, `ViewBackLink`, `ViewPanels` e `ViewTitle` no `leading` (mês no subtítulo). Painel Casal: `NoPartnerCard`, `UnplannedMonthCard` com `COUPLE_PLANNING_PATH` ou `CouplePlanTabs`. Painel Individual: o conteúdo atual, com `AllocationProvider` (depende de T021 a T024)
- [X] T027 [US1] Remover `src/app/[lang]/planning/couple/`, `src/features/planning/components/planning-heading.tsx` e `guardCouplePlanPage` de `src/features/couple-planning/guards.ts`; mover o que ainda vale de `tests/unit/components/planning-month.test.tsx` para o teste da página (depende de T026)
- [X] T028 [US1] Reescrever `src/app/[lang]/control/page.tsx` no mesmo formato, com um `ActualExpenseSheetProvider`, um card de registro e um `RegisterExpenseButton` por painel, e o `target` da aba; remover `src/app/[lang]/control/couple/` (depende de T021 a T023 e T025)
- [X] T029 [US1] Trocar os destinos pelos de [contracts/routes.md](contracts/routes.md), com `withView`, em `src/lib/home-view.ts`, `src/lib/planning-flow.ts` (sem `couple-page`), `src/features/couple-planning/guards.ts`, `src/features/personal-planning/guards.ts`, `src/app/[lang]/couple-planning/` (layout e páginas), `src/app/[lang]/personal-planning/expenses/page.tsx`, `src/features/couple-planning/components/{expenses-step,income-step,review-step}.tsx`, `src/features/personal-planning/components/{personal-income-step,personal-review-step}.tsx`, `src/features/couple-home/components/personal-planning-notice.tsx`, `src/features/home/components/home-month-states.tsx`, `src/features/settings/components/settings-shell.tsx` (o "Voltar" segue em Individual) e nos atalhos de `src/app/[lang]/page.tsx`
- [X] T030 [US1] Revalidar `PLANNING_ROUTE` e `CONTROL_ROUTE` no lugar das rotas do casal, sem chamadas repetidas, em `src/features/couple-home/actions.ts`, `src/features/couple-planning/{actions,planning-access}.ts`, `src/features/incomes/actions.ts` e `src/features/lists/actions.ts`
- [X] T031 [US1] Remover de `src/lib/app-routes.ts` `COUPLE_PLAN_PAGE_PATH`, `COUPLE_PLAN_PAGE_ROUTE`, `COUPLE_CONTROL_PATH`, `COUPLE_CONTROL_ROUTE`, `HOME_COUPLE_SEARCH` e `HOME_INDIVIDUAL_SEARCH`; corrigir o que o `npx tsc --noEmit` apontar e adaptar `tests/unit/specs/{002,003,014,015,016,017}-*` (depende de T026 a T030)

**Checkpoint**: as duas páginas funcionam com abas, e `grep -rE "planning/couple|control/couple" src` só
encontra imports de `features/`.

---

## Phase 4: User Story 2 - Cor do contexto (Priority: P1)

**Goal**: rosa da marca nas telas do casal e cor do usuário nas individuais.

**Independent Test**: passos 1 e 8 a 12 do quickstart, com uma cor diferente de Amarelo e Rosa.

### Tests for User Story 2

- [X] T032 [P] [US2] Criar `tests/unit/design/view-accent.test.ts`, que lê `src/app/globals.css` e confere, nas 11 cores e nos dois temas: regra `:root:has([data-accent="…"])` depois do bloco escuro; `-foreground` sobre a cor e sobre o hover ≥ 4,5:1; `-ink` sobre o fundo suave e o card ≥ 4,5:1; `-edge` sobre `background` e `card` ≥ 3:1. Conferir os mesmos pares para a marca
- [X] T033 [P] [US2] Criar `tests/unit/components/button.test.tsx`: o botão padrão usa `primary`, `primary-hover` e `primary-edge`, e a variante `section` não existe
- [X] T034 [P] [US2] Atualizar `tests/unit/components/{income-form,goal-form,planning-lists,planning-stepper,actual-expense-list}.test.tsx`: botão de adicionar sem a cor da parte, etapas com tokens do contexto e coração em `text-brand`

### Implementation for User Story 2

- [X] T035 [US2] Em `src/app/globals.css`, criar `--brand`, fazer `--primary` e `--ring` valerem `var(--brand)`, e criar `--primary-hover`, `--primary-edge`, `--primary-soft` e `--primary-ink`, com as entradas `--color-*` do Tailwind; manter os valores da marca nos dois temas. `--chart-1` e `--sidebar-primary` passam a usar `--brand`
- [X] T036 [US2] Em `src/app/globals.css`, criar `-foreground`, `-ink` e `-edge` das 11 cores nos dois temas, conforme contracts/ui.md, e as regras `:root:has([data-accent="…"])` depois do bloco escuro. Até a US4, `yellow` e `pink` mantêm o tom atual, com `-foreground` branco no claro e `-edge` igual à cor (depende de T035)
- [X] T037 [US2] Alterar `src/components/ui/button.tsx`: variante `default` com `bg-primary`, `hover:bg-primary-hover` e `border-primary-edge`; `link` com `text-primary-ink`; remover `section`. Em `src/components/ui/radio-group.tsx`, usar `bg-primary-ink` no indicador (depende de T035)
- [X] T038 [P] [US2] Trocar `variant="section"` pelo botão padrão em `src/features/incomes/components/income-form.tsx`, `src/features/goals/components/goal-form.tsx`, `src/features/couple-planning/components/planned-item-form.tsx` e `src/features/lists/components/list-item-form.tsx`
- [X] T039 [P] [US2] Trocar `brand-soft`/`brand-ink` por `primary-soft`/`primary-ink` em `src/features/incomes/components/income-list.tsx`, `src/features/couple/components/no-partner-card.tsx` e `src/features/home/components/home-month-states.tsx`; em `src/features/lists/components/list-item-list.tsx`, usar `hover:text-primary-ink`. `src/app/[lang]/login/page.tsx` continua com `brand-*`
- [X] T040 [P] [US2] Em `src/features/couple-planning/components/planning-stepper.tsx`, usar `border-primary-edge`, `bg-primary-soft` e `text-primary-ink` na etapa atual; em `src/features/couple-settings/components/couple-split-form.tsx` e `src/features/settings/components/settings-shell.tsx`, usar `border-primary-edge` na seleção
- [X] T041 [P] [US2] Usar `text-brand` no coração de "Gasto do casal" em `src/features/control/components/actual-expense-list.tsx` (FR-012)
- [X] T042 [US2] Envolver com `ViewScope fixedView` os layouts `src/app/[lang]/couple-planning/layout.tsx` (`couple`) e `src/app/[lang]/personal-planning/layout.tsx` (`individual`), e `src/features/settings/components/settings-shell.tsx` (`profile` → `individual`, `couple` → `couple`); ajustar `tests/unit/components/settings-shell.test.tsx` (depende de T040)
- [ ] T043 [US2] Conferir em `npm run dev` que sliders, barras e abas de parte mantêm as cores de Receita, Presente e Futuro, que o painel "Registrar gasto" e os diálogos seguem o contexto e que excluir continua na cor de alerta; corrigir desvios nos arquivos de `src/features/` envolvidos (FR-010, FR-012)

**Checkpoint**: alternar a aba muda a cor de toda a tela, inclusive painéis, sem piscar ao carregar.

---

## Phase 5: User Story 3 - Cabeçalho e menu no celular (Priority: P2)

**Goal**: links Planejamento, Controle e Listas que mantêm a aba, e menu lateral abaixo de 720 px.

**Independent Test**: passos 4, 15 e 16 do quickstart.

### Tests for User Story 3

- [X] T044 [P] [US3] Atualizar `tests/unit/components/app-header.test.tsx`: três links na ordem, `aria-current` por página e nenhum na Home e nas Configurações; links e logo com a `view` atual, inclusive depois de trocar a aba e com `fixedView` (FR-020, FR-021, FR-028)
- [X] T045 [P] [US3] Criar `tests/unit/components/header-menu.test.tsx`: botão com nome acessível; abre com links, idioma e tema; fecha ao escolher link, no botão de fechar, com Esc e quando a tela alarga; o foco volta ao botão (FR-022, FR-023)

### Implementation for User Story 3

- [X] T046 [P] [US3] Adicionar `nav.control` ("Controle"/"Control") e os textos do menu ("Abrir menu"/"Open menu", "Menu") em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`
- [X] T047 [US3] Criar `src/features/planning/components/header-nav.tsx`: lista única dos três links, com `withView` e `useView`, o atual em negrito com `aria-current="page"`, oculto abaixo de `tablet`; exportar também o link da logo com a aba atual (depende de T046)
- [X] T048 [US3] Criar `src/features/planning/components/header-menu.tsx`: botão de 44 px oculto a partir de `tablet` e `Sheet` lateral com os links de `header-nav.tsx`, `LanguageSwitcher` e `ThemeToggle`, cada um com rótulo visível; fechar com `useIsNarrow` quando a tela alargar (depende de T047)
- [X] T049 [US3] Reescrever `src/features/planning/components/app-header.tsx` com `HeaderNav` e `HeaderMenu`: idioma e tema fora do menu só a partir de `tablet`, avatar sempre visível, uma linha em 360 px, `current` do tipo `"planning" | "control" | "lists" | null` e obrigatório (depende de T048)
- [X] T050 [US3] Passar `current` em `src/app/[lang]/page.tsx` (`null`), `planning/page.tsx`, `control/page.tsx`, `lists/page.tsx`, nos layouts `couple-planning` e `personal-planning` (`planning`) e em `settings-shell.tsx` (`null`); adaptar `tests/unit/specs/{009,021,022}-*` (depende de T049)

**Checkpoint**: a navegação mantém a aba em telas largas e no celular.

---

## Phase 6: User Story 4 - Amarelo e Rosa de usuário (Priority: P2)

**Goal**: amarelo reconhecível e rosa diferente do da marca, com contorno onde falta contraste.

**Independent Test**: passos 12 a 14 do quickstart.

### Tests for User Story 4

- [X] T051 [P] [US4] Atualizar `tests/unit/design/user-colors.test.ts` e `tests/unit/specs/013-user-colors.spec.test.ts`: `yellow` é `#EAB308` no claro; `pink` é `#F472B6` no claro e `#FBCFE8` no escuro; nenhuma cor é igual a `--brand` no mesmo tema; a regra de 3:1 vale para a cor **ou** o `-edge`; continuam 11 opções
- [X] T052 [P] [US4] Atualizar `tests/unit/lib/user-color.test.ts` e os testes de componentes que conferem `bg-user-*` e estender `tests/unit/components/user-avatar.test.tsx`: amostras, barras e avatar têm o contorno
- [X] T053 [P] [US4] Estender `tests/unit/components/series-chart.test.tsx`: uma série com contorno desenha a linha de baixo, que não aparece na legenda nem no tooltip

### Implementation for User Story 4

- [X] T054 [US4] Trocar em `src/app/globals.css` os tons de `yellow` e `pink` e seus `-foreground`, `-ink` e `-edge`, conforme contracts/ui.md, e expor `--color-user-*-edge` ao Tailwind (depende de T036)
- [X] T055 [US4] Em `src/lib/user-color.ts`, acrescentar o contorno (`inset-ring` com o token `-edge`) às classes de fundo, o contorno externo às do avatar e um mapa de traços `-edge`, com classes escritas por extenso; aplicar o externo em `src/features/profile/components/user-avatar.tsx` (depende de T054)
- [X] T056 [US4] Em `src/features/control/components/series-chart.tsx`, aceitar `edgeStroke` opcional e desenhar por baixo uma linha mais larga nessa cor, nas curvas, nos limites e na legenda; passar o valor em `src/features/couple-home/components/couple-people-chart.tsx` (depende de T055)
- [ ] T057 [US4] Conferir nos dois temas, com Amarelo e Rosa, os usos de `USER_COLOR_BG_CLASSES` em `src/features/couple-settings/`, `couple-planning/`, `couple-home/`, `control/` e `profile/`; corrigir onde o contorno for cortado por `overflow-hidden` ou ficar maior que o elemento (FR-027)

**Checkpoint**: as 11 cores passam nos testes de contraste, e o Rosa se distingue da marca nos dois temas.

---

## Phase 7: User Story 5 - Novas categorias (Priority: P3)

**Goal**: Pets, Trabalho e Compras com ícone, cor e tradução.

**Independent Test**: passo 18 do quickstart (exige a migração ou o seed aplicados com autorização).

### Tests for User Story 5

- [X] T058 [P] [US5] Atualizar `tests/unit/lib/category-style.test.ts` (três categorias com chave, ícone e nomes nos dois idiomas; trocar "Pets" por "Jardinagem" como categoria desconhecida), `tests/unit/components/category-icon.test.tsx` e as chaves de `tests/unit/design/contrast.test.ts`
- [X] T059 [P] [US5] Criar `tests/integration/categories.migration.test.ts`: as três categorias existem uma única vez e repetir o `INSERT` não duplica

### Implementation for User Story 5

- [X] T060 [P] [US5] Criar `prisma/migrations/20261208000000_new_categories/migration.sql` com `INSERT … ON CONFLICT ("name") DO NOTHING` para 'Pets', 'Trabalho' e 'Compras' e acrescentá-las a `CATEGORY_NAMES` em `prisma/seed.ts`. O `name` é único e tem até 60 caracteres. Não aplicar
- [X] T061 [US5] Adicionar as chaves `pets` (`PawPrint`), `work` (`Briefcase`) e `shopping` (`ShoppingBag`) em `src/lib/category-style.ts` e `src/components/category-icon.tsx`, as cores dos dois temas em `src/app/globals.css` e os nomes em `categories` de `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts` ("Pets"/"Pets", "Trabalho"/"Work", "Compras"/"Shopping")

---

## Phase 8: User Story 6 - Atalhos da Home (Priority: P3)

**Goal**: atalhos em texto simples, que abrem a página na aba atual.

**Independent Test**: passo 17 do quickstart.

- [X] T062 [US6] Atualizar `tests/unit/components/home-shortcuts.test.tsx` e o trecho de atalhos de `tests/unit/specs/016-couple-pages.spec.test.tsx`: sem `svg`, borda nem fundo; `min-h-11`; destinos com a `view` recebida
- [X] T063 [US6] Reescrever `src/features/home/components/home-shortcuts.tsx` com a prop `view` no lugar de `planningHref` e `controlHref`, e links `text-sm text-muted-foreground hover:text-foreground` com foco visível; ajustar `src/app/[lang]/page.tsx` (depende de T062)

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T064 Criar o teste rastreável `tests/unit/specs/024-view-identity.spec.test.tsx`, com ao menos um caso por história e as regras que atravessam telas: nenhuma referência às rotas removidas em `src/`, nenhum `variant="section"` e `pink` diferente da marca nos dois temas
- [X] T065 [P] Procurar sobras em `src/`: links para `/planning`, `/control`, `/lists` ou Home sem aba, chaves de tradução sem uso (como `planning.title` e `planning.subtitle`) e comentários que citem as páginas removidas; corrigir e ajustar os testes
- [X] T066 Rodar `npm run test:unit`, `npx tsc --noEmit`, `npm run lint` e `npm run build`, e `npm run test:integration` se houver `.env.test`; registrar o resultado, inclusive o que não rodou, nas notas de `specs/024-view-identity/tasks.md`
- [ ] T067 Percorrer o roteiro de `specs/024-view-identity/quickstart.md` em 360 px e em tela larga, nos dois temas, e registrar nas notas de `specs/024-view-identity/tasks.md` os passos que dependem do usuário (migração, contas A, B e C)

---

## Dependencies & Execution Order

```text
Phase 1 → Phase 2 → US1 → US3
                  ↘ US2 → US4
US5: depois da Phase 1
US6: depois da US1
Polish: depois de todas
```

- **US1**: depende só da Phase 2.
- **US2**: depende da Phase 2 e da T002. Pode ser feita antes da US1, mas a cor em `/planning` e `/control`
  só acompanha a aba depois dela.
- **US3**: depende da US1, porque os links apontam para as páginas com abas.
- **US4**: depende dos tokens da US2 (T036).
- **US5**: independente das demais histórias.
- **US6**: depende da US1 (páginas com aba).

**Arquivos disputados**: `globals.css` (T035, T036, T054, T061), os dicionários (T021, T046, T061),
`src/app/[lang]/page.tsx` (T012, T029, T050, T063) e `settings-shell.tsx` (T029, T040, T042, T050). Essas
tarefas não rodam em paralelo entre si.

### Parallel Opportunities

- Phase 2: T003, T004 e T005; depois T007 e T008.
- US1: T014 a T020; depois T021, T022 e T023.
- US2: T032, T033 e T034; depois da T037, T038 a T041.
- US3: T044 e T045. US4: T051, T052 e T053. US5: T058, T059 e T060.

## Parallel Example: User Story 1

```text
T014 tests/unit/components/view-title.test.tsx + view-back-link.test.tsx
T015 tests/unit/components/planning-tabs.test.tsx + couple-plan-page.test.tsx
T016 tests/unit/components/couple-control-dashboard.test.tsx
T017 tests/unit/components/planning-page.test.tsx
T018 tests/unit/components/control-page.test.tsx
T019 tests/unit/lib/home-view.test.ts + planning-flow.test.ts
T020 tests/integration/couple-home.actions.test.ts + lists.actions.test.ts
```

---

## Implementation Strategy

### MVP First

1. Phases 1 e 2, com Home e Listas iguais a hoje.
2. US1: `/planning` e `/control` com abas. Parar e validar.

### Incremental Delivery

1. US2, o objetivo central do pedido: com a US1, forma a primeira entrega completa.
2. US4, logo depois da US2, para quem usa Amarelo ou Rosa.
3. US3, US6 e US5.
4. Polish.

### Notes

- Publicar o código sem a migração é seguro: as categorias novas só não aparecem. O inverso também: elas
  aparecem com o ícone neutro.
- Sem os testes exigidos pelo Princípio II, a feature não é considerada concluída.

## Notas da implementação

- **Linha de base (T001)**: `test:unit` 173 arquivos / 1481 testes passando; `tsc --noEmit` e `lint` limpos.
- **Verificação final (T066)**: `test:unit` 185 arquivos / 1552 testes passando; `tsc --noEmit`, `lint` e
  `build` limpos. `test:integration` **não rodou** (não há `.env.test`): `categories.migration.test.ts` é novo, e
  `couple-home.actions` e `lists.actions` foram ajustados (rotas revalidadas; o de listas ainda esperava
  `/[lang]/wishlist`, anterior à feature 023) sem serem executados.
- **US4 junto da US2**: os tons finais de amarelo e rosa (T054) entraram direto, sem a etapa intermediária
  prevista na T036.
- **Decisões na implementação**: o menu do celular fecha pelo `onClick` do link (o `Link` do Next chama
  `preventDefault`, o que anularia o `SheetClose`); o contorno nos gráficos só é desenhado para amarelo e
  rosa; `?tab=` e `?chart=` passam a ser gravados também no valor padrão, para a troca de aba manter a parte.
- **Pendente com o usuário**:
  - T043, T057 e T067: roteiro do `quickstart.md` no navegador (360 px e tela larga, dois temas), com as
    contas A, B e C. Nenhuma conferência visual foi feita.
  - Aplicar a migração `20261208000000_new_categories` (`npm run db:deploy`), com autorização.

### Ajustes após o teste no navegador (2026-12-08)

- Abas não trocavam: `replaceSearchParam` repassava `history.state` (com `__NA`) e o Next ignorava a
  mudança. Agora passa `null`; o simulador dos testes reproduz a regra.
- Atalhos da Home com seta antes e alinhados à esquerda (FR-019 revisto).
- Contorno das cores de usuário e os tokens `-edge` removidos (FR-027 revisto, constituição 1.6.0).
  Substitui o que research.md R6, contracts/ui.md e as tarefas T052–T057 dizem sobre contorno.
