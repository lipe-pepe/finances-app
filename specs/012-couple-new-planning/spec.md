# Feature Specification: Novo planejamento do casal

**Feature Branch**: `012-couple-new-planning`

**Created**: 2026-11-15

**Status**: Draft

**Input**: User description: "Fluxo de novo planejamento do casal (Receita, Gastos planejados,
Revisão), conforme o design aprovado em docs/design/new-planning/README.md. Regras que não estão no
design: cada tela só salva os dados ao clicar em salvar, para evitar requisições demais ao servidor
e deixar o uso da tela mais fluido. Para evitar a perda de dados, ao tentar sair de uma das telas de
planejamento com dados não salvos, deve aparecer um alerta avisando e perguntando se quer
confirmar; o mesmo vale para fechar a janela do navegador, com o alerta nativo dele. A cor dos
usuários ainda não existe: por enquanto, os dois usuários ficam com o cinza padrão (a cor virá em
uma próxima tarefa). Ao clicar em Salvar em uma das etapas, os dados são salvos; enquanto são
salvos, o botão fica em carregamento; ao salvar com sucesso, a tela recarrega na próxima etapa. Ao
clicar em Confirmar na etapa de Revisão, o usuário é levado para a Home."

**Design**: [`docs/design/new-planning/README.md`](../../docs/design/new-planning/README.md) (telas em
`docs/design/new-planning/screens/`).

**Depends on**: `specs/011-couple-planning` (o casal formado), `specs/010-monthly-planning`
(planejamento por mês), `specs/009-home-dashboard` (Home e o estado "sem planejamento"),
`specs/005-user-profile` (nome e avatar), `specs/008-i18n-currency` (idiomas e moeda).

## Clarifications

### Session 2026-11-15

- Q: Qual mês o casal planeja? → A: O mês atual, com a renda do mês anterior (como o Planejamento
  individual da spec 010); ex.: em novembro, "Planejamento de novembro" com a renda de outubro.
- Q: De onde vêm os itens de Pendências, Lista de desejos e Metas do casal? → A: As listas ainda não
  existem; os botões ficam escondidos nesta feature e a escolha de itens dessas listas vira uma
  feature futura.
- Q: A renda, os gastos e as metas do casal ficam separados do Planejamento individual ou usam os
  mesmos dados? → A: A renda é compartilhada: a renda de cada pessoa no fluxo é a renda do
  Planejamento individual dela no mês planejado (editar em um lugar muda no outro); os gastos e as
  metas do casal ficam separados do Planejamento individual.
- Q: O parceiro pode criar, editar e apagar as fontes de renda do Planejamento individual do outro
  pelo fluxo do casal? → A: Sim: qualquer um dos dois edita a renda dos dois, e o Planejamento
  individual do outro muda junto.
- Q: Se os dados da etapa mudarem em outro lugar com a tela aberta, o que acontece ao salvar? → A:
  Vale o último que salvar: a etapa fica igual à tela de quem salvou, mesmo apagando o que o outro
  fez.
- Q: O que esta feature muda na aba Casal da Home para dar acesso ao fluxo? → A: Abaixo do casal,
  um bloco simples: sem planejamento confirmado no mês atual, "Faça o planejamento de <mês>" e o
  botão Planejar; com planejamento confirmado, o atalho "Acessar planejamento".

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar a renda do casal (Priority: P1)

Um dos dois abre o novo planejamento do casal e cai na etapa 1, Receita. Vê o título "Planejamento
de <mês planejado>", o indicador das três etapas e um bloco por pessoa, onde registra as fontes de
renda que cada um recebeu no mês anterior ao planejado. Abaixo dos blocos, vê a renda total do casal
e a proporção de cada um. Nada vai para o servidor enquanto ele preenche; ao tocar em **Salvar**, a
renda é salva e a tela abre na etapa 2.

**Why this priority**: a renda define a proporção de cada pessoa e é a base da divisão; sem ela o
resto do fluxo não faz sentido.

