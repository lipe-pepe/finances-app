---
description: "Tarefas da feature 026: emails de fechamento do mês e logo oficial"
---

# Tasks: Emails de fechamento do mês e logo oficial

**Input**: documentos em `specs/026-closing-emails/` (plan.md, spec.md, research.md, data-model.md,
contracts/endpoints.md, contracts/emails.md, quickstart.md)

**Tests**: obrigatórios pela constituição (Princípio II): unitário por funcionalidade e pela spec,
integração por endpoint (inclusive sem autorização). Vitest.

**Organization**: por história de usuário da spec. US1 e US2 são P1, US3 é P2 e US4 é P3.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US4)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar `026-closing-emails`.
- **Next.js 16**: antes de mexer em Route Handlers, páginas, `after()`, proxy ou Server Actions, ler o
  guia em `node_modules/next/dist/docs/` (`01-app/03-api-reference/03-file-conventions/route.md`,
  `proxy.md`, `04-functions/after.md`), conforme o AGENTS.md.
- **Idioma**: identificadores em inglês e comentários em português. Todo texto novo entra em
  `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com a mesma chave. Todo `"use client"` novo leva um
  comentário com a justificativa.
- **Textos exatos**: os textos estão em `contracts/emails.md` e na spec (FR-002, FR-008, US3). Não
  inventar outros. Valores pelo formatador de moeda que o app já usa, com a moeda do perfil de quem
  recebe.
- **Visual**: board "Finanças Pessoais — Redesign", Rodada 9 (telas EmailLastDay e EmailFirstDay,
  https://claude.ai/artifact/9CDXzFGVkqbMdR34A3ByUQ). Nos emails, só os valores de
  `src/features/closing-emails/email-theme.ts`; no app, só tokens. Telas novas do app nos dois temas,
  a partir de 360 px, alvos de 44 px.
- **Banco**: a migração é escrita e versionada, mas **não é aplicada** no banco remoto sem autorização
  explícita do usuário (o `.env.local` aponta para ele). No banco de testes, `npm run db:deploy:test`.
- **Segredos**: `RESEND_API_KEY`, `CRON_SECRET`, `EMAIL_FROM` e `APP_URL` só no servidor; nunca em
  `NEXT_PUBLIC_*`, nunca em log. Nenhum teste chama o Resend de verdade: usar o `EmailSender` falso.
- **Commits**: `tipo(escopo): descrição [T###]`. Antes de cada um, os testes unitários afetados,
  `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Phase 1: Setup

- [X] T001 Criar a branch `026-closing-emails` a partir de `025-month-closing` e commitar `specs/026-closing-emails/` e `.specify/feature.json`. Registrar a linha de base de `npm run test:unit`, `npx tsc --noEmit` e `npm run lint` numa seção "Notas da implementação" no fim deste `specs/026-closing-emails/tasks.md`
- [X] T002 [P] Adicionar a `.env.example` e `.env.test.example` as variáveis `APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM` e `CRON_SECRET`, com comentário em português (research R12). Criar `src/lib/server-env.ts` (`import "server-only"`) com `getClosingEmailsEnv()`, que lê as quatro e devolve `null` se faltar alguma
- [X] T003 [P] Gerar `public/email/logo-bright.png`: cópia reduzida de `public/logoBright.png` com 288 × 96 px, PNG otimizado, menor que 30 KB (research R7). Anotar nas Notas o comando usado

---

## Phase 2: Foundational (bloqueia todas as histórias)

**Purpose**: banco, regras puras, montagem e entrega dos emails, rota do cron, idioma guardado e links
com login.

### Banco

- [X] T004 Em `prisma/schema.prisma`, adicionar os enums `ClosingEmailKind` (`last_day`, `first_day`; `@@map("closing_email_kind")`), `ClosingEmailStatus` (`pending`, `sent`, `failed`; `@@map("closing_email_status")`) e `AppLocale` (`pt_BR @map("pt-BR")`, `en_US @map("en-US")`; `@@map("app_locale")`), e os modelos do data-model.md:
  - `EmailPreference` (`email_preferences`): `userId` uuid PK; `closingEmailsEnabled` boolean "padrão `true`"; `unsubscribeToken` uuid "único, padrão `gen_random_uuid()`"; `locale` `AppLocale` opcional; `updatedAt` `@updatedAt`
  - `ClosingEmailDelivery` (`closing_email_deliveries`): `id` uuid PK; `userId` uuid; `kind`; `month` date "(dia 1)"; `view` `ClosingView`; `status`; `attempts` int "padrão 0", "no máximo 5"; `lastError` text opcional; `providerMessageId` text opcional; `sentAt` timestamptz opcional; `createdAt`, `updatedAt`; `@@unique([userId, kind, month])`; `@@index([kind, month, status])`
- [X] T005 Criar a migração `prisma/migrations/20261220000000_closing_emails/migration.sql` (gerada com `prisma migrate dev --create-only` contra o banco de testes e editada à mão):
  - FKs `user_id → auth.users(id) ON DELETE CASCADE` nas duas tabelas
  - RLS ligado nas duas; política `email_preferences_select_own` (`FOR SELECT TO authenticated USING ("user_id" = auth.uid())`); nenhuma política em `closing_email_deliveries`
  - `CREATE EXTENSION IF NOT EXISTS pg_cron` e `pg_net` (com `IF NOT EXISTS`, para rodar no banco local)
  - função `public.trigger_closing_emails()` (`SECURITY DEFINER`, `search_path` fixo) que lê de `vault.decrypted_secrets` os segredos `closing_emails_url` e `closing_emails_secret` e, só se os dois existirem, chama `net.http_post(url, '{}'::jsonb, headers => {"Authorization": "Bearer <secret>", "Content-Type": "application/json"})`
  - `cron.schedule('closing-emails', '0 12-21 * * *', 'select public.trigger_closing_emails()')`, idempotente (desagendar antes se já existir)
  - Comentários em português explicando o horário (9h–18h de Brasília, research R3)
- [X] T006 [P] Teste de integração da migração em `tests/integration/closing-emails.migration.test.ts`: tabelas e enums existem; `(user_id, kind, month)` único; padrões (`closing_emails_enabled = true`, `attempts = 0`, token gerado e único); job `closing-emails` em `cron.job` com `0 12-21 * * *`; `trigger_closing_emails()` sem segredos no Vault não falha e não chama nada
- [X] T007 [P] Teste de RLS em `tests/integration/closing-emails.rls.test.ts`: usuário autenticado lê só a própria linha de `email_preferences`, não lê a de outro e não lê nenhuma linha de `closing_email_deliveries`

### Regras puras

- [X] T008 [P] Testes unitários em `tests/unit/lib/closing-emails.test.ts`:
  - `resolveClosingEmailJob(today)`: 31/12 → `last_day` de dezembro; 01/01/2027 → `first_day` de dezembro de 2026; 28/02/2027 → `last_day`; 29/02/2028 → `last_day` e 28/02/2028 → `null`; 30/04 → `last_day`; 15/05 → `null` (FR-011)
  - `pickClosingEmailView`: casal confirmado → `couple` (com ou sem individual); só individual → `individual`; nenhum → `null` (FR-002, FR-007, FR-008, FR-010)
  - `closingEmailLinks({ appUrl, locale, view, month, token })`: "Ver fechamento" `/<locale>/?view=<view>&month=YYYY-MM`, "Registrar ganhos" `/<locale>/planning?view=<view>&tab=income`, descadastro `/<locale>/unsubscribe/<token>` e one-click `/api/unsubscribe/<token>` (contracts/emails.md)
  - `resolveEmailLocale(stored)`: `pt-BR`/`en-US` guardado → ele; vazio → `pt-BR` (FR-013)
- [X] T009 Criar `src/lib/closing-emails.ts` (sem diretiva, puro) com as quatro funções do T008, usando `getMonthRange`/`daysInMonth` de `src/lib/calendar.ts` e `getPreviousPlanningMonth` de `src/lib/planning-month.ts`. Constantes `CLOSING_EMAIL_MAX_ATTEMPTS = 5` e `CLOSING_EMAIL_PENDING_STALE_MINUTES = 30`
- [X] T010 [P] Em `src/lib/app-routes.ts`, adicionar `UNSUBSCRIBE_PATH = "/unsubscribe"`, `HOME_MONTH_PARAM = "month"` e o caminho `/api/unsubscribe`. Em `src/lib/auth-redirect.ts`: caminhos que começam com `/unsubscribe/` são públicos; nova `isEmailLinkPath(pathWithQuery)` que aceita só `/` e `/planning` (com query); `resolveAuthRedirect` passa a receber a query e, sem usuário num destino de email, devolve `/login?next=<caminho com query>`. O login (`src/app/[lang]/login/page.tsx` e `src/features/auth/actions.ts`) aceita `next` quando `isInvitePath(next) || isEmailLinkPath(next)` (research R8). Atualizar `tests/unit/lib/auth-redirect.test.ts` e `tests/integration/auth.actions.test.ts` (destino de email aceito; `https://outro.site`, `//outro.site` e `/settings` recusados)
- [X] T011 Em `src/proxy.ts`: o `matcher` exclui `api/` (research R11); passar `request.nextUrl.search` para `resolveAuthRedirect`; trocar o comentário "o banco nunca guarda o idioma" pela regra nova (feature 026, R10). Atualizar os testes do proxy, se houver, ou cobrir pela `auth-redirect.test.ts`

### Tokens e montagem do email

- [X] T012 [P] Criar `src/features/closing-emails/email-theme.ts`: único lugar com valores escritos à mão para emails (Complexity Tracking do plano): fundo, superfície, texto, texto secundário, borda, marca (botão), positivo (Receita/verde), alerta (vermelho), família de fonte com fallback seguro para email, tamanhos, espaçamentos e raio, copiados do tema claro de `src/app/globals.css`
- [X] T013 [P] Teste unitário em `tests/unit/design/email-theme.test.ts`: cada valor de cor do `email-theme.ts` é igual ao token do tema claro correspondente em `src/app/globals.css` (lido como texto); os pares texto/fundo, texto do botão/marca, positivo e alerta sobre o fundo passam AA (4,5:1) com `src/lib/contrast.ts`
- [X] T014 Criar `src/features/closing-emails/components/closing-email-layout.tsx` (Server Component sem estado, só HTML de email): `<!doctype html>`, `<meta name="color-scheme" content="light">` e `supported-color-schemes`, tabela de largura máxima 600 px e fluida, logo `${appUrl}/email/logo-bright.png` com `width=144 height=48 alt={APP_NAME}`, área de conteúdo, rodapé com o texto, "Descadastrar" e "Configurações" (contracts/emails.md), botão como `<a>` com estilos inline (componente `EmailButton` no mesmo arquivo)
- [X] T015 Criar `src/features/closing-emails/render.ts` (`import "server-only"`): `renderClosingEmail(element)` → `{ html, text }` com `renderToStaticMarkup` de `react-dom/server`; o texto puro é montado pelas mesmas strings do dicionário, com as URLs por extenso (FR-016)
- [X] T016 Criar `src/features/closing-emails/sender.ts` (`import "server-only"`): tipos `OutgoingEmail`, `SendResult` e `EmailSender` de contracts/endpoints.md §6; `createResendSender({ apiKey, from, fetchFn = fetch })` com `POST https://api.resend.com/emails` (cabeçalhos `Authorization`, `Idempotency-Key`; corpo `from`, `to`, `subject`, `html`, `text`, `headers`), `retryable = status 429 ou ≥ 500 ou erro de rede`, e `lastError` sem o endereço de email; `createFakeSender()` para os testes (guarda as mensagens, falha sob demanda)
- [X] T017 [P] Teste unitário em `tests/unit/lib/closing-emails-sender.test.ts` com `fetchFn` falso: corpo e cabeçalhos certos; 200 → `ok` com o id; 422 → não `retryable`; 429/500/erro de rede → `retryable`; a mensagem de erro não contém o email

### Preferências, idioma e envios

- [X] T018 Criar `src/features/closing-emails/preferences.ts` (`import "server-only"`): `getEmailPreference(userId)` (sem linha → `{ enabled: true, locale: null }`), `ensureUnsubscribeToken(userId)` (upsert, devolve o token), `setClosingEmailsEnabled(userId, enabled)`, `unsubscribeByToken(token)` (valida UUID; devolve `{ ok, locale }` ou `{ ok: false }` sem mudar nada) e `saveLastLocale(userId, locale)` (upsert só quando muda)
- [X] T019 Em `src/app/[lang]/layout.tsx`: com pessoa logada, ler o `userId` e o `locale` durante a renderização e chamar `saveLastLocale` dentro de `after()` (research R10; Server Components não leem cookies dentro de `after`). Sem sessão, nada. A página não pode esperar a gravação
- [X] T020 [P] Teste de integração em `tests/integration/closing-emails.preferences.test.ts`: sem linha = ligado; `setClosingEmailsEnabled` liga e desliga; `ensureUnsubscribeToken` estável entre chamadas; `unsubscribeByToken` com token válido desliga só aquela pessoa (casal: a outra continua ligada, FR-021) e devolve o idioma; token inexistente ou "abc" → nada muda; `saveLastLocale` grava e troca o idioma
- [X] T021 Criar `src/features/closing-emails/deliveries.ts` (`import "server-only"`): `claimDelivery({ userId, kind, month, view })` (insere `pending` com `ON CONFLICT DO NOTHING`; se já existir `failed` com `attempts < 5`, ou `pending` com `updated_at` há mais de 30 min, passa para `pending`; devolve `true` só para quem reservou), `markSent(id, providerMessageId)` e `markFailed(id, error)` (`attempts + 1`) (research R5)
- [X] T022 [P] Teste de integração em `tests/integration/closing-emails.deliveries.test.ts`: duas reservas iguais em paralelo → só uma `true`; `sent` nunca é reservado de novo; `failed` com 4 tentativas é reservado, com 5 não; `pending` velho é reservado, `pending` recente não

### Destinatários, job e rota do cron

- [X] T023 Criar `src/features/closing-emails/recipients.ts` (`import "server-only"`): `listClosingEmailRecipients(month)` com uma consulta SQL pelo Prisma (`$queryRaw`, parâmetros tipados) que junta `auth.users` (`email`, `email_confirmed_at IS NOT NULL`, só leitura), `personal_plannings.confirmed_at` no mês, `couple_members` + `couple_plannings.confirmed_at` no mês (casal ativo, research R4), `profiles` (`first_name`, `currency`) e `email_preferences` (`closing_emails_enabled`, `locale`); exclui quem desligou; devolve `ClosingEmailRecipient[]` (data-model.md) com `view` por `pickClosingEmailView`
- [X] T024 [P] Teste de integração em `tests/integration/closing-emails.recipients.test.ts`: só individual confirmado → `individual`; casal confirmado → as duas pessoas com `couple`, mesmo a que também tem individual (cenários 1.4, 2.7); casal sem planejamento do casal e uma pessoa com individual → só ela, `individual` (1.7); sem nada confirmado → fora (1.6, 2.6); descadastrado → fora; email não confirmado → fora; mês diferente não conta
- [X] T025 Criar `src/features/closing-emails/run-job.ts` (`import "server-only"`): `runClosingEmailJob({ job, today, env, sender })` → `{ kind, month, sent, failed, skipped }`. Para cada destinatário: `claimDelivery`; se não reservou, `skipped`; senão monta o email do tipo (`buildEmail` recebe as funções da US1/US2 por um mapa `kind → builder`), com `ensureUnsubscribeToken`, cabeçalhos `List-Unsubscribe` e `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, `idempotencyKey = closing/<kind>/<month>/<userId>`; envia; `markSent` ou `markFailed`. Envio sequencial com 600 ms entre chamadas (limite do Resend, plan.md). A falha de uma pessoa não para as outras; erro inesperado é registrado com `console.error` sem email nem valores
- [X] T026 Criar `src/app/api/cron/closing-emails/route.ts` com `POST` (contracts/endpoints.md §1): `Authorization: Bearer <CRON_SECRET>` comparado com `crypto.timingSafeEqual` (401 se não bater); `getClosingEmailsEnv()` nulo → 500 `misconfigured`; corpo opcional `{ today }` validado com Zod (`YYYY-MM-DD` válido por `isValidCalendarDate`), senão `getToday(new Date())`; `resolveClosingEmailJob` nulo → 204; senão `runClosingEmailJob` com `createResendSender` → 200 com o resumo. `export const dynamic = "force-dynamic"` e `maxDuration` adequado
- [X] T027 [P] Teste de integração em `tests/integration/closing-emails.cron.test.ts` chamando o `POST` exportado com `Request` (sender falso injetado por `vi.mock` de `sender.ts`): sem cabeçalho → 401; segredo errado → 401; sem env → 500; `today` = 15/05 → 204 sem envio; `today` = último dia → 200 com `sent` = elegíveis; segunda chamada igual → `sent: 0`, `skipped` = elegíveis (FR-014, SC-002); falha simulada para uma pessoa → ela `failed`, as outras `sent`; nova chamada → ela recebe (FR-015)

**Checkpoint**: rota do cron, entregas, preferências e idioma funcionando com um builder vazio; as
histórias podem começar.

---

## Phase 3: User Story 1 - Email do primeiro dia: o Fechamento está pronto (Priority: P1) 🎯 MVP

**Goal**: no dia 1, quem tinha planejamento confirmado no mês anterior recebe "<mês anterior> fechou!
Seu Fechamento está pronto" com uma prévia (casal com prioridade) e o botão "Ver fechamento", que abre
o Fechamento daquele mês na aba certa.

**Independent Test**: com um usuário que confirmou novembro e gastou menos que o planejado, chamar a
rota do cron com `today = 2026-12-01` e conferir o assunto "Novembro fechou! Seu Fechamento está
pronto", "Você economizou R$ X" igual ao Fechamento, e o link que abre a Home no Fechamento de
novembro.

### Tests

- [X] T028 [P] [US1] Teste unitário em `tests/unit/components/first-day-email.test.tsx` (render com `renderToStaticMarkup`, nos dois idiomas): assunto e título com o mês anterior com inicial maiúscula; saudação com e sem primeiro nome; prévia "Você economizou R$ X" / "Vocês economizaram R$ X" (estilo positivo), "R$ X além do planejado" com o texto "Atenção:" (estilo de alerta, FR-005) e "exatamente o planejado" sem "R$ 0,00" (cenário 1.3); linha "Planejado · Gasto"; botão com o link de `closingEmailLinks`; logo com `alt`; rodapé com "Descadastrar"; nenhum nome de gasto, categoria ou parceiro no HTML (FR-017); em `en-US`, valores em USD quando a moeda do perfil é USD
- [X] T029 [P] [US1] Teste de integração em `tests/integration/closing-emails.first-day.test.ts`: com dados reais no banco de testes, a prévia individual e a do casal enviadas pelo job têm o mesmo `amountCents` e `kind` que `computeClosingResult` sobre `getHomeMonthData` / `getCoupleMonthControl` (FR-004, SC-003); a pessoa do casal com individual também recebe só a do casal; link com `view=couple` ou `view=individual`
- [X] T030 [P] [US1] Ampliar `tests/unit/components/home-shell.test.tsx` (ou o teste da Home que existir) e `tests/integration/home.queries.test.ts`: `?month=YYYY-MM` de um mês fechado da lista abre o Fechamento dele na aba do `?view=`; mês fora da lista, mês corrente, futuro ou valor inválido → comportamento atual

### Implementation

- [X] T031 [US1] Home aceita `?month=` em `src/app/[lang]/page.tsx`: ler `searchParams` (conferir no guia do Next 16 se é Promise), validar "YYYY-MM" e se o mês está em `months` e é anterior ao corrente; carregar `getHomeMonthBundle` desse mês no servidor e passar `initialMonth` e `initialLoaded` ao `HomeShell` (`src/features/home/components/home-shell.tsx`), que passa a abrir nele, com prioridade sobre o Fechamento automático do dia 1. Trocar de mês depois continua sem mudar o endereço
- [X] T032 [US1] Criar `src/features/closing-emails/preview.ts` (`import "server-only"`): `getClosingPreview(userId, month, view, today)` → `ClosingResult`; individual com `getHomeMonthData(...).limits.presentLimitCents` e `sumActualCents(actualExpenses)`, casal com `getCoupleMonthControl(userId, month)` (`presentLimitCents` e `sumActualCents(expenses)`), exatamente como `MonthClosingView` e `CoupleMonthClosingView` (research R4)
- [X] T033 [P] [US1] Adicionar as chaves `closingEmails.common.*` (saudação, rodapé, "Descadastrar", "Configurações") e `closingEmails.firstDay.*` (assunto/título, prévias individual e casal nos três casos, "Atenção:", "Planejado", "Gasto", botão) em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com os textos de contracts/emails.md
- [X] T034 [US1] Criar `src/features/closing-emails/components/first-day-email.tsx` com `ClosingEmailLayout` e as cores do `email-theme.ts`; e `buildFirstDayEmail(recipient, preview, links)` em `src/features/closing-emails/builders.ts` → `{ subject, html, text }`, usando o tradutor e o formatador de moeda do idioma e da moeda de quem recebe (sem depender do `I18nProvider`)
- [X] T035 [US1] Ligar `first_day` no mapa de builders de `run-job.ts`: para cada destinatário, `getClosingPreview` e `buildFirstDayEmail`. Garantir que `listClosingEmailRecipients` é chamado com o mês anterior (o `month` do job)

**Checkpoint**: US1 funciona sozinha, com envio manual pela rota (quickstart §2).

---

## Phase 4: User Story 2 - Email "Último dia do mês" (Priority: P1)

**Goal**: no último dia real do mês, quem tem planejamento confirmado naquele mês recebe "Último dia
de <mês>! Hora de fechar o mês", com o lembrete dos ganhos e o botão "Registrar ganhos" para a aba
certa.

**Independent Test**: chamar a rota com `today = 2026-12-31` para um usuário com dezembro confirmado e
conferir o assunto "Último dia de dezembro! Hora de fechar o mês", o lembrete e o link
`/planning?view=individual&tab=income`.

### Tests

- [X] T036 [P] [US2] Teste unitário em `tests/unit/components/last-day-email.test.tsx`, nos dois idiomas: assunto e título com o mês; saudação; lembrete individual e do casal ("os ganhos de vocês"); botão "Registrar ganhos" com `view=couple` ou `individual` e `tab=income` (cenários 2.2, 2.3); logo e rodapé; nenhum valor em dinheiro no email
- [X] T037 [P] [US2] Teste de integração em `tests/integration/closing-emails.last-day.test.ts`: `today` = último dia de fevereiro (28 e 29) e de abril (30) → envia (cenário 2.4); quem já registrou ganhos também recebe (2.5); sem planejamento confirmado no mês → não recebe (2.6); casal confirmado → as duas pessoas, mesmo sem individual (2.7)

### Implementation

- [X] T038 [P] [US2] Adicionar as chaves `closingEmails.lastDay.*` (assunto/título, texto individual e casal, botão) em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com os textos de contracts/emails.md
- [X] T039 [US2] Criar `src/features/closing-emails/components/last-day-email.tsx` com `ClosingEmailLayout`, e `buildLastDayEmail(recipient, links)` em `src/features/closing-emails/builders.ts`
- [X] T040 [US2] Ligar `last_day` no mapa de builders de `run-job.ts`, com `listClosingEmailRecipients` chamado com o mês corrente
- [X] T041 [US2] Conferir que `/planning?view=couple&tab=income` e `?view=individual&tab=income` abrem a parte Receita na aba certa em `src/app/[lang]/planning/page.tsx`; se o `tab` não for respeitado em alguma aba, corrigir e cobrir em `tests/unit/lib/planning-tab.test.ts` ou no teste da página

**Checkpoint**: US1 e US2 funcionam de forma independente.

---

## Phase 5: User Story 3 - Descadastrar-se dos emails (Priority: P2)

**Goal**: o link do rodapé desliga os dois emails com um toque e sem login; Configurações › Perfil
mostra e troca a mesma opção.

**Independent Test**: abrir `/<locale>/unsubscribe/<token>` sem sessão, ver a confirmação, chamar a
rota do cron e conferir que a pessoa não recebe; religar em Configurações e conferir que volta a
receber.

### Tests

- [X] T042 [P] [US3] Teste de integração em `tests/integration/closing-emails.unsubscribe.test.ts` para `POST /api/unsubscribe/[token]` (contracts/endpoints.md §2): token válido → 200 e desligado; segunda chamada → 200 (idempotente); token inexistente ou "abc" → 404 e nada muda; a outra pessoa do casal continua ligada
- [X] T043 [P] [US3] Teste de componente em `tests/unit/components/unsubscribe-page.test.tsx`: confirmação "Você não vai mais receber os emails de fechamento do mês" com link para Configurações; link inválido com a mensagem e o caminho para Configurações › Perfil (cenários 3.1, 3.4), nos dois idiomas
- [X] T044 [P] [US3] Testes da Server Action em `tests/integration/closing-emails.actions.test.ts`: sem sessão → erro de autenticação; `enabled: "sim"` → erro de validação; liga e desliga só a própria preferência (FR-020, FR-021). Teste de componente em `tests/unit/components/closing-emails-toggle.test.tsx`: interruptor com rótulo acessível, estado inicial, chama a action e mostra o toast de sucesso; alvo de 44 px

### Implementation

- [X] T045 [US3] Criar `src/app/api/unsubscribe/[token]/route.ts` com `POST`: `unsubscribeByToken(token)` → 200 ou 404 (contracts/endpoints.md §2). Sem sessão, sem corpo
- [X] T046 [P] [US3] Adicionar as chaves `unsubscribe.*` (título da página, confirmação, link inválido, link para Configurações) e `settings.emails.*` (título do card "Emails", rótulo "Receber emails de fechamento do mês", descrição curta, toast de sucesso) em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`
- [X] T047 [US3] Criar a página pública `src/app/[lang]/unsubscribe/[token]/page.tsx` (Server Component, renderizada a cada requisição): chama `unsubscribeByToken` e mostra a confirmação ou o link inválido, com `AppLogo` no topo, nos dois temas, a partir de 360 px. Idioma: o guardado da pessoa quando existir (FR-025); se for diferente do endereço, redirecionar para o mesmo token no idioma guardado antes de mostrar
- [X] T048 [US3] Criar `src/features/closing-emails/schemas.ts` (Zod `{ enabled: z.boolean() }`) e `updateClosingEmailsPreference` em `src/features/closing-emails/actions.ts` com o wrapper de action autenticada do projeto (`src/lib/server-action.ts`): `setClosingEmailsEnabled(userId, enabled)` e `revalidatePath(SETTINGS_ROUTE, "layout")`
- [X] T049 [US3] Criar `src/features/closing-emails/components/closing-emails-toggle.tsx` como `"use client"` (justificativa: interruptor com estado e envio pela Server Action) com React Hook Form, salvando ao trocar; usar `Switch` do shadcn (adicionar `src/components/ui/switch.tsx` com `radix-ui`, só tokens) ou o `RadioGroup` existente se o Switch não couber. Em `src/app/[lang]/settings/profile/page.tsx`, novo `Card` "Emails" depois da moeda, com o estado lido por `getEmailPreference(userId)`

**Checkpoint**: US1, US2 e US3 funcionam; descadastro respeitado no envio seguinte (FR-022).

---

## Phase 6: User Story 4 - Logo oficial em todo lugar, inclusive nos emails (Priority: P3)

**Goal**: só a logo oficial no app (clara no tema claro, escura no escuro) e a clara nos emails.

**Independent Test**: abrir os dois emails e ver a logo clara; percorrer login, convite, cabeçalho e
a página de descadastro nos dois temas.

- [X] T050 [P] [US4] Conferir no código (`rg -i "logo" src`) que toda logo do app usa `AppLogo` (`src/components/app-logo.tsx`) e que não há texto estilizado, SVG ou imagem antiga no lugar dela; corrigir o que aparecer. Registrar o resultado da busca nas Notas
- [X] T051 [P] [US4] Ampliar `tests/unit/components/app-logo.test.tsx`: renderiza `/logoBright.png` com `alt = APP_NAME` visível no tema claro e `/logoDark.png` com `alt=""` no escuro (FR-023). Verificar se o `dark:` do `AppLogo` segue o tema escolhido pela pessoa (feature 022, `data-theme`) e não só o do sistema; se não seguir, corrigir e cobrir no teste
- [X] T052 [P] [US4] Teste unitário em `tests/unit/components/closing-email-layout.test.tsx`: a logo do email aponta para `${APP_URL}/email/logo-bright.png`, com `width`/`height` e `alt = APP_NAME`; o arquivo `public/email/logo-bright.png` existe e tem 288 × 96 px (FR-024, SC-007)

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T053 [P] Teste rastreável à spec em `tests/unit/specs/026-closing-emails.spec.test.ts` (Princípio II), no padrão dos arquivos vizinhos: cobre FR-002 (casal com prioridade), FR-007/FR-008 (quem não recebe), FR-011 (último dia real), FR-013 (idioma padrão) e FR-019 (token inválido não muda nada) pelas funções puras
- [X] T054 [P] Seção "Emails de fechamento" no `README.md`: variáveis de ambiente, conta e domínio no Resend, segredos do Vault (`select vault.create_secret('<url>', 'closing_emails_url')` e `closing_emails_secret`), como conferir o job (`cron.job`, `cron.job_run_details`) e como fazer um envio manual (quickstart §2)
- [ ] T055 Rodar `npm run test:unit`, `npm run test:integration` (banco de testes), `npx tsc --noEmit` e `npm run lint`; comparar com a linha de base do T001 nas Notas
- [ ] T056 Validação manual pelo `specs/026-closing-emails/quickstart.md` §2–§4 com o Resend em modo de teste: Gmail web e celular, Outlook, imagens bloqueadas, modo escuro do leitor; comparar com EmailLastDay e EmailFirstDay do board. Registrar nas Notas o que foi visto e o que ficou pendente (ex.: domínio ainda não verificado)
- [ ] T057 Pedir autorização ao usuário antes de aplicar a migração no banco remoto e de criar os segredos no Vault de produção; registrar nas Notas

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001–T003)**: sem dependências.
- **Foundational (T004–T027)**: depois do Setup; bloqueia todas as histórias.
  - Banco: T004 → T005 → (T006, T007).
  - Regras: T008 → T009; T010 → T011.
  - Email: T012 → T013, T014 → T015; T016 → T017.
  - Dados: T005 → T018 → (T019, T020); T005 → T021 → T022; T009 + T018 → T023 → T024.
  - Job: T015 + T016 + T021 + T023 → T025 → T026 → T027.
