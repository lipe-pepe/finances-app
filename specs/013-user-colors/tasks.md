---

description: "Task list for feature 013-user-colors"
---

# Tasks: Cores dos usuários

**Input**: Design documents from `/specs/013-user-colors/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md,
contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II). Cada comportamento novo precisa de teste
unitário. A spec precisa de um teste rastreável a ela (T040). Cada Server Action alterada precisa de
teste de integração, incluindo o caso sem sessão. Escreva os testes antes e veja-os falhar. Os testes
de integração só rodam com o Supabase local (Docker); sem ele, registre isso no commit e no relatório.

**Organization**: tarefas agrupadas por história de usuário (US1–US5 da spec).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US5)

## Convenções obrigatórias para todas as tarefas

- Antes do primeiro commit, `git branch --show-current` MUST mostrar `013-user-colors`.
- Identificadores em inglês, comentários em português. Todo texto vem dos dicionários
  (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com a mesma chave nos dois). Todo `"use client"`
  novo leva um comentário justificando (Princípio III).
- Só tokens do tema: nada de `#hex`, `bg-[...]` ou paleta bruta. As classes de cor de pessoa vêm
  dos mapas de `src/lib/user-color.ts` e são escritas por extenso. Alvos de toque ≥ 44 px, layout
  em 360 px, temas claro e escuro, contraste AA. A cor nunca aparece sozinha: o nome sempre vai junto.
- A cor do parceiro e de quem convidou é lida pelo Prisma no servidor, sempre a partir do
  `userId` autenticado e do casal ou convite dele. Sem `service_role`.