**Independent Test**: com um casal formado e um mês sem planejamento do casal, abrir o fluxo,
registrar fontes de renda para as duas pessoas, conferir os totais e a proporção, salvar e conferir
que a etapa 2 abre e que, ao voltar à etapa 1, os dados estão lá.

**Acceptance Scenarios**:

1. **Given** um casal formado e um mês sem planejamento do casal, **When** um dos dois abre o fluxo,
   **Then** vê a etapa Receita com o título "Planejamento de <mês planejado>", o subtítulo "Registre
   a renda que cada um recebeu em <mês anterior>", a faixa verde de destaque, um bloco por pessoa
   (com o avatar de contorno cinza e o primeiro nome) e o card "Renda total do casal".
2. **Given** a etapa Receita, **When** o usuário preenche Nome do ganho e Valor em um dos blocos e
   toca em **Adicionar**, **Then** a fonte de renda entra na lista daquela pessoa, a "Receita total"
   dela, a renda total do casal e a barra de proporção se atualizam na hora, e nada é enviado ao
   servidor ainda.
3. **Given** uma fonte de renda na lista, **When** o usuário toca em **Editar**, muda Nome e Valor e
   toca em **Salvar** do item, **Then** o item muda na lista; **When** toca em **Cancelar**, **Then**
   o item volta ao que era. **When** toca em **Apagar**, **Then** o item sai da lista.
4. **Given** um bloco sem fontes de renda, **When** ele é exibido, **Then** mostra "Nenhuma fonte de
   renda registrada." e "Receita total" zerada.
5. **Given** rendas de R$ 9.000,00 (Ana) e R$ 6.000,00 (Bruno), **When** a etapa é exibida, **Then**
   a renda total do casal é R$ 15.000,00 e a legenda mostra "Ana 60% · R$ 9.000,00" e
   "Bruno 40% · R$ 6.000,00".
6. **Given** dados preenchidos na etapa, **When** o usuário toca em **Salvar** da etapa, **Then** o
   botão entra em carregamento (e não aceita um segundo toque) até a resposta; com sucesso, a tela
   abre na etapa Gastos planejados, com a etapa Receita marcada como concluída.
7. **Given** o salvamento falhou, **When** a resposta chega, **Then** o usuário continua na etapa
   Receita com tudo o que preencheu, vê uma mensagem de erro e pode tentar de novo.
8. **Given** a renda total do casal é zero, **When** o usuário toca em **Salvar** da etapa, **Then**
   nada é salvo e uma mensagem pede ao menos uma fonte de renda.

---

### User Story 2 - Registrar os gastos planejados do casal (Priority: P1)

Na etapa 2, Gastos planejados, o usuário registra os gastos essenciais e livres (Momento Presente) e
as metas (Momento Futuro) do casal para o mês planejado, vendo os totais de cada grupo. Como na
etapa 1, tudo fica só na tela até tocar em **Salvar**, que salva e abre a Revisão.

**Why this priority**: é o que o casal vai gastar; junto com a renda, forma o planejamento.

**Independent Test**: com a etapa 1 salva, registrar itens nos três grupos, conferir os totais,
salvar e conferir que a Revisão abre com esses valores.

**Acceptance Scenarios**:

1. **Given** a etapa Receita salva, **When** a etapa Gastos planejados abre, **Then** o usuário vê o
   subtítulo "Registre os gastos planejados do casal para <mês planejado>.", o card Momento Presente
   (faixa laranja) com os grupos Gastos essenciais (ponto laranja) e Gastos livres (ponto roxo) e o
   card Momento Futuro (faixa azul) com o grupo Metas (ponto azul).
2. **Given** um grupo de gastos, **When** o usuário preenche Nome, Valor e Categoria e toca em
   **Adicionar**, **Then** o item entra na lista do grupo com o ícone da categoria, e o total do
   grupo se atualiza; nas Metas, a Categoria é opcional e a meta sem categoria aparece com o ícone
   de alvo cinza.
3. **Given** um item na lista, **When** o usuário toca em **Editar**, **Then** pode mudar só Nome e
   Valor (a categoria não muda), com **Cancelar** e **Salvar** do item; **When** toca em **Apagar**,
   **Then** o item sai da lista e o total se atualiza.