- **US1 (T028–T035)** e **US2 (T036–T041)**: depois da Foundational; independentes entre si (as duas mexem em `builders.ts` e no mapa de `run-job.ts`: se rodarem em paralelo, combinar as edições).
- **US3 (T042–T049)**: depois da Foundational (usa `preferences.ts`); independente de US1 e US2.
- **US4 (T050–T052)**: T052 depende de T003 e T014; T050 e T051 podem rodar a qualquer momento.
- **Polish (T053–T057)**: depois das histórias desejadas.

### Within Each User Story

Testes primeiro (devem falhar), depois chaves de dicionário, componentes, builders e a ligação no job.

### Parallel Opportunities

- Setup: T002 e T003.
- Foundational: T006/T007 juntos; T008, T010, T012, T016 juntos no começo; T013, T017, T020, T022, T024 assim que os seus pré-requisitos ficarem prontos.
- US1: T028, T029, T030 e T033 juntos.
- US2: T036, T037 e T038 juntos.
- US3: T042, T043, T044 e T046 juntos.
- US4: T050, T051 e T052 juntos.
- Depois da Foundational, US1, US2, US3 e US4 podem ser feitas por pessoas diferentes.

## Parallel Example: User Story 1

```bash
Task: "T028 Teste unitário do FirstDayEmail em tests/unit/components/first-day-email.test.tsx"
Task: "T029 Teste de integração da prévia em tests/integration/closing-emails.first-day.test.ts"
Task: "T030 Testes do ?month= da Home em tests/unit/components/home-shell.test.tsx"
Task: "T033 Chaves closingEmails.firstDay.* nos dicionários"
```

