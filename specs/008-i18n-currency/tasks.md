---

description: "Task list for feature 008-i18n-currency"
---

# Tasks: Idiomas e moeda do usuário

**Input**: Design documents from `/specs/008-i18n-currency/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md,
contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II): teste unitário para cada comportamento
novo ou alterado, um teste unitário rastreável à spec (T064) e teste de integração para cada
action nova ou alterada (`updateCurrency` e as actions que passam a receber `locale`). Escrever
os testes antes e vê-los falhar. Os testes de integração só rodam com o Supabase local (Docker);
sem ele, registrar isso no corpo do commit e no relatório.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Include exact file paths in descriptions

## Convenções obrigatórias para todas as tarefas

- Antes de mexer em rotas, proxy ou `next/root-params`, ler
  `node_modules/next/dist/docs/01-app/02-guides/internationalization.md` e
  `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/next-root-params.md` (AGENTS.md).
- Identificadores e chaves de dicionário em inglês; comentários em português (Princípio I).
- Todo `"use client"` novo leva, na linha seguinte, um comentário em português justificando o uso
  (Princípio III).
- Nenhum texto visível ao usuário escrito direto em componente, label ou schema: tudo vem de
  `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, exceto `APP_NAME = "finances"` (FR-005). Os
  dois dicionários sempre ganham a mesma chave na mesma tarefa (se o texto em inglês ainda não
  existir, escrevê-lo já).
- Textos com valores variáveis usam placeholders `{nome}` + `interpolate` (research R3).
- Mensagens de validação/erro trafegam como chaves (`validation.*`, `errors.*`) e são traduzidas
  na UI (research R7).
- Valores monetários sempre por `formatMoney(cents, locale, currency)`; nunca `formatBrl` nem
  `"R$"` literal (research R5).
- Caminhos internos sempre por `localizePath`/`useLocalizedPath`; `revalidatePath` com a rota
  dinâmica `"/[lang]/..."` (research R11).
- Somente tokens do tema (Princípio VI). Commits por tarefa ou grupo coeso no padrão
  `tipo(escopo): descrição [T###]` (≤ 72 caracteres na primeira linha), com testes unitários,
  `npx tsc --noEmit` e lint passando.
- Componentes testados com `renderWithI18n` (T005), em `pt-BR` por padrão.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: banco, estrutura e utilitários de teste

- [X] T001 Em `prisma/schema.prisma`, criar `enum Currency { BRL USD CAD GBP EUR }` e o campo `currency Currency @default(BRL)` em `Profile` (coluna `currency`, `NOT NULL`, `DEFAULT 'BRL'`); gerar a migração `prisma/migrations/20261113000000_profile_currency/migration.sql` com `npx prisma migrate dev --name profile_currency --create-only`, renomear a pasta para o timestamp acima e conferir que contém apenas `CREATE TYPE "Currency" AS ENUM ('BRL','USD','CAD','GBP','EUR');` e `ALTER TABLE "profiles" ADD COLUMN "currency" "Currency" NOT NULL DEFAULT 'BRL';` (RLS existente cobre a coluna; data-model.md); aplicar com `npm run db:migrate` e `npm run db:deploy:test`
- [X] T002 [P] Criar `src/i18n/locales.ts` com `LOCALES = ["pt-BR", "en-US"] as const`, `type Locale`, `DEFAULT_LOCALE = "pt-BR"`, `LOCALE_COOKIE = "NEXT_LOCALE"`, `hasLocale(value): value is Locale` e `resolveLocale(value: unknown): Locale` (inválido/ausente → `"pt-BR"`), com testes em `tests/unit/i18n/locales.test.ts`
- [X] T003 [P] Criar `src/lib/currency.ts` com `CURRENCIES = ["BRL", "USD", "CAD", "GBP", "EUR"] as const` (ordem de exibição), `type Currency`, `DEFAULT_CURRENCY = "BRL"` e `currencySchema = z.enum(CURRENCIES, { error: "validation.currencyInvalid" })`, com testes em `tests/unit/lib/currency.test.ts` (aceita os cinco, rejeita `"JPY"`, `""`, `null` com a chave `validation.currencyInvalid`)
- [X] T004 [P] Criar `src/i18n/interpolate.ts` (`interpolate(template, values)` troca `{nome}` por `String(values[nome])`; placeholder sem valor fica intacto) com testes em `tests/unit/i18n/interpolate.test.ts`
- [X] T005 Criar `tests/setup/i18n.tsx` com `renderWithI18n(ui, { locale = "pt-BR", currency = "BRL" } = {})` que envolve o `ui` no `I18nProvider` (T012) com o dicionário do locale; exportar também `getTestDictionary(locale)` (depende de T010–T012; criar o arquivo junto com T012)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: rotas com idioma, proxy, dicionários, provider e formatação por idioma e moeda.
Ao final, o app funciona em `/pt-BR/...` exatamente como hoje (ainda só em português).

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Testes (escrever antes, ver falhar)

