# Home — referência aprovada

Design aprovado em 2026-11-13 no canvas do Claude Design (privado), linha "Rodada 6 — Home":
https://claude.ai/artifact/9CDXzFGVkqbMdR34A3ByUQ

Esta pasta guarda uma **cópia fixa** das telas aprovadas, para que a spec, o plano e os testes da
feature apontem para uma versão que não muda. O canvas continua sendo a referência viva.

Os arquivos em [`screens/`](screens/) são protótipos no formato `.dc.html` do canvas: servem como
referência visual e de estrutura e **não** são código para copiar (dependem do runtime do canvas).
Os dados neles são fictícios. A parte Educação que aparece nas telas saiu na feature 014 (FR-026): o Momento Presente tem só Gastos Essenciais e Livre. Tokens, cores das partes, ícones e regras gerais de visual são os de
[`../redesign/README.md`](../redesign/README.md) e do tema em `src/app/globals.css`.

| Arquivo | Tela |
|---|---|
| `Home.dc.html` | Home no mês atual (prop `scenario`: `mês atual`, `mês fechado`, `sem planejamento`; `dark` para o tema escuro; `sheetOpen` abre o formulário no celular) |
| `HomeClosed.dc.html` | Home aberta num mês que já passou (FECHADO) |
| `HomeNoPlan.dc.html` | Home num mês novo ainda sem planejamento |
| `HomeMobile.dc.html` | Home em 390 px |

## O que a tela mostra

- **Cabeçalho**: `finances` com o ícone de carteira rosa, seletor de idioma e avatar. Os links
  Planejamento e Controle **saem** do cabeçalho.
- **Topo**: abas **Casal** e **Individual** no canto direito (só a aparência nesta etapa;
  Individual selecionada) e, abaixo, o select do mês no formato "Novembro de 2026". Mês que já
  passou mostra o selo **FECHADO** ao lado do select.
- **Painel do mês**: igual ao do Controle, **sem** o select de categoria — barra de uso por parte
  com a legenda que filtra por parte, **Disponível** em destaque (com "Acima do limite em…"
  quando negativo), Gasto, Limite e Usado, e o gráfico de gasto acumulado por dia com o limite
  tracejado de cada parte.
- **Formulário "Registrar gasto"** na coluna da direita, igual ao do Controle, com o campo
  **Parte** como select. No celular, abre pelo botão fixo "Registrar gasto".
- **Sem lista de gastos** na Home (fica só no Controle).
- **Atalhos**: "Acessar planejamento" e "Ver controle completo", lado a lado (empilhados no
  celular).

## Estados

| Estado | O que muda |
|---|---|
| Mês atual com planejamento | Painel e formulário completos |
| Mês fechado | Selo FECHADO; no lugar do formulário, o aviso "Este mês está fechado. Os gastos são registrados só no mês atual." e o botão "Ir para <mês atual>" |
| Mês sem planejamento | No lugar do painel e do formulário, "Faça o planejamento de <mês>" e o botão **Planejar**, que leva ao Planejamento |

## Escolhas do design a confirmar na spec

- O select de mês lista o mês atual e os 5 anteriores (sem meses futuros).
- No mês sem planejamento não há formulário de registro.
- O mês na mensagem fica em minúsculas, no meio da frase ("Faça o planejamento de dezembro").
- As abas Casal e Individual ainda não têm comportamento.

## Divergências da implementação (feature 009)

- O cartão "Faça o planejamento de <mês>" não tem a frase de apoio do canvas ("Defina a receita do
  mês…"): a spec pede só a mensagem e o botão Planejar.
- O mês fechado que nunca foi planejado (clarificação da spec) não tem tela no canvas: mostra o selo
  FECHADO e o aviso "Este mês não foi planejado.", sem botão.
- O gráfico, a barra por parte e o resumo são os componentes reais do Controle (não a versão
  simplificada do canvas), como pedido na aprovação do design.
- O select de mês e o campo Parte usam o `Select` do shadcn/ui do app, e os ícones dos atalhos são os
  do lucide usados no restante da plataforma.
