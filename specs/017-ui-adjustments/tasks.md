---

description: "Task list for feature 017-ui-adjustments"
---

# Tasks: Ajustes de interface

**Input**: Design documents from `/specs/017-ui-adjustments/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II).
- Cada comportamento novo precisa de teste unitário.
- A spec precisa de um teste rastreável a ela (T044).
- Esta feature não cria nem altera endpoint (Server Action ou Route Handler), então não há teste de
  integração novo. As duas queries alteradas (`getCouplePlanPageData`, `getCoupleControlData`)
  ganham asserções nos testes de integração que já existem.
- Escreva os testes antes e veja-os falhar.
- Os testes de integração não rodam neste ambiente (sem Supabase local; `.env.local` aponta para o
  remoto). Eles ficam escritos, e isso vai no commit e no relatório. **Nunca** rodar migrations
  (esta feature não tem nenhuma).

**Organization**: tarefas agrupadas por história de usuário (US1–US6 da spec). A Phase 2 (linha
"Tudo") serve à US2 e à US3. As demais histórias são independentes entre si.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US6)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar `017-ui-adjustments`
  (já é a branch atual).
- **Next.js 16.4.5**: antes de escrever código, ler os guias correspondentes em
  `node_modules/next/dist/docs/` (AGENTS.md). Em especial:
  - `01-app/03-api-reference/02-components/image.md`, seção "Theme detection" (US6);
  - o guia de `"use client"`: arquivos com a diretiva não exportam funções usadas no servidor.
    Por isso `parseCoupleChartView` fica em `src/lib/couple-chart-view.ts`, sem diretiva.
- **Idioma e cliente**: identificadores em inglês, comentários em português. Todo texto vem dos
  dicionários (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com a mesma chave nos dois e os valores
  da tabela "Textos novos" de `contracts/ui.md`). Todo `"use client"` novo leva um comentário
  justificando (Princípio III).
- **Visual**: só tokens do tema, sem `#hex` em componente, `bg-[...]`, `text-[..px]` ou paleta bruta.
  Alvos ≥ 44 px, layout em 360 px, temas claro e escuro. A cor de pessoa nunca aparece sem o
  primeiro nome.
- **Acesso a dados**: tudo parte do `userId` autenticado e de `getCoupleContext(userId)`. Valores em
  centavos inteiros. Ordem na tela: o usuário logado primeiro.