- [X] T006 [P] Testes de `tests/unit/i18n/locale-routing.test.ts` para `src/i18n/locale-routing.ts`: `splitLocale("/en-US/planning")` → `{ locale: "en-US", rest: "/planning" }`; `splitLocale("/planning")` → `{ locale: null, rest: "/planning" }`; `splitLocale("/fr-FR/control")` → `{ locale: null, rest: "/control" }`; `splitLocale("/pt-BR")` → `{ locale: "pt-BR", rest: "/" }`; `parseAcceptLanguage("en-GB,en;q=0.9,pt;q=0.8")` em ordem de `q`; `resolvePreferredLocale(cookie, acceptLanguage)`: cookie válido vence, `en*` → `en-US`, `pt*` → `pt-BR`, `fr-FR` → `pt-BR`, tudo ausente → `pt-BR`; `localizePath("en-US", "/planning")` → `"/en-US/planning"`; `switchLocalePath("/pt-BR/planning", "tab=present&part=education", "en-US")` → `"/en-US/planning?tab=present&part=education"`
- [X] T007 [P] Atualizar `tests/unit/lib/auth-redirect.test.ts`: `resolveAuthRedirect` recebe caminho **sem** prefixo e devolve destinos sem prefixo (`/planning` sem usuário → `/login`; `/login` e `/` com usuário → `/control`)
- [X] T008 [P] Atualizar `tests/unit/lib/money.test.ts`: `formatMoney(150000, locale, currency)` para as 10 combinações da tabela de research R5 (ex.: `("en-US","BRL")` → `"R$1,500.00"`, `("pt-BR","USD")` → `"US$ 1.500,00"`, `("en-US","CAD")` → `"CA$1,500.00"`, `("pt-BR","GBP")` → `"£ 1.500,00"`, `("en-US","EUR")` → `"€1,500.00"`); `currencySymbol("pt-BR","USD")` → `"US$"`, `currencySymbol("en-US","USD")` → `"$"`; `parseAmountToCents`: `pt-BR` aceita `"1.234,56"`, `"1234,56"`, `"1234.56"`, `"1.234"`, `"R$ 10"` e rejeita `"1,234"`; `en-US` aceita `"1,234.56"`, `"1234.56"`, `"1,234"`, `"$10"`, `"US$ 10"`, `"€10"` e rejeita `"1.234"` e `"1234,56"`; `centsToInputString(125050, "pt-BR")` → `"1250,50"` e `("en-US")` → `"1250.50"`
- [X] T009 [P] Atualizar `tests/unit/lib/calendar.test.ts`: `formatMonthLabel("2026-11-13", "pt-BR")` → `"Novembro de 2026"` (primeira maiúscula, como hoje) e `("en-US")` → `"November 2026"`; `formatDate("2026-11-13", "pt-BR")` → `"13/11/2026"` e `("en-US")` → `"11/13/2026"`

### Implementação

