# Research: Identidade do casal e do individual

## R1. Como aplicar a cor do contexto

**Decision**: um marcador no HTML, `<div data-accent="brand|red|…|pink" class="contents">`, e regras em
`globals.css` com `:root:has([data-accent="green"])` que trocam os tokens `--primary*` e `--ring`. A cor
da marca passa a ter token próprio, `--brand`, que nunca muda; `--primary` vale `var(--brand)` por padrão.

**Rationale**:
- Painéis, diálogos e menus do Radix são montados no `body`, fora do conteúdo da página. Trocar os tokens
  no `:root` alcança esses elementos; num wrapper comum, não (FR-010).
- O marcador já vem no HTML do servidor, então não há piscada de cor nem efeito no cliente.
- `--section: var(--primary)` é resolvido no `:root`. Trocar `--primary` no mesmo elemento mantém a
  dependência certa.
- O botão padrão, os anéis de foco e os realces já usam `primary` e `ring`, e mudam sem edição por tela.

A especificidade de `:root:has([data-accent])` é igual à de `:root[data-theme="dark"]`, então as regras
MUST vir depois do bloco escuro. `:has()` existe em todos os navegadores que o Tailwind 4 suporta.

**Alternatives considered**: tokens num wrapper (não alcança portais); `useEffect` gravando no `<html>`
(pisca na primeira pintura); passar a cor por prop a cada botão (dezenas de edições e fácil de esquecer).

## R2. Fonte da aba atual

**Decision**: o endereço. `ViewProvider` (cliente) calcula
`parseHomeView(useSearchParams().get("view"), hasCouple)` e expõe `{ view, setView }`. `setView` usa
`history.replaceState` e grava sempre o valor, `couple` ou `individual`. Páginas sem abas passam
`fixedView`. Cabeçalho, logo, "Voltar", título, abas e marcador de cor leem o mesmo contexto.

**Rationale**:
- O Next integra `replaceState` ao `useSearchParams` (guia "Linking and Navigating",
  `node_modules/next/dist/docs`), sem ida ao servidor.
- Com `useState(initialView)`, um link para a mesma página em outra aba não trocaria a aba.
- Hoje `syncAddress` apaga `view` ao escolher "Individual"; quem tem casal volta para "Casal" ao
  recarregar. Gravar sempre o valor corrige isso nas quatro páginas (FR-006).
- As rotas logadas são dinâmicas (dependem da sessão), então o hook tem valor já no servidor e não exige
  `Suspense`.

**Alternatives considered**: estado no cliente (problemas acima); `router.replace` (refaz as consultas a
cada troca); cookie (lembraria entre visitas, opção C recusada na clarificação).

## R3. Parâmetros internos (`tab` e `chart`)

**Decision**: `PlanningTabs` e `CouplePlanTabs` passam a ler `?tab=` do endereço, e o gráfico do casal lê
`?chart=`. Um utilitário, `replaceSearchParam(name, value | null)`, altera só o parâmetro pedido.

**Rationale**: hoje esses componentes reescrevem o endereço inteiro (`buildPlanningTabUrl` etc.), o que
apagaria `view`. Mantendo `tab` ao trocar de aba, quem está em Momento Futuro continua nele. "Receita" não
existe no casal e abre o Momento Presente, pela regra atual de `parseCouplePlanTab`. Saem
`buildPlanningTabUrl`, `buildCouplePlanTabUrl` e `buildCoupleChartViewUrl`.

## R4. Páginas `/planning` e `/control`

**Decision**: cada página carrega os dados das duas abas em paralelo e entrega dois painéis prontos a um
componente único, `ViewPanels`, como `/lists` faz. `ListsShell` é substituído por ele. O título fica à
esquerda das abas, no espaço `leading` que a Home usa para o mês. As pastas `planning/couple` e
`control/couple` são apagadas, sem redirecionamento.

Estados da aba "Casal": sem casal → `NoPartnerCard`; planejamento não confirmado → `UnplannedMonthCard`
com destino `/couple-planning`; confirmado → conteúdo atual. O caso `couple-page` de
`resolveFlowRedirect` e `guardCouplePlanPage` deixam de existir.

**Rationale**: a troca de aba é imediata e os painéis continuam renderizados no servidor. O custo é
consultar as duas abas por visita, o que Home e Listas já fazem, com volume de dados pessoal. Em
`/control`, cada painel tem o próprio `ActualExpenseSheetProvider`, para o formulário e o botão fixo do
celular gravarem no lugar certo.

**Alternatives considered**: carregar só a aba aberta (cada troca esperaria o servidor); manter os dois
painéis montados e esconder um (duplica ids, gráficos e o botão fixo).

## R5. Endereços com aba

