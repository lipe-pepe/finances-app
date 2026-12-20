---

description: "Tarefas da feature 025 — Fechamento do mês"
---

# Tasks: Fechamento do mês

**Input**: Design documents from `specs/025-month-closing/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/server-actions.md](contracts/server-actions.md),
[quickstart.md](quickstart.md)

**Tests**: obrigatórios pela constituição (Princípio II). Escreva os testes de cada história primeiro e
veja-os falhar.

**Organization**: por história de usuário, na ordem de prioridade: US1 e US2 (P1), US3 e US4 (P2), US5 e
US6 (P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US6)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar `025-month-closing`.
- **Next.js 16**: antes de mexer em páginas, Server Actions ou revalidação, ler o guia correspondente em
  `node_modules/next/dist/docs/` (AGENTS.md).
- **Idioma**: identificadores em inglês e comentários em português. Todo texto novo entra em
  `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com a mesma chave. Todo `"use client"` novo leva um
  comentário com a justificativa.
- **Visual**: o board "Finanças Pessoais — Redesign", Rodada 9
  (https://claude.ai/artifact/9CDXzFGVkqbMdR34A3ByUQ), é a referência. Os valores e nomes do board são
  exemplos.
  - A parte "Educação" do board não existe: as partes são só Gastos Essenciais e Livre, e a parte vem do
    próprio gasto.
  - Só tokens: verde para economia, vermelho para "além do planejado", rosa para o casal e o acerto.
  - Alvos de no mínimo 44 px, a partir de 360 px, nos dois temas.
- **Textos exatos**: os textos estão na spec (FR-005, FR-007, FR-015, FR-017–FR-020, FR-024). Não
  inventar outros. A moeda vem do usuário, pelo formatador que o app já usa.
- **Banco**: a migração é escrita e versionada, mas **não é aplicada** sem autorização explícita do
  usuário (o `.env.local` aponta para o banco remoto).
- **Commits**: `tipo(escopo): descrição [T###]`. Antes de cada um, os testes unitários afetados,
  `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Phase 1: Setup

- [X] T001 Confirmar a branch `025-month-closing` e commitar os documentos de `specs/025-month-closing/` e `docs/design/fechamento-briefing.md`. Registrar a linha de base de `npm run test:unit`, `npx tsc --noEmit` e `npm run lint` numa seção "Notas da implementação" no fim deste `specs/025-month-closing/tasks.md`

---

## Phase 2: Foundational (bloqueia todas as histórias)

**Purpose**: banco, mês fechado somente leitura, funções puras e dados de qualquer mês.

### Banco

- [X] T002 Adicionar ao `prisma/schema.prisma`:
  - o enum `ClosingView` (`individual`, `couple`, mapeado para `closing_view`);
  - o model `CoupleSettlement` (`@@map("couple_settlements")`): `coupleId` UUID com FK `couples.id`, ON DELETE CASCADE; `month` `@db.Date` ("Sempre o dia 1 do mês fechado"); `settledAt` TIMESTAMPTZ com DEFAULT now(); chave primária `(coupleId, month)`; relação em `Couple`;
  - o model `ClosingDismissal` (`@@map("closing_dismissals")`): `userId` UUID; `month` `@db.Date` ("Dia 1 do mês fechado cuja faixa foi dispensada"); `view ClosingView`; `createdAt` TIMESTAMPTZ com DEFAULT now(); chave primária `(userId, month, view)`.
  - Seguir o padrão de nomes `@map` snake_case dos models existentes.
- [X] T003 Criar `prisma/migrations/20261219000000_month_closing/migration.sql`:
  - o SQL gerado pelo Prisma (`npx prisma migrate diff`, sem aplicar);
  - uma seção de SQL manual no padrão de `20261118000000_couple_home`: FK de `closing_dismissals.user_id` para `auth.users("id")` com ON DELETE CASCADE;
  - `ENABLE ROW LEVEL SECURITY` nas duas tabelas;
  - política `SELECT TO authenticated USING ("couple_id" = public.my_couple_id())` em `couple_settlements`;
  - política `SELECT TO authenticated USING ("user_id" = auth.uid())` em `closing_dismissals`;
  - nenhuma política de escrita.
  - Rodar `npx prisma generate`. **Não aplicar.**
- [X] T004 [P] Teste de migração em `tests/integration/month-closing.migration.test.ts`, no padrão de `couple-settings.migration.test.ts`: as tabelas, as chaves primárias, o enum e o RLS ligado existem
- [X] T005 [P] Teste de RLS em `tests/integration/month-closing.rls.test.ts`, no padrão de `couple-home.rls.test.ts`:
  - membro do casal lê a linha de acerto do casal, e não membro não lê;
  - usuário lê só as próprias dispensas;
  - insert, update e delete pelo cliente autenticado são negados nas duas tabelas.

### Mês fechado somente leitura (FR-004)

- [X] T006 Adicionar `{ code: "CLOSED_MONTH" }` ao `ActionError` em `src/lib/action-result.ts`. Adicionar `errors.closedMonth` ("Este mês está fechado e não pode ser alterado." / "This month is closed and can't be changed.") em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`. Mapear o código para a mensagem onde os outros códigos são traduzidos (procurar `MONTH_CHANGED` em `src/`)
- [X] T007 [P] Testes de integração com falha esperada:
  - em `tests/integration/control.actions.test.ts`: `updateActualExpense` e `deleteActualExpense` num gasto com `spentOn` no mês anterior ao corrente devolvem `CLOSED_MONTH` e não alteram o banco;
  - em `tests/integration/couple-home.actions.test.ts`: o mesmo para `updateCoupleActualExpense` e `deleteCoupleActualExpense`;
  - gastos do mês corrente continuam editáveis.
- [X] T008 Implementar a guarda nas quatro actions (research R7):
  - Em `src/features/control/actions.ts` e `src/features/couple-home/actions.ts`, ler antes o gasto pelo id e dono (`{id, userId}` ou `{id, coupleId}`).
  - Se não existir, `NOT_FOUND` como hoje.
  - Se `spentOn` for anterior a `toPlanningMonth(getToday(new Date()))`, devolver `CLOSED_MONTH`.
  - Incluir `spentOn >= mês corrente` no `where` do `updateMany` e do `deleteMany`, contra corrida.

### Funções puras

- [X] T009 [P] Testes unitários em `tests/unit/lib/couple-settlement.test.ts`, em tabela de casos (SC-003):
  - só uma pessoa passou: 60/40, limites 1800/1200, gastos 3100/0 → excesso 1300, devedor deve 1300 × 40% = R$ 520,00;
  - as duas passaram: compensação e devedor da diferença;
  - ninguém passou: `none`;
  - valores que se anulam: `zeroed`;
  - parte 0%;
  - arredondamento de meio centavo para cima;
  - gasto igual à parte: sem excesso.
- [X] T010 Implementar `computeCoupleSettlement` em `src/lib/couple-settlement.ts`, com os tipos `SettlementPerson`, `Line` e o resultado `none | zeroed | debt` exatamente como em data-model.md:
  - `excesso = max(0, spent − limit)`;
  - `devido(from→to) = roundHalfUp(excesso(to) × percent(from) / 100)`;
  - compensação pela diferença.
- [X] T011 [P] Testes unitários em `tests/unit/lib/month-closing.test.ts`:
  - `computeClosingResult`: saved, exact, over; `usedPercent` null com planejado 0; arredondamento.
  - `shouldOpenClosing`: as 8 combinações de `previousConfirmed`, `currentConfirmed` e `dismissed`; só abre com `true, false, false`.
  - `pickInitialMonth`: aba com auto → mês anterior; sem auto → mês corrente.
- [X] T012 Implementar `computeClosingResult`, `shouldOpenClosing` e `pickInitialMonth` em `src/lib/month-closing.ts` (research R4 e R6, data-model `ClosingResult`)

### Dados de qualquer mês

- [X] T013 Extrair `getCoupleMonthControl(userId, month)` de `getCoupleControlData` em `src/features/couple-control/queries.ts`:
  - devolve o formato "open" do `CoupleControlData` com `month` no lugar de `today`: pessoas, gastos completos com nome, categoria, parte e quem pagou, limites por parte e percentuais;
  - ou null sem casal ou sem planejamento do casal confirmado no mês;
  - `getCoupleControlData` passa a chamá-la com o mês corrente, sem mudar o que devolve.
  - Atualizar `tests/integration/couple-control.queries.test.ts` com um caso de mês anterior.
- [X] T014 Criar `src/features/month-closing/queries.ts`:
  - `isMonthSettled(coupleId, month): Promise<boolean>`;
  - `getClosingDismissals(userId, month): Promise<{ individual: boolean; couple: boolean }>`.
  - Prisma, filtrado pelo casal ou pelo usuário, com `import "server-only"`.

**Checkpoint**: banco, guarda, funções puras e consultas prontas. As histórias podem começar.

---

## Phase 3: User Story 1 - Ver o Fechamento de um mês encerrado (Priority: P1) 🎯 MVP

**Goal**: na aba Individual, escolher um mês encerrado com planejamento confirmado abre o Fechamento:
título com o total, resultado, gráfico com filtros, lista somente leitura e aviso de mês fechado. O select
começa no mês do cadastro.

**Independent Test**: com planejamento individual confirmado no mês passado e gastos abaixo do planejado,
escolher o mês passado no select mostra "Fechamento de <mês>", "Você economizou R$ X…", Planejado, Gasto e
Usado, e a lista sem editar nem apagar. O mês corrente mostra a Home normal.

### Tests for User Story 1

- [X] T015 [P] [US1] Atualizar `tests/integration/home.queries.test.ts` e `tests/integration/home.actions.test.ts`:
  - `getHomeMonths(today, signupMonth)` lista do mês do cadastro até o corrente, em ordem decrescente, mesmo sem planejamento;
  - `loadHomeMonth` recusa um mês anterior ao cadastro;
  - o bundle de mês fechado traz `coupleClosing` e `settled`.
- [X] T016 [P] [US1] Testes de componente em `tests/unit/components/closing-result.test.tsx`: as três mensagens do FR-007 com o valor formatado, o estilo positivo ou de alerta com ícone (FR-008), e Planejado, Gasto e Usado, com "—" quando o planejado é 0
- [X] T017 [P] [US1] Testes de componente em `tests/unit/components/month-closing-view.test.tsx`:
  - a ordem do FR-006: título com o total, resultado, gráfico, lista, CTA;
  - o aviso de mês fechado (FR-013);
  - a lista sem botões de editar ou apagar;
  - o CTA "Planejar <mês novo>" escondido com `currentPlanned` (FR-030).

### Implementation for User Story 1

- [X] T018 [US1] Adicionar `getCurrentUserSignupMonth()` em `src/lib/auth.ts`: lê `user.created_at` de `supabase.auth.getUser()`, converte para `APP_TIME_ZONE` e devolve "YYYY-MM-01" (research R8). Teste unitário da conversão de fuso (por exemplo, 01/12 às 01h UTC é novembro em São Paulo) em `tests/unit/lib/signup-month.test.ts`, extraindo a conversão para uma função pura `toSignupMonth(createdAt)` em `src/lib/planning-month.ts`
- [X] T019 [US1] Alterar `getHomeMonths` em `src/features/home/queries.ts` para receber `signupMonth` e listar do mês do cadastro até o corrente (FR-001). Ajustar `loadHomeMonth` em `src/features/home/actions.ts` e a página `src/app/[lang]/page.tsx` para passarem o mês do cadastro
- [X] T020 [US1] Ampliar `HomeMonthBundle` em `src/features/home/queries.ts` com `coupleClosing: CoupleMonthControl | null` e `settled: boolean`, preenchidos só para mês fechado (`getCoupleMonthControl` e `isMonthSettled`). Devolver no `loadHomeMonth`
- [X] T021 [P] [US1] Adicionar a `ActualExpenseList` (`src/features/control/components/actual-expense-list.tsx`) o prop `readOnly`, que esconde editar e apagar, e o rodapé "Total dos gastos exibidos (N)" com a soma dos itens recebidos (FR-012). Chaves `control.shownTotal` nos dois dicionários
- [X] T022 [US1] Adicionar a `ControlDashboard` (`src/features/control/components/control-dashboard.tsx`) os props `endDate` (data usada no lugar de `today` para o título e o gráfico; padrão `today`) e `readOnly` (repassado à lista). O Controle atual não muda
- [X] T023 [P] [US1] Criar `src/features/month-closing/components/closing-result.tsx`: o bloco de resultado, sem subtítulo, a partir de `computeClosingResult`. Plural "Vocês" via prop `audience: "individual" | "couple"`. Chaves `closing.result.*` nos dois dicionários
- [X] T024 [P] [US1] Criar `src/features/month-closing/components/closing-plan-cta.tsx`: o bloco final com "Planejar <mês novo>", que leva a `individualPlanHref` na aba Individual e a `COUPLE_PLANNING_PATH` na Casal. Não renderiza nada com `currentPlanned` (FR-030)
- [X] T025 [US1] Criar `src/features/month-closing/components/month-closing-view.tsx`:
  - recebe `HomeMonthData` do mês fechado, categorias, `newMonth` e `currentPlanned`;
  - mostra "Fechamento de <mês>" com o total, o aviso de mês fechado (FR-013), `ClosingResult` com `presentLimitCents` e o total gasto, `ControlDashboard` com `endDate` no último dia do mês e `readOnly`, e `ClosingPlanCta`.
  - Chaves `closing.title`, `closing.lockedNotice` e `closing.planCta`.
- [X] T026 [US1] Em `src/features/home/components/home-view.tsx` e `home-month-states.tsx`, trocar o conteúdo do status `closed` da aba Individual por `MonthClosingView`, sem o formulário de registro (FR-002). Remover o que ficar sem uso de `ClosedMonthNotice`, ajustando os testes antigos com a citação da feature 025

**Checkpoint**: US1 funciona e é testável sozinha (MVP).

---

## Phase 4: User Story 2 - Fechamento do casal e acerto (Priority: P1)

**Goal**: na aba Casal, o Fechamento mostra o resultado em plural, "Cada um na sua parte", o card "Acerto
entre vocês" e o gráfico com "Ver gráfico por".

**Independent Test**: casal 60/40 em que só uma pessoa passou da parte. O mês passado na aba Casal
mostra "<devedor> deve R$ X a <credor>", com X = excesso × percentual de quem deve.

### Tests for User Story 2

- [X] T027 [P] [US2] Testes de componente em `tests/unit/components/couple-shares.test.tsx`: cada pessoa com primeiro nome, %, quanto pagou, parte, e "R$ X abaixo da parte" ou "R$ X além da parte" (com estilo de alerta e ícone), na cor da pessoa com o nome ao lado (FR-015)
- [X] T028 [P] [US2] Testes de componente em `tests/unit/components/settlement-card.test.tsx`, só no estado pendente:
  - `debt` mostra "<devedor> deve R$ X a <credor>", a linha que explica a origem e o botão "Marcar como acertado", sem a fórmula (FR-017, FR-022);
  - `none` mostra "Sem acerto este mês" e `zeroed` mostra "Acerto zerado", sem botão (FR-019).
- [X] T029 [P] [US2] Testes de componente em `tests/unit/components/couple-month-closing-view.test.tsx`:
  - a ordem do FR-006 com os blocos do casal;
  - "Vocês economizaram/gastaram…";
  - "Ver gráfico por" presente;
  - a lista sem editar nem apagar e com "Pago por".

### Implementation for User Story 2

- [X] T030 [US2] Adicionar a `CoupleControlDashboard` (`src/features/couple-control/components/couple-control-dashboard.tsx`) os props `endDate` e `readOnly`, repassados ao gráfico e à `ActualExpenseList`, com o rodapé do total exibido. O Controle do casal não muda
- [X] T031 [P] [US2] Criar `src/features/month-closing/components/couple-shares.tsx`: "Cada um na sua parte", a partir das pessoas de `CoupleMonthControl` e da soma dos gastos por quem pagou (`ClosingPerson` do data-model). Chaves `closing.shares.*`
- [X] T032 [US2] Criar `src/features/month-closing/components/settlement-card.tsx` como `"use client"` (justificativa: botão que chama a action e mostra o estado otimista):
  - recebe `CoupleSettlementResult`, os nomes e `settled`;
  - nesta fase, só o estado pendente e os estados `none` e `zeroed`;
  - chaves `closing.settlement.*`.
- [X] T033 [US2] Criar `src/features/month-closing/components/couple-month-closing-view.tsx`:
  - recebe `CoupleMonthControl`, `settled`, `newMonth` e `currentPlanned`;
  - mostra o título com o total, o aviso, `ClosingResult` (audience couple, planejado = limite de Juntos, gasto = total do casal), `CoupleShares`, `SettlementCard` com `computeCoupleSettlement`, `CoupleControlDashboard` com `endDate` e `readOnly` (o `?chart=` funciona como no Controle) e `ClosingPlanCta`.
- [X] T034 [US2] Em `src/features/couple-home/components/couple-home-view.tsx` (ou onde a aba Casal trata o status `closed`), renderizar `CoupleMonthClosingView` com `bundle.coupleClosing` no mês fechado com planejamento do casal. Sem casal, a aba Casal continua não existindo (FR-003)

**Checkpoint**: US1 e US2 funcionam de forma independente.

---

## Phase 5: User Story 3 - Marcar o acerto como pago (Priority: P2)

**Goal**: qualquer membro do casal marca o acerto como pago. O card fica discreto com "<devedor> pagou R$ X
a <credor>" e "Desfazer". O estado vale para os dois.

**Independent Test**: tocar em "Marcar como acertado" muda o card. Com a outra conta, o card aparece
acertado. "Desfazer" volta ao pendente.

### Tests for User Story 3

- [X] T035 [P] [US3] Testes de integração em `tests/integration/month-closing.actions.test.ts`, para `markCoupleSettlement` e `undoCoupleSettlement`:
  - sem sessão → `UNAUTHENTICATED`;
  - mês inválido, corrente, futuro ou anterior ao cadastro → `NOT_FOUND`;
  - sem casal ou sem planejamento do casal confirmado → `NOT_FOUND`;
  - resultado `none` ou `zeroed` → `NOT_FOUND`;
  - a outra pessoa do casal desfaz o que a primeira marcou;
  - marcar ou desfazer de novo → `ok` (idempotente);
  - outro casal não enxerga nem altera a linha.
- [X] T036 [P] [US3] Ampliar `tests/unit/components/settlement-card.test.tsx`:
  - estado acertado: card discreto, "<devedor> pagou R$ X a <credor>", "Desfazer", sem quem marcou nem quando (FR-020);
  - o clique chama a action e troca o estado;
  - em erro, volta ao estado anterior e mostra a mensagem.

### Implementation for User Story 3

- [X] T037 [US3] Criar `src/features/month-closing/schemas.ts` (Zod: `month` "YYYY-MM-01", `view` enum) e as actions `markCoupleSettlement` e `undoCoupleSettlement` em `src/features/month-closing/actions.ts`, com `authenticatedAction`:
  - validar que o mês é fechado e está na lista desde o cadastro;
  - validar que o casal existe e que `computeCoupleSettlement` sobre `getCoupleMonthControl` dá `debt`;
  - upsert ou delete em `couple_settlements`;
  - `revalidatePath(HOME_ROUTE, "page")`.
  - O último a agir vale (FR-021).
- [X] T038 [US3] Completar `SettlementCard`:
  - estado acertado discreto com "Desfazer";
  - chamada às actions com estado otimista (`useOptimistic` ou `useTransition`);
  - erro com rollback;
  - botões com no mínimo 44 px.
  - Atualizar o `settled` do mês carregado no `HomeShell` (ou recarregar o mês via `loadHomeMonth`), para a troca de mês não mostrar o estado velho.

**Checkpoint**: acerto completo.

---

## Phase 6: User Story 4 - Home no começo do mês (Priority: P2)

**Goal**: no mês corrente, a aba com o mês anterior confirmado, o mês atual sem confirmar e sem dispensa
abre no Fechamento do mês anterior, com a faixa. "Dispensar" vale por pessoa, aba e mês, em qualquer
aparelho. Confirmar o planejamento do mês novo encerra a regra.

**Independent Test**: mês passado planejado e atual não. A Home abre no Fechamento com a faixa.
"Dispensar" leva ao mês corrente, e a faixa não volta após recarregar. Confirmar o planejamento numa aba
muda só essa aba.

### Tests for User Story 4

- [X] T039 [P] [US4] Ampliar `tests/integration/month-closing.actions.test.ts` com `dismissMonthClosing`:
  - sem sessão → `UNAUTHENTICATED`;
  - `month` diferente do mês anterior ao corrente → `NOT_FOUND`;
  - `view` inválida → erro de validação;
  - `view: "couple"` sem casal → `NOT_FOUND`;
  - grava uma linha e repetir não falha;
  - a dispensa de uma pessoa não afeta a outra do casal (FR-025).
- [X] T040 [P] [US4] Testes de componente em `tests/unit/components/closing-banner.test.tsx`:
  - o texto "<mês anterior> acabou. Hora de planejar <mês novo>.";
  - o botão "Planejar <mês novo>" com o destino da aba;
  - "Dispensar" chama a action e avisa o pai.
- [X] T041 [P] [US4] Atualizar `tests/unit/components/home-shell.test.tsx`:
  - aba com `autoClosing` abre no mês anterior com a faixa;
  - sem `autoClosing`, abre no mês corrente;
  - Individual no corrente e Casal no Fechamento ao mesmo tempo;
  - escolher um mês pelo select fixa a escolha e não mostra a faixa (FR-027);
  - após "Dispensar", vai ao mês corrente.

### Implementation for User Story 4

- [X] T042 [US4] Implementar `dismissMonthClosing` em `src/features/month-closing/actions.ts`: upsert em `closing_dismissals` e `revalidatePath(HOME_ROUTE, "page")`
- [X] T043 [P] [US4] Criar `src/features/month-closing/components/closing-banner.tsx` como `"use client"` (justificativa: botão "Dispensar" chama a action e muda o mês mostrado). Chaves `closing.banner.*`
- [X] T044 [US4] Em `src/app/[lang]/page.tsx`, calcular `HomeClosingFlags` (data-model):
  - `previousMonth`;
  - `autoClosing` por aba com `shouldOpenClosing`, a partir do `confirmedAt` do planejamento pessoal e do casal no mês anterior e no corrente e de `getClosingDismissals`;
  - `currentPlanned` por aba.
  - Carregar o bundle do mês anterior na primeira rodada quando alguma aba tiver `autoClosing`, para abrir sem esperar. Tudo no mesmo `Promise.all`.
- [X] T045 [US4] Em `src/features/home/components/home-shell.tsx`:
  - o mês selecionado começa "automático";
  - em cada aba, o automático vem de `pickInitialMonth`;
  - escolher no select ou dispensar fixa o mês;
  - mostrar `ClosingBanner` só quando o mês exibido é o automático do Fechamento.
  - Passar `currentPlanned` e o mês novo para as views de Fechamento.
- [X] T046 [US4] Conferir que `confirmPersonalPlanning` e `confirmCouplePlanning` revalidam a Home (`revalidatePath(HOME_ROUTE, "page")`). Se não revalidarem, adicionar a revalidação e ajustar os testes de integração correspondentes (FR-026)

**Checkpoint**: US1–US4 funcionando.

---

## Phase 7: User Story 5 - Explorar os gastos do mês fechado (Priority: P3)

**Goal**: categoria, parte e, no casal, "Ver gráfico por" mudam gráfico, resumo, lista e o total exibido
juntos.

**Independent Test**: trocar os filtros no Fechamento muda o gráfico, o resumo, a lista e "Total dos
gastos exibidos (N)" de forma coerente.

- [X] T047 [P] [US5] Testes de componente em `tests/unit/components/month-closing-filters.test.tsx` (SC-006): no Individual, combinações de categoria e parte; no Casal, "Quem gastou" e "Tipo de gasto". O total e o N do rodapé conferem com os itens exibidos, e o gráfico não passa do último dia do mês fechado
- [X] T048 [US5] Corrigir em `ControlDashboard` e `CoupleControlDashboard` o que T047 apontar (por exemplo, um eixo do gráfico que use `today` em vez de `endDate`), sem mudar o comportamento do Controle

---

## Phase 8: User Story 6 - Mês encerrado sem planejamento (Priority: P3)

**Goal**: num mês fechado sem planejamento confirmado na aba, só a mensagem e o botão "Planejar <mês
novo>", que some se o mês corrente já estiver planejado.

**Independent Test**: escolher um mês fechado sem planejamento mostra "Você não fez planejamento e
controle em <mês>" ("Vocês não fizeram…" no casal) e o botão. Com o mês corrente planejado, só a mensagem.

- [X] T049 [P] [US6] Testes de componente em `tests/unit/components/no-plan-closing.test.tsx`: as duas variantes de texto (FR-005), o botão com o destino da aba e o botão ausente com `currentPlanned` (FR-030)
- [X] T050 [US6] Criar `src/features/month-closing/components/no-plan-closing.tsx` e usá-lo no status `closedUnplanned` das duas abas (`home-month-states.tsx` e a aba Casal), no lugar de `UnplannedMonthCard`/`NotPlannedMonthCard` para meses fechados. Chaves `closing.noPlan.*`. Ajustar os testes antigos com a citação da feature 025

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T051 Criar o teste rastreável `tests/unit/specs/025-month-closing.spec.test.tsx`, com ao menos um caso por história e as regras transversais:
  - mesmas chaves `closing.*` em pt-BR e en-US (FR-028);
  - nenhum texto de fórmula no card (FR-022);
  - nenhuma referência à parte "education".
- [X] T052 [P] Revisar acessibilidade e visual com o board, Rodada 9 (FR-029):
  - ícone e texto nos resultados;
  - nomes junto das cores das pessoas;
  - contraste AA nos dois temas;
  - 360 px sem rolagem horizontal;
  - alvos de 44 px;
  - cor de ação da aba (marca no Casal, cor do usuário no Individual).
- [X] T053 Rodar `npm run test:unit`, `npx tsc --noEmit`, `npm run lint` e `npm run build`, e `npm run test:integration` se houver `.env.test` com a migração aplicada no banco de teste. Registrar o resultado, inclusive o que não rodou, nas notas deste arquivo
- [ ] T054 Percorrer o roteiro de `specs/025-month-closing/quickstart.md` em 360 px e em tela larga, nos dois temas. Registrar nas notas os passos que dependem do usuário (aplicar a migração, contas do casal, dados no mês passado)

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002–T014)** → histórias.
- Na Foundational:
  - T002 → T003 → T004/T005;
  - T006 → T007 → T008;
  - T009 → T010;
  - T011 → T012;
  - T013 e T014 dependem de T002 (o Prisma Client gerado).