- [X] T010 Criar `src/i18n/dictionaries/pt-BR.ts` com o objeto `ptBR` organizado pelos domínios de data-model.md (`common`, `nav`, `header`, `languageSwitcher`, `auth`, `planning`, `incomes`, `allocation`, `expenses`, `goals`, `control`, `profile`, `currency`, `validation`, `errors`, `categories`, `parts`, `metadata`), inicialmente com as chaves usadas na Phase 2 (`metadata.description`, `nav.planning`, `nav.control`), e exportar `type Dictionary` (mesma forma, folhas `string`); criar `src/i18n/dictionaries/en-US.ts` com `export const enUS: Dictionary` e as mesmas chaves em inglês
- [X] T011 Criar `src/i18n/dictionaries.ts` (server): `getLocale()` lê `lang()` de `next/root-params` e chama `notFound()` se `!hasLocale`; `getDictionary()` importa dinamicamente `pt-BR.ts`/`en-US.ts`; `getI18n()` envolto em `cache()` devolve `{ locale, dict, currency, t, formatMoney, formatDate, formatMonth, formatPercent, localizePath }`, com `currency` de `getProfile(userId).currency` quando `getCurrentUserId()` existe e `"BRL"` caso contrário; `t(key, values?)` resolve chave pontilhada no dicionário e aplica `interpolate`
- [X] T012 Criar `src/i18n/i18n-provider.tsx` (`"use client"` com justificativa: Client Components não leem `next/root-params`) com `I18nProvider({ locale, dictionary, currency, children })` e hooks `useI18n()` (mesma interface de `getI18n`, sem `localizePath`) e `useLocalizedPath()`; criar junto `tests/setup/i18n.tsx` (T005) e `tests/unit/i18n/i18n-provider.test.tsx` (texto e `formatMoney` mudam com `locale`/`currency`)
- [X] T013 Implementar `src/i18n/locale-routing.ts` (`splitLocale`, `parseAcceptLanguage`, `resolvePreferredLocale`, `localizePath`, `switchLocalePath`) até T006 passar
- [X] T014 Implementar em `src/lib/money.ts` `formatMoney(cents, locale, currency)` (cache de `Intl.NumberFormat` por locale×moeda, espaço não separável → espaço comum), `currencySymbol(locale, currency)` (via `formatToParts`), `parseAmountToCents(input, locale)` (regras de research R6, removendo `R$`, `US$`, `CA$`, `$`, `£`, `€` e espaços do início) e `centsToInputString(cents, locale)`; manter `formatBrl` e `parseBrlToCents` como atalhos `pt-BR`/`BRL` só até T060 removê-los; até T008 passar
- [X] T015 Implementar em `src/lib/calendar.ts` `formatMonthLabel(date, locale)` e `formatDate(date, locale)` com `Intl.DateTimeFormat(locale, { timeZone: "UTC" })` (remover `MONTH_NAMES` e `formatDateBr`, ajustando quem os chama para passar `"pt-BR"` por enquanto) até T009 passar
- [X] T016 Em `src/features/profile/queries.ts`, incluir `currency: Currency` em `ProfileView` (`profile?.currency ?? "BRL"`), com caso novo em `tests/integration/profile.queries.test.ts` (sem linha → `"BRL"`; linha com `USD` → `"USD"`)
- [X] T017 Mover `src/app/layout.tsx`, `page.tsx`, `login/`, `planning/`, `control/` e `profile/` para `src/app/[lang]/` com `git mv` (o `globals.css` e o `favicon.ico` ficam em `src/app/`; ajustar o import do CSS); em `src/app/[lang]/layout.tsx`: `<html lang={await lang()}>`, `generateStaticParams` → `[{ lang: "pt-BR" }, { lang: "en-US" }]`, `generateMetadata` (`title: APP_NAME` provisório `"Finanças Pessoais"` até T068, `description: dict.metadata.description`) e `children` envolto em `<I18nProvider locale dictionary currency>` com dados de `getI18n()`
- [X] T018 Ajustar `src/lib/auth-redirect.ts` para operar sobre caminhos sem prefixo (até T007 passar) e estender `src/proxy.ts`: após renovar a sessão, `splitLocale`; sem locale suportado → 307 para `localizePath(resolvePreferredLocale(cookie, accept-language), rest) + search`; com locale → `resolveAuthRedirect(rest, hasUser)` e, se houver destino, 307 para `localizePath(locale, destino)`; toda resposta com locale grava `NEXT_LOCALE=<locale>` (`path=/`, `maxAge` 1 ano, `sameSite=lax`); cookies de sessão continuam copiados em todo redirect (contracts/server-actions.md, tabela do proxy)
- [X] T019 Localizar caminhos internos: `redirect()` em `src/app/[lang]/page.tsx`, `src/app/[lang]/login/page.tsx` e `src/lib/auth.ts` com `localizePath(await getLocale(), …)`; `href` de `src/features/planning/components/app-header.tsx`, `src/features/profile/components/account-menu.tsx` e demais links com `localizePath`/`useLocalizedPath`; `buildPlanningTabUrl` em `src/lib/planning-tab.ts` recebe o locale; Server Actions de auth continuam redirecionando sem prefixo (proxy completa); `revalidatePath` em `src/features/{incomes,expenses,goals,allocation,control}/actions.ts` vira `revalidatePath("/[lang]/planning", "page")` / `("/[lang]/control", "page")` e em `src/features/profile/actions.ts` `revalidatePath("/[lang]", "layout")`; atualizar os testes de componente/integração afetados
- [X] T020 Rodar `npm run test:unit`, `npm run test:integration`, `npx tsc --noEmit`, `npm run lint` e `npm run build`; conferir manualmente que `/planning` redireciona para `/pt-BR/planning` e que o app se comporta como antes

**Checkpoint**: app em `/pt-BR/...`, igual ao atual; infraestrutura de idioma e moeda pronta.

---

## Phase 3: User Story 1 - Trocar o idioma da plataforma (Priority: P1) 🎯 MVP

**Goal**: todo texto do sistema nos dois idiomas, seletor no cabeçalho, idioma lembrado, mesma
página/aba/parte após a troca, entrada de valores conforme o idioma.

**Independent Test**: quickstart passos 1–3 e 7 (parte de digitação); todos os textos do
Planejamento, Controle, Perfil e login em inglês após escolher "English (US)".

### Testes de base da história

- [X] T021 [P] [US1] Criar `tests/unit/i18n/dictionaries.test.ts`: as árvores de `ptBR` e `enUS` têm exatamente as mesmas chaves, nenhuma folha vazia, e cada par tem o mesmo conjunto de placeholders `{...}`
- [X] T022 [P] [US1] Criar `tests/unit/i18n/hardcoded-text.test.ts` (no estilo de `tests/unit/design/scan-hardcoded.ts`): percorre `src/**/*.tsx` (exceto `src/components/ui/`) e falha se encontrar texto JSX literal com letras ou `aria-label`/`placeholder`/`title`/`alt` literais com letras, exceto `APP_NAME` e uma lista explícita de exceções comentada; percorre também `src/**/schemas.ts`, `src/lib/validation.ts` e `src/lib/*-labels.ts` e falha em mensagens que não sejam chaves `validation.*`/`errors.*` (começa falhando; passa ao final da Phase 3)

