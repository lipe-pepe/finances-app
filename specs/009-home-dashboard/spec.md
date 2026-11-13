# Feature Specification: Tela Home com o resumo do mês

**Feature Branch**: `009-home`

**Created**: 2026-11-13

**Status**: Draft

**Input**: User description: "Nova tela Home: página inicial com o resumo do mês. Referência visual
aprovada: docs/design/home/ (canvas Rodada 6 — Home). A Home passa a ser a página inicial após o
login (hoje é o Controle). Cabeçalho: os links Planejamento e Controle saem; ficam o nome finances,
o seletor de idioma e o avatar. Topo: abas Casal e Individual no canto direito (só visual nesta
feature; Individual selecionada). Abaixo, um select de mês no formato 'Novembro de 2026', que
sempre carrega no mês atual. Mês que já passou é considerado fechado e mostra FECHADO ao lado do
select. O select lista a partir do primeiro mês em que há plano do usuário até o mês atual. Painel
do mês igual ao do Controle, sem o select de categoria: barra de uso por parte (filtra por parte),
Disponível em destaque, Gasto, Limite, Usado e o gráfico de gastos por dia com o limite de cada
parte. Ao lado, formulário de registrar gasto igual ao do Controle, mas com o campo Parte como
select (o Controle também passa a usar o select e o formulário é compartilhado). No celular, o
formulário abre pelo botão fixo 'Registrar gasto'. Mês fechado: no lugar do formulário, o aviso
'Este mês está fechado. Os gastos são registrados só no mês atual.' e um botão para ir ao mês atual.
Mês sem planejamento: no lugar do painel e do formulário, 'Faça o planejamento de <mês>' e o botão
Planejar, que leva ao Planejamento. Embaixo, dois links lado a lado (empilhados no celular):
'Acessar planejamento' e 'Ver controle completo'. Textos em pt-BR e en-US, valores na moeda do
perfil. Fora de escopo: comportamento das abas Casal e Individual; lista de gastos e select de
categoria na Home."

**Depends on**: `specs/008-i18n-currency` (idiomas, moeda do perfil, cabeçalho com seletor de
idioma), `specs/006-present-moment-parts` e `specs/007-planning-adjustments` (partes do Momento
Presente, barra de uso e gráfico do Controle), `specs/003-spending-control` (registro de gastos
realizados).

## Clarifications

### Session 2026-11-13

- Q: Esta feature passa a ter planejamento por mês ou mantém o planejamento único por usuário? →
  A: Planejamento por mês, nesta feature: cada mês tem sua receita, divisão e gastos planejados, e
  um mês novo começa sem planejamento.

**Visual reference**: [`docs/design/home/`](../../docs/design/home/README.md) — telas do mês
atual, mês fechado, mês sem planejamento e celular.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver o resumo do mês atual ao entrar (Priority: P1)

Ao entrar na plataforma, o usuário cai na Home e vê, sem precisar navegar, como está o mês atual:
quanto ainda tem disponível, quanto já gastou, o limite, o percentual usado, a barra de uso
dividida pelas partes do Momento Presente e o gráfico de gastos por dia com o limite de cada parte.
Ele pode tocar numa parte para ver só os números dela.

**Why this priority**: é a razão de existir da Home — a informação mais consultada fica na
primeira tela, sem cliques.

**Independent Test**: entrar com um usuário que tem planejamento e gastos no mês atual e conferir
que a Home é a primeira tela, que o mês selecionado é o atual e que Disponível, Gasto, Limite,
Usado, barra de uso e gráfico batem com a página Controle (com "Todos" selecionado).

**Acceptance Scenarios**:

1. **Given** um usuário logado, **When** ele entra na plataforma ou abre o endereço inicial,
   **Then** é levado à Home, e não mais ao Controle.
2. **Given** a Home aberta, **When** ela carrega, **Then** o select de mês mostra o mês atual (ex.:
   "Novembro de 2026"), sem o selo FECHADO.