- Commits no formato `tipo(escopo): descrição [T###]` (escopos `user-colors`, `profile`, `couple`,
  `couple-planning`, `db`, `tests`, `constitution`). Antes de cada commit, os testes afetados,
  `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Phase 1: Setup

**Purpose**: emenda à constituição, que libera o uso dos matizes reservados (FR-015, research R10)

- [X] T001 Emendar o Princípio VI em `.specify/memory/constitution.md`: acrescentar que "cores de pessoa MAY usar qualquer matiz, inclusive os reservados, desde que todo elemento colorido por pessoa tenha o nome dela junto; os tokens de pessoa (`--user-*`) são separados dos tokens de parte". Subir a versão MINOR, atualizar a data de emenda e o Sync Impact Report no topo do arquivo, e conferir se `.specify/templates/plan-template.md` continua coerente

---

## Phase 2: Foundational (bloqueia todas as histórias)

**Purpose**: a cor existe no banco, nos tokens e nos tipos, e todos os avatares a recebem

**⚠️ CRITICAL**: nenhuma história começa antes desta fase

- [X] T002 Adicionar em `prisma/schema.prisma` o enum `UserColor` com os valores nesta ordem (espectro, FR-002): `red`, `orange`, `yellow`, `lime`, `green`, `cyan`, `light_blue`, `blue`, `violet`, `purple`, `pink`, com `@@map("user_color")` e comentário em português, e o campo `color UserColor @default(blue)` em `Profile` ("`NOT NULL`, padrão `blue`")
- [X] T003 Criar `prisma/migrations/20261117000000_user_colors/migration.sql`. Gerar com `npx prisma migrate dev --create-only --name user_colors` e renomear a pasta, se preciso. O SQL cria o tipo e a coluna `NOT NULL DEFAULT 'blue'`. Depois, para cada casal, quem aceitou recebe `yellow`. Quem aceitou é o `accepted_by` do convite `accepted` entre os dois membros; sem convite, é o membro com `joined_at` maior, com desempate pelo maior `user_id` (mesma regra de `getCoupleContext`). Usar `INSERT INTO profiles (user_id, color, updated_at) … ON CONFLICT (user_id) DO UPDATE SET color = 'yellow'` (research R3). Aplicar com `npx prisma migrate dev`
- [X] T004 [P] Escrever `tests/unit/lib/user-color.test.ts`: `USER_COLORS` tem os 11 valores na ordem do espectro; `userColorSchema` aceita os 11 e recusa `"grey"`, `""` e `null`; `DEFAULT_USER_COLOR === "blue"`; cada valor tem classe em `USER_COLOR_RING_CLASSES` e `USER_COLOR_BG_CLASSES`
- [X] T005 Criar `src/lib/user-color.ts`: tipo `UserColor` (reexportado de `@prisma/client` ou espelhado), `USER_COLORS` ordenado, `DEFAULT_USER_COLOR = "blue"`, `userColorSchema` (Zod enum, mensagem `validation.colorInvalid`) e os mapas `USER_COLOR_RING_CLASSES` (`ring-user-red`…) e `USER_COLOR_BG_CLASSES` (`bg-user-red`…), com as classes escritas por extenso (research R5). Faz o T004 passar
- [X] T006 [P] Em `src/app/globals.css`, criar os 11 tokens `--user-red`, `--user-orange`, `--user-yellow`, `--user-lime`, `--user-green`, `--user-cyan`, `--user-light-blue`, `--user-blue`, `--user-violet`, `--user-purple` e `--user-pink`, com os valores de claro e escuro da tabela da research R4, e expô-los no `@theme` como `--color-user-*`. Remover `--avatar-ring` e `--color-avatar-ring` dos dois temas, depois de conferir com `grep -rn avatar-ring src tests` que só sobram usos que as tarefas T009/T030 removem
- [X] T007 [P] Em `tests/unit/design/contrast.test.ts` (ou um arquivo novo, `tests/unit/design/user-colors.test.ts`, no padrão de `couple-planning-tones.test.ts`), testar que os 11 tokens `--user-*` têm valor nos dois temas e contraste ≥ 3:1 contra `--background` e `--card` em cada tema (FR-011, SC-004)
- [X] T008 [P] Adicionar aos dois dicionários, `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, as chaves de contracts/ui.md: `profile.color.label` (Cor / Color), `profile.color.names.<valor>` para os 11 valores (nomes da tabela do data-model.md), `profile.color.partnerLabel` ("Cor de {name}" / "{name}'s color"), `profile.color.takenByPartner`, `validation.colorInvalid`, `couple.confirm.chooseColor` e `couple.confirm.colorTaken`
- [X] T009 `UserAvatar` em `src/features/profile/components/user-avatar.tsx`: nova prop obrigatória `color: UserColor`, e o anel usa `USER_COLOR_RING_CLASSES[color]` no lugar de `ring-avatar-ring`. Atualizar o comentário. Passar `color` em todos os usos (`grep -rn "<UserAvatar" src`): `account-menu.tsx`, `profile-editor.tsx`, `couple-header.tsx`, `person-income-block.tsx` e `invite-confirmation.tsx`. Até as histórias trazerem a cor certa, usar `DEFAULT_USER_COLOR` onde o dado ainda não existe. Atualizar os testes de avatar que esperam `ring-avatar-ring`
- [X] T010 `getProfile` em `src/features/profile/queries.ts`: `ProfileView` ganha `color: UserColor` (`profile?.color ?? DEFAULT_USER_COLOR`). O `account-menu.tsx` e o `ProfileEditor` (modo leitura) passam `profile.color` ao avatar. Cobrir em `tests/integration/profile.queries.test.ts`: sem linha → `blue`; com linha → a cor gravada (FR-007)

**Checkpoint**: migração aplicada, tokens prontos, avatares com o anel na cor salva (todos Azul,
menos quem aceitou nos casais existentes)

---

## Phase 3: User Story 1 - Escolher a própria cor no perfil (Priority: P1) 🎯 MVP

**Goal**: o campo Cor na edição do perfil, com prévia no avatar, que só grava no Salvar

**Independent Test**: escolher Verde, ver o contorno verde, salvar, recarregar e ver Verde marcado

### Tests for User Story 1

- [X] T011 [P] [US1] Em `tests/unit/schemas/profile.schemas.test.ts`: `profileSchema` aceita `color` válida, recusa uma inválida com `validation.colorInvalid` e trata `color` ausente como `undefined` (mantém a cor atual)
- [X] T012 [P] [US1] Escrever `tests/unit/components/color-picker.test.tsx`: as 11 opções na ordem do espectro, com nome escrito; a opção marcada tem check; setas do teclado mudam a opção; `unavailable` deixa a opção `disabled` e mostra "Cor de {name}"; `errorMessage` aparece ligada por `aria-describedby`
- [X] T013 [P] [US1] Em `tests/unit/components/profile-editor.test.tsx` (existente; criar se não houver): o modo leitura mostra "Cor" com o nome da cor; na edição, a cor atual vem marcada; escolher outra muda a classe do anel do avatar (prévia, FR-003) sem chamar `updateProfile`; Cancelar volta à cor salva (FR-004); Salvar envia `color` no FormData; trocar só a cor liga o aviso de dados não salvos
- [X] T014 [P] [US1] Em `tests/integration/profile.actions.test.ts`: `updateProfile` grava `color`; `color` inválida → `fieldError("color", "validation.colorInvalid")` sem gravar nada; sem `color` mantém a atual; sem sessão → `UNAUTHENTICATED`

