# Research: Ajustes de interface (017)

## R1. Cálculo da divisão do planejamento do casal

- **Decision**: calcular no servidor, em `getCouplePlanPageData`, com `getCoupleShare` (spec 015): o
  valor de cada pessoa no Momento Presente é `essentialsCents + freeCents` da parte dela, e no Momento
  Futuro é `goalsCents`. A porcentagem vem de `getCoupleLimits(...).first/second.percent` (renda zero
  → 50/50). As pessoas vêm de `getCouplePlanningPeople` (usuário logado primeiro, nome e cor).
- **Rationale**: é a mesma conta do item "Gastos do Casal" do Planejamento individual (SC-002), então
  cada pessoa vê aqui o mesmo valor que já aparece no planejamento dela. As actions da página já
  revalidam a rota (`revalidateCouplePlanPage`), então o bloco se atualiza junto com os totais
  (FR-005) sem estado no cliente.
- **Alternatives considered**: `splitCouplePlanning` sobre o total da aba (usado na Revisão):
  rejeitado porque, com renda zero, dá 0% para os dois (contraria FR-004) e porque dividir
  essenciais + livres de uma vez pode diferir em 1 centavo da soma dos dois itens "Gastos do Casal".
  Calcular no cliente: rejeitado, porque o cliente não recebe as rendas, e não precisa receber.

## R2. Título e subtítulo do Planejamento do casal

- **Decision**: a chave `couplePlanPage.title` passa a ser só "Planejamento do casal" / "Couple
  planning", e o subtítulo usa `formatPlanningMonth(month, locale)` ("Novembro de 2026" /
  "November 2026"), num `<p>` com `text-muted-foreground` logo abaixo do `<h2>`.
- **Rationale**: `formatPlanningMonth` já existe e já põe a primeira letra maiúscula em todos os
  idiomas. `monthInSentence` sai da página.

## R3. Seletor do gráfico do Controle do casal ("Quem gastou" / "Tipo de gasto")

- **Decision**: um módulo comum `src/lib/couple-chart-view.ts`, sem diretiva (lição da spec 016,
  R1), com `COUPLE_CHART_VIEWS = ["people", "type"]`, `parseCoupleChartView` (padrão `people`) e
  `buildCoupleChartViewUrl`. A visão fica no endereço como `?chart=type`, sem parâmetro para
  `people`. A página (Server Component) lê `searchParams` e passa `initialView`. A troca usa
  `window.history.replaceState`, como as abas do Planejamento.
- **Rationale**: FR-010 pede que a visão sobreviva ao recarregamento, e o `useLocaleSwitchCarry`
  (usado pela parte e por quem pagou) só cobre a troca de idioma. O seletor de idioma já mantém a
  query string (`switchLocalePath(pathname, searchParams…)`), então o endereço cobre os dois casos
  com um mecanismo só.
- **Alternatives considered**: `useLocaleSwitchCarry`: não sobrevive ao recarregamento. Guardar no
  perfil: é dado de tela e exigiria migration.
- **Componente**: um grupo de dois botões com `role="radiogroup"` (ou `aria-pressed`), com alvos de
  44 px, dentro do bloco do gráfico, acima dele.

## R4. Linhas do gráfico por pessoa no Controle do casal

- **Decision**: extrair de `CoupleMonthOverview` (Home) a montagem das séries por pessoa e Juntos
  para um componente `CouplePeopleChart` (`src/features/couple-home/components/couple-people-chart.tsx`),
  usado pela Home e pelo Controle do casal. No Controle, ele recebe os gastos já filtrados por quem
  pagou, categoria e parte. Recebe também `activeUserId` = filtro de quem pagou: com uma pessoa,
  mostra só a linha dela (FR-009).
- **Limites**: `getCoupleControlData` passa a calcular `percent` e `limitCents` de cada pessoa com
  `getCoupleLimits` sobre `presentLimitCents`, a mesma conta da Home (`getCoupleHomeMonth`). Para
  isso, lê as rendas dos dois membros no mês.
- **Rationale**: FR-008 pede "os mesmos limites e cores da aba Casal da Home", e um componente só
  garante isso.
- **Encaixe no painel**: `MonthOverview` ganha a prop opcional `chart?: ReactNode`. Quando ela vem,
  substitui o `SpendingChart`, e a barra de uso por parte e o resumo continuam iguais. O Controle do
  casal monta o nó (seletor + gráfico da visão escolhida).

