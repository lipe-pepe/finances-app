---

description: "Task list for feature 020-settings-page"
---

# Tasks: Configurações (Perfil e Casal)

**Input**: Design documents from `/specs/020-settings-page/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md,
contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II):
- Todo comportamento novo tem teste unitário.
- A spec tem um teste rastreável a ela (T048).
- Toda Server Action nova ou alterada tem teste de integração, incluindo o caso sem sessão.
- Escreva os testes antes e veja-os falhar.
- Não há Supabase local: os testes de integração ficam escritos, mas não rodam aqui. Registre isso
  no commit e no relatório.
- **Nunca** rodar `prisma migrate` (o `.env.local` aponta para o banco remoto). A migração é só
  escrita, e `npx prisma generate` atualiza os tipos.

**Organization**: tarefas agrupadas pelas histórias da spec. A ordem de execução não é a numeração
da spec:
- A **US2** (página de Configurações, P1) vem primeiro, porque é a porta de entrada da seção Casal.
- Depois vêm a **US1** (divisão do casal, P1), a **US3** (convite, P2) e a **US4** (desfazer, P2).
- A migração única (as três tabelas e colunas) fica na Phase 2, porque US1 e US4 dependem dela.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US4)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar `020-settings-page`.
- **Next.js 16**: antes de escrever rotas, redirects, Server Actions, Server/Client Components ou
  chamar `revalidatePath`, ler os guias correspondentes em `node_modules/next/dist/docs/`
  (AGENTS.md). Em especial,
  `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/redirects.md`.
- **Idioma**: identificadores em inglês, comentários em português. Todo texto vem dos dicionários
  (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, mesma chave nos dois). Todo `"use client"` novo
  leva um comentário justificando (Princípio III).
- **Visual**: só tokens do tema, nada de `#hex`, `bg-[...]` ou paleta bruta. As classes de cor de
  pessoa vêm de `src/lib/user-color.ts`, e a cor de pessoa sempre aparece com o primeiro nome.
  Alvos ≥ 44 px, layout a partir de 360 px, temas claro e escuro, contraste AA.
- **Dados do casal**: todo acesso parte do `userId` autenticado e do casal dele
  (`getCoupleContext`). O cliente nunca envia `coupleId` nem `userId`. Sem `service_role`.
- **Valores**: em centavos inteiros. A ordem de cálculo é sempre convidou (`first`) e aceitou
  (`second`), e o centavo que sobra fica com `second`.