### Mensagens de validação e erro como chaves (research R7)

- [X] T023 [P] [US1] Atualizar `tests/unit/schemas/validation.test.ts` e os testes de schema de `tests/unit/schemas/*.schemas.test.ts` para esperar chaves (`validation.nameRequired`, `validation.nameMaxLength`, `validation.amountRequired`, `validation.amountInvalid`, `validation.amountPositive`, `validation.amountMax`, `validation.categoryRequired`, `validation.partRequired`, `validation.idInvalid`, `validation.maxLength`, `validation.dateOutOfMonth`, `validation.emailInvalid`, `validation.passwordRequired` etc.) e `createAmountSchema("en-US")` aceitando `"1,234.56"` → 123456 e `createAmountSchema("pt-BR")` rejeitando-o com `validation.amountInvalid`
- [X] T024 [US1] Trocar textos por chaves e criar fábricas por locale em `src/lib/validation.ts` (`createAmountSchema(locale)` com `parseAmountToCents`), `src/features/{incomes,expenses,goals,control,allocation,auth,profile}/schemas.ts` (schemas com valor viram `createXSchema(locale)`), `src/lib/category.ts` (`validation.categoryMissing`) e `src/lib/control-labels.ts` (`DATE_OUT_OF_MONTH_MESSAGE` → `validation.dateOutOfMonth`); acrescentar todas as chaves `validation.*` aos dois dicionários; até T023 passar
- [X] T025 [P] [US1] Atualizar `tests/unit/lib/handle-action-result.test.ts`: `runAction` devolve `{ ok, messageKey }` com `errors.connection`, `errors.generic`, `errors.invalidCredentials`; `applyFieldErrors(fieldErrors, setError, t)` traduz a chave
- [X] T026 [US1] Implementar em `src/lib/handle-action-result.ts` (`messageKey`, `applyFieldErrors` com `t`) e em `src/components/form-field-error.tsx` (recebe chave e params opcionais e traduz com `useI18n().t`; `validation.amountMax` recebe `{ max: formatMoney(MAX_AMOUNT_CENTS, locale, currency) }`, `validation.maxLength`/`nameMaxLength` recebem `{ max }`); acrescentar `errors.*` aos dicionários; ajustar quem consome `message`; até T025 passar

### Integração das actions com `locale` (contracts/server-actions.md)

- [X] T027 [P] [US1] Acrescentar em `tests/integration/incomes.actions.test.ts`, `expenses.actions.test.ts`, `goals.actions.test.ts` e `control.actions.test.ts`: `locale: "en-US"` + `amount: "1,234.56"` grava 123456 centavos; `locale: "pt-BR"` + `"1,234.56"` → `VALIDATION` com `fieldErrors.amount = ["validation.amountInvalid"]`; sem `locale` → regras `pt-BR`; `locale: "xx"` → regras `pt-BR`; atualizar as asserções de mensagens existentes para chaves (incluindo `profile.actions.test.ts` e `auth.actions.test.ts`)
- [X] T028 [US1] Em `src/features/{incomes,expenses,goals,control}/actions.ts`, ler `resolveLocale(formData.get("locale"))` e validar com o schema daquele locale; até T027 passar
- [X] T029 [US1] Nos formulários `src/features/incomes/components/income-form.tsx`, `src/features/expenses/components/expense-form.tsx`, `src/features/goals/components/goal-form.tsx` e `src/features/control/components/actual-expense-form.tsx`: `zodResolver(createXSchema(locale))`, `formData.append("locale", locale)`, valores iniciais com `centsToInputString(cents, locale)`; atualizar os testes desses formulários em `tests/unit/components/` com um caso `en-US` (digitar `"1,234.56"` envia `locale=en-US`)

### Migração dos textos para os dicionários (pt-BR + en-US juntos)

Cada tarefa: mover os textos para o domínio indicado nos dois dicionários, trocar o uso por
`useI18n()` (cliente) ou `getI18n()` (servidor), trocar `formatBrl`/`formatDateBr`/meses por
`formatMoney`/`formatDate`/`formatMonth` do i18n e atualizar os testes listados para
`renderWithI18n`, com ao menos um caso em `en-US` conferindo um texto em inglês.