3. **Given** um usuário com planejamento e gastos no mês atual, **When** a Home é exibida, **Then**
   mostra a barra de uso por parte, o Disponível em destaque, Gasto, Limite, Usado e o gráfico de
   gastos por dia com o limite tracejado de cada parte, com os mesmos valores da página Controle
   sem filtro de categoria.
4. **Given** a Home exibida, **When** o usuário ativa uma parte na barra de uso ou na legenda,
   **Then** Disponível, Gasto, Limite, Usado e o gráfico passam a considerar só essa parte; ativar
   de novo volta ao Momento Presente inteiro.
5. **Given** um gasto acima do limite, **When** a Home é exibida, **Then** o Disponível aparece
   negativo, em destaque de alerta, com o texto "Acima do limite em <valor>" (não só pela cor).
6. **Given** a Home exibida, **When** o usuário procura a lista de gastos ou o filtro de categoria,
   **Then** eles não estão na Home (continuam só no Controle).

---

### User Story 2 - Registrar um gasto pela Home (Priority: P1)

Ao lado do painel, o usuário encontra o formulário de registrar gasto (nome, valor, categoria,
parte e data) e registra o gasto sem sair da Home. A parte é escolhida num seletor. No celular, um
botão fixo "Registrar gasto" no rodapé abre o mesmo formulário num painel. O formulário é o mesmo do
Controle, que também passa a escolher a parte num seletor.

**Why this priority**: registrar gastos é a ação mais frequente; tê-la na primeira tela reduz o
caminho para quase zero.

**Independent Test**: registrar um gasto pela Home no desktop e no celular e conferir que ele
aparece no painel da Home e na lista do Controle; conferir que o Controle usa o mesmo formulário,
com a parte num seletor.

**Acceptance Scenarios**:

1. **Given** a Home no mês atual em tela larga, **When** ela é exibida, **Then** o formulário
   "Registrar gasto" aparece ao lado do painel, com Nome do gasto, Valor (com o símbolo da moeda
   do perfil), Categoria, Parte (um seletor com Gastos Essenciais, Educação e Livre) e Data
   (padrão hoje, só dias do mês atual).
2. **Given** o formulário preenchido corretamente, **When** o usuário toca em "Adicionar gasto",
   **Then** o gasto é registrado, o painel e o gráfico da Home se atualizam e o formulário volta
   ao estado inicial com a data de hoje.
3. **Given** o formulário com dados inválidos, **When** o usuário tenta registrar, **Then** as
   mesmas mensagens de validação do Controle aparecem e nada é registrado.
4. **Given** uma tela estreita (celular), **When** a Home é exibida, **Then** o formulário não fica
   na página; um botão fixo "Registrar gasto" no rodapé abre o formulário num painel, que fecha ao
   registrar, no X ou ao tocar fora.
5. **Given** a página Controle, **When** o formulário de registrar ou editar gasto é exibido,
   **Then** a Parte também é escolhida num seletor, com o mesmo comportamento da Home.

---

### User Story 3 - Consultar meses anteriores (Priority: P2)

O usuário escolhe no select um mês que já passou e vê o painel daquele mês. Um selo "FECHADO"
aparece ao lado do select, e o formulário dá lugar a um aviso de que só se registram gastos no mês
atual, com um botão para voltar a ele.

**Why this priority**: acompanhar a evolução mês a mês é útil, mas o mês atual vem primeiro.

**Independent Test**: com um usuário que tem histórico de meses anteriores, escolher um mês
passado, conferir os números daquele mês, o selo FECHADO, o aviso no lugar do formulário e o botão
de voltar ao mês atual.

**Acceptance Scenarios**:

1. **Given** a Home, **When** o usuário abre o select de mês, **Then** ele lista do primeiro mês
   em que o usuário tem planejamento até o mês atual, do mais recente para o mais antigo, no
   formato "<Mês> de <ano>" no idioma atual.
2. **Given** o select de mês, **When** o usuário escolhe um mês anterior ao atual, **Then** o
   painel mostra os gastos e os limites daquele mês e o selo "FECHADO" aparece ao lado do select.
