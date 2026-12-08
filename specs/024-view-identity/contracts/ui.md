# Contract: interface

## Tokens do contexto (`src/app/globals.css`)

| Token | Padrão (marca) | Individual, cor X | Uso |
|---|---|---|---|
| `--brand` | `#DB2777` / escuro `#F472B6` | não muda | coração de "Gasto do casal" |
| `--primary` | `var(--brand)` | `--user-X` | fundo do botão, etapas concluídas |
| `--primary-foreground` | `#FFFFFF` / escuro `#2A0B19` | `--user-X-foreground` | texto do botão |
| `--primary-hover` | cor afastada do texto em 12% | idem | hover do botão |
| `--primary-edge` | `var(--brand)` | `--user-X-edge` | borda do botão e de seleção |
| `--primary-soft` | `var(--brand-soft)` | 12% da cor sobre o card (escuro: 18%) | fundo de ícone em destaque |
| `--primary-ink` | `var(--brand-ink)` | `--user-X-ink` | ícone e texto na cor do contexto |
| `--ring` | `var(--brand)` | `--user-X-edge` | foco |

Seletor: `:root:has([data-accent="X"])`, depois do bloco do tema escuro. `data-accent` usa o nome do token
(`light-blue`, com hífen). Cada página tem um único marcador.

## Cores de usuário, tema claro

| Cor | Cor | `-foreground` | `-ink` | `-edge` |
|---|---|---|---|---|
| red | `#DC2626` | `#FFFFFF` | `#B91C1C` | a própria |
| orange | `#EA580C` | `#0C0A09` | `#9A3412` | a própria |
| **yellow** | **`#EAB308`** | `#0C0A09` | `#854D0E` | `#A16207` |
| lime | `#4D7C0F` | `#FFFFFF` | `#3F6212` | a própria |
| green | `#15803D` | `#FFFFFF` | `#166534` | a própria |
| cyan | `#0E7490` | `#FFFFFF` | `#155E75` | a própria |
| light-blue | `#0284C7` | `#0C0A09` | `#075985` | a própria |
| blue | `#1D4ED8` | `#FFFFFF` | `#1E40AF` | a própria |
| violet | `#6D28D9` | `#FFFFFF` | `#5B21B6` | a própria |
| purple | `#9333EA` | `#FFFFFF` | `#7E22CE` | a própria |
| **pink** | **`#F472B6`** | `#0C0A09` | `#9D174D` | `#BE185D` |

Tema escuro: `pink` passa a `#FBCFE8` e as demais não mudam. Em todas, `-foreground` é `#131315`, e
`-ink` e `-edge` são a própria cor.

## Cores de categoria

| Chave | Claro | Claro, fundo | Escuro | Escuro, fundo |
|---|---|---|---|---|
| `pets` | `#78350F` | `#F5E6D8` | `#D6B08C` | `#33261A` |
| `work` | `#475569` | `#E2E8F0` | `#CBD5E1` | `#1E293B` |
| `shopping` | `#A21CAF` | `#FAE8FF` | `#F0ABFC` | `#3B0F40` |

## Componentes

| Componente | Contrato |
|---|---|
| `ViewScope` (servidor) | Props `hasCouple` ou `fixedView`. Lê a cor do perfil e envolve cabeçalho e conteúdo com `ViewProvider`. |
| `ViewProvider` / `useView` (cliente) | Expõe `{ view, setView }` e renderiza o marcador `data-accent`. |
| `HomeViewTabs` | Lê e troca a aba por `useView`; mantém visual, teclado, `leading` e `ariaLabel`. |
| `ViewPanels` (cliente) | Props `couple`, `individual`, `leading`, `ariaLabel`. Mostra o painel da aba. Substitui `ListsShell`. |
| `ViewTitle` (cliente) | Props `couple` e `individual` (textos) e `subtitle`. Renderiza o `h2` da aba atual. |
| `ViewBackLink` (cliente) | "Voltar" para a Home na aba atual, com o visual de `BackLink`. |
| `HeaderNav` (cliente) | Três links com `?view=`; o atual tem `aria-current="page"` e negrito. Oculto abaixo de `tablet`. |
| `HeaderMenu` (cliente) | Botão de 44 px com nome acessível e `Sheet` com links, idioma e tema. Oculto a partir de `tablet`. |
| `HomeShortcuts` | Prop `view`. Links `text-sm` em `muted-foreground`, sem borda, fundo ou ícone, altura mínima de 44 px; no hover, `foreground`. |
| `Button` | `default` usa `primary`, `primary-hover` e borda `primary-edge`. Sai a variante `section`. |

## Layout

- **`/planning` e `/control`**: "Voltar"; linha com título à esquerda e abas à direita; painel. No celular,
  título e abas quebram em duas linhas.
- **Cabeçalho ≥ 720 px**: logo, links, tema, idioma, avatar. **< 720 px**: logo, avatar e menu, numa linha.
- **`/control`, cada painel**: dashboard à esquerda e card de registro à direita; no celular, botão fixo.

## Textos novos

| Uso | pt-BR | en-US |
|---|---|---|
| Link | Controle | Control |
| Título de `/planning` | Planejamento do casal / Planejamento individual | Couple plan / Individual plan |
| Título de `/control` | Controle do casal / Controle individual | Couple control / Individual control |
| Abrir menu | Abrir menu | Open menu |
| Título do menu | Menu | Menu |

Títulos do casal que já existem no dicionário (`couplePlanPage.title`, `coupleControl.title`) são mantidos.