### Implementation for User Story 1

- [X] T015 [US1] Em `src/features/profile/schemas.ts`, adicionar `color: userColorSchema.optional()` ao `profileSchema`, com comentário em português (ausente = mantém a atual)
- [X] T016 [US1] Criar `src/features/profile/components/color-picker.tsx` conforme contracts/ui.md e research R6: `<fieldset>` + `<legend>`, rádios nativos escondidos visualmente (`sr-only`), rótulo com amostra (`USER_COLOR_BG_CLASSES`), nome e check na opção marcada, foco visível, alvo ≥ 44 px, quebra de linha em 360 px. Props: `register`, `name`, `unavailable?: { color: UserColor; label: string }` e `errorMessage?`. Sem `"use client"` próprio: só é usado dentro de Client Components. Faz o T012 passar
- [X] T017 [US1] Em `src/features/profile/components/profile-editor.tsx`: incluir `color` em `formValues`; colocar o `ColorPicker` depois do sobrenome; o `UserAvatar` grande usa `watch("color")` na edição e `profile.color` na leitura; `onSubmit` envia `data.set("color", values.color)`; adicionar a linha "Cor" no `<dl>` do modo leitura, com amostra e nome. Erros do campo `color` vindos do servidor vão para o campo por `applyFieldErrors`. Faz o T013 passar
- [X] T018 [US1] Em `src/features/profile/actions.ts`, `updateProfile` lê `color` (`textField`), valida pelo schema e grava `color` no `upsert` (create e update) só quando enviada. Atualizar o JSDoc com os campos lidos. Faz o T014 passar (sem a regra do parceiro, que é a US2)

**Checkpoint**: a US1 funciona sozinha para quem não tem casal

---

## Phase 4: User Story 2 - Cor diferente da do parceiro (Priority: P1)

**Goal**: a cor do parceiro aparece indisponível no perfil e é recusada no servidor, também na corrida

**Independent Test**: com o parceiro em Verde, Verde aparece indisponível com "Cor de <nome>"

### Tests for User Story 2

- [X] T019 [P] [US2] Em `tests/integration/profile.actions.test.ts`: num casal com o parceiro em `green`, `updateProfile` com `color: "green"` → `fieldError("color", "profile.color.takenByPartner")`, e nome, foto e cor continuam como antes (nenhum upload feito); sem casal, `green` é aceita; corrida: duas chamadas concorrentes (`Promise.all`), A e B salvando `purple`, resultam em exatamente uma gravada e uma recusada (research R2)
- [X] T020 [P] [US2] Em `tests/unit/components/profile-editor.test.tsx`: com `partner` informado, a cor dele está `disabled` com "Cor de {primeiro nome}"; sem casal, as 11 opções estão habilitadas; o erro `profile.color.takenByPartner` aparece no campo e a edição continua aberta

### Implementation for User Story 2

- [X] T021 [US2] Criar `getPartnerColor(userId)` em `src/features/profile/queries.ts` (ou reaproveitar `getCoupleContext` de `src/features/couple-planning/queries.ts`). Ela devolve `{ color, firstName } | null` do parceiro atual, lidos pelo Prisma a partir do casal do usuário autenticado, com o primeiro nome por `getFirstNameOrEmail` (T034; se a US5 ainda não existir, criar a função aqui e marcar o T034 como só o uso). A página de perfil (`src/app/[lang]/profile/page.tsx` ou equivalente; conferir com `grep -rn "<ProfileEditor" src/app`) passa `partner` ao `ProfileEditor`, que monta `unavailable` do `ColorPicker` com `t("profile.color.partnerLabel", { name })`
- [X] T022 [US2] Em `src/features/profile/actions.ts`, quando `color` vier, rodar a checagem e a gravação do perfil numa `prisma.$transaction`. Garantir que existam as linhas de `profiles` do usuário e do parceiro (`INSERT … ON CONFLICT DO NOTHING`), travar as duas com `SELECT … FOR UPDATE` em ordem de `user_id` (`$queryRaw`) e recusar com `fieldError("color", "profile.color.takenByPartner")` se a cor do parceiro for igual. A checagem acontece antes de `uploadAvatar`; o upload e a limpeza da foto continuam como hoje (contracts/server-actions.md). Faz o T019 passar

