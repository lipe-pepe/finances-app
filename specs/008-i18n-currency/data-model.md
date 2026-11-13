# Data Model: Idiomas e moeda do usuário

**Feature**: `008-i18n-currency` | **Date**: 2026-11-13

## Currency (novo enum Prisma `Currency`)

| Valor | Moeda | Nome pt-BR | Nome en-US |
|---|---|---|---|
| `BRL` | Real brasileiro | Real brasileiro | Brazilian real |
| `USD` | Dólar americano | Dólar americano | US dollar |
| `CAD` | Dólar canadense | Dólar canadense | Canadian dollar |
| `GBP` | Libra esterlina | Libra esterlina | British pound |
| `EUR` | Euro | Euro | Euro |

Os nomes ficam no dicionário (`currency.names.<código>`); o símbolo vem de `Intl` (research R5).
A lista também existe em código como `CURRENCIES` (`src/lib/currency.ts`), na mesma ordem
acima, que é a ordem de exibição no seletor. `DEFAULT_CURRENCY = "BRL"`.

## Profile (tabela `profiles`, alterada)

| Campo (Prisma) | Coluna | Tipo | Regras |
|---|---|---|---|
| `currency` *(novo)* | `currency` | enum `"Currency"`, `NOT NULL`, `DEFAULT 'BRL'` | Uma das cinco moedas (FR-013/022). Linhas existentes recebem `BRL` pelo default (FR-014) |

Demais campos inalterados (ver `specs/005-user-profile/data-model.md`). As constraints, a FK e as
políticas RLS existentes (`profiles_*_own`) já cobrem a nova coluna; nenhuma política nova.

**Migração** `prisma/migrations/20261113000000_profile_currency/migration.sql` (Prisma Migrate):
`CREATE TYPE "currency" AS ENUM ('BRL','USD','CAD','GBP','EUR');` (enum Prisma `Currency` com `@@map("currency")`, como `present_part`) +
`ALTER TABLE "profiles" ADD COLUMN "currency" "currency" NOT NULL DEFAULT 'BRL';`.

**Acesso via Prisma**: `updateCurrency` grava com
`upsert({ where: { userId }, create: { userId, currency }, update: { currency } })` — a linha pode
ainda não existir para quem nunca salvou o perfil; `first_name` nulo continua válido pela CHECK
existente. Nenhum valor monetário de outras tabelas é lido ou alterado (FR-018).

## ProfileView (tipo de leitura, alterado)

`getProfile(userId)` passa a devolver também `currency: Currency` (`profile?.currency ?? "BRL"`).

## Locale (não persistido no banco)

| Valor | Idioma | Rótulo no seletor (sempre no próprio idioma) |
|---|---|---|
| `pt-BR` | Português (Brasil) — **padrão** | Português (Brasil) |
| `en-US` | Inglês (Estados Unidos) | English (US) |

- `LOCALES = ["pt-BR", "en-US"] as const`, `DEFAULT_LOCALE = "pt-BR"` em `src/i18n/locales.ts`.
- Fonte do idioma da requisição: o primeiro segmento do endereço (`/[lang]/...`).
- Memória do idioma: cookie `NEXT_LOCALE` (`path=/`, `max-age` 1 ano, `sameSite=lax`), gravado
  pelo proxy sempre que um endereço com locale suportado é acessado (FR-007).
- Ordem de resolução quando o endereço não tem locale: cookie válido → `Accept-Language` (`pt*` →
  `pt-BR`, `en*` → `en-US`, pela ordem de `q`) → `pt-BR` (FR-008).

## Dictionary (catálogo de textos, código)

- `src/i18n/dictionaries/pt-BR.ts`: objeto aninhado por domínio; folhas são `string`.
- `src/i18n/dictionaries/en-US.ts`: mesmo formato, tipado como `Dictionary`.
- Placeholders `{nome}`; os dois idiomas de uma mesma chave têm o mesmo conjunto de placeholders.
- Domínios: `common`, `nav`, `header`, `languageSwitcher`, `auth`, `planning`, `incomes`,
  `allocation`, `expenses`, `goals`, `control`, `profile`, `currency`, `validation`, `errors`,
  `categories`, `parts`, `metadata`.
- Chaves de mensagens de validação/erro (`validation.*`, `errors.*`) são os valores que trafegam
  em `fieldErrors` das Server Actions (research R7).

## Transições — troca de moeda (UI)

```text
[Exibindo moeda M] --escolhe M--> [Exibindo M] (nada acontece)
[Exibindo moeda M] --escolhe N≠M--> [Aviso aberto, seletor mostra N]
[Aviso aberto] --cancelar / Esc / fora--> [Exibindo M]
[Aviso aberto] --confirmar--> [Salvando N] --ok--> [Exibindo N] + mensagem de sucesso
                                         --erro--> [Exibindo M] + mensagem de erro
```