- **Commits**: formato `tipo(escopo): descrição [T###]`, com os escopos `couple-planning`,
  `couple-control`, `couple-home`, `control`, `ui`, `i18n`, `design`, `tests` e `docs`. Antes de cada
  commit, os testes unitários afetados, `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Phase 1: Setup

- [X] T001 Confirmar a branch `017-ui-adjustments` e que `public/logoBright.png` e `public/logoDark.png` (2172 × 724) estão versionados; rodar `npx vitest run tests/unit` para ter a linha de base verde antes de mudar qualquer coisa

---

## Phase 2: Foundational — linha "Tudo" (bloqueia US2 e US3)

**Purpose**: a série "Tudo" e o token cinza, usados pelo Controle individual (US3) e pela visão "Tipo de gasto" do Controle do casal (US2) (research R5).

- [X] T002 [P] Teste do contraste de `spending-total` (≥ 3:1 contra `background` e `card`, nos dois temas) no par de elementos gráficos de `tests/unit/design/contrast.test.ts`
- [X] T003 [P] Teste de `withTotalSeries` em `tests/unit/lib/present-parts.test.ts`: `total = essentials + free` em cada ponto; `null` quando as duas partes são `null`; parte `null` com a outra numérica conta como 0
- [X] T004 [P] Teste do `SpendingChart` em `tests/unit/components/spending-chart.test.tsx`: com `showTotal` e as duas partes, a legenda e o resumo em texto têm "Tudo" com o limite `essentials + free`; com uma parte só (parte ativa), sem "Tudo"; sem `showTotal`, como hoje
- [X] T005 Adicionar o token `--spending-total` em `src/app/globals.css`: `#64748b` no `:root` e `#94a3b8` no bloco `@media (prefers-color-scheme: dark)`, mais `--color-spending-total` no `@theme inline`, com um comentário dizendo que é o cinza da linha "Tudo" (feature 017) e é separado de `--couple-together`
- [X] T006 Implementar `withTotalSeries(points: PartSeriesPoint[])` em `src/lib/present-parts.ts`, que devolve pontos com a chave extra `total`
- [X] T007 Adicionar `showTotal?: boolean` ao `SpendingChart` em `src/features/control/components/spending-chart.tsx`: quando `showTotal` e `parts.length === PRESENT_PARTS.length`, acrescentar a série `{ key: "total", label: t("control.chart.total"), stroke: "var(--spending-total)", borderClass: "border-spending-total", limitCents: limits.essentials + limits.free, summary: seriesChartSummary(...) }` sobre `withTotalSeries(series)`; adicionar `control.chart.total` ("Tudo" / "All") em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`
- [X] T008 Em `src/features/control/components/month-overview.tsx`, adicionar `showTotal?: boolean` (repassada ao `SpendingChart`) e `chart?: ReactNode` (quando vier, substitui o `SpendingChart`); a Home (`src/features/home/components/home-view.tsx`) não passa nenhuma das duas e fica igual (atualizar `tests/unit/components/month-overview.test.tsx` com um caso de `chart`)

**Checkpoint**: "Tudo" disponível, sem aparecer em nenhuma tela ainda.

---

## Phase 3: User Story 1 - Ver a divisão do planejamento do casal entre os dois (Priority: P1) 🎯 MVP

**Goal**: título "Planejamento do casal" com o subtítulo "Novembro de 2026" e, no fim de cada aba, o valor e a % de cada pessoa.

**Independent Test**: casal 60/40 com R$ 1.000,00 em essenciais + livres e R$ 500,00 em metas: o Presente mostra 600 (60%) / 400 (40%) e o Futuro mostra 300 (60%) / 200 (40%); criar um item muda os valores.

### Tests for User Story 1 ⚠️

- [X] T009 [P] [US1] Teste de `CoupleSplitSummary` em `tests/unit/components/couple-split-summary.test.tsx`: uma linha por pessoa com o nome junto da bolinha de cor, o valor formatado e "NN%"; `moment="present"` usa `presentCents` e `moment="future"` usa `futureCents`; o usuário logado primeiro; total zero mostra R$ 0,00 e as %
- [X] T010 [P] [US1] Atualizar `tests/unit/components/couple-plan-page.test.tsx`: o título é "Planejamento do casal", o subtítulo é "Novembro de 2026" (pt-BR) / "November 2026" (en-US), "Planejamento do casal de" não aparece mais, e o bloco de divisão está no fim das duas abas
- [X] T011 [P] [US1] Asserções em `tests/integration/couple-planning.queries.test.ts` para `getCouplePlanPageData(...).split`: casal 60/40 → `percent` 60/40, `presentCents` = parte de essenciais + parte de livres de `getCoupleShare`, `futureCents` = parte das metas; as somas iguais aos totais; renda zero → 50/50 (não roda aqui)

### Implementation for User Story 1

- [X] T012 [US1] Em `src/features/couple-planning/queries.ts`, `getCouplePlanPageData` passa a ler as rendas dos dois membros no mês (`prisma.income.findMany({ where: { userId: { in: context.memberIds }, month } })`) e as pessoas (`getCouplePlanningPeople(userId)`) e devolve `split: { people: [CouplePlanSplitPerson, CouplePlanSplitPerson] }`, com `CouplePlanSplitPerson = { userId, firstName, color, isMe, percent, presentCents, futureCents }` conforme `data-model.md`: "Inteiro 0–100; as duas somam 100; renda zero → 50/50" (`percent` de `getCoupleLimits`), `presentCents` = `essentialsCents + freeCents` da parte em `getCoupleShare`, `futureCents` = `goalsCents`; ordem convidou/aceitou (`context.memberIds`) no cálculo e o usuário logado primeiro na saída
- [X] T013 [P] [US1] Criar `src/features/couple-planning/components/couple-plan-page/couple-split-summary.tsx` (sem diretiva), conforme `contracts/ui.md`: título `t("couplePlanPage.splitTitle")`, lista com `aria-label={t("couplePlanPage.splitLabel")}`, bolinha `USER_COLOR_BG_CLASSES[color]` + primeiro nome, valor e %
- [X] T014 [US1] Em `src/features/couple-planning/components/couple-plan-page/couple-plan-tabs.tsx`, renderizar `CoupleSplitSummary` como último elemento de cada `TabsPrimitive.Content` (presente e futuro)
- [X] T015 [US1] Em `src/app/[lang]/planning/couple/page.tsx`, o `<h2>` usa `t("couplePlanPage.title")` sem parâmetro e, logo abaixo, um `<p className="text-muted-foreground">` com `formatPlanningMonth(month, locale)`; remover o uso de `monthInSentence` dali
- [X] T016 [P] [US1] Dicionários `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`: `couplePlanPage.title` = "Planejamento do casal" / "Couple plan", `couplePlanPage.splitTitle` = "Quanto cabe a cada um" / "Each person's share", `couplePlanPage.splitLabel` = "Divisão entre o casal" / "Split between the couple"

**Checkpoint**: US1 testável sozinha (quickstart, passo 1).

---

## Phase 4: User Story 2 - Escolher o que o gráfico do Controle do casal mostra (Priority: P1)

**Goal**: seletor "Quem gastou" (padrão) / "Tipo de gasto", guardado em `?chart=type`.

**Independent Test**: abrir o `/control/couple` (abre em "Quem gastou"), trocar para "Tipo de gasto" (o endereço muda para `?chart=type`), recarregar e trocar de idioma (a visão continua), combinar com parte, categoria e quem pagou.

### Tests for User Story 2 ⚠️

- [X] T017 [P] [US2] Teste de `src/lib/couple-chart-view.ts` em `tests/unit/lib/couple-chart-view.test.ts`: `parseCoupleChartView` (ausente, `"people"`, inválido e array → `"people"`; `"type"` → `"type"`) e `buildCoupleChartViewUrl` (`people` → `/control/couple`, `type` → `/control/couple?chart=type`)
- [X] T018 [P] [US2] Teste de `CouplePeopleChart` em `tests/unit/components/couple-people-chart.test.tsx`: uma série por pessoa (nome, cor e `limitCents`) + "Juntos" (`togetherLimitCents`); com `activeUserId`, só a pessoa
- [X] T019 [P] [US2] Teste de `CoupleChartViewToggle` em `tests/unit/components/couple-chart-view-toggle.test.tsx`: dois botões com `aria-pressed`, rótulos "Quem gastou" / "Tipo de gasto", `onChange` com o valor, grupo com `aria-label`
- [X] T020 [P] [US2] Atualizar `tests/unit/components/couple-control-dashboard.test.tsx`: sem `initialView` (ou `people`), o gráfico tem as duas pessoas + Juntos; a troca para "Tipo de gasto" mostra Essenciais, Livre e Tudo e chama `history.replaceState` com `?chart=type`; uma parte ativa em "Tipo de gasto" tira o "Tudo"; o filtro de quem pagou numa pessoa em "Quem gastou" deixa só a linha dela; categoria e parte filtram as linhas das duas visões
- [X] T021 [P] [US2] Atualizar `tests/unit/components/couple-month-overview.test.tsx` para garantir que a Home continua igual depois da extração do `CouplePeopleChart`
- [X] T022 [P] [US2] Asserções em `tests/integration/couple-control.queries.test.ts`: cada `people[i]` tem `percent` e `limitCents` iguais aos de `getCoupleHomeMonth` no mesmo mês, e `limitCents` somam `presentLimitCents` (não roda aqui)

### Implementation for User Story 2

- [X] T023 [P] [US2] Criar `src/lib/couple-chart-view.ts` (sem diretiva): `COUPLE_CHART_VIEWS = ["people", "type"] as const`, `CoupleChartView`, `COUPLE_CHART_VIEW_PARAM = "chart"`, `parseCoupleChartView(value: unknown): CoupleChartView` (padrão `"people"`) e `buildCoupleChartViewUrl(view)`, usando `COUPLE_CONTROL_PATH`
- [X] T024 [US2] Em `src/lib/couple-control.ts`, adicionar a `CoupleControlPerson` `percent: number` ("Mesma porcentagem da aba Casal da Home") e `limitCents: number` ("os dois somam `presentLimitCents`"); em `src/features/couple-control/queries.ts`, ler as rendas dos membros no mês e calcular com `getCoupleLimits({ first, second, plannedCents: presentLimitCents })` na ordem `context.memberIds`, como em `src/features/couple-home/queries.ts`
- [X] T025 [US2] Criar `src/features/couple-home/components/couple-people-chart.tsx` (`"use client"` justificado: Recharts) com a montagem de pontos e séries por pessoa + Juntos que hoje está em `couple-month-overview.tsx` (`TOGETHER_KEY`, `buildCumulativeSeriesByKey`, `USER_COLOR_STROKES`, `seriesChartSummary`); props conforme `contracts/ui.md`
- [X] T026 [US2] Em `src/features/couple-home/components/couple-month-overview.tsx`, usar `CouplePeopleChart` no lugar do código extraído, com o mesmo resultado
- [X] T027 [P] [US2] Criar `src/features/couple-control/components/couple-chart-view-toggle.tsx` (`"use client"` justificado: botões com estado), com alvos `min-h-11` e o ativo marcado com borda/peso (não só cor), no estilo dos botões de `payer-filter.tsx`
- [X] T028 [US2] Em `src/features/couple-control/components/couple-control-dashboard.tsx`, adicionar a prop `initialView: CoupleChartView` e o estado `view`; a troca faz `window.history.replaceState(null, "", localizedPath(buildCoupleChartViewUrl(view)))` (`useLocalizedPath`, como em `couple-plan-tabs.tsx`); passar `chart` ao `MonthOverview` com o toggle acima do gráfico: em `people`, um `CouplePeopleChart` com `items` (já filtrados por quem pagou, categoria e parte) mapeados para `{ userId: paidByUserId, amountCents, spentOn }`, `togetherLimitCents = presentLimitCents` e `activeUserId = payer`; em `type`, um `SpendingChart` com `showTotal`, as partes (`activePart ? [activePart] : PRESENT_PARTS`), `buildPartSeries(byCategory, today)` e `partLimitCents`
- [X] T029 [US2] Em `src/app/[lang]/control/couple/page.tsx`, receber `searchParams` (Promise), calcular `parseCoupleChartView(params[COUPLE_CHART_VIEW_PARAM])` no servidor e passar `initialView` ao `CoupleControlDashboard`
- [X] T030 [P] [US2] Dicionários: `coupleControl.chartView.label` = "Ver gráfico por" / "Chart view", `coupleControl.chartView.people` = "Quem gastou" / "Who spent", `coupleControl.chartView.type` = "Tipo de gasto" / "Spending type", em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`

