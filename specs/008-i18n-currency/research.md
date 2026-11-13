# Research: Idiomas e moeda do usuário

**Feature**: `008-i18n-currency` | **Date**: 2026-11-13

Base: guia de internacionalização do Next.js instalado
(`node_modules/next/dist/docs/01-app/02-guides/internationalization.md`) e a referência de
`next/root-params` (`.../03-api-reference/04-functions/next-root-params.md`), Next.js 16.4.5.

---

## R1 — Roteamento por idioma: segmento `[lang]` na raiz

**Decision**: Mover todas as páginas e o layout raiz para `src/app/[lang]/` (`layout.tsx`,
`page.tsx`, `login/`, `planning/`, `control/`, `profile/`). O `globals.css` continua em
`src/app/`. Locales suportados: `pt-BR` e `en-US` (exatamente esses códigos no endereço). O
`[lang]/layout.tsx` é o layout raiz: define `<html lang={lang}>` (FR-012), carrega a fonte e
exporta `generateStaticParams` com os dois locales. Locale desconhecido no segmento →
`notFound()` (na prática nunca acontece, pois o proxy redireciona antes; ver R2).

**Rationale**: é exatamente o padrão do guia (sub-path), escolhido na clarificação (FR-009). Com
o segmento acima do layout raiz, `lang` vira **root param** e qualquer Server Component lê o
idioma com `lang()` de `next/root-params`, sem passar props por toda a árvore.

**Alternatives considered**: cookie sem prefixo (rejeitada na clarificação); prefixo só para
inglês com rewrite interno (mais lógica no proxy, rejeitada na clarificação); bibliotecas
(`next-intl`, `next-international`) — dispensáveis para 2 idiomas e o usuário pediu o recurso
nativo do Next.js.

---

## R2 — Proxy: detecção, redirecionamento e memória do idioma

**Decision**: Estender `src/proxy.ts` (que já cuida da sessão Supabase) com uma etapa de idioma
implementada como funções puras em `src/i18n/locale-routing.ts`:

1. `splitLocale(pathname)` → `{ locale: Locale | null, rest: string }`. Um primeiro segmento no
   formato de locale (`/^[a-z]{2}(-[A-Za-z]{2})?$/`) que não seja suportado é tratado como
   "idioma inválido" e removido (ex.: `/fr-FR/planning` → `rest = /planning`).
2. Sem locale suportado no caminho → redireciona (307) para `/{locale}{rest}{search}`, com o
   locale escolhido por `resolvePreferredLocale(cookie, acceptLanguage)`:
   cookie `NEXT_LOCALE` válido → primeiro idioma do `Accept-Language` cujo código de idioma seja
   `pt` ou `en` (por `q`) → `pt-BR` (FR-008).
3. Com locale no caminho → grava/renova o cookie `NEXT_LOCALE=<locale>` (1 ano, `path=/`,
   `sameSite=lax`) na resposta. **É isso que lembra a escolha** (FR-007): trocar o idioma no
   seletor é só navegar para o mesmo endereço com outro prefixo, e o proxy registra o novo
   idioma. O idioma nunca vai para o banco (clarificação).
4. A regra de autenticação existente (`resolveAuthRedirect`) passa a receber o caminho **sem** o
   prefixo e devolve destinos sem prefixo; o proxy prefixa o destino com o locale atual.

O parser de `Accept-Language` é uma função pura de ~15 linhas (split por `,`, `;q=`, ordenação).

**Rationale**: um só lugar resolve idioma e autenticação, antes da renderização. Endereços
antigos (`/planning`) e redirecionamentos feitos por código sem conhecer o idioma (Server
Actions, `router.push(LOGIN_PATH)`) continuam funcionando: o proxy acrescenta o prefixo a partir
do cookie. Funções puras são testáveis sem Next.

**Alternatives considered**: `@formatjs/intl-localematcher` + `negotiator` (sugeridos no guia) —
duas dependências para casar 2 idiomas, desnecessárias; gravar o cookie por Server Action ao
trocar de idioma — redundante, já que o proxy vê toda navegação com prefixo.

---

## R3 — Dicionários: módulos TypeScript com placeholders