**Checkpoint**: US1 + US2 entregam a cor no perfil sem repetir a do parceiro

---

## Phase 5: User Story 3 - Cor de cada pessoa no planejamento do casal (Priority: P2)

**Goal**: barra de proporção, legenda, faixas da divisão e avatares do casal usam a cor de cada pessoa

**Independent Test**: com Laranja e Ciano, a etapa Receita mostra laranja e ciano junto dos nomes certos

### Tests for User Story 3

- [X] T023 [P] [US3] Atualizar `tests/unit/components/` dos componentes do casal (`proportion-bar`, `couple-income-total`, `couple-split-card`, `person-income-block` e os testes de etapa que montam segmentos): cada trecho, marca e faixa usa `bg-user-<cor da pessoa>`, e o avatar usa `ring-user-<cor>`, sempre com o nome da pessoa no mesmo item. Substituir `tests/unit/design/couple-planning-tones.test.ts`, que testava os cinzas provisórios, pela cobertura do T007, ou removê-lo
- [X] T024 [P] [US3] Em `tests/integration/` (testes de `getCouplePlanningPeople`, conferir com `grep -rln getCouplePlanningPeople tests`): cada pessoa vem com a `color` do perfil, e `blue` sem linha em `profiles`

### Implementation for User Story 3

- [X] T025 [US3] Em `src/features/couple-planning/queries.ts`, adicionar `color: UserColor` a `CouplePlanningPerson` (`profile?.color ?? DEFAULT_USER_COLOR`). Faz o T024 passar
- [X] T026 [US3] Remover `src/features/couple-planning/person-tone.ts`. Em `proportion-bar.tsx`, `ProportionSegment` troca `tone: PersonTone` por `color: UserColor` e `key: string` (o `userId`); o trecho usa `USER_COLOR_BG_CLASSES[segment.color]` e o `data-testid` passa a usar o `key`. Ajustar `useSegmentLegend` se ele usar o tom
- [X] T027 [US3] Atualizar quem monta ou usa os segmentos e tons: `income-step.tsx` (monta os segmentos com `person.color` e `person.userId`), `couple-income-total.tsx` (marca da legenda com `USER_COLOR_BG_CLASSES[segment.color]`), `couple-split-card.tsx` (faixa com `USER_COLOR_BG_CLASSES[person.color]`), `person-income-block.tsx` (avatar com `color={person.color}`) e qualquer outro uso encontrado com `grep -rn "PERSON_TONE\|PersonTone\|splitOrder\]" src`. Faz o T023 passar

**Checkpoint**: o planejamento do casal mostra a cor de cada pessoa

---

## Phase 6: User Story 4 - Cor padrão e convite com cores iguais (Priority: P2)

**Goal**: perfis novos começam em Azul; quem aceita um convite com a mesma cor de quem convidou
escolhe outra antes de aceitar

**Independent Test**: D (Azul) abre o convite de C (Azul), escolhe Ciano e aceita; o casal é formado e D fica com Ciano

### Tests for User Story 4

- [X] T028 [P] [US4] Em `tests/integration/couple.invites.test.ts`: `previewPartnerInvite` devolve `inviter.color` e `viewerColor`. `acceptInvite` com cores iguais e sem `color` → `fieldError("color", "couple.confirm.colorTaken")`, e o convite continua `pending` e sem casal. Com `color: "cyan"` → casal formado e `cyan` gravada em quem aceitou. Com `color` igual à de quem convidou → recusa. Com `color` inválida → `validation.colorInvalid`. Com cores diferentes e sem `color` → casal formado e nenhuma cor muda. Sem sessão → `UNAUTHENTICATED`. Perfil novo sem linha → lido como `blue` (FR-009)
- [X] T029 [P] [US4] Em `tests/unit/components/invite-confirmation.test.tsx` e `invite-page.test.tsx`: o avatar de quem convidou tem `ring-user-<cor dele>`. Com cores iguais, aparecem o texto `couple.confirm.chooseColor` e o `ColorPicker` sem opção marcada, com a cor de quem convidou `disabled`; "Aceitar" fica desabilitado até escolher e então envia `color`. Com cores diferentes, o seletor não aparece. O erro do campo `color` aparece no seletor sem trocar a tela pela recusa