**Checkpoint**: US2 testável (quickstart, passo 2).

---

## Phase 5: User Story 3 - Ver a linha "Tudo" no Controle individual (Priority: P2)

**Goal**: o gráfico do Controle individual mostra Essenciais, Livre e Tudo sem parte ativa.

**Independent Test**: `/control` sem parte ativa mostra "Tudo"; ao ativar uma parte, "Tudo" some; a Home individual continua sem "Tudo".

- [X] T031 [P] [US3] Atualizar `tests/unit/components/control-dashboard.test.tsx` (o gráfico tem "Tudo" sem parte ativa e não tem com parte ativa) e `tests/unit/components/home-view.test.tsx` (sem "Tudo")
- [X] T032 [US3] Em `src/features/control/components/control-dashboard.tsx`, passar `showTotal` ao `MonthOverview`

**Checkpoint**: US3 testável (quickstart, passo 3).

---

## Phase 6: User Story 4 - Voltar para a Home de qualquer tela (Priority: P2)

**Goal**: botão "Voltar" no início de Planejamento, Planejamento do casal, Controle, Controle do casal e Perfil, que leva à Home na aba certa.

**Independent Test**: tocar em "Voltar" em cada uma das 5 telas; conferir que ele não aparece na Home, no login, no convite nem nos fluxos.

