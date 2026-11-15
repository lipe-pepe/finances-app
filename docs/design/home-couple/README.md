# Home do casal — referência aprovada

Design aprovado em 2026-11-14 no canvas do Claude Design (privado), linha "Rodada 7 — Home do casal":
https://claude.ai/artifact/9CDXzFGVkqbMdR34A3ByUQ

Esta pasta guarda uma **cópia fixa** das telas aprovadas, para que a spec, o plano e os testes da
feature apontem para uma versão que não muda. O canvas continua sendo a referência viva.

Os arquivos em [`screens/`](screens/) são protótipos no formato `.dc.html` do canvas: servem como
referência visual e de estrutura e **não** são código para copiar (dependem do runtime do canvas).
Os dados neles são fictícios. Tokens, cores, ícones e regras gerais de visual são os de
[`../redesign/README.md`](../redesign/README.md) e do tema em `src/app/globals.css`. A Home
individual está em [`../home/README.md`](../home/README.md).

| Arquivo | Tela |
|---|---|
| `Home.dc.html` | Componente da Home com as duas abas (prop `view`: `individual` ou `casal`; `scenario`: `mês atual`, `mês fechado`, `sem planejamento`; `dark`; `sheetOpen`). Substitui o `Home.dc.html` de `../home/screens/` |
| `HomeCouple.dc.html` | Home aberta na aba Casal, mês atual |
| `HomeCoupleMobile.dc.html` | Home na aba Casal em 390 px |

## O que muda nas duas abas

- **Topo**: uma linha só, com o select do mês (e o selo **FECHADO**) à **esquerda** e as abas
  **Casal** e **Individual** à **direita**, com o máximo de espaço entre eles (quebra de linha em telas
  estreitas). O select sai de dentro da aba e vale para as duas; o funcionamento não muda.
- **Abas**: Casal com ícone de coração e Individual com ícone de pessoa, só em traço (spec 011).

## O que a aba Casal mostra (com casal formado)

- **Casal**: avatares sobrepostos e os nomes **só com o primeiro nome**: "Ana e Bruno" (não
  "Ana Souza e Bruno Lima").
- **Avisos**: acima do painel, um aviso por pessoa que passou do próprio limite:
  "<Nome> gastou R$ X além do planejado." Ninguém acima do limite → nenhum aviso.
- **Painel do mês**: o mesmo da aba Individual, no mesmo estilo, com **Pessoa 1**, **Pessoa 2** e
  **Juntos** no lugar das partes:
  - barra de uso com um trecho por pessoa (Juntos = a barra inteira);
  - legenda que filtra: "Ana 60%", "Bruno 40%", "Juntos 100%" (a fatia do limite de cada um);
  - **Disponível**, Gasto, Limite e Usado do casal (ou da pessoa filtrada);
  - gráfico de gasto acumulado por dia com uma linha por pessoa e uma de Juntos, cada uma com o seu
    limite tracejado.
- **Formulário "Registrar gasto do casal"**: igual ao da Individual (Nome, Valor, Categoria, Parte,
  Data). No celular, o botão fixo e o painel que sobe usam o mesmo título.
- **Atalhos**: "Acessar planejamento" e "Ver controle completo", como na Individual.
- Mês fechado e mês sem planejamento seguem os mesmos estados da Home individual.

## Regra do limite (não aparece na tela)

- Limite da pessoa = renda total da pessoa ÷ (renda total da pessoa + renda total do parceiro) ×
  gastos planejados do casal.
- Limite de Juntos = gastos planejados do casal.
- No exemplo: rendas de R$ 9.000 e R$ 6.000 e R$ 10.000 planejados → Ana R$ 6.000 (60%) e Bruno
  R$ 4.000 (40%). Bruno gastou R$ 4.550 → aviso de R$ 550,00.

## Escolhas do design a confirmar na spec

- O painel inteiro da Individual foi mantido (barra, legenda que filtra, Disponível, Gasto, Limite,
  Usado), e não só o gráfico.
- O formulário mantém o campo Parte com as partes individuais (Gastos Essenciais e Livre; a Educação saiu na feature 014).
- O formulário não tem campo "quem pagou".
- O aviso de quem passou do limite aparece mesmo com a legenda filtrada em outra pessoa.
- O estado sem parceiro ("Você ainda não tem um parceiro") continua o da spec 011 e não foi
  redesenhado.

## Divergências da implementação (feature 014)

A [spec 014](../../../specs/014-couple-home/spec.md) implementa esta tela com estas diferenças:

- **Sem "Ver controle completo" na aba Casal.** Só "Acessar planejamento", que leva ao fluxo do
  planejamento do casal. A lista de gastos do casal fica para uma feature futura.
- **Parte só com Gastos Essenciais e Livre.** A parte Educação saiu do projeto inteiro (as abas Casal
  e Individual, o planejamento e o Controle). Os gastos e a porcentagem dela passaram para Gastos
  Essenciais; a categoria "Educação" continua.
- **Juntos em cinza neutro** (`--couple-together`) no lugar do roxo do canvas, porque o roxo é uma das
  cores que uma pessoa pode escolher. O token tem contraste de 3:1 ou mais nos dois temas.
- **A regra do limite não usa as metas.** O limite de cada pessoa é a fatia proporcional à renda dela
  sobre os gastos essenciais e livres do planejamento do casal; as metas do Momento Futuro ficam fora.
- **O select do mês e o selo FECHADO** foram para a linha das abas e valem para Casal e Individual.

## Em aberto para a spec (respondido na spec 014)

As perguntas abaixo foram respondidas na spec; as respostas estão em
[`specs/014-couple-home/spec.md`](../../../specs/014-couple-home/spec.md) e na pesquisa
([`research.md`](../../../specs/014-couple-home/research.md)).


1. De quem é cada gasto do casal: de quem registrou ou de quem for escolhido no formulário?
2. De onde vem a renda total de cada pessoa (receita do Planejamento individual do mês?).
3. De onde vêm os gastos planejados do casal e para onde leva "Acessar planejamento" na aba Casal.
4. Os gastos do casal usam as partes individuais ou partes próprias do casal?
5. O gasto do casal aparece ou conta na aba Individual e no Controle de quem gastou?
   "Ver controle completo" leva a um Controle do casal?
6. Mês fechado ou sem planejamento: e se só um dos dois tiver planejado o mês?
7. Cada um vê os gastos do outro em detalhe ou só os totais?
8. Rendas somando zero: qual limite cada pessoa recebe?