- [X] T030 [P] [US1] Domínio `auth` + login: `src/app/[lang]/login/page.tsx` e `src/features/auth/components/login-form.tsx`; testes `tests/unit/components/login-form.test.tsx`
- [X] T031 [P] [US1] Domínios `nav` e `header`: `src/features/planning/components/app-header.tsx` e `src/lib/control-labels.ts` (`SECTION_NAV_LABELS` → `nav.*`); testes `tests/unit/components/app-header.test.tsx`
- [X] T032 [P] [US1] Domínio `profile` (menu e perfil): `src/features/profile/labels.ts` (absorver no dicionário; manter só lógica), `src/features/profile/components/account-menu.tsx`, `profile-editor.tsx`, `user-avatar.tsx`, `src/app/[lang]/profile/page.tsx`, `src/features/profile/hooks/use-unsaved-changes-guard.ts`; testes `account-menu.test.tsx`, `profile-editor.test.tsx`, `user-avatar.test.tsx`, `tests/unit/lib/profile-labels.test.ts`, `tests/unit/hooks/use-unsaved-changes-guard.test.ts`
- [X] T033 [P] [US1] Domínios `parts` e `categories`: `src/lib/part-labels.ts` (funções recebem `dict`/formatters em vez de textos fixos), `src/features/planning/components/part-badge.tsx`, `part-picker.tsx`, `src/components/category-icon.tsx`, `src/features/planning/components/category-select.tsx`; tradução das categorias por `CategoryKey` de `src/lib/category-style.ts` (`dict.categories[key]`, categoria desconhecida → nome do banco) (research R9); testes `tests/unit/lib/part-labels.test.ts`, `category-style.test.ts`, `part-picker.test.tsx`, `category-icon.test.tsx`
- [X] T034 [P] [US1] Domínio `planning`: `src/lib/planning-labels.ts`, `src/app/[lang]/planning/page.tsx`, `src/features/planning/components/planning-tabs.tsx`, `summary-tab-card.tsx`, `section-total.tsx`, `over-budget-alert.tsx`, `delete-confirm-dialog.tsx`, `src/features/planning/hooks/use-over-budget.ts`; testes `planning-labels.test.ts`, `planning-tabs.test.tsx`, `summary-tab-card.test.tsx`, `over-budget-alert.test.tsx`, `delete-confirm-dialog.test.tsx`
- [X] T035 [P] [US1] Domínios `incomes` e `allocation`: `src/features/incomes/components/income-section.tsx`, `income-list.tsx`, `income-form.tsx`, `src/features/allocation/components/allocation-section.tsx`, `allocation-slider.tsx`, `planned-amount.tsx`, `present-split-slider.tsx`; testes `income-form.test.tsx`, `allocation-section.test.tsx`, `allocation-slider.test.tsx`, `present-split-slider.test.tsx`, `planning-lists.test.tsx`
- [X] T036 [P] [US1] Domínios `expenses` e `goals`: `src/features/expenses/components/expense-section.tsx`, `expense-list.tsx`, `expense-form.tsx`, `part-budget.tsx`, `present-part-panel.tsx`, `src/features/goals/components/goal-section.tsx`, `goal-list.tsx`, `goal-form.tsx`; testes `expense-form.test.tsx`, `goal-form.test.tsx`, `part-budget.test.tsx`, `present-part-panel.test.tsx`
- [X] T037 [P] [US1] Domínio `control`: `src/lib/control-labels.ts` (restante), `src/app/[lang]/control/page.tsx`, `src/features/control/components/control-dashboard.tsx`, `spending-summary.tsx`, `spending-chart.tsx` (eixos, legenda, tooltip e `aria-label` do gráfico), `actual-expense-list.tsx`, `actual-expense-sheet.tsx`, `actual-expense-form.tsx`, `part-usage-bar.tsx`, `src/components/usage-bar.tsx`; testes `tests/unit/lib/control-labels.test.ts`, `control-dashboard.test.tsx`, `spending-summary.test.tsx`, `spending-chart.test.tsx`, `actual-expense-list.test.tsx`, `actual-expense-sheet.test.tsx`, `actual-expense-form.test.tsx`, `part-usage-bar.test.tsx`, `usage-bar.test.tsx`
- [X] T038 [US1] Revisar os textos em inglês de todos os domínios em `src/i18n/dictionaries/en-US.ts` (tom consistente, termos fixos: Planning, Control, Income, Present Moment, Future Moment, Essentials, Education, Free, Goals) e rodar T021 e T022 até passarem

### Seletor de idioma e preservação de contexto

- [X] T039 [P] [US1] Criar `tests/unit/components/language-switcher.test.tsx` (com `next/navigation` mockado): gatilho com `aria-label` "Idioma: Português (Brasil)" em `pt-BR` e "Language: English (US)" em `en-US`; menu com "Português (Brasil)" (`lang="pt-BR"`) e "English (US)" (`lang="en-US"`), atual marcado; escolher o outro chama `router.push("/en-US/planning?tab=present&part=education")` a partir de `/pt-BR/planning?tab=present&part=education`; escolher o atual não navega; operável por teclado (Enter abre, setas, Esc fecha e devolve o foco)
- [X] T040 [US1] Criar `src/i18n/components/language-switcher.tsx` (`"use client"` com justificativa) conforme contracts/ui.md (DropdownMenu + RadioGroup, ícone `Languages`, código `PT`/`EN`, alvo ≥ 44 × 44 px) até T039 passar; chaves `languageSwitcher.label` nos dois dicionários (os nomes dos idiomas são sempre no próprio idioma e ficam em `languageSwitcher.options` com o mesmo valor nos dois arquivos)
- [X] T041 [US1] Inserir o `LanguageSwitcher` em `src/features/planning/components/app-header.tsx` entre a navegação e o avatar, sem rolagem horizontal em 360 px; atualizar `tests/unit/components/app-header.test.tsx`
- [X] T042 [P] [US1] Criar `parsePresentPart(value)` em `src/lib/present-parts.ts` (inválido → `null`) com testes em `tests/unit/lib/present-parts.test.ts`
- [X] T043 [US1] Preservar a parte na troca de idioma sem colocá-la no endereço (research R10, revisado: as features 006 FR-031 e 007 proíbem a parte na URL): `src/i18n/locale-switch-carry.ts` (`useLocaleSwitchCarry`, `saveCarryForLocaleSwitch`, sessionStorage de uso único) usado por `src/features/expenses/components/present-part-panel.tsx`, `src/features/control/components/control-dashboard.tsx` e `src/i18n/components/language-switcher.tsx`; testes em `tests/unit/i18n/locale-switch-carry.test.tsx`, `present-part-panel.test.tsx` e `control-dashboard.test.tsx`