4. **Given** um grupo vazio, **When** ele é exibido, **Then** mostra a frase de lista vazia do grupo
   (ex.: "Nenhum gasto essencial registrado.") e total zerado.
5. **Given** a etapa preenchida, **When** o usuário toca em **Salvar** da etapa, **Then** o botão
   fica em carregamento até a resposta; com sucesso, a tela abre na etapa Revisão, com as etapas 1 e
   2 marcadas como concluídas. Com falha, o usuário fica na etapa com os dados e vê a mensagem de
   erro.
6. **Given** os três grupos vazios, **When** o usuário toca em **Salvar** da etapa, **Then** o
   salvamento é aceito (um planejamento sem gastos é válido) e a Revisão abre com tudo zerado.

---

### User Story 3 - Revisar e confirmar o planejamento (Priority: P1)

Na etapa 3, Revisão, o casal vê a renda do mês anterior, o total planejado e quanto cada um cobre
do total, proporcional à própria renda, e o que sobra da renda de cada um. Ao tocar em **Confirmar
planejamento**, o planejamento do casal fica pronto para o mês e o usuário é levado à Home, na aba
Casal.

**Why this priority**: fecha o fluxo; é o momento em que o casal vê a divisão e assume o plano.

**Independent Test**: com as etapas 1 e 2 salvas com os dados do exemplo do design, abrir a
Revisão, conferir todos os valores, confirmar e conferir que a Home abre na aba Casal com o mês
planejado.

**Acceptance Scenarios**:

1. **Given** as etapas 1 e 2 salvas, **When** a Revisão abre, **Then** o usuário vê o subtítulo
   "Revise o planejamento do casal antes de confirmar.", o card "Renda de <mês anterior>" (renda de
   cada pessoa e Renda total do casal), o card "Planejado para <mês planejado>" (Gastos essenciais
   planejados, Gastos livres planejados, Metas planejadas e Total planejado) e a seção "Divisão
   entre o casal" com um card por pessoa.
2. **Given** rendas de R$ 9.000,00 e R$ 6.000,00 e planejado de R$ 10.820,00 (essenciais
   R$ 6.800,00, livres R$ 520,00, metas R$ 3.500,00), **When** a Revisão é exibida, **Then** o card
   de Ana mostra 60%, "Parte de Ana no planejado" R$ 6.492,00 e "Restante da renda de Ana"
   R$ 2.508,00, e o de Bruno mostra 40%, R$ 4.328,00 e R$ 1.672,00.
3. **Given** o total planejado maior que a renda do casal, **When** a Revisão é exibida, **Then**
   aparece o alerta "Planejado acima da renda" com o valor que excede, e todo restante negativo
   aparece em vermelho (com o sinal de menos, não só pela cor).
4. **Given** a Revisão, **When** o usuário toca em **Editar** do card de renda (ou do card de
   planejado), **Then** volta à etapa 1 (ou 2) com os dados salvos; **When** toca em **Voltar**,
   **Then** volta à etapa 2.
5. **Given** a Revisão, **When** o usuário toca em **Confirmar planejamento**, **Then** o botão fica
   em carregamento até a resposta; com sucesso, o planejamento do casal passa a contar como feito
   para o mês e o usuário é levado à Home, na aba Casal. Com falha, ele fica na Revisão e vê a
   mensagem de erro.

---

### User Story 4 - Não perder o que não foi salvo (Priority: P2)

Como os dados só são salvos ao tocar em **Salvar**, o app avisa antes de o usuário sair de uma etapa
com alterações não salvas, seja navegando dentro do app, seja fechando ou recarregando a aba do
navegador.

**Why this priority**: o salvamento só no botão deixa a tela fluida, mas sem esse aviso um toque
errado apaga o trabalho do usuário.

**Independent Test**: em uma etapa, adicionar um item sem salvar e tentar sair pelo cabeçalho, pelo
indicador de etapas e fechando a aba; conferir o aviso em cada caso e que, sem alterações, nenhum
aviso aparece.

**Acceptance Scenarios**:

1. **Given** uma etapa com alterações não salvas, **When** o usuário tenta sair dela pelo app (link
   do cabeçalho, etapa concluída do indicador, Editar ou Voltar da Revisão), **Then** aparece um alerta do app avisando que há dados não salvos e perguntando se
   quer sair mesmo assim; **When** confirma, **Then** sai e as alterações se perdem; **When**
   cancela, **Then** fica na etapa com tudo como estava.
2. **Given** uma etapa com alterações não salvas, **When** o usuário fecha ou recarrega a aba do
   navegador, **Then** aparece o alerta nativo do navegador pedindo confirmação.
3. **Given** uma etapa sem alterações (ou logo depois de salvar), **When** o usuário sai dela,
   **Then** nenhum alerta aparece.
4. **Given** um item sendo editado no próprio item (ainda não salvo nem no item), **When** o
   usuário tenta sair, **Then** isso conta como alteração não salva.
5. **Given** o usuário tocou em **Salvar** da etapa e o salvamento deu certo, **When** a tela abre a
   próxima etapa, **Then** nenhum alerta aparece.

---

### User Story 5 - Copiar os dados do mês anterior (Priority: P2)

Em cada bloco (a renda de cada pessoa, o Momento Presente e o Momento Futuro), o botão discreto
"Copiar dados anteriores" troca a lista do bloco pelos itens do planejamento do casal do mês
anterior, para o casal não digitar tudo de novo.

**Why this priority**: acelera muito os meses seguintes ao primeiro, mas o fluxo funciona sem ele.

**Independent Test**: com um planejamento do casal no mês anterior, abrir o fluxo do mês seguinte,
usar "Copiar dados anteriores" em cada bloco e conferir que as listas passam a ser as do mês
anterior, sem somar aos itens que já estavam lá.

**Acceptance Scenarios**:

1. **Given** um planejamento do casal no mês anterior, **When** o usuário toca em "Copiar dados
   anteriores" no bloco de uma pessoa, **Then** a lista de renda daquela pessoa passa a ser a dela
   no mês anterior, substituindo o que estava na lista (não soma), e os totais se atualizam.
2. **Given** o card Momento Presente, **When** o usuário toca em "Copiar dados anteriores", **Then**
   as listas de gastos essenciais e de gastos livres passam a ser as do mês anterior; no Momento
   Futuro, a lista de metas.
3. **Given** a cópia feita, **When** ela termina, **Then** as alterações ficam só na tela (contam
   como não salvas) até o usuário tocar em **Salvar** da etapa.
4. **Given** o mês anterior sem planejamento do casal (ou sem itens naquele bloco), **When** o
   usuário toca em "Copiar dados anteriores", **Then** a lista não muda e uma mensagem avisa que não
   há dados do mês anterior para copiar.

### Edge Cases

- **Usuário sem casal**: o fluxo do casal não abre; quem tenta entrar vai para a aba Casal da Home,
  que mostra o convite (spec 011).
- **Os dois preenchendo ao mesmo tempo, ou renda mudada no Planejamento individual com a etapa
  aberta**: vale o último que salvar (clarificação). Salvar a etapa deixa os dados iguais à tela de
  quem salvou, mesmo que isso apague ou desfaça o que outra pessoa salvou depois que a tela foi
  aberta (inclusive fontes de renda cadastradas no Planejamento individual); não há aviso de
  conflito. O outro vê os dados novos ao reabrir a etapa.
- **Sair no meio do fluxo**: o que foi salvo nas etapas fica guardado; ao voltar ao fluxo, ele abre
  na primeira etapa ainda não salva (ou na Revisão, se as duas estiverem salvas) e o planejamento só
  conta como feito depois de confirmado.
- **Planejamento já confirmado**: abrir o fluxo de um mês já confirmado leva à Revisão, de onde o
  casal pode voltar às etapas pelo Editar; salvar uma etapa de novo mantém o planejamento como
  feito.
  > **Alterado pela spec 015 (FR-015b):** depois de confirmado, o fluxo do casal fecha: toda página dele leva à página livre do casal (`/planning/couple`) e as ações de salvar etapa recusam o mês com `ALREADY_CONFIRMED`.