- **US1** depende só da Foundational. T018 → T019 → T020. T021 → T022 → T025 → T026.
- **US2** depende de US1: T022 e T023 (`ControlDashboard`/`ClosingResult`) e T020 (bundle).
- **US3** depende de US2 (`SettlementCard`).
- **US4** depende de US1 (views de Fechamento) e, para a aba Casal, de US2.
- **US5** depende de US1 e US2 (dashboards com `endDate`).
- **US6** depende só da Foundational e de T024 (`ClosingPlanCta`, para o destino do botão).
- **Polish** por último.

### Parallel Opportunities

- Foundational: T004, T005, T007, T009 e T011 podem ser escritos juntos. T010 e T012 são independentes
  entre si.
- US1: T015, T016 e T017 juntos; depois T021, T023 e T024 juntos.
- US2: T027, T028 e T029 juntos; T031 em paralelo com T030.
- US4: T039, T040 e T041 juntos; T043 em paralelo com T042.
- US6 pode correr em paralelo com US3, US4 e US5.

## Parallel Example: User Story 1

```text
T015 testes de getHomeMonths/loadHomeMonth
T016 testes de ClosingResult
T017 testes de MonthClosingView
→ depois: T021 ActualExpenseList readOnly | T023 ClosingResult | T024 ClosingPlanCta
```