**Checkpoint**: US1 completa — quickstart passos 1–3 e a parte de digitação do passo 7.

---

## Phase 4: User Story 2 - Escolher a moeda no perfil (Priority: P1)

**Goal**: seletor de moeda sempre editável na página de perfil, aviso imediato de não conversão,
salvamento automático ao confirmar.

**Independent Test**: quickstart passos 4, 5, 6 (até "Recarregue: Euro") e 8.

- [ ] T044 [P] [US2] Acrescentar em `tests/integration/profile.actions.test.ts` os casos de `updateCurrency`: sem sessão → `UNAUTHENTICATED` e nada gravado; `"USD"` para usuário **sem** linha em `profiles` cria a linha com `currency = USD` e nomes nulos; `"EUR"` para usuário com linha mantém `first_name`, `last_name`, `avatar_path`; `"JPY"`, `""` e `null` → `VALIDATION` com `fieldErrors.currency = ["validation.currencyInvalid"]` e moeda inalterada; receitas, gastos, metas e gastos realizados do usuário têm os mesmos valores antes e depois (FR-018); `updateProfile` com `currency` no `FormData` não altera a moeda (FR-015)
- [ ] T045 [US2] Implementar `updateCurrency(currency: unknown)` em `src/features/profile/actions.ts` (contracts/server-actions.md: `authenticatedAction`, `currencySchema`, `prisma.profile.upsert({ where: { userId }, create: { userId, currency }, update: { currency } })`, `revalidatePath("/[lang]", "layout")`, retorna `ok({ currency })`) até T044 passar
- [ ] T046 [P] [US2] Criar `tests/unit/components/currency-select.test.tsx` (action mockada): mostra a moeda atual (`"Real brasileiro (R$)"` em `pt-BR`; `"Brazilian real (R$)"` em `en-US`) sem modo de edição; lista as cinco opções na ordem de `CURRENCIES` com nome e símbolo; escolher a mesma moeda não abre aviso nem chama a action; escolher `USD` abre o aviso com título e descrição de contracts/ui.md citando "Dólar americano"; cancelar pelo botão, por Esc e por clique fora volta para `BRL` sem chamar a action; confirmar chama `updateCurrency("USD")` uma vez, desabilita o seletor durante o envio e mostra `profile.currency.saved` em `role="status"`; falha (`UNKNOWN` e exceção) volta para `BRL` e mostra a mensagem `errors.*` traduzida
- [ ] T047 [US2] Criar `src/features/profile/components/currency-select.tsx` (`"use client"` com justificativa: seletor + diálogo + action) com `Select` e `AlertDialog` do shadcn e `runAction`, conforme contracts/ui.md e as transições de data-model.md; acrescentar `currency.names.{BRL,USD,CAD,GBP,EUR}` (nomes de data-model.md) e `profile.currency.{title,help,confirmTitle,confirmDescription,confirm,saved}` aos dois dicionários; até T046 passar
- [ ] T048 [US2] Exibir o `CurrencySelect` em bloco próprio "Moeda"/"Currency" na página de perfil (`src/app/[lang]/profile/page.tsx` / `src/features/profile/components/profile-editor.tsx`), **fora** do `<form>` de nome/sobrenome e visível nos modos de leitura e edição, com a moeda de `getProfile`; acrescentar em `tests/unit/components/profile-editor.test.tsx`: com o formulário em edição e nome alterado, trocar e confirmar a moeda não sai do modo de edição nem perde o nome digitado
- [ ] T049 [US2] Conferir o layout do bloco de moeda em 360 px e no tema escuro, nos dois idiomas (quickstart passo 10)

**Checkpoint**: US2 completa — moeda salva e lembrada no perfil.

---

## Phase 5: User Story 3 - Ver valores na moeda configurada (Priority: P2)

**Goal**: todo valor em todas as telas com o símbolo da moeda do perfil, separadores pelo idioma.

**Independent Test**: quickstart passos 6 (parte de Planejamento/Controle) e 7.