## R5. Linha "Tudo"

- **Decision**: função pura `withTotalSeries(points)` em `src/lib/present-parts.ts`, que acrescenta
  `total = essentials + free` a cada ponto (null quando as duas partes são null). `SpendingChart`
  ganha `showTotal?: boolean`: com ele ligado e sem parte ativa, desenha a série `total` com o rótulo
  "Tudo" e o limite `essentials + free` (o limite do Momento Presente). `MonthOverview` repassa
  `showTotal`. O Controle individual passa `true`, e o Controle do casal passa `true` na visão "Tipo
  de gasto".
- **Home**: a Home individual (`home-view.tsx`) usa o mesmo `MonthOverview` e não passa
  `showTotal`, então fica como está. A spec só pede "Tudo" nos Controles.
- **Cor**: token novo `--spending-total` (`--color-spending-total`), cinza neutro com os mesmos
  valores de `--couple-together` (`#64748b` claro / `#94a3b8` escuro), que já passam no contraste de
  3:1 contra o fundo. É um token separado porque o significado é outro (Princípio VI). Entra no
  `tests/unit/design/contrast.test.ts`.

## R6. Categoria só no tooltip do ícone

- **Decision**: componente cliente `CategoryIconTooltip` (`src/components/category-icon-tooltip.tsx`):
  um `button` de 44 × 44 px que envolve o `CategoryIcon`, com `aria-label` = nome da categoria e um
  Tooltip do Radix **controlado**. Hover e foco abrem pelo `onOpenChange`, e o `onClick` alterna o
  estado, porque o Radix Tooltip não abre ao tocar (FR-016). Usa `categoryDisplayName` (já trata a
  categoria ausente).
- `ActualExpenseList` troca o `CategoryIcon` pelo `CategoryIconTooltip` e remove o texto da
  categoria e a prop `showCategory` (os dois dashboards deixam de passá-la). As outras listas
  (Planejamento, fluxos) continuam com o `CategoryIcon` decorativo (FR-017).
- **Alternatives considered**: `title` nativo: não abre ao tocar nem com o teclado. Popover: não
  existe em `components/ui`, e para um rótulo curto o Tooltip basta.

## R7. Botão "Voltar"

- **Decision**: Server Component `BackLink` (`src/components/back-link.tsx`): `next/link` com
  `ArrowLeft` (lucide) + texto "Voltar" (`common.back`), `min-h-11`, alinhado à esquerda, no topo do
  `<main>`, antes do título. A prop `href` já vem localizada. O Controle do casal e o Planejamento do
  casal usam `HOME_PATH + HOME_COUPLE_SEARCH`; Planejamento, Controle e Perfil usam
  `HOME_PATH + HOME_INDIVIDUAL_SEARCH`.
- **Rationale**: é um link para a Home, sem `router.back()` (FR-013), e por isso dispensa cliente
  (Princípio III). O fluxo de planejamento não recebe o botão (FR-014).
- Nome do padrão (pergunta do usuário): *back button* / navegação "para cima" (*up navigation*). O
  *breadcrumb* (trilha de navegação) é outro padrão.

## R8. Logo nos dois temas

- **Decision**: Server Component `AppLogo` (`src/components/app-logo.tsx`) no padrão "Theme
  detection" da doc do `next/image` do Next 16 (`node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md`):
  dois `<Image>` (`/logoBright.png` com `dark:hidden` e `/logoDark.png` com `hidden dark:block`),
  `alt={APP_NAME}` no visível e `alt=""` no outro, para o leitor de tela não ler duas vezes. A
  variante `dark` do projeto é `@media (prefers-color-scheme: dark)`, então a troca é por CSS, sem
  JavaScript. Usa `width`/`height` proporcionais a 2172 × 724 (3:1) e altura por classe (ex.: `h-8`
  no cabeçalho, `h-12` no login e no convite).
- **Não usar `preload`/`priority`**: a doc avisa que, com duas imagens, as duas seriam carregadas
  antes (e `priority` está obsoleto no Next 16). O `next/image` otimiza o PNG de ~600 KB.
- Lugares: `AppHeader` (no lugar do ícone de carteira + `<h1>`, mantendo o `<h1>` com o nome
  acessível pela imagem), login e convite. O `<title>` do `metadata` continua `APP_NAME` (FR-021).