**Decision**: `src/i18n/dictionaries/pt-BR.ts` (fonte da verdade, `as const` não é necessário)
e `src/i18n/dictionaries/en-US.ts` tipado como `Dictionary` (`typeof ptBR` com folhas `string`),
de modo que **chave ausente ou sobrando em inglês quebra o `tsc`**. Organização por domínio:
`common`, `nav`, `header`, `auth`, `planning`, `incomes`, `allocation`, `expenses`, `goals`,
`control`, `profile`, `currency`, `validation`, `errors`, `categories`, `parts`, `metadata`.
Textos com valores variáveis usam placeholders `{nome}` (ex.: `"Acima do limite em {amount}"`) e
um helper puro `interpolate(template, values)`. Plurais, se surgirem, usam `Intl.PluralRules`
com chaves `_one` / `_other`.

`src/i18n/dictionaries.ts` (server): `getDictionary()` lê `lang()` de `next/root-params`, valida
com `hasLocale` e importa dinamicamente o módulo do idioma; `getLocale()` devolve o locale.

**Rationale**: dicionários precisam ser **serializáveis** (são enviados aos Client Components,
R4), então nada de funções dentro deles; TS em vez de JSON dá checagem de paridade de chaves de
graça. Os arquivos `*-labels.ts` atuais (`control-labels`, `planning-labels`, `part-labels`,
`profile/labels`, `handle-action-result` etc.) viram funções que recebem o dicionário (ou são
absorvidos por ele), mantendo a lógica (ex.: `usedLabel`) e movendo só o texto.

**Alternatives considered**: JSON (como no guia) — sem checagem de paridade em tempo de
compilação; ICU MessageFormat — exagero para o volume de textos.

---

## R4 — Textos nos Client Components: provider único com dicionário, locale e moeda

**Decision**: `src/i18n/i18n-provider.tsx` (`"use client"`, justificativa: Client Components
não podem ler `next/root-params` nem chamar `getDictionary`; o contexto evita passar textos por
props em ~30 componentes interativos) recebe `{ locale, dictionary, currency }` do
`[lang]/layout.tsx` e expõe o hook `useI18n()` → `{ locale, dict, currency, t, formatMoney,
formatDate, formatMonth, formatPercent }`. Server Components usam `getI18n()` (server), com a
mesma interface, sem passar pelo contexto. O provider só envolve `children` — os filhos
continuam Server Components.

**Rationale**: um único ponto de verdade por requisição; troca de idioma é navegação, então o
layout raiz re-renderiza com o novo dicionário. Custo: o dicionário do idioma atual (estimado
< 15 KB) vai no payload RSC — aceitável para o tamanho do app.

**Alternatives considered**: passar fatias do dicionário por props a cada Client Component —
muita fiação e fácil de esquecer textos; enviar os dois dicionários ao cliente — dobra o payload
sem ganho.

---

## R5 — Moeda: enum no perfil e formatação com `Intl.NumberFormat`

**Decision**: enum Prisma `Currency { BRL USD CAD GBP EUR }` e coluna
`profiles.currency Currency NOT NULL DEFAULT 'BRL'` (migração `20261113000000_profile_currency`).
Usuários sem linha em `profiles` são tratados como `BRL` em `getProfile` (FR-014). Formatação em
`src/lib/money.ts`: `formatMoney(cents, locale, currency)` com um cache de
`Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "symbol" })` por par
locale×moeda, trocando o espaço não separável por espaço comum (como hoje).

Saídas verificadas para 1500 (Node 24, ICU completo):

| Locale | BRL | USD | CAD | GBP | EUR |
|---|---|---|---|---|---|
| `pt-BR` | `R$ 1.500,00` | `US$ 1.500,00` | `CA$ 1.500,00` | `£ 1.500,00` | `€ 1.500,00` |
| `en-US` | `R$1,500.00` | `$1,500.00` | `CA$1,500.00` | `£1,500.00` | `€1,500.00` |

USD e CAD continuam distinguíveis (`$`/`US$` × `CA$`) — FR-021. O símbolo isolado para rótulos
de campo ("Valor (US$)") vem de `currencySymbol(locale, currency)` via `formatToParts`.

**Rationale**: separadores pelo idioma, símbolo pela moeda (clarificação); `Intl` resolve tudo
sem tabela própria. Enum no banco garante FR-022 também no nível de dados.