- [ ] T050 [P] [US3] Acrescentar casos com `currency: "USD"` (`pt-BR`) e `currency: "BRL"` (`en-US`) em `tests/unit/components/spending-summary.test.tsx`, `spending-chart.test.tsx`, `actual-expense-list.test.tsx`, `summary-tab-card.test.tsx`, `planning-lists.test.tsx`, `allocation-slider.test.tsx`, `present-split-slider.test.tsx`, `part-budget.test.tsx` e `over-budget-alert.test.tsx`: os valores aparecem como `"US$ 1.500,00"` / `"R$1,500.00"` e nenhum `"R$ "` sobra com USD
- [ ] T051 [P] [US3] Acrescentar casos em `tests/unit/components/income-form.test.tsx`, `expense-form.test.tsx`, `goal-form.test.tsx` e `actual-expense-form.test.tsx`: rótulo `"Valor (US$)"` em `pt-BR`+USD e `"Amount (R$)"` em `en-US`+BRL; placeholder de exemplo `"1.234,56"`/`"1,234.56"` conforme o idioma; erro de valor máximo mostra `"O valor máximo é US$ 999.999.999,99."` em `pt-BR`+USD
- [ ] T052 [US3] Implementar `common.amountLabel` (`"Valor ({symbol})"` / `"Amount ({symbol})"`) com `currencySymbol(locale, currency)` e `common.amountPlaceholder` nos quatro formulários e corrigir qualquer valor ainda formatado sem a moeda do i18n (gráfico: eixo e tooltip de `src/features/control/components/spending-chart.tsx`; `aria-valuetext` dos sliders em `src/features/allocation/components/`) até T050 e T051 passarem
- [ ] T053 [US3] Conferir que `updateCurrency` (T045) faz o layout raiz renderizar de novo com a moeda nova: após confirmar no perfil, navegar para Planejamento e Controle mostra a nova moeda sem recarregar (quickstart passo 6)

**Checkpoint**: US3 completa — 10 combinações idioma × moeda corretas.

---

## Phase 6: User Story 4 - Nova identidade do título e cursor nos itens clicáveis (Priority: P3)

**Goal**: "finances" com ícone Wallet rosa; cursor de mão em tudo que é clicável.

**Independent Test**: quickstart passo 2 (título/ícone) e 9 (cursor).

- [X] T054 [P] [US4] Atualizar `tests/unit/components/app-header.test.tsx` e `login-form`/página de login (novo `tests/unit/components/login-page.test.tsx` se necessário): título `"finances"` idêntico em `pt-BR` e `en-US`, ícone `Wallet` (checar o `data-lucide`/classe `lucide-wallet`) no quadrado `bg-primary`, sem `PieChart`
- [X] T055 [US4] Criar `src/lib/app-name.ts` (`export const APP_NAME = "finances";` com comentário: único texto sem tradução, FR-005) e usar em `src/features/planning/components/app-header.tsx`, `src/app/[lang]/login/page.tsx` (trocando `PieChart` por `Wallet`, mantendo `bg-primary text-primary-foreground`) e em `generateMetadata` de `src/app/[lang]/layout.tsx` (`title: APP_NAME`); até T054 passar
- [ ] T056 [P] [US4] Criar `tests/unit/design/cursor.test.ts` que lê `src/app/globals.css` e confere, dentro de `@layer base`, a regra `cursor: pointer` cobrindo `button:not(:disabled)`, `[role="button"]`, `[role="menuitem"]`, `[role="menuitemradio"]`, `[role="option"]`, `[role="tab"]`, `[role="slider"]`, `a[href]`, `summary`, `label[for]` e `select:not(:disabled)`, e a regra `cursor: not-allowed` para `:disabled`, `[aria-disabled="true"]` e `[data-disabled]`
- [ ] T057 [US4] Acrescentar as regras de research R12 em `src/app/globals.css` (`@layer base`) até T056 passar; remover `cursor-*` avulsos redundantes em `src/components/ui/*.tsx` se houver conflito
- [ ] T058 [US4] Conferir manualmente o cursor em botões, avatar, abas, itens de menu, seletor de idioma, opções de moeda, links e slider, e o cursor não-mão em botões desabilitados (quickstart passo 9)

