---

description: "Task list for feature 011-couple-planning"
---

# Tasks: Planejamento de casal — convite e vínculo

**Input**: Design documents from `/specs/011-couple-planning/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md,
contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II): unitário para cada comportamento novo, um
teste rastreável à spec (T036) e integração para a Server Action, a rota de aceite, a consulta e o
RLS. Escrever os testes antes e vê-los falhar. Integração só roda com Supabase local (Docker); sem
ele, registrar no commit e no relatório.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Include exact file paths in descriptions

## Convenções obrigatórias para todas as tarefas

- Antes do primeiro commit, `git branch --show-current` MUST mostrar `011-couple-planning`.
- Identificadores em inglês, comentários em português; todo texto pelos dicionários
  (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, mesma chave nos dois); todo `"use client"` novo
  com comentário de justificativa.
- O token do convite NUNCA é gravado nem logado em claro; só `sha256` hex.
- Sem `service_role`; o schema `auth` só é lido; toda consulta Prisma filtra pelo usuário autenticado.
- Só tokens do tema; alvos ≥ 44 px; 360 px; claro/escuro.
- Commits `tipo(escopo): descrição [T###]` (escopo `couple`), com testes unitários,
  `npx tsc --noEmit` e lint passando.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: textos, regra do `next` e toast

- [X] T001 [P] Acrescentar aos dois dicionários: `couple.noPartner` ("Você ainda não tem um parceiro" / "You don't have a partner yet"), `couple.invite` ("Convidar parceiro" / "Invite partner"), `couple.inviting` ("Gerando convite…" / "Creating invite…"), `couple.linkCopied` ("Link copiado. Envie para o seu parceiro." / "Link copied. Send it to your partner."), `couple.copyFallback` ("Copie o link e envie para o seu parceiro." / "Copy the link and send it to your partner."), `couple.linkLabel` ("Link de convite" / "Invite link"), `couple.names` ("{me} e {partner}" / "{me} and {partner}"), `couple.errors.{invalid,expired,own,alreadyPaired,inviterPaired}` (textos de contracts/ui.md, com tradução), `auth.inviteNotice` (contracts/ui.md + tradução)
- [X] T002 [P] Escrever `tests/unit/lib/invite-path.test.ts` para `src/lib/invite-path.ts`: `INVITE_TOKEN_LENGTH = 43`; `isInvitePath("/invite/" + 43 chars base64url)` → `true`; com domínio, `//`, `..`, query, token de 42/44 chars ou caracteres fora de `[A-Za-z0-9_-]` → `false`; `invitePath(token)` → `"/invite/<token>"`
- [X] T003 Implementar `src/lib/invite-path.ts` (`INVITE_TOKEN_LENGTH`, `INVITE_PATH_PATTERN = /^\/invite\/[A-Za-z0-9_-]{43}$/`, `isInvitePath`, `invitePath`) até T002 passar
- [X] T004 [P] Escrever `tests/unit/components/toast.test.tsx`: `useToast().show("…")` mostra a mensagem em `role="status"`; some depois de 4 s (fake timers); o botão de fechar (`aria-label` "Fechar") some na hora; uma nova mensagem substitui a anterior
- [X] T005 Implementar `src/components/toast.tsx` (`"use client"` com justificativa; `ToastProvider` + `useToast`; posição fixa no canto inferior, acima do botão fixo do celular, `z-30`, tokens do tema) e colocar `ToastProvider` dentro do `I18nProvider` em `src/app/[lang]/layout.tsx`; até T004 passar

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: banco do casal e do convite

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T006 Em `prisma/schema.prisma`: `model Couple { id String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid; createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6); members CoupleMember[]; @@map("couples") }`; `model CoupleMember { userId String @id @map("user_id") @db.Uuid; coupleId String @map("couple_id") @db.Uuid; couple Couple @relation(fields: [coupleId], references: [id], onDelete: Cascade); joinedAt DateTime @default(now()) @map("joined_at") @db.Timestamptz(6); @@index([coupleId]); @@map("couple_members") }`; `enum PartnerInviteStatus { pending accepted replaced @@map("partner_invite_status") }`; `model PartnerInvite { id (uuid); inviterId @map("inviter_id") @db.Uuid; tokenHash String @unique @map("token_hash") @db.Char(64); status PartnerInviteStatus @default(pending); expiresAt @map("expires_at") @db.Timestamptz(6); createdAt; acceptedBy String? @map("accepted_by") @db.Uuid; acceptedAt DateTime? @map("accepted_at") @db.Timestamptz(6); @@index([inviterId]); @@map("partner_invites") }` (comentários em português); `npx prisma generate`
- [X] T007 Escrever `prisma/migrations/20261115000000_couples/migration.sql` (data-model.md): tabelas, enum, índices; SQL manual: FKs `couple_members.user_id`, `partner_invites.inviter_id` → `auth.users(id) ON DELETE CASCADE` e `partner_invites.accepted_by` → `auth.users(id) ON DELETE SET NULL`; `CREATE UNIQUE INDEX partner_invites_one_pending_per_inviter ON partner_invites(inviter_id) WHERE status = 'pending'`; RLS habilitado nas 3 tabelas com só `SELECT` para `authenticated` (couples e couple_members: do próprio casal; partner_invites: `inviter_id = auth.uid()`); `profiles_select_partner` em `profiles`; `avatars_select_partner` em `storage.objects` (`bucket_id = 'avatars'` e o primeiro segmento do caminho é o `user_id` de alguém do mesmo `couple_id` que `auth.uid()`); aplicar com `npm run db:migrate` e `npm run db:deploy:test` quando houver banco local
- [X] T008 Em `tests/setup/db.ts`: `resetDatabase` passa a limpar `partnerInvite` e `coupleMember`/`couple` (antes de `profile`); helper `createCoupleRows(userA, userB)` que cria o casal e os dois membros

**Checkpoint**: banco pronto; app igual a antes.

---

## Phase 3: User Story 1 - Convidar o parceiro (Priority: P1) 🎯 MVP

**Goal**: aba Casal sem parceiro com aviso e botão que gera, copia o link e mostra o toast.

**Independent Test**: quickstart passo 1.

- [X] T009 [P] [US1] Criar `tests/integration/couple.actions.test.ts` para `createPartnerInvite`: devolve `token` de 43 chars e `expiresAt` = agora + 7 dias (`freezeTestClock`); grava só `sha256(token)` em `token_hash` (nenhuma coluna contém o token); um segundo convite marca o primeiro `replaced`; usuário já em casal → `VALIDATION` com `fieldErrors.invite = ["couple.errors.alreadyPaired"]`; sem sessão → `UNAUTHENTICATED`
- [X] T010 [P] [US1] Criar `tests/unit/components/couple-panel.test.tsx` (sem casal, action mockada, `navigator.clipboard.writeText` mockado): mostra só "Você ainda não tem um parceiro" e "Convidar parceiro"; tocar chama a action, copia `http://localhost:3000/pt-BR/invite/<token>` (origem do jsdom) e mostra o toast "Link copiado. Envie para o seu parceiro."; botão desabilitado durante a geração; com `writeText` rejeitando, mostra o campo "Link de convite" com o link e o texto de cópia manual; erro da action mostra a mensagem traduzida; em en-US os textos em inglês
- [X] T011 [US1] Implementar em `src/features/couple/invites.ts` (`server-only`) `generateInviteToken()` (`randomBytes(32).toString("base64url")`) e `hashInviteToken(token)` (`createHash("sha256")…hex`); em `src/features/couple/actions.ts` (`"use server"`) `createPartnerInvite()` conforme contracts/server-actions.md (transação: verifica casal, `updateMany` dos `pending` do usuário para `replaced`, cria o novo com `expiresAt = now + 7 dias`); até T009 passar
- [X] T012 [US1] Criar `src/features/couple/components/invite-button.tsx` (`"use client"` com justificativa: clipboard e toast) e `src/features/couple/components/couple-panel.tsx` (estado sem casal: aviso centralizado + `InviteButton`; layout no estilo dos cartões de estado da Home); até T010 passar
- [X] T013 [US1] Transformar as abas em abas com painel: `src/features/home/components/home-view-tabs.tsx` recebe `{ initialView, individual: ReactNode, couple: ReactNode }`, renderiza `role="tabpanel"` (`aria-labelledby`) só do painel ativo e atualiza o endereço com `history.replaceState` (`?view=couple` / sem parâmetro, mantendo o caminho localizado); mover a renderização das abas de `HomeView` para `src/app/[lang]/page.tsx` (Individual = `HomeView` sem as abas + `HomeShortcuts`; Casal = `CouplePanel`); a página lê `searchParams.view` (`couple` → Casal); atualizar `tests/unit/components/home-view-tabs.test.tsx` (painel certo, `replaceState`, abertura em Casal) e `tests/unit/components/home-view.test.tsx` (sem abas dentro da `HomeView`)

**Checkpoint**: US1 completa — convite gerado e copiado.

---

## Phase 4: User Story 2 - Aceitar o convite (Priority: P1)

**Goal**: link aceito logado ou após login; recusas com mensagem; destino na aba Casal.

**Independent Test**: quickstart passos 2–4.

- [X] T014 [P] [US2] Criar `tests/integration/couple.invites.test.ts` para `acceptPartnerInvite`: sucesso cria 1 casal com os 2 membros e marca o convite `accepted` com `acceptedBy`/`acceptedAt`; token inexistente → `invalid`; convite `accepted` ou `replaced` → `invalid`; expirado (relógio + 8 dias) → `expired`; quem convidou aceitando → `own`; aceitante já em casal → `already-paired`; quem convidou já em casal → `inviter-paired`; dois aceites simultâneos (`Promise.all`) do mesmo token por usuários diferentes → exatamente 1 casal
- [X] T015 [P] [US2] Criar `tests/integration/couple.route.test.ts` para `GET` de `src/app/[lang]/invite/[token]/route.ts` (sessão mockada como nas outras integrações): sucesso → redirect `/pt-BR?view=couple` e `revalidatePath("/[lang]", "page")`; cada erro → `/pt-BR?view=couple&invite=<código>`; `lang` inválido → `/pt-BR/...`
- [X] T016 [P] [US2] Atualizar `tests/unit/lib/auth-redirect.test.ts`: sem sessão em `/invite/<token válido>` → `/login?next=%2Finvite%2F<token>`; em outras rotas, `/login` sem `next`; e `tests/integration/auth.actions.test.ts`: `signIn({ …, next: "/invite/<token>" })` → redirect para esse caminho; `next` externo (`https://x.com`, `//x.com`, `/control`) → redirect para `/`
- [X] T017 [P] [US2] Atualizar `tests/unit/components/login-form.test.tsx` e `tests/unit/components/login-page.test.tsx`: com `next` de convite, o aviso `auth.inviteNotice` aparece e o `next` vai no envio; sem `next`, nada muda
- [X] T018 [US2] Implementar `acceptPartnerInvite(acceptorId, token)` em `src/features/couple/invites.ts` (research R4, transação `prisma.$transaction`; captura `P2002` da PK de `couple_members` → `already-paired`); até T014 passar
- [X] T019 [US2] Criar `src/app/[lang]/invite/[token]/route.ts` (`GET`; `getCurrentUserId`; sem usuário → redirect para login com `next` como fallback; chama `acceptPartnerInvite`; `revalidatePath(HOME_ROUTE, "page")` no sucesso; redireciona conforme contracts/server-actions.md); até T015 passar
- [X] T020 [US2] Em `src/lib/auth-redirect.ts` e `src/proxy.ts`: sem sessão num caminho de convite (`isInvitePath`), redirecionar para `/login?next=<caminho>` (o proxy mantém a query nesse caso); em `src/features/auth/schemas.ts`/`actions.ts`, `signIn` aceita `next` opcional e redireciona para ele só se `isInvitePath(next)`; em `src/app/[lang]/login/page.tsx` e `src/features/auth/components/login-form.tsx`, ler `searchParams.next`, mostrar o aviso e enviar `next`; até T016 e T017 passarem
- [X] T021 [US2] Em `src/features/couple/components/couple-panel.tsx`, receber `inviteError` (lido de `searchParams.invite` na página, só os 5 códigos válidos) e mostrar `couple.errors.<código>` em `role="alert"` acima do conteúdo; teste em `tests/unit/components/couple-panel.test.tsx`

**Checkpoint**: US2 completa — casal formado pelo link.

---

## Phase 5: User Story 3 - Ver o casal na aba Casal (Priority: P2)

**Goal**: avatares sobrepostos e "Fulano e Ciclano".

**Independent Test**: quickstart passo 5.

- [X] T022 [P] [US3] Criar `tests/integration/couple.queries.test.ts` para `getCouple(userId)`: sem casal → `null`; com casal → `me` e `partner` com `displayName`, `initials` e `avatarUrl` (`null` sem foto) de cada um; parceiro sem nome → `displayName` = email (lido de `auth.users`); os dois membros recebem o mesmo casal com `me`/`partner` invertidos; usuário de fora do casal não vê nada
- [X] T023 [P] [US3] Criar `tests/integration/couple.rls.test.ts` (cliente Supabase com sessão, como em `planning.rls.test.ts`): A lê a própria linha de `couple_members`/`couples` e a do parceiro; C (fora do casal) não lê nada; `authenticated` não insere em `couples`, `couple_members` nem `partner_invites`; A lê o perfil de B (`profiles_select_partner`) e gera URL assinada da foto de B no bucket `avatars`; C não
- [X] T024 [P] [US3] Criar `tests/unit/components/couple-header.test.tsx`: dois avatares (foto ou iniciais), o segundo com classe de sobreposição; texto "Ana e Bruno" (pt-BR) / "Ana and Bruno" (en-US); grupo com `aria-label` igual ao texto
- [X] T025 [US3] Implementar `getCouple(userId)` em `src/features/couple/queries.ts` (`server-only`, `cache()`; reaproveitar `getInitials`/`getDisplayName` de `src/lib/initials.ts` e `getAvatarSignedUrl`; email do parceiro com ``prisma.$queryRaw`SELECT email FROM auth.users WHERE id = ${partnerId}::uuid` ``); até T022 passar
- [X] T026 [US3] Criar `src/features/couple/components/couple-header.tsx` (dois `UserAvatar` `size="md"`, o segundo `-ml-3 ring-2 ring-background`, alinhados à esquerda no topo; texto `couple.names`) e usar em `CouplePanel` quando houver casal (nenhum outro conteúdo, FR-002); a página Home chama `getCouple` e passa ao painel; até T024 passar

**Checkpoint**: US3 completa.

---

## Phase 6: User Story 4 - Ícones das abas (Priority: P3)

**Goal**: coração em Casal e pessoa em Individual, só traço.

**Independent Test**: spec US4.

- [X] T027 [P] [US4] Em `tests/unit/components/home-view-tabs.test.tsx`: a aba Casal contém `svg.lucide-heart` e a Individual `svg.lucide-user`, ambos `aria-hidden`; o nome acessível das abas continua só "Casal"/"Individual"
- [X] T028 [US4] Acrescentar os ícones `Heart` e `User` (`size-4`, sem fundo, `aria-hidden`) antes do texto em `src/features/home/components/home-view-tabs.tsx`; até T027 passar

**Checkpoint**: US4 completa.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T029 [P] Varredura de textos fixos e paridade dos dicionários verdes (`tests/unit/i18n/`), inclusive as mensagens de erro de convite
- [X] T030 [P] Conferir no código os 360 px (painel centralizado, avatares e nomes com `flex-wrap`), tokens e cursor (`tests/unit/design/` verdes)
- [X] T031 [P] Atualizar o README: aba Casal, convite por link (7 dias, uso único), login com convite e o casal na Home
- [X] T032 [P] Revisar segurança: nenhum log com o token; `next` só aceita `/invite/<token>`; Route Handler sem vazar se o convite existe para outra pessoa (mensagens genéricas `invalid`)
- [X] T033 Atualizar `specs/009-home-dashboard/spec.md` (Assumptions) registrando que a aba Casal deixou de ser só visual na feature 011
- [ ] T034 Conferir `prisma migrate diff` entre migrações e schema quando houver shadow database
- [ ] T035 Rodar `npm run test:unit`, `npm run test:integration`, `npx tsc --noEmit`, `npm run lint`, `npm run build` e o quickstart (passos 1–6); registrar no relatório o que não pôde ser executado
- [X] T036 Criar `tests/unit/specs/011-couple-planning.spec.test.ts` (rastreável à spec): FR-001/004 (chaves `couple.noPartner`, `couple.invite`, `couple.linkCopied`), FR-007 (validade de 7 dias via constante exportada `INVITE_TTL_DAYS`), FR-009 (`isInvitePath` e `auth.inviteNotice`), FR-010 (as 5 chaves de erro nos dois idiomas), FR-011 (schema: `CoupleMember.userId` é `@id`), FR-012 (`couple.names` com `{me}` e `{partner}`), FR-014 (ícones nas abas: ler o arquivo)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001, T002/T003 e T004/T005 independentes entre si.
- **Foundational (Phase 2)**: T006 → T007 → T008. Bloqueia as histórias.
- **US1 (Phase 3)**: depende da Phase 2 e de T005 (toast).
- **US2 (Phase 4)**: depende de T011 (geração do token) e T013 (aba Casal abrível por `?view=couple`).
- **US3 (Phase 5)**: depende da Phase 2; T026 depende de T012.
- **US4 (Phase 6)**: depende de T013.
- **Polish (Phase 7)**: depende de todas.

### Within Each User Story

- Testes escritos e falhando antes da implementação.
- US1: T009/T010 → T011 → T012 → T013.
- US2: T014–T017 → T018 → T019 → T020 → T021.
- US3: T022–T024 → T025 → T026.

### Parallel Opportunities

- Setup: T001, T002 e T004.
- US1: T009 e T010.
- US2: T014, T015, T016 e T017.
- US3: T022, T023 e T024.
- Polish: T029–T032.

---

## Parallel Example: User Story 2

```bash
Task: "acceptPartnerInvite em tests/integration/couple.invites.test.ts (T014)"
Task: "Rota de aceite em tests/integration/couple.route.test.ts (T015)"
Task: "Login com next em tests/unit/lib/auth-redirect.test.ts e auth.actions.test.ts (T016)"
Task: "Aviso de convite no login em tests/unit/components/login-*.test.tsx (T017)"
```

---

## Implementation Strategy

### MVP First

1. Setup + Foundational
2. US1 + US2 (convidar e aceitar) → **PARAR e VALIDAR**: quickstart 1–4
3. US3 (mostrar o casal) — sem ela, quem aceita não vê o resultado

### Incremental Delivery

1. US1 → convite copiado
2. US2 → casal formado pelo link
3. US3 → casal visível na aba
4. US4 → ícones
5. Polish

---

## Notes

- [P] tasks = arquivos diferentes, sem dependências pendentes.
- A migração mexe em `storage.objects` (política nova de leitura do parceiro) e cria FKs para
  `auth.users`; aplicar no banco remoto só com pedido explícito do usuário.

---

## Phase 8: Convergence

- [ ] T037 CRITICAL: remover `src/app/[lang]/invite/[token]/route.ts` (o GET que aceita direto) e criar `src/app/[lang]/invite/[token]/page.tsx` (Server Component, sem efeito colateral: `requireUserId`, `previewPartnerInvite`, renderiza `InviteConfirmation` ou `InviteRefusal` no layout da tela de login com ícone de carteira e **finances**); abrir o link nunca forma casal per FR-008, SC-002, US2/AC1, research R3 (contradicts)
- [ ] T038 Implementar `previewPartnerInvite(viewerId, token)` em `src/features/couple/invites.ts` (só leitura, mesmas checagens e ordem de R4 passos 1–3, sem transação nem escrita; devolve `InvitePreview` = `{ ok: true; inviter: { displayName, initials } }` com nome do perfil ou email via `$queryRaw` em `auth.users`, sem foto; nas recusas nada de quem convidou é lido) e o teste `tests/integration/couple.preview.test.ts` (convite válido com nome e com email; cada `InviteError`; nenhuma linha muda) per FR-008, FR-010, research R10 (missing)
- [ ] T039 Implementar a Server Action `acceptInvite({ token, locale })` em `src/features/couple/actions.ts` (`authenticatedAction`, `acceptPartnerInvite`, sucesso → `revalidatePath(HOME_ROUTE, "page")` + `redirect(localizePath(locale, "/") + "?view=couple")`; recusa → `VALIDATION` com `fieldErrors.invite = [inviteErrorMessageKey(código)]`) e trocar `tests/integration/couple.route.test.ts` por `tests/integration/couple.accept.test.ts` (redirect e revalidação, cada recusa, convite substituído entre abrir e aceitar, sem sessão → `UNAUTHENTICATED`, dois aceites simultâneos → 1 casal) per FR-008, US2/AC2, US2/AC8, Constitution II (missing)
- [ ] T040 Criar `src/features/couple/components/invite-confirmation.tsx` (`"use client"` justificado: estado de envio e troca para a recusa; `UserAvatar size="lg"` com `avatarUrl={null}`, `couple.confirm.title`/`description`, botão "Aceitar" largura total desabilitado com "Aceitando…", "Agora não" como link para a Home; recusa da action → renderiza `InviteRefusal`; erro inesperado → `errors.generic` em `role="alert"` mantendo os botões) e `src/features/couple/components/invite-refusal.tsx` (ícone decorativo, `couple.errors.<código>` em `role="alert"`, link `couple.confirm.goHome`, sem dados de quem convidou), com `tests/unit/components/invite-confirmation.test.tsx` e `tests/unit/components/invite-page.test.tsx` (válido → confirmação; cada código → só o aviso, sem botões nem nome; en-US) per FR-008, FR-010, US2/AC1–2, US2/AC5–8, contracts/ui.md (missing)
- [ ] T041 Tirar a recusa da Home: remover `inviteError` e o efeito de limpar o endereço de `src/features/couple/components/couple-panel.tsx`, a leitura de `?invite` em `src/app/[lang]/page.tsx` e `INVITE_ERROR_PARAM`/`parseInviteError` de `src/lib/invite-path.ts` (mantendo `INVITE_ERRORS` e `inviteErrorMessageKey`); atualizar `tests/unit/components/couple-panel.test.tsx` e `tests/unit/lib/invite-path.test.ts` per FR-010, research R3 (contradicts)
- [ ] T042 Acrescentar `couple.confirm.{title,description,accept,accepting,later,goHome}` em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts` com os textos de `contracts/ui.md` ("{name} te convidou para formar um casal" / "{name} invited you to be a couple", etc.), mantendo a paridade verde per FR-015 (missing)
- [ ] T043 Atualizar `tests/unit/specs/011-couple-planning.spec.test.ts`: FR-008 (`route.ts` não existe e `page.tsx` existe na pasta do convite; chaves `couple.confirm.*` nos dois idiomas) per FR-008, Constitution II (partial)
- [ ] T044 Atualizar o README (seção Casal): abrir o link mostra a confirmação com as iniciais e o nome de quem convidou; só "Aceitar" forma o casal; "Agora não" mantém o convite; as recusas aparecem na tela do convite per FR-008 (partial)