**Alternatives considered**: `VARCHAR(3)` com CHECK — o enum já é o padrão do schema
(`PresentPart`); coluna em tabela própria de preferências — o perfil já existe e é 1:1.

---

## R6 — Entrada de valores dependente do idioma

**Decision**: `parseBrlToCents` vira `parseAmountToCents(input, locale)`:
- `pt-BR`: regras atuais (`1.234,56`, `1234,56`, `1234.56`, `1.234`, `1234`).
- `en-US`: `1,234.56`, `1234.56`, `1,234`, `1234`; vírgula como decimal é inválida.
- Qualquer símbolo de moeda/espaço no início é removido (`R$`, `US$`, `CA$`, `$`, `£`, `€`).
`centsToInputString(cents, locale)` usa o separador decimal do idioma. Os schemas que validam
valores viram fábricas `createAmountSchema(locale)` (e `createExpenseSchema(locale)` etc.). As
Server Actions que recebem valores leem um campo `locale` do `FormData`, validado por
`resolveLocale(value)` (inválido/ausente → `pt-BR`), e validam com o schema daquele idioma.

**Rationale**: "1.234" e "1,234" mudam de sentido entre os idiomas; validar no servidor
(Princípio IV) exige saber o idioma de quem digitou. `next/root-params` não funciona em Server
Actions, e um campo explícito é mais robusto que o cookie (duas abas em idiomas diferentes).

**Alternatives considered**: parser único que aceita os dois formatos — ambíguo em `1.234` /
`1,234`; ler o cookie `NEXT_LOCALE` na action — quebra com abas em idiomas diferentes.

---

## R7 — Mensagens de validação e erros: chaves, traduzidas na UI

**Decision**: schemas Zod e Server Actions passam a usar **chaves de mensagem** em vez de texto
(ex.: `"validation.nameRequired"`, `"validation.amountMax"`, `"validation.categoryMissing"`).
`fieldErrors` continua com o mesmo formato (`Record<string, string[]>`), agora com chaves.
`FormFieldError` e `applyFieldErrors` traduzem a chave com `t()`; chaves com parâmetros têm os
valores fornecidos pela UI (ex.: `validation.amountMax` → `{ max: formatMoney(MAX_AMOUNT_CENTS)
}`, `validation.maxLength` → `{ max: 50 }`). `runAction` devolve `messageKey` em vez de texto
(`errors.connection`, `errors.generic`, `errors.invalidCredentials`).

**Rationale**: o servidor não precisa conhecer o idioma para validar; a mesma resposta serve
aos dois idiomas; testes de contrato ficam estáveis (comparam chaves).

**Alternatives considered**: traduzir no servidor com o `locale` do FormData — exigiria
dicionário em toda action e mensagens prontas no idioma errado se a página trocar de idioma.

---

## R8 — Datas, meses e percentuais

**Decision**: `src/lib/calendar.ts` mantém `APP_TIME_ZONE = "America/Sao_Paulo"` e as funções
de cálculo; as de texto viram `formatMonthLabel(date, locale)` e `formatDate(date, locale)` via
`Intl.DateTimeFormat(locale, { timeZone: "UTC", ... })` sobre as datas ISO (`YYYY-MM-DD`).
Exemplos: `pt-BR` → "novembro de 2026", "13/11/2026"; `en-US` → "November 2026", "11/13/2026".
O array `MONTH_NAMES` é removido. Percentuais: `formatPercent(value, locale)` via
`Intl.NumberFormat(locale, { maximumFractionDigits: 0 })` + `%` (iguais nos dois idiomas para
inteiros). Primeira letra maiúscula do mês aplicada onde já é hoje.

**Rationale**: FR-010 sem tabelas manuais de meses.

---

## R9 — Categorias e partes fornecidas pelo sistema

**Decision**: o banco continua com os nomes em português (seed inalterado). A tradução usa a
chave já existente em `category-style.ts` (`CategoryKey`, derivada do nome do seed):
`dict.categories[key]`. Categoria desconhecida (cadastrada depois pelo administrador) → nome do
banco sem tradução. Partes do Momento Presente (`essentials`, `education`, `free`) e momentos
usam `dict.parts.*`.

**Rationale**: FR-004 sem migração de dados; o mapeamento por nome já existe e é testado.

**Alternatives considered**: coluna `slug`/`name_en` em `categories` — migração e mudança de
seed para o mesmo resultado.