- **Parceiro altera a minha renda**: a mudança aparece no meu Planejamento individual do mês, como
  se eu a tivesse feito (FR-032); o fluxo não registra quem fez cada alteração.
- **Renda alterada no Planejamento individual depois da confirmação**: a Revisão e a divisão do
  casal passam a usar a renda nova; o planejamento continua confirmado.
- **Pessoa sem renda**: uma das pessoas pode ficar sem renda (proporção 0%); a parte dela no
  planejado é zero e a outra cobre o total.
- **Arredondamento da divisão**: a parte de cada pessoa é arredondada aos centavos e a soma das duas
  partes é sempre exatamente igual ao total planejado; a diferença de arredondamento fica com quem
  entrou no casal por último (quem aceitou o convite), seja quem for que abriu a tela. As porcentagens exibidas são arredondadas para inteiro, e as duas
  somam 100%.
- **Valores inválidos**: nome vazio, valor zero, negativo ou acima do limite aceito pelo
  Planejamento impedem **Adicionar** e mostram a mensagem do campo, como no Planejamento
  individual; o servidor repete a validação ao salvar a etapa.
- **Categoria apagada pelo administrador**: as mesmas regras do Planejamento individual (gasto
  essencial ou livre não deixa apagar a categoria em uso; meta perde a categoria).
- **Indicador de etapas**: etapas futuras não são clicáveis; etapas concluídas são, e levam à etapa
  com os dados salvos (passando pelo aviso de não salvos, se houver).
- **Abrir uma etapa futura direto pelo endereço**: o fluxo leva à primeira etapa ainda não salva.
- **Nome sem primeiro nome no perfil**: onde o design mostra o primeiro nome, aparece o email da
  pessoa (mesma regra da aba Casal).
- **Botão Voltar do navegador**: não é interceptado (mesma limitação do Perfil, spec 005): voltar
  pelo navegador com dados não salvos sai da etapa sem o alerta do app. Divergência registrada no
  plano (research R6).
- **Celular**: blocos empilhados, formulários com quebra de linha, a partir de 360 px sem rolagem
  horizontal (constituição, princípio VI).

## Requirements *(mandatory)*

### Functional Requirements

**Entrada e mês planejado**

- **FR-001**: O fluxo MUST estar disponível só para usuários com casal formado, e os dois membros do
  casal MUST ver e editar o mesmo planejamento do casal (incluindo a renda das duas pessoas).
- **FR-002**: A aba Casal da Home (com casal formado) MUST mostrar, abaixo do casal, um bloco
  simples sobre o mês atual: sem planejamento do casal confirmado, a frase "Faça o planejamento de
  <mês atual>" e o botão **Planejar**, que abre o fluxo; com planejamento confirmado, o atalho
  **Acessar planejamento**, que também abre o fluxo. O bloco só aparece com o mês atual escolhido no
  select da Home; em meses anteriores, a aba Casal continua sem dados de planejamento. Isso altera
  o FR-002 da spec 011 (a aba Casal deixa de ser só o casal); o painel do mês do casal (barra,
  gráfico, limites) fica para a feature da Home do casal.
- **FR-003**: O mês planejado MUST ser sempre o mês atual (como no Planejamento individual, spec
  010); a renda registrada na etapa 1 é a do mês anterior ao planejado (ex.: em novembro,
  "Planejamento de novembro" com a renda de outubro). O planejamento do casal de meses anteriores
  MUST NOT poder ser criado nem alterado pelo fluxo.

**Em todas as etapas**

- **FR-004**: Todas as etapas MUST mostrar o cabeçalho da Home, o título "Planejamento de <mês
  planejado>" e o indicador de etapas (1 Receita, 2 Gastos planejados, 3 Revisão), com a etapa
  atual destacada na cor da marca e com número, as concluídas com check e clicáveis e as futuras em
  cinza e não clicáveis, além da linha entre etapas na cor da marca até a etapa atual.