## Implementation Strategy

### MVP First (User Story 1)

1. Setup e Foundational (a rota do cron já roda, com entregas sem duplicata).
2. US1: email do dia 1 com a prévia e o "Ver fechamento".
3. **Parar e validar**: envio manual com `today` = dia 1 (quickstart §2).

### Incremental Delivery

1. US1 → valida → commit.
2. US2 (email "Último dia do mês") → valida → commit.
3. US3 (descadastro): **precisa estar pronta antes de ligar o envio em produção**, porque os emails
   já trazem o link do rodapé.
4. US4 (logo) → valida → commit.
5. Polish; só então, com autorização, aplicar a migração e criar os segredos do Vault em produção.

## Notes

- [P] = arquivos diferentes, sem dependência pendente.
- O link "Descadastrar" já sai nos emails da US1/US2 (o layout é da Foundational); a página e a rota
  que o atendem são da US3. Não ligar o agendamento em produção antes da US3.
- Commitar a cada tarefa ou grupo lógico, com o ID no fim da mensagem.

## Notas da implementação

- **T001 linha de base** (branch `026-closing-emails`, criada de `025-month-closing`): `npm run test:unit` 197 arquivos / 1659 testes verdes; `npx tsc --noEmit` sem erros; `npm run lint` sem avisos.
- **T003 logo reduzida**: `node -e "require('sharp')('public/logoBright.png').resize(288,96,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png({compressionLevel:9,palette:true,quality:90,effort:10}).toFile('public/email/logo-bright.png')"` (o `sharp` já vem com o Next). Resultado: 288 × 96 px, 4,4 KB (limite 30 KB). A original é 2172 × 724 px, mesma proporção 3:1.
- **Renderização do HTML (muda o research R6)**: o `next build` recusa `react-dom/server` na camada de servidor, mesmo em Route Handler (`You're importing a component that imports react-dom/server`), e `react-dom/server.node` resolve para um módulo vazio. Em vez de `renderToStaticMarkup`, os componentes de email (JSX sem estado nem hooks) são percorridos por `src/features/closing-emails/render-markup.ts`. `tests/unit/lib/closing-emails-render-markup.test.tsx` compara a saída com a do `react-dom/server` nos dois emails (única diferença: o `react-dom/server` acrescenta um `<link rel="preload">` para a imagem, que o renderizador próprio não gera, o que é melhor para email). Nenhuma dependência nova.
- **T041 (`tab=income`)**: na aba Individual, `?tab=income` abre a parte Receita (já respeitado por `PlanningTabs`). A página Planejamento do casal não tem a parte Receita (só Presente e Futuro); `?tab=income` cai no Momento Presente, sem quebrar. O link do email do casal segue o contrato (`view=couple&tab=income`); testes em `couple-plan-tab.test.ts` e `planning-tab.test.ts`. Se a spec quiser levar o casal à Receita individual de cada pessoa, é decisão a tomar à parte.
- **T050 (logos no app)**: `rg -i logo src` só encontra `AppLogo` em login, convite e cabeçalho (mais a página nova de descadastro), e `public/` só tem `logoBright.png`, `logoDark.png` e `email/logo-bright.png`. Nenhuma logo antiga, texto estilizado ou SVG no lugar. O `dark:` do `AppLogo` segue o `data-theme` (`@custom-variant dark` em `globals.css`); o comentário do componente dizia "tema do sistema" e foi corrigido, com teste.
- **T030 (`?month=`)**: o parse (`parseRequestedClosingMonth`) tem teste unitário em `month-closing.test.ts` e o `HomeShell` em `home-shell.test.tsx`; não foi acrescentado teste de integração em `home.queries.test.ts` porque a página não é chamável por teste e a consulta (`getHomeMonthBundle`) já tem cobertura.
- **Testes de integração NÃO executados**: esta máquina não tem Docker, Supabase CLI nem `.env.test`, e o `.env.local` aponta para o banco remoto. Foram escritos e passam em `tsc` e `lint`, mas ainda precisam rodar (`supabase start`, `npm run db:deploy:test`, `npm run test:integration`): `closing-emails.migration`, `.rls`, `.preferences`, `.deliveries`, `.recipients`, `.cron`, `.first-day`, `.last-day`, `.unsubscribe`, `.actions` e as mudanças em `auth.actions`. Pontos que merecem atenção na primeira execução: o `claimDelivery` (SQL cru com `ON CONFLICT ... WHERE`), os `::int` dos parâmetros, `net._http_response` e `vault.secrets` no teste da migração, e a pausa de 600 ms por envio nos testes da rota.
- **Verificação final feita**: `npm run test:unit` 207 arquivos / 1795 testes verdes (linha de base: 197 / 1659), `npx tsc --noEmit` sem erros, `npm run lint` sem avisos, `next build` compila e lista `/api/cron/closing-emails`, `/api/unsubscribe/[token]` e `/[lang]/unsubscribe/[token]`.
- **Pendências (T055 a T057)**: rodar os testes de integração (acima); validação manual com o Resend e os leitores de email (T056); autorização do usuário para aplicar a migração `20261220000000_closing_emails` no banco remoto e criar os segredos `closing_emails_url` e `closing_emails_secret` no Vault de produção (T057). Nada disso foi feito. Não ligar o agendamento em produção antes de rodar o T056.