### Implementation for User Story 4

- [X] T030 [US4] Em `src/features/couple/invites.ts`: `previewPartnerInvite` lê pelo Prisma a cor de quem convidou e a de quem abre o link (`?? DEFAULT_USER_COLOR`) e devolve `inviter.color` e `viewerColor`. `acceptPartnerInvite(acceptorId, token, color?)`, dentro da transação, depois de `checkInvite` e antes de marcar o convite: garantir as duas linhas de `profiles`, travá-las com `FOR UPDATE` em ordem de `user_id`, calcular a cor final de quem aceita (a enviada, ou a atual) e lançar uma rejeição de cor se for igual à de quem convidou; se `color` veio, gravá-la. Expor um código de erro de cor distinto dos erros do convite (research R7, contracts/server-actions.md)
- [X] T031 [US4] Em `src/features/couple/actions.ts`, `acceptInvite` aceita `color` opcional no input, valida com `userColorSchema` (`fieldError("color", "validation.colorInvalid")`) e devolve `fieldError("color", "couple.confirm.colorTaken")` na rejeição de cor. Os erros do convite continuam em `invite`. Faz o T028 passar
- [X] T032 [US4] `src/app/[lang]/invite/[token]/page.tsx` passa `inviter.color` e `viewerColor` ao `InviteConfirmation`. Em `src/features/couple/components/invite-confirmation.tsx`: o avatar de quem convidou com `color={inviter.color}`; com `viewerColor === inviter.color`, um formulário React Hook Form só com `color` (sem valor inicial), o `ColorPicker` com `unavailable` = cor de quem convidou e o texto `couple.confirm.chooseColor`; "Aceitar" desabilitado sem cor escolhida e enviando `color`; `onValidationError` manda o erro `color` para o seletor e os erros `invite` para a tela de recusa, como hoje. Faz o T029 passar

**Checkpoint**: nenhum casal novo se forma com cores iguais

---

## Phase 7: User Story 5 - Ajustes visuais da Home e do planejamento do casal (Priority: P3)

**Goal**: primeiro nome na aba Casal, borda comum na Renda total do casal, indicador de etapas menor e opaco

**Independent Test**: "Michael Kyle" e "Jay Kyle" aparecem como "Michael e Jay"; o bloco Renda total tem a borda comum; a linha do indicador nunca aparece sobre os círculos

### Tests for User Story 5

- [X] T033 [P] [US5] Em `tests/unit/lib/initials.test.ts` (existente; criar se não houver): `getFirstNameOrEmail` devolve `"Michael"` para `{ firstName: " Michael ", lastName: "Kyle" }`, o email sem nome ou com nome em branco, e o nome inteiro quando não há sobrenome
- [X] T034 [US5] Criar `getFirstNameOrEmail(names: NameParts)` em `src/lib/initials.ts`, com comentário em português, e usá-la em `getCouplePlanningPeople` (`src/features/couple-planning/queries.ts`) no lugar da regra inline. Faz o T033 passar. Se o T021 já tiver criado a função, só trocar o uso
- [ ] T035 [P] [US5] Em `tests/unit/components/couple-header.test.tsx`: com "Michael Kyle" e "Jay Kyle", o texto e o `aria-label` são "Michael e Jay"; sem nome, aparece o email; cada avatar usa `ring-user-<cor>`
- [ ] T036 [US5] Em `src/features/couple/queries.ts`, `CouplePerson` ganha `firstName` (via `getFirstNameOrEmail`) e `color` (do perfil, `?? DEFAULT_USER_COLOR`), para mim e para o parceiro. Em `src/features/couple/components/couple-header.tsx`, usar `t("couple.names", { me: me.firstName, partner: partner.firstName })` e `color` nos avatares (FR-012). Faz o T035 passar
- [X] T037 [P] [US5] Em `tests/unit/components/couple-income-total.test.tsx`: a `<section>` tem `border` e não tem `border-2` nem `border-income`. Em `src/features/couple-planning/components/couple-income-total.tsx`, trocar `border-2 border-income` pela borda padrão (`rounded-xl border bg-card`), igual aos outros blocos da etapa (FR-013)
- [ ] T038 [P] [US5] Em `tests/unit/components/planning-stepper.test.tsx`: os círculos têm `size-8`; todos os estados têm fundo opaco (atual `bg-brand-soft` + `border-primary`, concluída `bg-primary`, futura `bg-muted`) e nenhum usa `bg-background`; a linha tem `z-0` e `top-4`, e o conteúdo da etapa tem `relative z-10`; o rótulo usa `text-xs` sem `tablet:text-sm`; os estados seguem distinguíveis por check, número e `aria-current`
- [ ] T039 [US5] Em `src/features/couple-planning/components/planning-stepper.tsx`, aplicar a research R9: `StepBadge` com `size-8`, número `text-xs` e check `size-4`; fundos opacos por estado (atual `border-2 border-primary bg-brand-soft text-primary`); linha `absolute top-4 … z-0`; `Link` e `div` da etapa com `relative z-10`; rótulo `text-xs` em todas as larguras. Atualizar o JSDoc. Faz o T038 passar