- **FR-005**: As etapas Receita e Gastos planejados MUST mostrar no rodapé o aviso "Não se
  preocupe, você poderá editar os dados depois." e o botão **Salvar**; a Revisão MUST mostrar
  "Depois de confirmar, vocês ainda poderão editar o planejamento." e os botões **Voltar** e
  **Confirmar planejamento**.
- **FR-006**: Adicionar, editar, apagar, ou copiar itens MUST alterar só a tela; os dados
  de uma etapa MUST ser enviados ao servidor apenas ao tocar em **Salvar** da etapa, de uma vez só.
- **FR-007**: Ao tocar em **Salvar** (ou **Confirmar planejamento**), o botão MUST ficar em estado
  de carregamento e não aceitar novos toques até a resposta; com sucesso, a tela MUST abrir a
  próxima etapa (ou a Home, na Revisão); com falha, MUST manter os dados na tela e mostrar uma
  mensagem de erro anunciada a leitores de tela.
- **FR-008**: Salvar uma etapa MUST substituir todos os dados daquela etapa pelo que está na tela
  (itens apagados na tela são apagados; itens novos são criados; itens editados são atualizados),
  sem checar se os dados mudaram desde que a tela foi aberta: vale o último que salvar.
- **FR-009**: Cada item registrado MUST ter **Editar** (edição no próprio item, só de Nome e Valor,
  com Cancelar e Salvar do item) e **Apagar**; uma lista vazia MUST mostrar a frase do bloco.
- **FR-010**: Os formulários MUST validar os campos como o Planejamento individual (nome
  obrigatório, valor positivo dentro do limite aceito, categoria obrigatória nos gastos e opcional
  nas metas), e o servidor MUST repetir a validação ao salvar a etapa.

**Aviso de dados não salvos**

- **FR-011**: Com alterações não salvas (incluindo um item em edição), tentar sair da etapa por
  qualquer navegação do app MUST mostrar um alerta do app que avisa da perda e pergunta se o
  usuário quer sair; confirmar sai e descarta, cancelar mantém a etapa como estava.
- **FR-012**: Com alterações não salvas, fechar ou recarregar a aba do navegador MUST disparar o
  alerta nativo do navegador.
- **FR-013**: Sem alterações não salvas, ou logo depois de um salvamento bem-sucedido, nenhum
  alerta MUST aparecer.

**Etapa 1 — Receita**

- **FR-014**: A etapa MUST mostrar o subtítulo com o mês anterior ao planejado, a faixa verde de
  destaque e um bloco idêntico por pessoa (lado a lado no desktop, empilhados no celular), com o
  avatar e o primeiro nome, "Copiar dados anteriores", o formulário de ganho (Nome do ganho, Valor,
  **Adicionar** na cor da Receita), a lista de fontes de renda sem ícones e a "Receita total" da
  pessoa.
- **FR-015**: A etapa MUST mostrar, fora dos blocos, o card "Renda total do casal" com borda verde,
  o valor total, a frase "A proporção define quanto cada um contribui para os gastos do casal.", a
  barra de proporção com um trecho por pessoa e a legenda "<nome> <porcentagem>% · <valor>" de cada
  um, atualizados a cada alteração na tela.
- **FR-016**: Salvar a etapa MUST exigir renda total do casal maior que zero.
- **FR-016a**: As fontes de renda de cada pessoa na etapa MUST ser as mesmas do Planejamento
  individual dela no mês planejado: a etapa abre com as fontes já cadastradas lá, e salvar a etapa
  cria, altera e apaga essas mesmas fontes no Planejamento individual; ao contrário, mudanças
  feitas no Planejamento individual aparecem no fluxo do casal e na Revisão. Qualquer um dos dois
  membros MUST poder criar, editar e apagar as fontes de renda das duas pessoas, e o Planejamento
  individual de cada uma muda junto.
- **FR-016b**: Os gastos planejados e as metas do casal (etapa 2) MUST ficar separados do
  Planejamento individual: MUST NOT aparecer nele nem mudar seus limites ou o Controle individual.
  > **Alterado pela spec 015 (FR-018):** a parte de cada pessoa nos gastos do casal aparece no Planejamento individual como o item bloqueado "Gastos do Casal" (essenciais, livres e metas), calculada na leitura e contada nos totais e alertas. O Controle individual não muda por isso.