- [X] T033 [P] [US4] Teste de `BackLink` em `tests/unit/components/back-link.test.tsx`: link com o texto "Voltar" / "Back", o `href` recebido, a seta `aria-hidden` e a classe de alvo `min-h-11`
- [X] T034 [P] [US4] Criar `src/components/back-link.tsx` (Server Component, sem diretiva) com `next/link`, `ArrowLeft` do lucide e `t("common.back")` via `getI18n()`; adicionar `common.back` ("Voltar" / "Back") nos dicionários `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`
- [X] T035 [US4] Inserir `<BackLink href={localizePath(HOME_PATH) + HOME_INDIVIDUAL_SEARCH} />` como primeiro filho do `<main>` em `src/app/[lang]/planning/page.tsx`, `src/app/[lang]/control/page.tsx` e `src/app/[lang]/profile/page.tsx`, e `<BackLink href={localizePath(HOME_PATH) + HOME_COUPLE_SEARCH} />` em `src/app/[lang]/planning/couple/page.tsx` e `src/app/[lang]/control/couple/page.tsx` (nos dois retornos, inclusive o `unplanned`); não tocar em `src/app/[lang]/personal-planning/` nem em `src/app/[lang]/couple-planning/`

**Checkpoint**: US4 testável (quickstart, passo 5).

