# Contract: Interface

**Feature**: `009-home-dashboard` | Referência: [`docs/design/home/`](../../../docs/design/home/README.md)

Tokens do tema, claro e escuro, 360 px, alvos ≥ 44 px, textos nos dois idiomas (Princípio VI, 008).

## Cabeçalho (`AppHeader`, todas as páginas logadas)

- Esquerda: `<Link>` para a Home com o ícone Wallet rosa + "finances".
- Direita: seletor de idioma e avatar. **Sem** links Planejamento/Controle.

## Home (`src/app/[lang]/page.tsx` → `HomeView`, cliente)

Ordem, de cima para baixo:

1. **Abas** Casal | Individual alinhadas à direita (`HomeViewTabs`), Individual selecionada.
2. **Select de mês** (`<Select>` do shadcn, rótulo acessível `home.monthLabel`, opções
   "Novembro de 2026"…) e, em mês fechado, o selo **FECHADO** ao lado (texto, não só cor).
3. **Conteúdo por status** (data-model.md):
   - `open`: `MonthOverview` à esquerda + `ActualExpenseForm` numa coluna à direita (≥ 720 px); no
     celular, `RegisterExpenseButton` fixo + painel (mesmos componentes do Controle).
   - `closed`: `MonthOverview` + no lugar do formulário um card com `home.closedNotice` ("Este mês
     está fechado. Os gastos são registrados só no mês atual.") e o botão `home.goToCurrent` ("Ir
     para Novembro de 2026"); sem botão fixo no celular.
   - `unplanned`: card com `planning.planMonth` ("Faça o planejamento de dezembro") e o link-botão
     `home.planButton` ("Planejar") para o Planejamento; sem painel, sem formulário.
   - `closedUnplanned`: card com `home.notPlanned` ("Este mês não foi planejado."), sem botão.
4. **Atalhos** (`<nav aria-label=home.shortcutsLabel>`): "Acessar planejamento" e "Ver controle
   completo", grid de 2 colunas ≥ 720 px, 1 coluna abaixo; sempre visíveis.

Carregando outro mês: o select fica desabilitado e o conteúdo mostra `aria-busy="true"` até a
resposta; erro → mensagem `errors.generic` e o select volta ao mês anterior.

## `MonthOverview` (cliente, extraído do Controle)

Barra de uso por parte com a legenda (botões que ativam a parte), resumo (Disponível em destaque,
"Acima do limite em…" com ícone, Gasto, Limite, Usado) e gráfico com o limite tracejado de cada
parte — idênticos ao Controle de hoje.

## Formulário de gasto realizado (Home e Controle)

Campo **Parte**: `PartSelect` (Select do shadcn com Gastos Essenciais, Educação e Livre, ponto de
cor + nome) no lugar dos três botões; rótulo "Parte"; mensagem de erro `validation.partRequired`
abaixo. Demais campos e regras iguais.