**Etapa 2 — Gastos planejados**

- **FR-017**: A etapa MUST mostrar o card Momento Presente (faixa laranja, "Gastos essenciais e
  livres para o mês.", "Copiar dados anteriores") com os grupos Gastos essenciais e Gastos livres, e
  o card Momento Futuro (faixa azul, "Junte dinheiro neste mês para metas futuras.", "Copiar dados
  anteriores") com o grupo Metas; cada grupo com seu ponto de cor (essenciais laranja, livres roxo,
  metas azul), formulário, lista com ícone da categoria e total.
- **FR-018**: A parte Educação do Momento Presente MUST NOT fazer parte do planejamento do casal, e
  o fluxo MUST NOT ter a divisão em porcentagem entre Momento Presente e Momento Futuro: os valores
  planejados valem por si.
- **FR-019**: Os botões das listas do casal (Pendências, Lista de desejos, Metas do casal) e a janela
  de escolha do design MUST NOT aparecer nesta feature, porque as listas ainda não existem; cada
  grupo tem só o formulário, a lista e o total. A divergência em relação ao design MUST ser
  registrada no plano.
- **FR-020**: Salvar a etapa MUST ser aceito mesmo com os três grupos vazios.

**Etapa 3 — Revisão**

- **FR-021**: A Revisão MUST mostrar os cards "Renda de <mês anterior>" e "Planejado para <mês
  planejado>", cada um com **Editar** que leva à etapa correspondente, e a seção "Divisão entre o
  casal" ("Cada um cobre a parte do total planejado proporcional à sua renda.") com um card por
  pessoa: porcentagem da renda, "Parte de <nome> no planejado" e "Restante da renda de <nome>".
- **FR-022**: A proporção de cada pessoa MUST ser a renda dela ÷ a renda do casal; a parte, a
  proporção × o total planejado (arredondada aos centavos, com a sobra para quem entrou no casal por
  último, de modo que as partes somem exatamente o total); o restante, a renda da pessoa − a parte.
- **FR-023**: Com o total planejado acima da renda do casal, a Revisão MUST mostrar o alerta
  "Planejado acima da renda" com o valor excedente, e restantes negativos MUST aparecer em vermelho
  e com o sinal de menos.
- **FR-024**: **Confirmar planejamento** MUST marcar o planejamento do casal do mês como feito e
  levar o usuário à Home, aberta na aba Casal (que passa a mostrar "Acessar planejamento"); **Voltar** MUST levar à etapa Gastos planejados.
- **FR-025**: A Revisão MUST só abrir com as etapas 1 e 2 salvas; sem elas, o fluxo leva à primeira
  etapa ainda não salva.

**Copiar dados anteriores**

- **FR-026**: "Copiar dados anteriores" MUST substituir (não somar) a lista do bloco pelos itens do
  mês imediatamente anterior ao planejado: a renda da pessoa daquele bloco (do Planejamento
  individual dela); os gastos essenciais e livres do casal, no Momento Presente; as metas do casal,
  no Momento Futuro. A cópia MUST
  ficar só na tela até o salvamento da etapa.
- **FR-027**: Sem dados do mês anterior para aquele bloco, a lista MUST NOT mudar e uma mensagem MUST
  avisar que não há o que copiar.

**Cor das pessoas e visual**

- **FR-028**: Enquanto a cor de cada pessoa não existir, os dois avatares, os trechos da barra de
  proporção e as faixas dos cards da Revisão MUST usar o cinza padrão dos avatares; as duas pessoas
  MUST continuar distinguíveis pelo nome (e na barra, pela legenda e pela ordem dos trechos), nunca
  só pela cor.
- **FR-029**: As telas MUST seguir o design aprovado em `docs/design/new-planning/`, funcionar nos
  temas claro e escuro, a partir de 360 px, com contraste AA; divergências intencionais (como o
  cinza do FR-028) MUST ser registradas no plano.
- **FR-030**: Todos os textos novos MUST existir nos idiomas do app, e os valores MUST usar a moeda
  e o formato do idioma (spec 008).

**Acesso**

- **FR-031**: O planejamento do casal MUST ser visível e alterável só pelos dois membros do casal;
  qualquer outra pessoa MUST ser recusada, mesmo conhecendo o endereço do fluxo.
- **FR-032**: Exceção à regra da spec 010 de que o Planejamento individual só é visível e alterável
  pelo próprio usuário: as fontes de renda do mês (e do mês anterior, para "Copiar dados
  anteriores") MUST ser visíveis e alteráveis pelo parceiro, só pelo fluxo do casal e só enquanto
  os dois formam um casal. O restante do Planejamento individual (divisão, gastos, metas) e o
  Controle MUST continuar visíveis só para o próprio usuário.

### Key Entities

- **Planejamento do casal**: o planejamento de um casal para um mês. Guarda o mês planejado, quais
  etapas já foram salvas e se foi confirmado.
- **Renda da pessoa**: as fontes de renda (nome e valor) do Planejamento individual de cada pessoa
  no mês planejado; o planejamento do casal não guarda renda própria, lê e altera essas mesmas
  fontes. No fluxo, são apresentadas como a renda recebida no mês anterior ao planejado.
- **Gasto planejado do casal**: nome, valor, categoria e grupo (gastos essenciais ou gastos livres),
  ligado ao planejamento do casal do mês.
- **Meta do casal no mês**: nome, valor e categoria opcional, ligada ao planejamento do casal do mês.
- **Divisão entre o casal**: calculada, não guardada: proporção, parte e restante de cada pessoa.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um casal consegue fazer o primeiro planejamento do mês (renda de duas pessoas, dez
  gastos e duas metas) do início à confirmação em menos de 10 minutos.
- **SC-002**: Com um planejamento do casal no mês anterior, refazer o planejamento do mês seguinte
  usando "Copiar dados anteriores" leva menos de 2 minutos.
- **SC-003**: Adicionar, editar ou apagar itens e ver os totais atualizados acontece sem nenhuma
  espera visível: cada etapa faz exatamente uma ida ao servidor por toque em **Salvar**, e nenhuma
  enquanto o usuário preenche.
- **SC-004**: Em 100% das tentativas de sair de uma etapa com alterações não salvas, o usuário vê o
  aviso antes de perder dados; em nenhuma saída sem alterações o aviso aparece.
- **SC-005**: Para o exemplo do design e para casos com centavos que não fecham, a divisão da
  Revisão confere com a regra do FR-022, e as partes somam exatamente o total planejado em 100% dos
  casos.
- **SC-006**: Nenhum usuário fora do casal consegue ver ou alterar o planejamento do casal nem a
  renda de um dos dois; o parceiro não vê nada do Planejamento individual do outro além da renda.

## Assumptions

- O casal já foi formado pela spec 011; o planejamento do casal é um só para os dois, e qualquer um
  deles preenche a renda das duas pessoas.
- A renda do fluxo é a do Planejamento individual do mesmo mês (clarificação); como, pela spec
  010, um mês individual conta como planejado quando tem ao menos um ganho, salvar a etapa Receita
  pode fazer o mês individual de uma pessoa deixar de estar "sem planejamento".
- O planejamento do casal conta como feito para o mês só depois de confirmado na Revisão; antes
  disso, a aba Casal da Home continua no estado "sem planejamento".
- A cópia que substitui a lista e a edição de itens só com Nome e Valor seguem as escolhas do
  design, confirmadas aqui.
- "Dados anteriores" é sempre o planejamento do casal do mês imediatamente anterior ao planejado,
  confirmado ou não.
- A ordem das pessoas nos blocos, na barra e na Revisão é a mesma da aba Casal: o usuário logado
  primeiro.
- O alerta do app para dados não salvos segue o padrão já usado no Perfil (spec 005).
- Fora do escopo: escolher a cor de cada pessoa (próxima tarefa), as listas Pendências, Lista de
  desejos e Metas do casal (criar, gerenciar e escolher itens delas no fluxo),
  registrar gastos realizados do casal (Controle/Home do casal) e desfazer o casal.