**Checkpoint**: US4 completa.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T059 [P] Garantir `T022` (varredura de literais) e `T021` (paridade) verdes; mover para os dicionários qualquer texto restante encontrado (incluindo `title`/`aria-label` de ícones e mensagens de `console` visíveis ao usuário — `console.error` do servidor não é texto de UI)
- [ ] T060 Remover `formatBrl`, `parseBrlToCents` e `formatDateBr` de `src/lib/money.ts`/`src/lib/calendar.ts` e qualquer `"R$"` literal restante em `src/` (o comentário de `MAX_AMOUNT_CENTS` pode citar o número sem moeda); `grep -rn "formatBrl\|parseBrlToCents\|R\\$" src` só retorna o dicionário/comentários
- [ ] T061 [P] Atualizar `prisma/seed.ts` só se necessário (nomes de categorias continuam em português; conferir que todos têm `CategoryKey` e tradução em `dict.categories`)
- [ ] T062 [P] Revisar acessibilidade: `<html lang>` correto em `/pt-BR` e `/en-US`; itens do seletor com `lang`; `AlertDialog` da moeda com foco inicial no botão de cancelar e foco devolvido ao seletor; contraste dos novos elementos nos dois temas (testes de `tests/unit/design/` verdes)
- [ ] T063 [P] Atualizar o README (seção de funcionalidades/rotas) com os idiomas, o prefixo `/pt-BR` `/en-US`, o cookie `NEXT_LOCALE` e a moeda do perfil
- [ ] T064 Criar `tests/unit/specs/008-i18n-currency.spec.test.ts` (rastreável à spec): FR-001/009 (`LOCALES`, `switchLocalePath`), FR-005/023 (`APP_NAME === "finances"`), FR-008 (`resolvePreferredLocale` com `fr-FR` → `pt-BR`), FR-004 (paridade de chaves), FR-013/014 (`CURRENCIES` e `DEFAULT_CURRENCY`), FR-020/021 (as 4 amostras de formatação do FR-021), FR-022 (`currencySchema` rejeita `"JPY"`), FR-025 (regra de cursor no CSS)
- [ ] T065 Rodar `npm run test:unit`, `npm run test:integration`, `npx tsc --noEmit`, `npm run lint` e `npm run build`; executar o quickstart completo (passos 1–10) e registrar o resultado no relatório final

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001–T004 independentes; T005 é criado junto com T012.
- **Foundational (Phase 2)**: depende de T001–T004. Bloqueia todas as histórias.
- **US1 (Phase 3)**: depende da Phase 2.
- **US2 (Phase 4)**: depende da Phase 2 (T001, T003, T016). Pode andar em paralelo com a US1,
  mas T047/T048 tocam `profile-editor.tsx`, também tocado por T032 — fazer T032 antes de T048.
- **US3 (Phase 5)**: depende da migração de textos da US1 (T030–T037), que já troca `formatBrl`
  por `formatMoney` do i18n, e da US2 para validar a troca real de moeda (T053).
- **US4 (Phase 6)**: depende só da Phase 2; T055 toca `app-header.tsx` e a página de login,
  também tocados por T030/T031/T041 — fazer depois deles para evitar conflitos.
- **Polish (Phase 7)**: depende de todas as histórias.

### Within Each User Story

- Testes escritos e falhando antes da implementação.
- Phase 2: T010 → T011 → T012 (e T005); T013 depois de T006; T014 depois de T008; T015 depois de
  T009; T017 depois de T011/T012; T018 depois de T007/T013; T019 depois de T017/T018; T020 por último.
- US1: T023 → T024; T025 → T026; T027 → T028 → T029; T030–T037 depois de T024/T026; T038 depois
  de T030–T037; T039 → T040 → T041; T042 → T043 (T043 depois de T036/T037).
- US2: T044 → T045; T046 → T047 → T048 → T049.
- US3: T050/T051 → T052 → T053.
- US4: T054 → T055; T056 → T057 → T058.

### Parallel Opportunities

- Setup: T002, T003 e T004.
- Phase 2: testes T006–T009 em paralelo; T013, T014 e T015 em paralelo entre si.
- US1: T021, T022, T023, T025 e T027 em paralelo; migração por domínio T030–T037 em paralelo
  (arquivos diferentes; os dicionários são tocados por todas — combinar por blocos de domínio
  separados no objeto para minimizar conflitos); T039 e T042 em paralelo.
- US2: T044 e T046 em paralelo.
- US3: T050 e T051 em paralelo.
- US4: T054 e T056 em paralelo.
- Polish: T059, T061, T062 e T063 em paralelo.

---

## Parallel Example: User Story 1 (migração de textos)

```bash
Task: "Domínio auth + login (T030)"
Task: "Domínios nav e header (T031)"
Task: "Domínio profile (T032)"
Task: "Domínios parts e categories (T033)"
Task: "Domínio planning (T034)"
Task: "Domínios incomes e allocation (T035)"
Task: "Domínios expenses e goals (T036)"
Task: "Domínio control (T037)"
```

---

## Implementation Strategy

### MVP First

1. Setup + Foundational (app em `/pt-BR/...` sem regressões)
2. US1 (idioma) → **PARAR e VALIDAR**: quickstart passos 1–3
3. US2 (moeda no perfil)

### Incremental Delivery

1. Phase 2 → rotas com idioma, sem mudança visível
2. US1 → app bilíngue com seletor
3. US2 → moeda no perfil
4. US3 → valores na moeda em todas as telas
5. US4 → `finances`, Wallet e cursor
6. Polish → varreduras, teste da spec, README, quickstart completo e build

---

## Notes

- [P] tasks = arquivos diferentes, sem dependências pendentes.
- Migração nova (T001): aplicar no banco local e no de teste; no remoto, só quando o usuário
  pedir (`npm run db:deploy`).
- O cookie `NEXT_LOCALE` não é segredo nem dado de usuário; não exige RLS.
- Commits de exemplo: `feat(i18n): adiciona rotas por idioma e proxy [T010-T020]`,
  `feat(profile): adiciona seletor de moeda com aviso [T046-T048]`,
  `feat(db): adiciona moeda ao perfil [T001]`.