3. **Given** um mês fechado selecionado, **When** a Home é exibida, **Then** no lugar do formulário
   aparece o aviso "Este mês está fechado. Os gastos são registrados só no mês atual." e o botão
   "Ir para <mês atual>"; não é possível registrar gasto naquele mês.
4. **Given** o aviso de mês fechado, **When** o usuário toca em "Ir para <mês atual>", **Then** a
   Home volta para o mês atual, sem o selo, com o formulário.
5. **Given** um mês fechado selecionado, **When** o usuário recarrega a página ou volta à Home mais
   tarde, **Then** a Home abre de novo no mês atual.

---

### User Story 4 - Ser convidado a planejar um mês novo (Priority: P2)

Quando o mês selecionado ainda não tem planejamento, a Home não mostra painel nem formulário: mostra
a mensagem "Faça o planejamento de <mês>" e um botão "Planejar", que leva ao Planejamento.

**Why this priority**: sem planejamento não há limite para comparar; orientar o usuário a planejar
evita uma tela vazia ou com números sem sentido.

**Independent Test**: com um usuário sem planejamento para o mês atual, abrir a Home e conferir a
mensagem com o nome do mês, a ausência do painel e do formulário e o botão Planejar levando ao
Planejamento.

**Acceptance Scenarios**:

1. **Given** um mês sem planejamento selecionado, **When** a Home é exibida, **Then** no lugar do
   painel e do formulário aparece "Faça o planejamento de <mês>" (ex.: "Faça o planejamento de
   dezembro") e o botão "Planejar".
2. **Given** a mensagem de mês sem planejamento, **When** o usuário toca em "Planejar", **Then** é
   levado à página Planejamento.
3. **Given** um mês sem planejamento, **When** a Home é exibida, **Then** os links "Acessar
   planejamento" e "Ver controle completo" continuam visíveis.
4. **Given** o mês atual sem planejamento, **When** o usuário cadastra o primeiro ganho no
   Planejamento e volta à Home, **Then** a Home mostra o painel e o formulário do mês atual.
5. **Given** o Planejamento aberto, **When** ele é exibido, **Then** indica o mês que está sendo
   planejado (o mês atual), e ganhos, divisões, gastos planejados e metas cadastrados ali valem só
   para esse mês.
6. **Given** um mês fechado, **When** o usuário o consulta na Home, **Then** os limites são os do
   planejamento daquele mês, inalterados por mudanças feitas depois no mês atual.

---

### User Story 5 - Navegar pela Home (Priority: P2)

O cabeçalho deixa de ter os links Planejamento e Controle. A navegação passa a ser pela Home: dois
atalhos no fim da página, "Acessar planejamento" e "Ver controle completo". O nome "finances" no
cabeçalho leva de volta à Home.

**Why this priority**: sem os links no cabeçalho, os atalhos da Home e o nome da plataforma são os
caminhos para as outras páginas; precisam existir junto com a mudança do cabeçalho.

**Independent Test**: em todas as páginas logadas, conferir que o cabeçalho tem só "finances",
seletor de idioma e avatar; a partir da Home, chegar ao Planejamento e ao Controle pelos atalhos e
voltar à Home pelo nome da plataforma.

**Acceptance Scenarios**:

1. **Given** qualquer página logada, **When** o cabeçalho é exibido, **Then** ele mostra o nome
   "finances" com o ícone de carteira, o seletor de idioma e o avatar, sem os links Planejamento e
   Controle.
2. **Given** qualquer página logada, **When** o usuário toca no nome "finances", **Then** é levado
   à Home.
3. **Given** a Home, **When** ela é exibida, **Then** no fim da página aparecem "Acessar
   planejamento" e "Ver controle completo", lado a lado em telas largas e empilhados no celular,
   levando ao Planejamento e ao Controle.

---

### User Story 6 - Abas Casal e Individual (Priority: P3)

No topo da Home, no canto direito, ficam as abas "Casal" e "Individual", com Individual
selecionada. Nesta feature elas são só visuais: trocar de aba não muda nenhum dado.

**Why this priority**: prepara a interface para uma funcionalidade futura, sem comportamento agora.

**Independent Test**: conferir as duas abas, Individual selecionada ao abrir, e que tocar em Casal
apenas muda a aba destacada, sem alterar painel, formulário ou select de mês.

**Acceptance Scenarios**:

1. **Given** a Home, **When** ela é exibida, **Then** as abas "Casal" e "Individual" aparecem no
   canto direito, acima do select de mês, com Individual selecionada.
2. **Given** as abas, **When** o usuário escolhe Casal, **Then** só o destaque da aba muda; os
   números, o formulário e o mês continuam os mesmos.
3. **Given** um usuário de teclado ou leitor de tela, **When** ele chega às abas, **Then** elas são
   anunciadas como abas, com a selecionada indicada.

### Edge Cases

- **Virada do mês com planejamento anterior**: o mês novo começa sem planejamento; a Home mostra
  "Faça o planejamento de <mês>" e o Controle, sem limites, mostra Limite zerado até o usuário
  planejar.
- **Mês atual sem planejamento, mas com gastos realizados** (ex.: registrados pelo Controle antes de
  planejar): a Home mostra a mensagem de planejar; os gastos continuam no Controle e entram no
  painel assim que o mês for planejado.
- **Usuário novo, sem nenhum planejamento**: o select tem só o mês atual e a Home mostra a mensagem
  de planejar o mês atual.
- **Virada do mês**: no primeiro acesso de um mês novo, a Home abre nesse mês; o mês anterior passa
  a aparecer como fechado.
- **Mês atual com planejamento, mas sem nenhum gasto**: o painel mostra Gasto zerado, Disponível
  igual ao Limite e o gráfico sem curvas além das linhas de limite.
- **Mês fechado sem nenhum gasto**: o painel mostra os limites daquele mês com Gasto zerado.
- **Data do formulário**: só aceita dias do mês atual, como no Controle; com a Home aberta na
  virada do mês, a validação usa o "hoje" do momento do registro.
- **Falha ao registrar** (ex.: sem conexão): mesma mensagem do Controle; o que foi digitado é
  mantido.
- **Endereço antigo do Controle como página inicial**: quem tinha o Controle salvo continua
  abrindo o Controle normalmente; só o destino padrão após o login e o endereço inicial mudam.
- **Idioma e moeda**: nomes dos meses, textos, separadores e símbolo seguem o idioma e a moeda do
  perfil (feature 008); a mensagem de mês sem planejamento usa o nome do mês no idioma atual.
- **Telas a partir de 360 px**: atalhos empilhados, formulário no painel do rodapé, nada rola na
  horizontal.

## Requirements *(mandatory)*

### Functional Requirements

**Página inicial e navegação**

- **FR-001**: Após o login e ao abrir o endereço inicial da plataforma, o usuário MUST ser levado
  à Home (antes era o Controle).
- **FR-002**: O cabeçalho de todas as páginas logadas MUST mostrar apenas o nome "finances" com o
  ícone de carteira, o seletor de idioma e o avatar; os links Planejamento e Controle MUST NOT
  aparecer no cabeçalho.
- **FR-003**: O nome "finances" no cabeçalho MUST levar à Home.
- **FR-004**: A Home MUST ter, no fim da página, os atalhos "Acessar planejamento" (leva ao
  Planejamento) e "Ver controle completo" (leva ao Controle), lado a lado em telas largas e
  empilhados em telas estreitas, sempre visíveis em qualquer estado da Home.

**Topo: abas e mês**

- **FR-005**: A Home MUST mostrar as abas "Casal" e "Individual" no canto direito do topo, acima do
  select de mês, com "Individual" selecionada ao abrir. Trocar de aba MUST NOT alterar nenhum dado
  exibido nesta feature.
- **FR-006**: A Home MUST ter um select de mês no formato "<Mês> de <ano>" no idioma atual (ex.:
  "Novembro de 2026" / "November 2026"), que MUST abrir sempre no mês atual (inclusive ao
  recarregar ou voltar à Home).
- **FR-007**: O select MUST listar os meses do primeiro mês em que o usuário tem planejamento até o
  mês atual, do mais recente para o mais antigo. Sem nenhum planejamento, MUST listar só o mês
  atual.
- **FR-008**: Um mês anterior ao atual MUST ser tratado como fechado e, quando selecionado, MUST
  exibir o selo "FECHADO" ao lado do select.

**Painel do mês**

- **FR-009**: Para um mês com planejamento, a Home MUST mostrar o mesmo painel do Controle sem o
  filtro de categoria: barra de uso por parte com a legenda que ativa uma parte, Disponível em
  destaque, Gasto, Limite, Usado e o gráfico de gasto acumulado por dia de cada parte com a linha
  de limite tracejada de cada parte.
- **FR-010**: Os valores do painel MUST considerar todos os gastos realizados do mês selecionado
  (todas as categorias) e os limites do planejamento daquele mês.
- **FR-011**: Ativar uma parte MUST restringir Disponível, Gasto, Limite, Usado e o gráfico a essa
  parte; ativá-la de novo MUST voltar ao Momento Presente inteiro. Trocar de mês MUST desativar a
  parte ativa.
- **FR-012**: Disponível negativo MUST aparecer em destaque de alerta com o texto "Acima do limite
  em <valor>", com ícone (não só pela cor).
- **FR-013**: A Home MUST NOT mostrar a lista de gastos nem o filtro de categoria.

**Registro de gastos**

- **FR-014**: Com o mês atual selecionado e planejado, a Home MUST mostrar o formulário de registrar
  gasto ao lado do painel em telas largas, com os mesmos campos, regras e mensagens do Controle
  (nome, valor, categoria, parte e data restrita ao mês atual).
- **FR-015**: No formulário de registrar ou editar gasto realizado, a Parte MUST ser escolhida num
  seletor com Gastos Essenciais, Educação e Livre, tanto na Home quanto no Controle; o formulário
  MUST ser o mesmo nas duas páginas.
- **FR-016**: Em telas estreitas, a Home MUST mostrar um botão fixo "Registrar gasto" no rodapé que
  abre o formulário num painel, como no Controle.
- **FR-017**: Um gasto registrado pela Home MUST atualizar o painel e o gráfico da Home e aparecer no
  Controle.
- **FR-018**: Com um mês fechado selecionado, a Home MUST mostrar, no lugar do formulário (e do
  botão fixo no celular), o aviso "Este mês está fechado. Os gastos são registrados só no mês
  atual." e o botão "Ir para <mês atual>", que seleciona o mês atual.

**Mês sem planejamento**

- **FR-019**: Para um mês sem planejamento, a Home MUST mostrar, no lugar do painel e do
  formulário, a mensagem "Faça o planejamento de <mês>" (nome do mês no idioma atual) e o botão
  "Planejar", que leva ao Planejamento.

**Planejamento por mês**

- **FR-020**: O planejamento MUST passar a ser por mês: cada mês de cada usuário tem seus próprios
  ganhos (receita), divisão entre Momento Presente e Momento Futuro, divisão do Momento Presente em
  partes, gastos planejados e metas.
- **FR-021**: Um mês MUST ser considerado "com planejamento" quando tem ao menos um ganho
  cadastrado; sem nenhum ganho, o mês está "sem planejamento". Um mês novo MUST começar sem
  planejamento (nada é copiado automaticamente do mês anterior).
- **FR-022**: A página Planejamento MUST planejar sempre o mês atual e mostrar o nome desse mês
  (ex.: "Planejamento de novembro de 2026"); tudo o que o usuário cadastra ou altera ali MUST valer
  só para o mês atual.
- **FR-023**: O planejamento de meses fechados MUST permanecer como estava quando o mês fechou e
  MUST NOT poder ser alterado; é ele que define os limites exibidos na Home para aquele mês.
- **FR-024**: O Controle e a Home MUST usar, para o mês atual, os limites do planejamento do mês
  atual; para um mês fechado, a Home MUST usar o planejamento daquele mês.
- **FR-025**: O planejamento que cada usuário já tem hoje MUST ser preservado: ele passa a valer
  para cada mês desde o primeiro mês em que o usuário registrou algum dado (ganho, gasto planejado,
  meta ou gasto realizado) até o mês atual, para que o histórico da Home mostre esses meses com os
  limites que estavam em vigor.

**Idioma, moeda e acessibilidade**

- **FR-026**: Todos os textos da Home MUST existir em pt-BR e en-US e todos os valores MUST usar a
  moeda do perfil, conforme a feature 008.
- **FR-027**: A Home MUST funcionar nos temas claro e escuro, a partir de 360 px de largura, com
  alvos de toque de no mínimo 44 × 44 px; as abas MUST ser anunciadas como abas e o select de mês
  e o formulário MUST ser operáveis por teclado; o gráfico MUST ter resumo em texto para leitores
  de tela, como no Controle.

### Key Entities

- **Mês de referência**: o mês exibido na Home (mês e ano). É "atual" quando corresponde ao mês de
  hoje (no fuso da aplicação) e "fechado" quando é anterior. Não é guardado: a Home sempre abre no
  mês atual.
- **Planejamento do mês**: pertence a um usuário e a um mês (mês e ano). Reúne os ganhos (receita),
  a divisão entre Momento Presente e Momento Futuro, a divisão do Momento Presente em partes, os
  gastos planejados e as metas daquele mês. Só o do mês atual é editável; os de meses fechados são
  só leitura. Um mês sem nenhum ganho está "sem planejamento".
- **Gasto realizado**: já existente (feature 003/006); a Home lê os do mês selecionado e registra
  novos no mês atual.
- **Visão (Casal / Individual)**: só visual nesta feature; não é guardada.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% dos logins, a primeira tela é a Home no mês atual.
- **SC-002**: O usuário vê o Disponível do mês atual em 0 interações após entrar.
- **SC-003**: O usuário registra um gasto pela Home em até 30 segundos, sem trocar de página.
- **SC-004**: Para o mês atual sem filtro de parte, Disponível, Gasto, Limite e Usado da Home são
  idênticos aos do Controle com "Todos" em 100% dos casos.
- **SC-005**: Em 100% dos meses fechados selecionados, o selo FECHADO aparece e nenhum gasto pode
  ser registrado naquele mês.
- **SC-006**: Em 100% dos meses sem planejamento, o usuário chega ao Planejamento em 1 toque a partir
  da Home.
- **SC-007**: Planejamento e Controle são alcançáveis em 1 toque a partir da Home, e a Home em 1
  toque a partir de qualquer página logada.
- **SC-008**: Todas as telas da Home (mês atual, fechado, sem planejamento; desktop e celular)
  funcionam a partir de 360 px, nos temas claro e escuro, nos dois idiomas, sem rolagem horizontal.

## Assumptions

- O visual segue a referência aprovada em `docs/design/home/`; divergências serão registradas no
  plano.
- "Hoje" e "mês atual" usam o fuso da aplicação (`America/Sao_Paulo`), como no Controle.
- O painel da Home é o mesmo do Controle e deve ser reutilizado, não redesenhado; o mesmo vale para
  o formulário, que passa a ser compartilhado.
- O Controle continua mostrando só o mês atual; seleção de mês no Controle e no Planejamento está
  fora do escopo.
- Planejar meses futuros (antes de o mês começar) está fora do escopo: o Planejamento sempre edita
  o mês atual.
- Copiar o planejamento do mês anterior para um mês novo está fora do escopo desta feature (fica
  como melhoria futura); o usuário cadastra o mês novo a partir do zero.
- Gastos realizados de meses anteriores não podem ser criados, editados ou apagados pela Home.
- A escolha de mês na Home não vai para o endereço e não é lembrada (FR-006).
- O planejamento migrado (FR-025) repete o planejamento atual em todos os meses desde o primeiro
  dado do usuário; os limites históricos ficam iguais aos de hoje, que é o que o usuário de fato
  tinha.
- Fora de escopo: comportamento das abas Casal e Individual; lista de gastos e filtro de categoria
  na Home; seleção de mês no Controle e no Planejamento; planejar meses futuros; copiar o mês
  anterior.