## Implementation Strategy

### MVP First

Setup e Foundational, depois US1. Com isso, o mês fechado já fica somente leitura no servidor, e o
Fechamento individual aparece pelo select.

### Incremental Delivery

1. US1: Fechamento individual. Commit.
2. US2 e US3: casal e acerto. Commit por história.
3. US4: faixa do começo do mês e dispensa.
4. US5 e US6: filtros validados e mês sem planejamento.
5. Polish.

### Notes

- Um commit por tarefa ou por grupo pequeno de tarefas da mesma história, com os IDs no fim da mensagem.
- Não aplicar a migração sem pedir. Os testes que precisam dela ficam registrados como pendentes.

## Notas da implementação

- **Linha de base (T001)**: `npm run test:unit` 185 arquivos / 1552 testes verdes; `npx tsc --noEmit` e `npm run lint` sem erros.
- **Integração**: não há `.env.test` no ambiente, então `npm run test:integration` não roda. Os testes de integração são escritos mas ficam pendentes de execução até haver banco de teste com a migração aplicada.
- **T052 (revisão no código)**: resultados com ícone e texto; cada cor de pessoa vem com o primeiro nome; só tokens (`income`, `destructive`, `danger-soft`, `brand`); botões com `min-h-11`; blocos com `flex-wrap` para 360 px. A conferência visual nos dois temas e em 360 px depende de abrir o app e fica no T054.
- **T053 (verificação)**: `npm run test:unit` 197 arquivos / 1659 testes verdes; `npx tsc --noEmit`, `npm run lint` e `npm run build` sem erros. `npm run test:integration` **não rodou** (sem `.env.test` e sem a migração aplicada). Ficam escritos e pendentes de execução: `month-closing.migration`, `month-closing.rls`, `month-closing.actions`, e os casos novos de `control.actions`, `couple-home.actions`, `couple-control.queries`, `home.actions` e `home.queries`.
- **Contrato**: `dismissMonthClosing` devolve erro de validação (`VALIDATION`) para `view` inválida, como no T039; o contrato foi ajustado.
- **Pendente do usuário (T054)**:
  1. Autorizar e aplicar a migração `20261219000000_month_closing` (`npx prisma migrate deploy`), no banco de desenvolvimento e depois no de teste (`npm run db:deploy:test`).
  2. Criar `.env.test` e rodar `npm run test:integration`.
  3. Preparar dados: planejamento confirmado no mês passado (individual e do casal), gastos no mês passado e duas contas de um casal 60/40.
  4. Percorrer o `quickstart.md` em 360 px e em tela larga, nos dois temas, e conferir no navegador o `?chart=` e a faixa do começo do mês nas duas contas.
