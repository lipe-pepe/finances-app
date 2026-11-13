# Contract: Server Actions, consultas e proxy

**Feature**: `008-i18n-currency`

Tipos comuns (`ActionResult`, `ActionError`) e regras gerais: os de
`specs/001-financial-planning/contracts/server-actions.md`. Cada action é um endpoint para o
Princípio II e MUST ter ao menos um teste de integração, incluindo o caso sem sessão.

## Mudança transversal — mensagens viram chaves

Em **todas** as actions existentes, `fieldErrors` passa a conter **chaves do dicionário** em vez
de textos (research R7). Exemplos:

| Antes | Depois |
|---|---|
| `"Informe o nome."` | `"validation.nameRequired"` |
| `"O valor máximo é R$ 999.999.999,99."` | `"validation.amountMax"` |
| `"Categoria inexistente."` | `"validation.categoryMissing"` |
| `"Use no máximo 50 caracteres."` | `"validation.maxLength"` |

Os testes de integração existentes passam a comparar chaves. No cliente, `runAction` devolve
`messageKey` (`errors.*`) em vez de texto, e o `FormFieldError` traduz as chaves de
`fieldErrors`.

## Mudança transversal — campo `locale` nas actions com valores

Actions que recebem valores monetários digitados (`createIncome`, `updateIncome`,
`createExpense`, `updateExpense`, `createGoal`, `updateGoal`, `createActualExpense`,
`updateActualExpense`) aceitam o campo `locale` no objeto de entrada (tipo `WithLocale<T>`; essas
actions recebem objetos, não `FormData`):

1. `inputLocale(input)` → `resolveLocale(input.locale)`: `"pt-BR"` ou `"en-US"`; qualquer outro
   valor ou ausência → `"pt-BR"` (compatível com chamadas antigas).
2. O valor é validado com `createAmountSchema(locale)` (research R6). Ex.: `"1,234.56"` com
   `en-US` → 123456 centavos; o mesmo texto com `pt-BR` → `VALIDATION` / `validation.amountInvalid`.
3. Nenhuma outra regra muda.

`revalidatePath` dessas actions passa a usar a rota dinâmica: `"/[lang]/planning"` ou
`"/[lang]/control"`, tipo `"page"`.

## Profile — `src/features/profile/actions.ts`

| Action | Entrada | Sucesso (`data`) | Erros |
|---|---|---|---|
| `updateCurrency(currency)` *(nova)* | `currency: unknown` (string do seletor) | `{ currency: Currency }` | `UNAUTHENTICATED`, `VALIDATION`, `UNKNOWN` |
| `updateProfile(formData)` *(inalterada)* | ver feature 005 | `void` | idem |

Regras de `updateCurrency`:

1. Executa via `authenticatedAction`; sem sessão → `UNAUTHENTICATED`, nada é gravado.
2. Valida com `currencySchema = z.enum(CURRENCIES, { error: "validation.currencyInvalid" })`.
   Fora das cinco → `VALIDATION`, `fieldErrors.currency = ["validation.currencyInvalid"]`, a
   moeda atual permanece (FR-022).
3. Grava com `prisma.profile.upsert` filtrando por `userId` (data-model.md). Não toca em
   `first_name`, `last_name`, `avatar_path` nem em qualquer valor de outras tabelas (FR-018).
4. Em sucesso: `revalidatePath("/[lang]", "layout")`, para todas as telas e o provider
   receberem a nova moeda.
5. `updateProfile` MUST NOT ler nem gravar `currency` (FR-015): um `currency` no `FormData` é
   ignorado.

## Profile — `src/features/profile/queries.ts`

`getProfile(userId)` → `ProfileView` com o novo campo `currency` (`"BRL"` quando não há linha).

## i18n — `src/i18n/dictionaries.ts` (server)

| Função | Retorno | Regras |
|---|---|---|
| `getLocale()` | `Locale` | Lê `lang()` de `next/root-params`; inválido → `notFound()` |
| `getDictionary()` | `Dictionary` | Import dinâmico do módulo do locale atual |
| `getI18n()` | `{ locale, dict, currency, t, formatMoney, formatDate, formatMonth, formatPercent, localizePath }` | `currency` do `getProfile` quando há usuário, senão `"BRL"`; `cache()` por requisição |

Só em Server Components (root params não funcionam em Server Actions — por isso o campo
`locale`).

## Proxy — `src/proxy.ts`

Ordem por requisição (funções puras de `src/i18n/locale-routing.ts` e `src/lib/auth-redirect.ts`):

| Entrada | Resultado |
|---|---|
| `/planning?tab=present`, cookie `NEXT_LOCALE=en-US` | 307 → `/en-US/planning?tab=present` |
| `/planning`, sem cookie, `Accept-Language: en-GB,en;q=0.9` | 307 → `/en-US/planning` |
| `/planning`, sem cookie, `Accept-Language: fr-FR` | 307 → `/pt-BR/planning` |
| `/fr-FR/planning`, cookie `pt-BR` | 307 → `/pt-BR/planning` |
| `/en-US/planning`, sem sessão | 307 → `/en-US/login` + cookie `NEXT_LOCALE=en-US` |
| `/pt-BR/login`, com sessão | 307 → `/pt-BR/control` |
| `/pt-BR` ou `/`, com sessão | 307 → `/{locale}/control` |
| `/en-US/control`, com sessão | segue + `Set-Cookie: NEXT_LOCALE=en-US` |

Cookies de sessão renovados pelo Supabase continuam copiados em todo redirecionamento.