**Decision**: `withView(path, view)` em `app-routes.ts` monta `"/planning?view=couple"`. Todo link,
`router.push` e `redirect` para Home, Planejamento, Controle e Listas com destino conhecido usa essa
função. Saem `COUPLE_PLAN_PAGE_*`, `COUPLE_CONTROL_*`, `HOME_COUPLE_SEARCH` e `HOME_INDIVIDUAL_SEARCH`.
Quem revalidava as rotas do casal passa a revalidar `PLANNING_ROUTE` e `CONTROL_ROUTE`.

**Rationale**: um `/planning` sem aba abriria "Casal" para quem tem casal. Removendo as constantes antigas,
o TypeScript aponta cada uso esquecido.

## R6. Texto, realce e contorno por cor

**Decision**: cada cor de usuário ganha `-foreground` (texto do botão), `-ink` (texto e ícone sobre fundo
claro da própria cor) e `-edge` (contorno). Os valores estão em [contracts/ui.md](contracts/ui.md).

- **Texto do botão, tema claro**: branco, exceto em laranja, amarelo, azul claro e rosa, que usam
  `#0C0A09`. O menor contraste é 4,82:1 (azul claro). No tema escuro, todas usam `#131315` (mínimo 6,7:1).
- **Hover**: a cor se afasta do texto (12% de preto com texto branco, 12% de branco com texto escuro), e
  o contraste sempre aumenta. O `hover:bg-primary/80` atual mistura o fundo da página e o reduz; no rosa
  da marca, que tem 4,6:1, cairia abaixo do mínimo.
- **Contorno**: só amarelo e rosa no tema claro ficam abaixo de 3:1 (1,84 e 2,53). Seus contornos são
  `#A16207` (4,71:1) e `#BE185D` (5,78:1). Nas demais, `-edge` é a própria cor.
- **Onde aplicar o contorno**: borda do botão, contorno externo do avatar, `inset-ring` nas amostras e
  barras. Nos gráficos, uma linha mais larga na cor do contorno por baixo da linha da pessoa.
- **Texto na cor do contexto** usa sempre `-ink`, nunca a cor cheia, porque amarelo e rosa não são
  legíveis como texto no tema claro.

## R7. Botões de adicionar

**Decision**: os quatro usos de `variant="section"` (`income-form`, `goal-form`, `planned-item-form`,
`list-item-form`) passam ao botão padrão, e a variante é removida. `data-section` continua nas abas de
parte, para sliders e barras.

**Rationale**: FR-011 e FR-012. Sem a variante, nenhum botão novo volta a usar a cor da parte.

## R8. Cabeçalho e menu do celular

**Decision**: `AppHeader` continua no servidor. `HeaderNav` (cliente) mostra os links a partir de `tablet`
(720 px) e `HeaderMenu` (cliente) abre um `Sheet` lateral abaixo disso, com links, idioma e tema. O
`Sheet` já oferece foco preso, Esc, toque fora e botão de fechar. `useIsNarrow` fecha o painel quando a
tela alarga. `current` passa a aceitar `"planning" | "control" | "lists" | null`, sem valor padrão.

**Alternatives considered**: `DropdownMenu` (ruim para conter o seletor de idioma, que é outro menu);
barra inferior (conflita com o botão fixo de registrar gasto).

## R9. Categorias

**Decision**: migração só de dados, `20261208000000_new_categories`, com `INSERT … ON CONFLICT DO
NOTHING`, mais o seed. Ícones `PawPrint`, `Briefcase` e `ShoppingBag`, e as cores em
[contracts/ui.md](contracts/ui.md).

**Rationale**: mesmo caminho de "Vestuário" (022). A migração garante as categorias onde o seed não roda.
Os testes que usam "Pets" como categoria desconhecida trocam de nome.

## R10. Emenda à constituição (Princípio VI)

**Decision**: versão 1.5.0 (MINOR), como **primeira tarefa** da implementação, do mesmo modo que a 013.
Texto proposto:

- **Rosa**: "cor da marca (logo, navegação principal e a parte Controle) **e das telas do casal**".
- Acréscimo em **Cores de pessoa**: "Nas telas individuais, a cor do usuário logado MAY ser a cor de ação
  (botões, ícones em destaque, seleção e foco) sem o nome ao lado, desde que a aba ou o título identifique
  a tela como individual. Uma cor de pessoa MAY ter menos de 3:1 com o fundo se o elemento tiver contorno
  com no mínimo 3:1. Nenhuma cor de pessoa pode ser igual à da marca."

**Rationale**: hoje o princípio exige o nome junto de todo elemento na cor da pessoa, e um botão não o traz.
A aba e o título cumprem a função de não depender só da cor.

## R11. "Voltar" nas Configurações

**Decision**: continua levando à Home na aba "Individual". A spec muda o "Voltar" só em "/planning" e
"/control" (FR-005); os links do cabeçalho seguem o contexto da seção (FR-028).