- **Commits**: formato `tipo(escopo): descrição [T###]`, escopos `settings`, `couple`,
  `couple-settings`, `db`, `i18n`, `ui`, `tests` e `docs`. Antes de cada commit, os testes unitários
  afetados, `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Phase 1: Setup

**Purpose**: conferir o ambiente e registrar a linha de base

- [X] T001 Conferir `git branch --show-current` = `020-settings-page` e rodar `npm run test:unit` para registrar a linha de base (anotar falhas preexistentes). Ler em `node_modules/next/dist/docs/` os guias de `redirects`, Server Actions, `revalidatePath` e Server/Client Components
- [X] T002 [P] Adicionar o primitivo shadcn `RadioGroup` em `src/components/ui/radio-group.tsx`, importando de `radix-ui` (já é dependência; nenhum pacote novo), no mesmo estilo de `src/components/ui/slider.tsx`: `"use client"` com comentário em português, `cn` de `"cn"`, só tokens do tema, item com alvo ≥ 44 px

---

## Phase 2: Foundational (bloqueia todas as histórias)

**Purpose**: schema e migração, rotas, textos e a regra pura da divisão

- [X] T003 Atualizar `prisma/schema.prisma` conforme [data-model.md](data-model.md):
  - Em `Couple`: `memberLowId String? @map("member_low_id") @db.Uuid`, `memberHighId String? @map("member_high_id") @db.Uuid`, `dissolvedAt DateTime? @map("dissolved_at") @db.Timestamptz(6)`, `@@unique([memberLowId, memberHighId])` e as relações `splitSettings CoupleSplitSetting[]` e `shareSnapshots CoupleShareSnapshot[]`.
  - Enum `CoupleSplitMode { equal proportional custom }` com `@@map("couple_split_mode")`.
  - Model `CoupleSplitSetting` (`couple_split_settings`): `coupleId` (FK cascade), `month @db.Date`, `mode`, `customUserId String? @db.Uuid`, `customPercent Int? @db.SmallInt`, `updatedBy @db.Uuid`, `updatedAt @updatedAt @db.Timestamptz(6)`, `@@id([coupleId, month])`.
  - Model `CoupleShareSnapshot` (`couple_share_snapshots`): `userId @db.Uuid`, `month @db.Date`, `coupleId` (FK cascade), `essentials`/`free`/`goals` `Decimal @db.Decimal(12, 2)`, `createdAt`, `@@id([userId, month])` e `@@index([coupleId])`.
  - Comentários em português em cada model. Rodar `npx prisma generate` (não rodar migrate).
- [X] T004 Escrever a migração `prisma/migrations/20261204000000_couple_settings/migration.sql`. Criar com `npx prisma migrate diff` a partir do schema anterior (sem aplicar) e completar à mão:
  - Backfill: `UPDATE couples SET member_low_id = least(...), member_high_id = greatest(...)` para cada casal com exatamente 2 linhas em `couple_members`.
  - `CHECK (member_low_id < member_high_id)`.
  - `CHECK (custom_percent BETWEEN 0 AND 100)`.
  - `CHECK ((custom_user_id IS NULL) = (custom_percent IS NULL))`.
  - `CHECK (mode <> 'custom' OR custom_percent IS NOT NULL)`.
  - `CHECK` de valores `>= 0` nos snapshots.
  - `ENABLE ROW LEVEL SECURITY` nas duas tabelas novas.
  - Políticas `couple_split_settings_select_member` (`FOR SELECT TO authenticated USING ("couple_id" = public.my_couple_id())`) e `couple_share_snapshots_select_own` (`USING ("user_id" = auth.uid())`), sem políticas de escrita, no padrão de `prisma/migrations/20261118000000_couple_home/migration.sql`.
- [X] T005 [P] Em `src/lib/app-routes.ts`, trocar `PROFILE_PATH` por `SETTINGS_PATH = "/settings"`, `SETTINGS_SECTION_PATHS = { profile: "/settings/profile", couple: "/settings/couple" } as const` e `SETTINGS_ROUTE = "/[lang]/settings"`, com comentários. Depois atualizar quem importava `PROFILE_PATH` (ex.: `src/features/profile/components/account-menu.tsx`; procurar com `grep -rn PROFILE_PATH src tests`)
- [X] T006 [P] Acrescentar os textos de [contracts/ui.md](contracts/ui.md) § "Textos novos" em `src/i18n/dictionaries/pt-BR.ts` e `src/i18n/dictionaries/en-US.ts` (mesmas chaves), com os textos exatos da spec para as opções (Meio a meio / Proporcional / Personalizado e as descrições de FR-017) e as traduções em inglês (Split evenly / Proportional / Custom); `couple.errors.notPaired`. Remover `profile.menuProfile` e `profile.pageTitle` só na T016, quando deixarem de ser usados
- [X] T007 [P] Escrever `tests/unit/lib/couple-split-rule.test.ts` (deve falhar):
  - Pesos por modo: `proportional` = rendas; `equal` = 1/1; `custom` = `p`/`100-p` quando `customUserId` = `firstId`, e invertido quando = `secondId`.
  - `custom` com `customUserId` fora do par cai em `proportional`.
  - `DEFAULT_SPLIT_RULE` é `proportional` com campos nulos.
- [X] T008 Implementar `src/lib/couple-split-rule.ts` (função pura, comentários em português): tipos `CoupleSplitMode` e `CoupleSplitRule = { mode; customUserId: string | null; customPercent: number | null }`, `DEFAULT_SPLIT_RULE` e `getSplitWeights(rule, { firstId, secondId, firstIncomeCents, secondIncomeCents }) → { first: number; second: number }` (research R7). A T007 deve passar

**Checkpoint**: tipos gerados, migração escrita, rotas e textos prontos.

---

## Phase 3: User Story 2 - Página de Configurações com Perfil (Priority: P1) 🎯 MVP

**Goal**: o menu do avatar leva a Configurações, com menu lateral Perfil/Casal; Perfil igual ao de
hoje; `/profile` redireciona.

**Independent Test**: avatar › Configurações abre `/pt-BR/settings/profile` com Perfil destacado e
os mesmos campos; `/pt-BR/profile` cai lá; `/pt-BR/settings/couple` abre com Casal destacado.

### Tests for User Story 2

- [X] T009 [P] [US2] Atualizar `tests/unit/components/account-menu.test.tsx`: o item é "Configurações" (en-US "Settings"), tem o ícone de engrenagem e aponta para `/pt-BR/settings/profile`; "Perfil" não aparece mais
- [X] T010 [P] [US2] Escrever `tests/unit/components/settings-shell.test.tsx`:
  - Título "Configurações".
  - `nav` com `aria-label` e os links "Perfil" (`/settings/profile`) e "Casal" (`/settings/couple`).
  - Só o link ativo tem `aria-current="page"`, nos dois valores de `active`.
  - Link de voltar para a Home.
- [X] T011 [P] [US2] Escrever `tests/unit/lib/settings-redirects.test.ts`: a função `redirects()` de `next.config.ts` devolve `{ source: "/:lang/profile", destination: "/:lang/settings/profile", permanent: true }`

### Implementation for User Story 2

- [X] T012 [US2] Em `src/features/profile/components/account-menu.tsx`, trocar o item "Perfil" por "Configurações" (`t("settings.menuSettings")`) com o ícone `Settings` de `lucide-react`, link `localizedPath(SETTINGS_SECTION_PATHS.profile)`. A T009 deve passar
- [X] T013 [US2] Criar o Server Component `src/features/settings/components/settings-shell.tsx` (props `{ active: "profile" | "couple"; children }`) conforme [contracts/ui.md](contracts/ui.md) § SettingsShell:
  - Conteúdo: `AppHeader`, `BackLink` para a Home, `h1` e a `nav`.
  - A partir de tablet, duas colunas; no celular, os links em linha acima do conteúdo, sem rolagem horizontal.
  - Item ativo com `aria-current="page"`, fundo de superfície, indicador lateral (inferior no celular) e negrito.
  - Ícones `User` e `Users`; alvos ≥ 44 px.
  - A T010 deve passar.
- [X] T014 [US2] Criar `src/app/[lang]/settings/profile/page.tsx` movendo o conteúdo de `src/app/[lang]/profile/page.tsx` (`ProfileEditor`, card de `CurrencySelect`, `getProfile`, `getPartnerColor`) para dentro de `<SettingsShell active="profile">`. O `generateMetadata` usa `t("settings.pageTitle", { app: APP_NAME })`. Apagar `src/app/[lang]/profile/`
- [X] T015 [US2] Criar `src/app/[lang]/settings/page.tsx`, que redireciona (`redirect`) para `SETTINGS_SECTION_PATHS.profile` no idioma atual, e `src/app/[lang]/settings/couple/page.tsx` provisório: `SettingsShell active="couple"` com o mesmo `generateMetadata`. O conteúdo vem na US3/US1
- [X] T016 [US2] Adicionar `async redirects()` em `next.config.ts` com `{ source: "/:lang/profile", destination: "/:lang/settings/profile", permanent: true }` e um comentário em português (research R2). Remover `profile.menuProfile` e `profile.pageTitle` dos dois dicionários. A T011 deve passar
- [X] T017 [US2] Atualizar os testes que citam a página antiga: `tests/unit/specs/005-user-profile.spec.test.ts`, `tests/unit/specs/019-app-metadata.spec.test.ts` ("Perfil · Duplan" → "Configurações · Duplan"), `tests/unit/specs/018-ui-fixes.spec.test.tsx`, `tests/unit/components/app-header.test.tsx`, `tests/unit/lib/auth-redirect.test.ts`, `tests/unit/i18n/*` e outros que `grep -rln "/profile\|PROFILE_PATH\|menuProfile\|profile.pageTitle" tests` encontrar. Ajustar só o que mudou de endereço ou texto e manter a intenção de cada teste. Rodar `npm run test:unit`

**Checkpoint**: US2 completa e testável sozinha.

---

## Phase 4: User Story 1 - Escolher como o casal divide os gastos (Priority: P1)

**Goal**: o casal escolhe Meio a meio, Proporcional ou Personalizado, e todas as telas que mostram a
parte de cada pessoa seguem a divisão do mês.

**Independent Test**: com rendas 6.000/4.000, salvar cada opção e conferir as porcentagens e valores
na Revisão do casal, na página do casal, na Home › Casal, no Controle do casal e em "Gastos do
Casal"; o mês anterior não muda.

### Tests for User Story 1

- [X] T018 [P] [US1] Ampliar `tests/unit/lib/couple-split.test.ts`, `tests/unit/lib/couple-share.test.ts` e criar ou ampliar o teste de `getCoupleLimits` (`tests/unit/lib/couple-limits.test.ts`) com `weight`:
  - Sem `weight`, o resultado é idêntico ao atual (SC-004).
  - Com pesos 1/1, 70/30 e 0/100, as porcentagens são as configuradas.
  - As partes somam o total ao centavo em valores ímpares, com a sobra em `second`.
  - Soma de pesos zero dá 50/50.
  - `remainingCents` e `excessCents` continuam pela renda.
- [X] T019 [P] [US1] Escrever `tests/unit/schemas/couple-split.schemas.test.ts` para `coupleSplitSchema`:
  - Aceita os três modos.
  - `leftPercent` obrigatório em `custom`, inteiro de 0 a 100.
  - Rejeita 101, -1, 50.5 e modo desconhecido.
  - Ignora `leftPercent` nos outros modos.
- [X] T020 [P] [US1] Escrever `tests/unit/components/couple-split-form.test.tsx`:
  - Três opções com título e descrição exatos, com a inicial marcada conforme a prop.
  - O slider só aparece em Personalizado, com primeiro nome e porcentagem de cada pessoa (as duas somam 100) e `aria-valuetext` "<nome> <p>%, <nome> <100-p>%".
  - As setas mudam 1%.
  - "Salvar" fica desativado sem alteração.
  - Ao salvar, chama `saveCoupleSplit` com `{ mode, leftPercent }` e mostra o toast "Divisão salva".
  - Em erro, mostra o toast de erro e mantém os valores.
- [X] T021 [P] [US1] Escrever `tests/integration/couple-settings.actions.test.ts` para `saveCoupleSplit`:
  - Sem sessão → `UNAUTHENTICATED`.
  - Input inválido → erro e nada gravado.
  - Sem casal → `couple.errors.notPaired`.
  - `equal` grava a linha do mês atual.
  - `custom` grava `custom_user_id` = quem convidou e `custom_percent` = `leftPercent`.
  - Salvar de novo no mesmo mês sobrescreve.
  - Um modo não `custom` mantém a porcentagem lembrada (FR-023).
  - O parceiro vê a mesma regra.
  - Seguir o padrão de `tests/integration/couple-home.actions.test.ts`.
- [X] T022 [P] [US1] Escrever `tests/integration/couple-settings.queries.test.ts`:
  - `getCoupleSplitRule` sem linha → `proportional`.
  - Com linhas em outubro e dezembro, novembro usa a de outubro.
  - Meses anteriores à primeira linha → `proportional`.
  - `getCoupleSettings` sem casal → `null`; com casal, `initialLeftPercent` lembrado ou efetivo.
  - `getCoupleReview`, `getCouplePlanPageData`, `getCoupleHomeMonthData`, `getCoupleControlData` e `getCoupleShareOfMonth` com `equal` no mês atual dão 50/50, e o mês anterior continua proporcional.
- [X] T023 [P] [US1] Escrever `tests/integration/couple-settings.rls.test.ts` para `couple_split_settings`: um membro lê as linhas do próprio casal, um não membro não lê, e `authenticated` não insere, atualiza nem apaga. Seguir `tests/integration/couple-home.rls.test.ts`
- [X] T024 [P] [US1] Escrever `tests/integration/couple-settings.migration.test.ts`: depois da migração, todo casal com 2 membros tem `member_low_id < member_high_id` iguais aos dois membros; os CHECKs rejeitam `custom_percent` 101 e `mode = 'custom'` sem porcentagem. Seguir `tests/integration/couple-home.migration.test.ts`

### Implementation for User Story 1

- [X] T025 [US1] Em `src/lib/couple-split.ts`, `src/lib/couple-limits.ts` e `src/lib/couple-share.ts`, acrescentar `weight?: number` a `SplitPerson` (comentário: "peso que divide o planejado; sem ele, vale a renda") e dividir o planejado pelos pesos, mantendo o arredondamento, a sobra em `second`, os 50/50 com soma zero e `remainingCents`/`excessCents` pela renda. A T018 deve passar
- [X] T026 [US1] Criar `src/features/couple-settings/schemas.ts` com `coupleSplitSchema` (Zod: `mode` enum `equal | proportional | custom`, `leftPercent` inteiro de 0 a 100, obrigatório quando `mode = "custom"`) e as mensagens dos dicionários. A T019 deve passar
- [X] T027 [US1] Criar `src/features/couple-settings/queries.ts` (`import "server-only"`):
  - `getCoupleSplitRule(coupleId, month)`: `findFirst` com `month <= M`, ordenado por `month desc`; sem linha, `DEFAULT_SPLIT_RULE`.
  - `getCoupleSettings(userId)`: `null` sem casal; senão `{ partner, people` na ordem `splitOrder` 1 e 2, com `firstName` e `color`, `rule` do mês atual (`currentPlanningMonthDate`) e `initialLeftPercent }`.
  - `initialLeftPercent` é a porcentagem lembrada convertida para a pessoa da esquerda; sem ela, a proporcional arredondada do mês atual, ou 50 com renda zero (research R8).
- [X] T028 [US1] Aplicar a regra do mês em `src/features/couple-planning/queries.ts` (`getCoupleReview`, `getCouplePlanPageData`, `getCoupleShareOfMonth`), `src/features/couple-home/queries.ts` (`getCoupleHomeMonthData`) e `src/features/couple-control/queries.ts` (`getCoupleControlData`): ler `getCoupleSplitRule(context.coupleId, month)` em paralelo com as outras leituras, calcular `getSplitWeights` e passar `weight` em `first` e `second`. Atualizar os comentários que dizem "proporcional à renda". Não mudar `src/features/couple-planning/components/income-step.tsx` (research R7: a barra da Renda mostra a composição da renda)
- [X] T029 [US1] Criar `src/features/couple-settings/actions.ts` (`"use server"`) com `saveCoupleSplit(input)` conforme [contracts/server-actions.md](contracts/server-actions.md):
  - `authenticatedAction` e `coupleSplitSchema.safeParse`.
  - `getCoupleContext`; sem casal, `fieldError("split", "couple.errors.notPaired")`.
  - Upsert em `couple_split_settings` no `(couple_id, mês atual)`.
  - Em `custom`, `customUserId` = `memberIds[0]` e `customPercent` = `leftPercent`; nos outros modos, copiar `customUserId`/`customPercent` da regra vigente.
  - `updatedBy` = `userId`; `revalidatePath(ROOT_LAYOUT_ROUTE, "layout")`; `ok()`.
- [X] T030 [US1] Criar o Client Component `src/features/couple-settings/components/couple-split-form.tsx` conforme [contracts/ui.md](contracts/ui.md) § CoupleSplitForm:
  - RHF + `zodResolver(coupleSplitSchema)`; `RadioGroup` de T002 em cards com título e descrição.
  - Em Personalizado, a linha de nomes e porcentagens com a bolinha da cor (classes de `src/lib/user-color.ts`) e o `Slider` de um thumb, passo 1, com o trilho nas duas cores, `aria-label` e `aria-valuetext`.
  - "Salvar" desativado sem `isDirty` ou durante o envio.
  - Toast de sucesso e de erro (`useToast`); depois de salvar, `reset` com os valores salvos.
  - Pode precisar de uma variante do `Slider` com classes do trilho por prop; não colocar cor fixa no primitivo.
  - A T020 deve passar.
- [X] T031 [US1] Criar o Server Component `src/features/couple-settings/components/couple-settings.tsx` com o estado com parceiro: card "Divisão do casal" com `CoupleSplitForm` alimentado por `getCoupleSettings`. Ligar em `src/app/[lang]/settings/couple/page.tsx` (sem parceiro, por enquanto, nada além do shell; a US3 completa)

**Checkpoint**: US1 completa. A divisão muda todas as telas do mês atual em diante.

---

## Phase 5: User Story 3 - Convidar parceiro pelas Configurações (Priority: P2)

**Goal**: sem parceiro, a seção Casal mostra "Você ainda não tem um parceiro" e o mesmo botão de
convite da Home.

**Independent Test**: com uma conta sem casal, Configurações › Casal → mensagem + convidar → link
copiado e toast; nada de divisão nem "Desfazer parceria".

### Tests for User Story 3

- [X] T032 [P] [US3] Escrever `tests/unit/components/no-partner-card.test.tsx`: título "Você ainda não tem um parceiro" e botão de convite. Atualizar `tests/unit/components/couple-panel.test.tsx` se o import mudar
- [X] T033 [P] [US3] Escrever `tests/unit/components/couple-settings.test.tsx`: sem casal, mostra o `NoPartnerCard` e não mostra a divisão nem "Desfazer parceria"; com casal, mostra o card do parceiro e a divisão

### Implementation for User Story 3

- [X] T034 [US3] Extrair `NoPartnerCard` de `src/features/couple/components/couple-panel.tsx` para `src/features/couple/components/no-partner-card.tsx` (exportado, sem mudar o visual nem os textos) e usá-lo em `couple-panel.tsx`. A T032 deve passar
- [X] T035 [US3] Em `src/features/couple-settings/components/couple-settings.tsx`, renderizar `NoPartnerCard` quando `getCoupleSettings` devolver `null` (FR-008, FR-009). A T033 deve passar (a parte com parceiro é completada na T043)

**Checkpoint**: US3 completa.

---

## Phase 6: User Story 4 - Desfazer a parceria (Priority: P2)

**Goal**: o parceiro aparece na seção Casal com "Desfazer parceria" em vermelho; confirmar desfaz para
os dois, guardando os dados. Refazer com a mesma pessoa traz tudo de volta. "Gastos do Casal" dos
meses passados fica congelado.

**Independent Test**: desfazer como A → as duas contas no estado sem parceiro; mês anterior com
"Gastos do Casal" igual ao de antes; mês atual sem a linha; B convida A → dados e divisão de volta,
com a porcentagem de A mantida.

### Tests for User Story 4

- [X] T036 [P] [US4] Escrever `tests/unit/components/dissolve-couple-button.test.tsx`:
  - O botão tem o texto "Desfazer parceria", a variante destrutiva e um ícone.
  - Clicar abre o alerta com título, descrição com o primeiro nome do parceiro, "Cancelar" com foco inicial e o botão de confirmar.
  - Cancelar e Esc fecham o alerta sem chamar a action.
  - Confirmar chama `dissolveCouple`, fecha o alerta, mostra o toast "Parceria desfeita" e chama `router.refresh()`.
  - Em erro, mostra o toast de erro.
- [X] T037 [P] [US4] Ampliar `tests/integration/couple-settings.actions.test.ts` com `dissolveCouple`:
  - Sem sessão → `UNAUTHENTICATED`.
  - Sem casal → `notPaired`.
  - Com casal: os membros são apagados, `dissolved_at` é preenchido, planejamentos, gastos e divisão continuam no banco, e os snapshots são criados para as duas pessoas só nos meses anteriores ao atual com a etapa Gastos salva, com a divisão de cada mês.
  - `getCouple` das duas pessoas passa a ser `null`.
  - O segundo `dissolveCouple` do ex-parceiro devolve `notPaired`.
- [X] T038 [P] [US4] Ampliar `tests/integration/couple.accept.test.ts`:
  - Aceite entre o mesmo par desfeito reativa o mesmo `couple_id`, limpa `dissolved_at`, apaga os snapshots e devolve os dados.
  - Com os papéis trocados, a regra `custom` mantém a porcentagem da mesma pessoa (FR-023a).
  - Aceite com outra pessoa cria um casal novo sem dados e com `proportional`.
  - Um casal novo grava `member_low_id`/`member_high_id`.
- [X] T039 [P] [US4] Ampliar `tests/integration/couple-settings.queries.test.ts` com `getCoupleShareOfMonth` depois de desfeito: o mês anterior devolve o snapshot (o valor não muda se a renda do ex-parceiro for editada depois), o mês atual devolve `null`, e um casal novo com Gastos salva no mês tem precedência sobre o snapshot
- [X] T040 [P] [US4] Ampliar `tests/integration/couple-settings.rls.test.ts` com `couple_share_snapshots` (só o dono lê; ninguém escreve) e com o casal desfeito: o ex-membro não lê mais `couple_plannings`, `couple_expenses`, `couple_goals`, `couple_actual_expenses` nem `couple_split_settings` do casal antigo

### Implementation for User Story 4

- [X] T041 [US4] Criar `src/features/couple-settings/share-snapshots.ts` (`import "server-only"`) com `buildShareSnapshots(tx, context, currentMonth)`: para cada mês `< currentMonth` com `couple_plannings.expenses_saved_at` preenchido, calcular a parte de cada pessoa com `getCoupleShare`, as rendas do mês e `getSplitWeights` (regra do mês), e devolver as linhas de `couple_share_snapshots`. Reaproveitar a leitura dos baldes de `src/features/couple-planning/queries.ts` (exportar o helper se preciso)
- [X] T042 [US4] Acrescentar `dissolveCouple()` em `src/features/couple-settings/actions.ts`, conforme [contracts/server-actions.md](contracts/server-actions.md):
  - `authenticatedAction`; sem casal, `fieldError("couple", "couple.errors.notPaired")`.
  - `prisma.$transaction`: `createMany` dos snapshots (T041), `couples.update({ dissolvedAt: now })` e `coupleMember.deleteMany({ where: { coupleId } })`.
  - `revalidatePath(ROOT_LAYOUT_ROUTE, "layout")`; `ok()`.
  - A parte de `dissolveCouple` da T037 deve passar.
- [X] T043 [US4] Criar o Client Component `src/features/couple-settings/components/dissolve-couple-button.tsx` (AlertDialog de `src/components/ui/alert-dialog.tsx`, `Button variant="destructive"` com ícone `UserX`, foco inicial em Cancelar, estado de carregamento, `useToast`, `router.refresh()`) e o Server Component `src/features/couple-settings/components/partner-card.tsx` (avatar com `UserAvatar`, nome, primeiro nome com a cor, botão no rodapé). Usar o `PartnerCard` acima do card da divisão em `couple-settings.tsx`. As T036 e T033 devem passar
- [X] T044 [US4] Em `src/features/couple/invites.ts` (`acceptPartnerInvite`), dentro da transação: calcular o par (`least`/`greatest` de `inviterId` e `acceptorId`); se `couples` com esse par existir e `dissolvedAt` não for nulo, criar as duas linhas de `couple_members` nele, limpar `dissolvedAt` e apagar os `coupleShareSnapshot` do casal; senão criar o casal com `memberLowId`/`memberHighId`. Manter as checagens, a cor e o tratamento de corrida atuais. A T038 deve passar
- [X] T045 [US4] Em `src/features/couple-planning/queries.ts` (`getCoupleShareOfMonth`), aplicar a ordem do research R6: casal ativo com Gastos salva no mês → cálculo ao vivo; senão `coupleShareSnapshot` de `(userId, month)` convertido para centavos; senão `null`. Atualizar o JSDoc. A T039 deve passar

**Checkpoint**: todas as histórias completas.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T046 [P] Rodar `npx vitest run tests/unit/design tests/unit/i18n` (tokens sem valores à mão e textos sem hardcode) e corrigir o que os componentes novos quebrarem
- [X] T047 [P] Conferir que todo `"use client"` novo (`radio-group.tsx`, `couple-split-form.tsx`, `dissolve-couple-button.tsx`) tem o comentário de justificativa, e que `settings-shell.tsx`, `couple-settings.tsx` e `partner-card.tsx` não usam `"use client"`
- [X] T048 Escrever o teste rastreável `tests/unit/specs/020-settings-page.spec.test.tsx`, no padrão de `tests/unit/specs/019-app-metadata.spec.test.ts`, cobrindo:
  - FR-001: o menu mostra "Configurações".
  - FR-003: o redirect de `/profile`.
  - FR-017: as três opções com as descrições.
  - FR-019: o padrão `proportional` com resultado igual ao atual.
  - FR-025 e FR-026: pesos e soma exata das partes.
  - FR-020: o slider com nomes e porcentagens.
- [X] T049 Rodar `npm run test:unit`, `npx tsc --noEmit` e `npm run lint`; todos devem passar. Registrar que os testes de integração foram escritos, mas não rodados (sem Supabase local), e que a migração não foi aplicada
- [ ] T050 ⏸ (pendente: exige o banco migrado; a migração não foi aplicada) Seguir o roteiro manual de [quickstart.md](quickstart.md) (passos 1–10) com `npm run dev`, nos dois idiomas, nos temas claro e escuro e em 360 px, só se houver banco migrado disponível; senão, registrar no relatório que a validação manual depende da migração
- [X] T051 Marcar as tarefas concluídas neste arquivo e commitar no formato `tipo(escopo): descrição [T###]`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências.
- **Foundational (Phase 2)**: depende da Setup. T003 → T004; T007 → T008. Bloqueia todas as
  histórias.
- **US2 (Phase 3)**: depende da Phase 2 (rotas e textos). É o MVP e a entrada da seção Casal.
- **US1 (Phase 4)**: depende da Phase 2 (schema, `getSplitWeights`, RadioGroup) e da página
  `settings/couple` da US2 (T015).
- **US3 (Phase 5)**: depende da T015 (página) e da T031 (`couple-settings.tsx`). Pode ser feita
  antes da US1 se a T031 criar o componente sem a divisão.
- **US4 (Phase 6)**: depende da US1 (T027 e T028: regra do mês, usada nos snapshots) e da US3
  (`couple-settings.tsx`).
- **Polish (Phase 7)**: depende de todas.

### Within Each User Story

- Testes primeiro, vendo-os falhar; depois schema e queries → actions → componentes → página.
- Commit ao fim de cada tarefa ou grupo coeso.

### Parallel Opportunities

- Phase 1: T002 em paralelo com T001.
- Phase 2: T005, T006 e T007 em paralelo depois da T003.
- US2: T009, T010 e T011 em paralelo.
- US1: T018 a T024 em paralelo; depois T025 e T026 em paralelo.
- US4: T036 a T040 em paralelo.
- Polish: T046 e T047 em paralelo.

---

## Parallel Example: User Story 1

```text
# Testes da US1 juntos (arquivos diferentes):
T018 tests/unit/lib/couple-split.test.ts, couple-share.test.ts, couple-limits.test.ts
T019 tests/unit/schemas/couple-split.schemas.test.ts
T020 tests/unit/components/couple-split-form.test.tsx
T021 tests/integration/couple-settings.actions.test.ts
T022 tests/integration/couple-settings.queries.test.ts

# Depois, em paralelo:
T025 src/lib/couple-split.ts, couple-limits.ts, couple-share.ts
T026 src/features/couple-settings/schemas.ts
```

---

## Implementation Strategy

### MVP First

1. Phase 1 + Phase 2.
2. Phase 3 (US2): Configurações com Perfil, menu e redirect. **Parar e validar.**

### Incremental Delivery

1. US2 → página nova, sem mudança de cálculo.
2. US1 → divisão do casal; casais que não mexem veem os mesmos números (SC-004).
3. US3 → convite pela seção Casal.
4. US4 → desfazer e refazer a parceria, com os "Gastos do Casal" congelados.
5. Polish → teste rastreável, gates e roteiro manual.