---

## R10 — Seletor de idioma no cabeçalho e preservação de contexto

**Decision**: `LanguageSwitcher` (`"use client"`: precisa de `usePathname`/`useSearchParams` e
de menu interativo) usa o `DropdownMenu` do shadcn já instalado: botão com ícone `Languages` +
código curto ("PT" / "EN") e `aria-label` traduzido ("Idioma: Português (Brasil)"); itens
"Português (Brasil)" e "English (US)" (cada um com `lang` próprio no elemento). Escolher um item
faz `router.push(switchLocalePath(pathname, search, target))` — mesmo caminho, mesma query
(FR-003). Se houver alterações não salvas no perfil, o `useUnsavedChangesGuard` existente já
intercepta a navegação.

Para preservar a **parte selecionada** (US1, cenário 2) **sem** colocá-la no endereço — as
features 006 (FR-031) e 007 definem que a parte não fica na URL e volta ao padrão ao recarregar —,
`PresentPartPanel` (Planejamento) e `ControlDashboard` (Controle) registram a parte atual em
`src/i18n/locale-switch-carry.ts`. Ao trocar de idioma, o seletor grava esses valores uma única vez
no `sessionStorage`; a página no novo idioma os consome ao montar (depois da hidratação). Recarregar
ou navegar normalmente não encontra valor guardado e mantém os padrões. *(Revisado na implementação:
a primeira versão previa `?part=` no endereço, o que contrariava as features 006 e 007.)*

**Rationale**: navegação comum = layout raiz re-renderiza no novo idioma em < 1 s (SC-003); a
query carrega aba e parte.

---

## R11 — Links internos e redirecionamentos

**Decision**: constantes de caminho (`PLANNING_PATH` etc.) continuam **sem** prefixo.
`localizePath(locale, path)` monta o endereço. Server Components usam
`localizePath(await getLocale(), …)`; Client Components usam `useLocalizedPath()` do provider.
Server Actions (login/logout) continuam redirecionando para caminhos sem prefixo — o proxy
completa com o idioma do cookie (R2). `revalidatePath(PLANNING_PATH)` vira
`revalidatePath("/[lang]/planning", "page")` (forma por rota dinâmica), idem Controle; perfil e
moeda usam `revalidatePath("/[lang]", "layout")`.

---

## R12 — Cursor pointer

**Decision**: regra global em `globals.css` (`@layer base`):
`button:not(:disabled), [role="button"]:not([aria-disabled="true"]), [role="menuitem"],
[role="menuitemradio"], [role="option"], [role="tab"], [role="slider"], a[href], summary,
label[for], select:not(:disabled) { cursor: pointer; }` e
`:disabled, [aria-disabled="true"], [data-disabled] { cursor: not-allowed; }`. O Tailwind 4
deixou `button` com `cursor: default`, por isso a regra explícita.

**Rationale**: FR-025 coberto em um só lugar, inclusive para componentes futuros; testável por
leitura do CSS (como os testes de tokens).

**Alternatives considered**: `cursor-pointer` em cada componente — fácil de esquecer.

---

## R13 — Título "finances" e ícone Wallet

**Decision**: `APP_NAME = "finances"` em `src/lib/app-name.ts` (único texto fora dos
dicionários, FR-005). Cabeçalho e login trocam `PieChart` por `Wallet` (lucide-react), mantendo
`bg-primary text-primary-foreground` (rosa da marca). `generateMetadata` no `[lang]/layout.tsx`:
`title: APP_NAME`, `description` do dicionário.

---

## R14 — Garantia de "todo texto traduzido"

**Decision**: três camadas de teste:
1. Paridade: `tsc` (tipo `Dictionary`) + teste unitário que percorre as duas árvores e exige as
   mesmas chaves, todas não vazias, e os mesmos placeholders em cada par.
2. Varredura: teste unitário (no estilo de `tests/unit/design/scan-hardcoded.ts`) que procura em
   `src/**/*.tsx` texto JSX literal e atributos `aria-label`/`placeholder`/`title` literais com
   letras, exceto `APP_NAME` e uma lista de exceções explícita.
3. Componentes: os testes existentes renderizam com `renderWithI18n(ui, { locale, currency })`
   (`tests/setup/i18n.tsx`) e ganham casos em `en-US`.