---

## Phase 7: User Story 5 - Lista de gastos do Controle mais limpa (Priority: P3)

**Goal**: nome da categoria só no tooltip do ícone, nas listas dos dois Controles.

**Independent Test**: nenhuma linha da lista mostra a categoria em texto; hover, Tab ou toque no ícone mostram o nome.

- [X] T036 [P] [US5] Teste de `CategoryIconTooltip` em `tests/unit/components/category-icon-tooltip.test.tsx`: botão com `aria-label` = nome exibido (inclui o texto de categoria ausente de `categoryDisplayName`); o tooltip abre com foco, com hover e com clique, e fecha com um segundo clique
- [X] T037 [P] [US5] Atualizar `tests/unit/components/actual-expense-list.test.tsx`: o nome da categoria não aparece como texto na linha, e o ícone tem o nome acessível; data, parte, quem pagou e "Gasto do casal" continuam
- [X] T038 [US5] Criar `src/components/category-icon-tooltip.tsx` (`"use client"` justificado: Tooltip controlado com estado para abrir ao toque): `button type="button"` `size-11` com `CategoryIcon` dentro, `TooltipProvider`/`Tooltip open={open} onOpenChange={setOpen}`, `onClick` alternando `open`
- [X] T039 [US5] Em `src/features/control/components/actual-expense-list.tsx`, trocar `CategoryIcon` por `CategoryIconTooltip`, remover o bloco `showCategory` (texto da categoria) e a prop `showCategory`; remover a prop de `src/features/control/components/control-dashboard.tsx` e de `src/features/couple-control/components/couple-control-dashboard.tsx`

**Checkpoint**: US5 testável (quickstart, passo 4).

---

## Phase 8: User Story 6 - Logo do produto (Priority: P3)

**Goal**: logo clara/escura no cabeçalho, no login e no convite, sem o ícone de carteira.

**Independent Test**: as três telas nos dois temas; só uma logo visível; o `alt` é o nome do produto.

- [X] T040 [P] [US6] Teste de `AppLogo` em `tests/unit/components/app-logo.test.tsx`: duas imagens (`logoBright` com `dark:hidden`, `logoDark` com `hidden dark:block`), só uma com `alt` = `APP_NAME`, a outra com `alt=""`; sem `preload`. Atualizar `tests/unit/components/app-header.test.tsx` (logo no link da Home, sem o ícone de carteira), `login-page.test.tsx` e `invite-page.test.tsx`
- [X] T041 [P] [US6] Criar `src/components/app-logo.tsx` (Server Component) com `next/image`, `width={2172} height={724}`, altura por `className` (`h-8 w-auto` por padrão), seguindo o exemplo "Theme detection" da doc do Next 16 e as variantes `dark:` do Tailwind (que no projeto são `prefers-color-scheme`)
- [X] T042 [US6] Em `src/features/planning/components/app-header.tsx`, trocar o `span` com `Wallet` e o texto por `<h1><AppLogo /></h1>` dentro do `Link` (alvo `min-h-11`); remover o import de `Wallet`
- [X] T043 [US6] Em `src/app/[lang]/login/page.tsx` e `src/app/[lang]/invite/[token]/page.tsx`, trocar `<h1 …>{APP_NAME}</h1>` por `<h1><AppLogo className="h-12 w-auto" /></h1>`; manter `APP_NAME` no `metadata` de `src/app/[lang]/layout.tsx` (FR-021)

