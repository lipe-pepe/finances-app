# Contracts: Interface

Cada item lista o elemento, o comportamento observável e o requisito. Os componentes estão
detalhados no [research.md](../research.md).

## Cabeçalho (`AppHeader`)

| Elemento | Contrato | FR |
|---|---|---|
| Links "Planejamento" e "Lista de Desejos" | Sem ícone. Sem borda inferior no link ativo | FR-001, FR-002 |
| Link ativo | `aria-current="page"`, `text-foreground` e `font-semibold` | FR-002 |
| Link inativo | `text-muted-foreground` e `font-normal`; `hover:text-foreground` | FR-002 |
| `ThemeToggle` | Fica antes do `LanguageSwitcher`. É um `button` de 44 × 44 px com nome acessível `theme.toggleToDark` ou `theme.toggleToLight`. O ícone é `Moon` no tema claro e `Sun` no escuro | FR-003, FR-007 |

## Tema (layout raiz)

| Contrato | FR |
|---|---|
| O `<html>` tem `data-theme` antes da primeira pintura: o valor salvo ou, sem ele, o do sistema | FR-005 |
| Clicar no `ThemeToggle` inverte `data-theme`, grava `localStorage.theme` e faz um cross-fade de no máximo cerca de 300 ms | FR-004, FR-005 |
| Com `prefers-reduced-motion: reduce`, a troca não tem animação | FR-004 |
| Sem `localStorage`, o toggle funciona na visita e nada é gravado | Edge case |

## `DateField` (formulário de gasto real: Home, `/control`, `/control/couple`)

| Contrato | FR |
|---|---|
| Em pt-BR, o valor e o placeholder são `DD/MM/AAAA`; em en-US, `MM/DD/YYYY` | FR-008 |
| Digitar só números insere as barras | FR-008 |
| O botão "Escolher data" (44 px) abre o calendário do navegador limitado ao mês, e a escolha preenche o texto no formato do idioma | FR-008 |
| Uma data inexistente ou incompleta gera erro no campo e nada é enviado. Uma data fora do mês gera a mensagem que já existe | FR-009 |
| A action recebe `spentOn` em ISO `YYYY-MM-DD` | FR-009 |

## Gráficos por pessoa (`CoupleMonthOverview` na Home do casal e em `/control/couple`)

| Contrato | FR |
|---|---|
| Não existe o botão "Juntos" | FR-010 |
| Sem pessoa ativa, o gráfico mostra as duas pessoas e a curva Juntos | FR-011 |
| Clicar numa pessoa a deixa com `aria-pressed="true"` e filtra o gráfico; clicar de novo volta à visão conjunta; clicar na outra troca a seleção | FR-011, FR-012 |

## Planejamento (`/planning`, `/planning/couple` e etapas de gastos)

| Contrato | FR |
|---|---|
| `/planning`, aba Momento Presente: não tem seletor de parte. Mostra "Gastos essenciais" e depois "Gastos livres", cada um com o `PartBudget` e o grupo (`PlanItemsGroup`) | FR-013 |
| Formulário de adicionar igual nas duas páginas: nome, valor, categoria obrigatória e "Adicionar" | FR-014 |
| Item da lista: `CategoryIconTooltip`, nome e valor, com editar (nome e valor) e apagar com confirmação. Não há nome da categoria nem tipo de gasto | FR-015 |
| A partir de `tablet`, as bordas de cima e de baixo do botão "Adicionar" (e do "Salvar"/"Cancelar" da edição) coincidem com as dos campos (`h-11`) | FR-016 |
| O cabeçalho do grupo de gastos livres tem o título à esquerda e o gatilho "Adicionar da lista de desejos" à direita. O gatilho é texto pequeno com ícone, sem fundo nem borda, em `text-muted-foreground`, e fica `text-foreground` no hover e no foco. Tem alvo de 44 px | FR-017, FR-018 |
| O menu de desejos continua igual. O gasto criado recebe a categoria do desejo | FR-019, FR-024 |

## Controle (`ActualExpenseList`)

| Contrato | FR |
|---|---|
| "Pago por {nome}" tem a mesma cor e o mesmo tamanho dos outros textos da linha (`text-sm text-muted-foreground`), e o ponto da cor da pessoa continua | FR-020 |
| "Gasto do casal" mostra o ícone `HeartHandshake` em `size-3` e `text-primary`, e o texto na cor da linha | FR-021 |

## Lista de desejos (`/wishlist`)

| Contrato | FR |
|---|---|
| O formulário (criar e editar) tem `CategorySelect` obrigatório | FR-022 |
| O formulário não tem o texto "Ao clicar no desejo, o link abre em uma nova aba." | FR-027 |
| O item começa com `CategoryIconTooltip` | FR-023 |
| O nome com link não tem sublinhado. O ícone `ExternalLink` e o texto `sr-only` "abre em nova aba" continuam | FR-026 |

## Categorias (todas as telas)

| Contrato | FR |
|---|---|
| Todo ícone de categoria é um `CategoryIconTooltip` com `cursor-default` | FR-028 |
| "Vestuário" aparece no `CategorySelect` com o ícone `Shirt` e os tokens `category-clothing` | FR-029 |

## Textos novos (pt-BR / en-US)

| Chave | pt-BR | en-US |
|---|---|---|
| `theme.toggleToDark` | Ativar tema escuro | Switch to dark theme |
| `theme.toggleToLight` | Ativar tema claro | Switch to light theme |
| `categories.clothing` | Vestuário | Clothing |
| `control.datePicker` | Escolher data | Choose date |
| `validation.dateInvalid` | Informe uma data válida | Enter a valid date |
| `wishlist.form.category` | Categoria | Category |

Removida: `wishlist.urlHint`, se não tiver outro uso.