**Checkpoint**: todas as histórias entregues

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T040 Criar `tests/unit/specs/013-user-colors.spec.test.ts`, rastreável à spec (Princípio II), no padrão de `012-couple-new-planning.spec.test.ts`: ordem e quantidade das cores (FR-001/002), padrão `blue` (FR-009), contraste dos tokens (FR-011) e `getFirstNameOrEmail` (FR-012), com os FRs citados nos nomes dos testes
- [ ] T041 [P] Rodar `tests/unit/design/scan-hardcoded.ts` (ou o teste que o usa) e `grep -rn "avatar-ring\|PERSON_TONE\|PersonTone" src tests`, para garantir que não sobrou valor visual escrito à mão nem referência ao cinza provisório
- [ ] T042 [P] Atualizar a documentação que cita a cor provisória e o tom 1/2: `docs/design/new-planning/README.md` (se mencionar os cinzas), a research R11 da spec 012, com uma nota "substituída pela 013", e o `README.md` do projeto, se ele listar funcionalidades
- [ ] T043 Rodar `npx tsc --noEmit`, `npm run lint` e `npx vitest run` (suíte inteira) e seguir a validação manual do [quickstart.md](quickstart.md) em 360 px, nos temas claro e escuro. Registrar no relatório o que não pôde rodar (ex.: integração sem Docker)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)**: sem dependências; deve vir antes de qualquer token de pessoa (T006).
- **Foundational (T002–T010)**: depende do T001. T002 → T003. T004 → T005. T005 e T006 → T009. T005 → T010. Bloqueia todas as histórias.
- **US1 (T011–T018)**: depende da Phase 2.
- **US2 (T019–T022)**: depende da US1 (o campo e a action já gravando a cor).
- **US3 (T023–T027)**: depende só da Phase 2; pode rodar em paralelo com US1 e US2.
- **US4 (T028–T032)**: depende da US1 (o `ColorPicker`, T016).
- **US5 (T033–T039)**: depende só da Phase 2 (T036 usa a cor nos avatares). O indicador de etapas (T038/T039) e a borda (T037) não dependem de nada desta feature.
- **Polish (T040–T043)**: depende de todas as histórias.

### Within Each User Story

- Testes primeiro, falhando; depois schema/queries → actions → componentes.

### Parallel Opportunities

- Phase 2: T004, T006, T007 e T008 em paralelo.
- Depois da Phase 2: US3 e US5 em paralelo com US1.
- Dentro de cada história, todas as tarefas de teste marcadas [P].

## Parallel Example: User Story 5

```text
T033 testes de getFirstNameOrEmail   (tests/unit/lib/initials.test.ts)
T035 testes do CoupleHeader          (tests/unit/components/couple-header.test.tsx)
T037 borda da Renda total            (couple-income-total.tsx + teste)
T038 testes do indicador de etapas   (tests/unit/components/planning-stepper.test.tsx)
```

## Implementation Strategy

### MVP First

1. Phase 1 + Phase 2: emenda, migração, tokens e avatares com a cor.
2. US1: escolher a cor no perfil.
3. **Validar**: quickstart, passo 2.

### Incremental Delivery

1. US2, que fecha a regra do casal no perfil (P1).
2. US3, com as cores no planejamento do casal.
3. US4, com o convite com cores iguais.
4. US5, com os ajustes visuais (podem vir antes, por serem independentes).
5. Polish.