**Checkpoint**: US6 testável (quickstart, passo 6).

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T044 Teste rastreável à spec em `tests/unit/specs/ui-adjustments.test.tsx`, cobrindo um cenário de cada história: subtítulo do mês e divisão 60/40 (US1), visão inicial "Quem gastou" e `?chart=type` (US2), "Tudo" no Controle individual (US3), `BackLink` com a aba certa (US4), categoria só no tooltip (US5) e `AppLogo` com o `alt` (US6)
- [X] T045 [P] Procurar textos e chaves que sobraram: `grep -rn "showCategory\|Wallet\|monthInSentence" src` (remover só o que ficou sem uso) e conferir que pt-BR e en-US têm as mesmas chaves novas
- [ ] T046 Rodar `npx vitest run tests/unit`, `npx tsc --noEmit` e `npm run lint`; seguir o roteiro manual de `specs/017-ui-adjustments/quickstart.md` em 360 px e desktop, nos dois temas — testes, tsc e lint passam; falta o roteiro manual (360 px e desktop, claro e escuro)
- [X] T047 [P] Marcar as tarefas concluídas neste arquivo e registrar no commit final que os testes de integração (T011, T022) estão escritos e não foram executados (sem banco local)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências.
- **Foundational (Phase 2)**: depende do Setup e bloqueia só a US2 e a US3.
- **US1 (Phase 3)**, **US4 (Phase 6)**, **US5 (Phase 7)** e **US6 (Phase 8)**: dependem só do Setup e podem começar em paralelo com a Phase 2.
- **US2 (Phase 4)** e **US3 (Phase 5)**: dependem da Phase 2.
- **Polish (Phase 9)**: depende de todas as histórias.

### Conflitos de arquivo (mesmo arquivo, não paralelizar)

- Dicionários `pt-BR.ts`/`en-US.ts`: T007, T016, T030, T034 (uma tarefa por vez).
- `couple-control-dashboard.tsx`: T028 (US2) antes de T039 (US5).
- `control-dashboard.tsx`: T032 (US3) e T039 (US5).
- `src/app/[lang]/control/couple/page.tsx`: T029 (US2) e T035 (US4).
- `src/app/[lang]/planning/couple/page.tsx`: T015 (US1) e T035 (US4).

### Within Each User Story

- Testes primeiro (devem falhar), depois lib/query, depois componentes, depois páginas.

### Parallel Opportunities

- Phase 2: T002, T003 e T004 juntos.
- US1: T009, T010 e T011 juntos; T013 e T016 em paralelo com T012.
- US2: T017–T022 juntos; T023 e T027 em paralelo com T024/T025.
- US4, US5 e US6 podem andar em paralelo com a US1 (arquivos diferentes, exceto os conflitos acima).

---

## Parallel Example: User Story 2

```text
# Testes juntos:
T017 tests/unit/lib/couple-chart-view.test.ts
T018 tests/unit/components/couple-people-chart.test.tsx
T019 tests/unit/components/couple-chart-view-toggle.test.tsx
T020 tests/unit/components/couple-control-dashboard.test.tsx

# Depois, em paralelo:
T023 src/lib/couple-chart-view.ts
T027 src/features/couple-control/components/couple-chart-view-toggle.tsx
```

---

## Implementation Strategy

### MVP First

1. Phase 1 → Phase 3 (US1): divisão do planejamento do casal e subtítulo do mês.
2. Validar pelo quickstart, passo 1.

### Incremental Delivery

1. Phase 2 → US2 → US3 (gráficos).
2. US4 (Voltar) → US5 (tooltip) → US6 (logo).
3. Phase 9.

Cada história entra num commit próprio, com o formato `tipo(escopo): descrição [T###-T###]`.

## Notes

- Sem migration, sem Server Action nova.
- O gráfico da aba Casal da Home e a Home individual não mudam (T021, T031 garantem).
