# Implementation Plan: Idiomas e moeda do usuário

**Branch**: `008-i18n-currency` | **Date**: 2026-11-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-i18n-currency/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Internacionalizar toda a plataforma em **Português (Brasil)** e **English (US)** com o recurso
nativo do Next.js: todas as rotas passam para `src/app/[lang]/` (`/pt-BR/...`, `/en-US/...`), o
proxy detecta/lembra o idioma (cookie `NEXT_LOCALE`, sem banco) e redireciona endereços sem
prefixo, e um **seletor de idioma** no cabeçalho troca o prefixo mantendo caminho e query (aba e
parte). Os textos saem dos arquivos `*-labels.ts` e componentes para dois dicionários TypeScript
com paridade de chaves verificada pelo `tsc`; Server Components leem o dicionário via
`next/root-params`, Client Components via um provider único.

O perfil ganha a **moeda** (enum `BRL | USD | CAD | GBP | EUR`, padrão `BRL`) num seletor sempre
editável, fora do formulário de nome; escolher outra moeda abre na hora um aviso de não
conversão e, se confirmado, a nova Server Action `updateCurrency` salva sozinha. Todo valor é
formatado com `Intl.NumberFormat(locale, { currency })` — separadores pelo idioma, símbolo pela
moeda — e a entrada de valores passa a ser interpretada conforme o idioma. Ajustes visuais:
título `finances` com ícone `Wallet` rosa e `cursor: pointer` global para itens clicáveis.
Detalhes em [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.x (strict), Node.js 24 (inalterado)

**Primary Dependencies**: Next.js 16.4.5 (App Router, `next/root-params`, proxy), React 19.3,
Prisma 7, `@supabase/ssr`, React Hook Form 7 + Zod 4, shadcn/ui (`dropdown-menu`, `select`,
`alert-dialog` já instalados), `lucide-react` (`Wallet`, `Languages`). **Nenhuma dependência
nova** (sem `next-intl`, `negotiator` ou `@formatjs/*`; research R1/R2).

**Storage**: Supabase PostgreSQL via Prisma — 1 migração: enum `Currency` + coluna
`profiles.currency` (default `BRL`). Idioma não é persistido no banco (cookie).

**Testing**: Vitest + Testing Library (unitários, com helper `renderWithI18n`) e integração das
Server Actions contra o banco de teste.

**Target Platform**: navegadores modernos, desktop e celular, temas claro e escuro

**Project Type**: aplicação web Next.js (mesmo projeto)

**Performance Goals**: troca de idioma = navegação client-side com página traduzida em < 1 s
(SC-003); dicionário do idioma atual < 15 KB no payload RSC

**Constraints**: SSR por padrão; `next/root-params` não funciona em Client Components nem em
Server Actions (research R4/R6/R7); nenhum valor monetário é convertido (FR-018); só `finances`
fica fora dos dicionários (FR-005); 360 px sem rolagem horizontal nos dois idiomas (SC-007)

**Scale/Scope**: 5 rotas movidas para `[lang]`; ~35 componentes e ~6 arquivos de textos
migrados para dicionários (estimativa: 250–350 chaves); 1 migração; 1 Server Action nova; 8
actions existentes recebem `locale`; ~30 testes de componente adaptados

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|---|---|---|
| I. Idioma no código | Identificadores em inglês: `[lang]`, `Locale`, `Currency`, `currency`, `LanguageSwitcher`, `CurrencySelect`, `updateCurrency`, `getDictionary`, `src/i18n/`; chaves dos dicionários em inglês; comentários em português. Textos de UI agora nos dois idiomas, fora da regra | ✅ Pass |
| II. Testes (não negociável) | Unitários: `locale-routing` (split, preferência, Accept-Language, switch de caminho), paridade de dicionários + placeholders, varredura de texto literal em TSX, `interpolate`, `money` (`formatMoney` 10 combinações, `parseAmountToCents` por locale, `currencySymbol`), `calendar` por locale, `currencySchema`, `auth-redirect` sem prefixo, `LanguageSwitcher`, `CurrencySelect` (aviso, cancelar, confirmar, falha, mesma moeda), `AppHeader` (Wallet, `finances`), CSS do cursor, componentes existentes em `en-US`; teste da spec `tests/unit/specs/008-i18n-currency.spec.test.ts`. Integração: `updateCurrency` (sucesso, inválida, sem sessão, upsert sem linha, não toca valores), actions com `locale` (`en-US` aceita `1,234.56`; `pt-BR` rejeita), chaves em `fieldErrors`, `getProfile.currency` | ✅ Pass |
| III. SSR primeiro | Páginas, layout, cabeçalho, consultas e dicionários no servidor (`getI18n`). Client Components novos e justificados: `I18nProvider` (Client Components não leem `next/root-params`; contexto evita fiar textos por props), `LanguageSwitcher` (menu interativo + `usePathname`/`useSearchParams`), `CurrencySelect` (seletor + diálogo + chamada da action). O provider só envolve `children`, que seguem Server Components | ✅ Pass |
| IV. React Hook Form | Formulários existentes continuam com RHF; schemas de valor viram fábricas por locale usadas no cliente (`zodResolver`) e repetidas no servidor com o `locale` do FormData. `CurrencySelect` não é formulário (um único controle com salvamento imediato, como o slider da feature 001) — sem `useState` por campo | ✅ Pass |
| V. Supabase, Prisma e Auth | Migração via Prisma Migrate (`20261113000000_profile_currency`); tabela `profiles` já tem RLS e as políticas cobrem a nova coluna; `updateCurrency` filtra por `userId` do Supabase Auth e usa `upsert`; nenhuma chave privilegiada no cliente; cookie de idioma não é dado sensível | ✅ Pass |
| VI. Design system e acessibilidade | Seletor de idioma, seletor de moeda e diálogo usam componentes shadcn e tokens; ícone `Wallet` em `bg-primary` (rosa da marca, cor fixa do logo); `<html lang>` correto por rota (FR-012); itens do seletor com `lang` próprio; teclado; 360 px e temas claro/escuro nos dois idiomas; `cursor` em CSS base (não é cor/espaçamento, não precisa de token) | ✅ Pass |
| Commits | `tipo(escopo): descrição [T###]`; escopos previstos: `i18n` (novo, área transversal), `profile`, `db`, `ui`, `tests`, `specs` | ✅ Pass |

**Re-check pós-design (Phase 1)**: ✅ Pass. Decisões registradas sem violar a constituição:
mensagens de validação como chaves traduzidas na UI (R7) e campo `locale` explícito nas actions
com valores (R6). O escopo de commit `i18n` é uma área transversal nova — a lista da
constituição é "preferencialmente", não exaustiva.

## Project Structure

### Documentation (this feature)

```text
specs/008-i18n-currency/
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
├── schema.prisma                         # + enum Currency, Profile.currency
└── migrations/20261113000000_profile_currency/migration.sql   # novo

src/
├── proxy.ts                              # + etapa de idioma (redirect + cookie NEXT_LOCALE)
├── i18n/                                 # novo
│   ├── locales.ts                        # LOCALES, DEFAULT_LOCALE, Locale, hasLocale, resolveLocale
│   ├── locale-routing.ts                 # splitLocale, resolvePreferredLocale, parseAcceptLanguage,
│   │                                     #   localizePath, switchLocalePath (puras)
│   ├── interpolate.ts                    # "{name}" → valor
│   ├── dictionaries.ts                   # getLocale, getDictionary, getI18n (server, root-params)
│   ├── i18n-provider.tsx                 # "use client": contexto + useI18n, useLocalizedPath
│   ├── components/language-switcher.tsx  # "use client"
│   └── dictionaries/
│       ├── pt-BR.ts                      # fonte da verdade (type Dictionary)
│       └── en-US.ts
├── app/
│   ├── globals.css                       # + regra de cursor (R12)
│   └── [lang]/                           # movido de src/app/*
│       ├── layout.tsx                    # <html lang>, generateMetadata, generateStaticParams, I18nProvider
│       ├── page.tsx
│       ├── login/page.tsx
│       ├── planning/page.tsx             # + lê ?part=
│       ├── control/page.tsx              # + lê ?part=
│       └── profile/page.tsx
├── lib/
│   ├── app-name.ts                       # novo: APP_NAME = "finances"
│   ├── currency.ts                       # novo: CURRENCIES, DEFAULT_CURRENCY, currencySchema
│   ├── money.ts                          # formatMoney, currencySymbol, parseAmountToCents, centsToInputString(locale)
│   ├── calendar.ts                       # formatMonthLabel/formatDate por locale
│   ├── validation.ts                     # chaves de mensagem; createAmountSchema(locale)
│   ├── handle-action-result.ts           # messageKey em vez de texto
│   ├── auth-redirect.ts                  # opera sobre caminho sem prefixo
│   └── *-labels.ts                       # textos → dicionário; funções recebem dict/formatters
├── components/form-field-error.tsx       # traduz chave
└── features/
    ├── planning/components/app-header.tsx          # Wallet + finances + LanguageSwitcher + hrefs localizados
    ├── profile/
    │   ├── actions.ts                    # + updateCurrency
    │   ├── queries.ts                    # + currency
    │   └── components/currency-select.tsx  # novo
    ├── {incomes,expenses,goals,control}/  # schemas por locale, actions leem locale, revalidatePath("/[lang]/...")
    └── */components/*.tsx                # textos via useI18n()/getI18n()

tests/
├── setup/i18n.tsx                        # novo: renderWithI18n
├── unit/
│   ├── i18n/                             # locale-routing, dictionaries (paridade), interpolate, scan de literais
│   ├── lib/                              # money, calendar, auth-redirect, currency (atualizados/novos)
│   ├── components/                       # language-switcher, currency-select + existentes em en-US
│   ├── design/cursor.test.ts             # novo
│   └── specs/008-i18n-currency.spec.test.ts
└── integration/
    ├── profile.actions.test.ts           # + updateCurrency
    ├── profile.queries.test.ts           # + currency
    └── {incomes,expenses,goals,control}.actions.test.ts   # + locale, chaves
```

**Structure Decision**: mesmo projeto Next.js. Novo diretório transversal `src/i18n/` para tudo
que é idioma (roteamento, dicionários, provider, seletor); moeda fica em `src/lib/currency.ts` +
`src/lib/money.ts` e no domínio `profile`. Rotas movidas para `src/app/[lang]/` sem mudar a
organização interna de cada página.

## Ordem sugerida de implementação

1. Base i18n: `locales`, `locale-routing`, `interpolate`, dicionário pt-BR vazio/esqueleto, rota
   `[lang]` + layout + proxy (app continua só em português, agora com prefixo).
2. Moeda: migração, `currency.ts`, `money.ts` por locale/moeda, `getProfile.currency`, provider
   com moeda.
3. Migração dos textos para o dicionário, domínio a domínio (cabeçalho/login → planejamento →
   controle → perfil → validação/erros), com testes em pt-BR verdes a cada passo.
4. Dicionário en-US + seletor de idioma + `?part=` no endereço.
5. `CurrencySelect` + `updateCurrency`; entrada de valores por locale.
6. `finances`/Wallet, cursor, varredura de literais, teste da spec, quickstart.

## Complexity Tracking

Nenhuma violação da constituição a justificar.
