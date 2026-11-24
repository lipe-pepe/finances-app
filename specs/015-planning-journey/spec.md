# Feature Specification: Jornada de planejamento

**Feature Branch**: `015-planning-journey`

**Created**: 2026-11-22

**Status**: Draft

**Input**: User description: "Jornada do usuário de planejamento. Alguns itens já estão
implementados. Ao carregar a Home, o app confere se o usuário tem casal: com casal, exibe a Home do
casal; sem casal, a Home individual. Na Home respectiva, o app confere se o mês atual tem
planejamento: com planejamento, exibe a Home como hoje (painel, formulário de registro etc.); sem
planejamento, exibe o convite para planejar. Ao tocar para planejar, o usuário vai ao fluxo de
planejamento: com casal, o fluxo do casal que já existe; sem casal, um fluxo novo, igual ao do casal
exceto que só registra a renda de um usuário, tem o slider de divisão da receita entre Momento
Presente e Momento Futuro igual ao da página Planejamento, não calcula proporção do casal nem nada de
gastos do casal, todos os gastos são do planejamento individual e a revisão mostra só os dados do
planejamento individual. Ao confirmar, quem tem casal vai à Home na aba Casal e quem não tem vai à
aba Individual. Na aba Casal, se o usuário fez o planejamento do casal mas não o individual, aparece
um aviso para fazer o individual, que leva à página Planejamento (a página livre de revisão e
edição, não o fluxo). No Planejamento individual, nas abas Momento Presente e Momento Futuro,
aparece o gasto 'Gastos do Casal' com a parte do usuário nos gastos do casal daquele momento;
bloqueado para edição, mas conta como gasto do planejamento individual. No Controle individual,
aparece todo gasto do casal feito pelo usuário, rotulado como gasto do casal, na sua categoria, com
um coraçãozinho rosa; não pode ser editado ali e conta para as métricas do Controle individual."

**Depends on**: `specs/014-couple-home` (aba Casal, gastos do casal), `specs/012-couple-new-planning`
(fluxo do casal, que serve de modelo para o fluxo individual), `specs/011-couple-planning` (casal
formado), `specs/010-monthly-planning` (planejamento por mês), `specs/009-home-dashboard` (Home e
estados do mês), `specs/006-present-moment-parts` (partes do Momento Presente), `specs/003-spending-control`
(Controle).

## Clarifications

### Session 2026-11-22

- Q: Quando o planejamento individual do mês conta como feito? → A: Só ao confirmar: sem casal, no
  **Confirmar planejamento** do fluxo individual; na página Planejamento, um botão "Confirmar
  planejamento individual" aparece enquanto o mês atual não está confirmado (é o caminho de quem tem
  casal). Meses que já têm ao menos um ganho antes desta feature contam como confirmados.
- Q: Em qual parte do Momento Presente entra o item "Gastos do Casal"? → A: Separado por parte: a
  parte do usuário nos gastos essenciais do casal entra em Gastos Essenciais e a parte nos gastos
  livres entra em Livre (até dois itens "Gastos do Casal" no Momento Presente).
- Q: Os gastos do casal do usuário contam também no painel da aba Individual da Home ou só na
  página Controle? → A: Nos dois: página Controle e painel da aba Individual da Home.
- Q: O item "Gastos do Casal" aparece só depois de o casal confirmar o planejamento ou assim que a
  etapa de gastos do casal é salva? → A: Assim que a etapa Gastos planejados do casal é salva, mesmo
  sem confirmar.
- Q: Para quem tem casal, para onde leva o **Planejar** da aba Individual com o mês individual não
  confirmado? → A: Ao fluxo do casal se o planejamento do casal do mês não está confirmado; senão, à
  página Planejamento.
- Q: A etapa Receita do fluxo individual tem também o slider Gastos Essenciais/Livre? → A: Sim, os
  dois sliders da página Planejamento; a Revisão mostra o restante de cada parte.
- Q: As páginas do fluxo continuam acessíveis depois de o planejamento ser confirmado? → A: Não, nem
  no casal nem no individual: elas redirecionam para a página livre respectiva (individual: página
  Planejamento; casal: uma página nova de planejamento do casal).
- Q: Como é a página livre de planejamento do casal? → A: Igual à página Planejamento, mas sem a parte
  Receita: só as abas Momento Presente e Momento Futuro do casal. A renda de cada um continua sendo
  editada na página Planejamento individual (é compartilhada, spec 012).

## Já implementado (não muda)

- A Home com as abas Individual e Casal, o select de mês e os estados do mês (specs 009 e 014).
- O cartão "Faça o planejamento de <mês>" com o botão **Planejar** nas duas abas.
- O fluxo de planejamento do casal (Receita, Gastos planejados, Revisão), que ao confirmar leva à
  Home na aba Casal (spec 012).
- A página Planejamento (livre, com as abas Receita, Momento Presente e Momento Futuro e o slider de
  divisão da receita).

Esta feature muda a aba que a Home abre, cria o fluxo de planejamento individual, a página livre de
planejamento do casal, o fechamento dos fluxos depois de confirmados, o aviso de planejamento
individual pendente, o item bloqueado "Gastos do Casal" no Planejamento e os gastos do casal no
Controle individual.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Home abre no lugar certo e leva ao fluxo certo (Priority: P1)

Ao abrir a Home, quem tem casal cai direto na aba Casal e quem não tem cai na aba Individual. Na aba
aberta, se o mês atual não tem planejamento, o usuário vê o convite "Faça o planejamento de <mês>";
o botão **Planejar** leva ao fluxo do casal (para quem tem casal) ou ao novo fluxo individual (para
quem não tem). Com o mês planejado, a Home fica como hoje.

**Why this priority**: é a porta de entrada da jornada; sem ela, o usuário não chega ao fluxo
certo.

**Independent Test**: entrar com um usuário com casal e outro sem casal, nos dois casos com e sem
planejamento no mês atual, e conferir a aba aberta, o estado mostrado e para onde **Planejar** leva.

**Acceptance Scenarios**:

1. **Given** um usuário com casal formado, **When** abre a Home sem indicar aba no endereço, **Then**
   a aba Casal abre selecionada.
2. **Given** um usuário sem casal formado (sozinho ou com convite pendente), **When** abre a Home sem
   indicar aba, **Then** a aba Individual abre selecionada.
3. **Given** o endereço da Home indica uma aba, **When** a Home abre, **Then** vale a aba do
   endereço.
4. **Given** um usuário com casal e o mês atual sem planejamento do casal confirmado, **When** vê a
   aba Casal, **Then** vê o convite "Faça o planejamento de <mês>"; **When** toca em **Planejar**,
   **Then** vai ao fluxo do casal.
5. **Given** um usuário sem casal e o mês atual sem planejamento individual, **When** vê a aba
   Individual, **Then** vê o convite; **When** toca em **Planejar**, **Then** vai ao novo fluxo
   individual, na etapa Receita.
6. **Given** um usuário com casal na aba Individual, com o mês individual não confirmado, **When**
   toca em **Planejar**, **Then** vai ao fluxo do casal se o planejamento do casal do mês não está
   confirmado, e à página Planejamento se está.
7. **Given** o mês atual planejado na aba aberta, **When** a Home abre, **Then** mostra o painel, o
   formulário de registro e os atalhos como hoje.

---

### User Story 2 - Planejar o mês sozinho, em etapas (Priority: P1)

O usuário sem casal toca em **Planejar** e percorre um fluxo em três etapas, igual ao do casal:
**Receita** (as próprias fontes de renda do mês anterior e os sliders que dividem a receita entre
Momento Presente e Momento Futuro e o Momento Presente entre Gastos Essenciais e Livre, iguais aos
da página Planejamento), **Gastos planejados** (gastos
essenciais e livres no Momento Presente e metas no Momento Futuro) e **Revisão** (só os dados do
planejamento individual). Ao confirmar, vai à Home na aba Individual, já com o mês planejado.

**Why this priority**: hoje quem não tem casal só planeja pela página livre; o fluxo guiado dá a ele
a mesma experiência do casal.

**Independent Test**: com um usuário sem casal e um mês sem planejamento, percorrer as três etapas,
conferir os totais da Revisão, confirmar e conferir que a Home abre na aba Individual com o mês
planejado e que a página Planejamento mostra os mesmos dados.

**Acceptance Scenarios**:

1. **Given** um usuário sem casal, **When** abre o fluxo individual, **Then** vê o título
   "Planejamento de <mês atual>", o indicador das três etapas e, na etapa Receita, um único bloco de
   renda (o dele, sem proporção nem renda do casal) e os dois sliders da página Planejamento
   (Momento Presente/Momento Futuro e Gastos Essenciais/Livre), com os valores em dinheiro de cada
   momento e parte.
2. **Given** a etapa Receita, **When** o usuário adiciona, edita ou apaga fontes de renda ou move o
   um slider, **Then** só a tela muda; **When** toca em **Salvar**, **Then** a renda e as divisões são
   salvas e a etapa Gastos planejados abre. Salvar com renda zero não é aceito.
3. **Given** a etapa Gastos planejados, **When** o usuário registra gastos essenciais, gastos livres
   e metas e toca em **Salvar**, **Then** tudo é salvo como gastos e metas do planejamento
   individual e a Revisão abre; nada vai para o planejamento do casal.
4. **Given** a Revisão, **When** ela abre, **Then** mostra a renda do mês anterior, as divisões
   (porcentagem e valor de cada momento e de cada parte do Momento Presente), o planejado de cada
   grupo e quanto sobra (ou falta) em cada momento e parte; não mostra proporção, divisão do casal
   nem nome de parceiro.
5. **Given** o planejado de um momento ou parte acima do valor reservado a ele, **When** a Revisão é exibida,
   **Then** aparece um alerta com o valor excedido, e todo restante negativo aparece em vermelho e
   com o sinal de menos.
6. **Given** a Revisão, **When** o usuário toca em **Confirmar planejamento**, **Then** o mês conta
   como planejado e o usuário vai à Home na aba Individual.
7. **Given** o fluxo individual, **When** o usuário sai de uma etapa com alterações não salvas, toca
   em "Copiar dados anteriores", ou o salvamento falha, **Then** tudo se comporta como no fluxo do
   casal (alerta de saída, cópia do mês anterior, mensagem de erro mantendo os dados).

---

### User Story 3 - Aviso de planejamento individual pendente (Priority: P2)

O usuário com casal fez o planejamento do casal, mas ainda não planejou a parte dele. Na aba Casal,
aparece um aviso pedindo para fazer o planejamento individual; o aviso leva à página Planejamento
(a página livre de revisão e edição, não um fluxo em etapas).

**Why this priority**: sem o planejamento individual, o usuário com casal não tem limite para os
próprios gastos; o aviso fecha esse buraco, mas o casal já funciona sem ele.

**Independent Test**: com um casal com planejamento confirmado no mês atual e um dos membros sem
planejamento individual, abrir a aba Casal e conferir o aviso e o destino; depois planejar e
conferir que o aviso some.

**Acceptance Scenarios**:

1. **Given** um usuário com casal, o planejamento do casal do mês atual confirmado e o planejamento
   individual do mês não feito, **When** abre a aba Casal no mês atual, **Then** vê o aviso para
   fazer o planejamento individual; **When** toca nele, **Then** vai à página Planejamento.
2. **Given** a página Planejamento aberta pelo aviso, **When** o usuário revisa os dados e toca em
   "Confirmar planejamento individual", **Then** o mês passa a contar como planejado no individual
   e, ao voltar à aba Casal, o aviso não aparece mais.
3. **Given** o planejamento do casal do mês atual não confirmado, **When** abre a aba Casal, **Then**
   vê só o convite para planejar o casal, sem o aviso individual.
4. **Given** um mês anterior escolhido no select, **When** a aba Casal é exibida, **Then** o aviso não
   aparece (meses fechados não são alteráveis).
5. **Given** o parceiro já fez o planejamento individual dele e o usuário não, **When** cada um abre a
   aba Casal, **Then** só o usuário que não planejou vê o aviso.

---

### User Story 4 - A parte do casal dentro do Planejamento individual (Priority: P2)

Na página Planejamento de quem tem casal, a aba Momento Presente mostra o gasto "Gastos do Casal"
com a parte do usuário nos gastos planejados do casal no Momento Presente; a aba Momento Futuro
mostra o mesmo para as metas do casal. O item fica bloqueado (não pode ser editado nem apagado ali),
mas conta como gasto do planejamento individual: entra nos totais, no que sobra e nos alertas de
planejado acima do limite.

**Why this priority**: sem isso, o planejamento individual ignora o dinheiro que o usuário já
comprometeu com o casal e o restante fica errado.

**Independent Test**: com um casal com a etapa Gastos planejados salva (rendas de R$ 9.000,00 e
R$ 6.000,00; gastos essenciais do casal R$ 6.800,00, livres R$ 520,00 e metas R$ 3.500,00), abrir
o Planejamento da pessoa de 60% e conferir os itens bloqueados de R$ 4.080,00 (Gastos Essenciais),
R$ 312,00 (Livre) e R$ 2.100,00 (Momento Futuro) e os totais.

**Acceptance Scenarios**:

1. **Given** um usuário com casal e a etapa Gastos planejados do casal do mês atual salva (confirmada
   ou não), **When** abre a aba Momento Presente do Planejamento, **Then** vê um item "Gastos do Casal" em Gastos Essenciais
   (proporção dele × gastos essenciais do casal) e outro em Livre (proporção dele × gastos livres do
   casal), marcados como bloqueados (com ícone e texto, não só pela cor).
2. **Given** o item bloqueado, **When** o usuário tenta editá-lo ou apagá-lo, **Then** não há opção
   de editar nem apagar; um texto curto explica que o valor vem do planejamento do casal.
3. **Given** o item "Gastos do Casal" de R$ 4.080,00 em Gastos Essenciais e outros gastos essenciais
   individuais de R$ 1.000,00, **When** a aba é exibida, **Then** o total planejado de Gastos
   Essenciais é R$ 5.080,00, o do Momento Presente inclui também os R$ 312,00 de Livre, e os alertas
   de planejado acima do limite (de cada parte e do momento) consideram esses totais.
4. **Given** a etapa Gastos planejados do casal salva com metas, **When** o usuário abre a aba Momento
   Futuro, **Then** vê o item "Gastos do Casal" com a proporção dele × as metas do casal, com as
   mesmas regras.
5. **Given** o planejamento do casal ou a renda de um dos dois muda, **When** o usuário abre o
   Planejamento de novo, **Then** os valores bloqueados já refletem a mudança.
6. **Given** um usuário sem casal, ou com casal mas sem a etapa Gastos planejados do casal salva no
   mês, **When** abre o Planejamento, **Then** o item "Gastos do Casal" não aparece.

---

### User Story 5 - Gastos do casal no Controle individual (Priority: P2)

No Controle individual, além dos gastos individuais, aparece todo gasto do casal que o próprio
usuário registrou, na categoria dele, rotulado como gasto do casal e com um coraçãozinho rosa. O
gasto não pode ser editado nem apagado ali e conta para as métricas do Controle individual.

**Why this priority**: o dinheiro que o usuário gastou pelo casal saiu do bolso dele; sem isso, o
Controle individual mostra que ele gastou menos do que gastou.

**Independent Test**: registrar um gasto do casal e um gasto individual com o mesmo usuário,
abrir o Controle individual e conferir os dois na lista, o coração e o rótulo no do casal, o bloqueio
de edição e os totais somando os dois.

**Acceptance Scenarios**:

1. **Given** o usuário registrou um gasto do casal no mês, **When** abre o Controle individual desse
   mês, **Then** o gasto aparece na lista, na categoria registrada, com o coração rosa e o rótulo
   "Gasto do casal".
2. **Given** um gasto do casal registrado pelo parceiro, **When** o usuário abre o próprio Controle
   individual, **Then** esse gasto não aparece.
3. **Given** um gasto do casal na lista do Controle individual, **When** o usuário tenta editá-lo ou
   apagá-lo, **Then** não há opção de editar nem apagar.
4. **Given** um gasto do casal de R$ 200,00 em Gastos Essenciais e gastos individuais de R$ 300,00 em
   Gastos Essenciais, **When** o Controle individual ou a aba Individual da Home é exibido, **Then**
   o gasto do Momento Presente e o da parte Gastos Essenciais somam R$ 500,00, e a barra, o
   disponível, o usado e o gráfico das duas telas usam esse valor.
5. **Given** o usuário registra um gasto do casal na aba Casal, **When** abre o Controle individual
   em seguida, **Then** o gasto novo já aparece.

---

### User Story 6 - Depois de confirmado, o planejamento é editado na página livre (Priority: P2)

O fluxo em etapas serve só para fazer o planejamento do mês. Depois de confirmado, as páginas do
fluxo deixam de abrir e levam à página livre respectiva: o fluxo individual leva à página
Planejamento, e o fluxo do casal leva à nova página de planejamento do casal. Essa página é como a
página Planejamento, mas sem a parte Receita: só as abas Momento Presente (gastos essenciais e
livres do casal) e Momento Futuro (metas do casal).

**Why this priority**: refazer um planejamento confirmado pelo fluxo em etapas é lento e confuso;
a página livre deixa revisar e corrigir um item sem passar por todas as etapas.

**Independent Test**: confirmar um planejamento individual e um do casal, abrir os endereços de cada
etapa dos dois fluxos e conferir o redirecionamento; na página do casal, editar um gasto e conferir
que a aba Casal da Home e o item "Gastos do Casal" do Planejamento mostram o valor novo.

**Acceptance Scenarios**:

1. **Given** o planejamento individual do mês atual confirmado, **When** o usuário abre qualquer
   etapa do fluxo individual, **Then** vai à página Planejamento.
2. **Given** o planejamento do casal do mês atual confirmado, **When** um dos dois abre qualquer
   etapa do fluxo do casal, **Then** vai à página de planejamento do casal.
3. **Given** a página de planejamento do casal, **When** ela abre, **Then** mostra o mês planejado e
   as abas Momento Presente (Gastos essenciais e Gastos livres) e Momento Futuro (Metas) do casal,
   sem aba Receita, com os totais de cada grupo.
4. **Given** a página de planejamento do casal, **When** um dos dois adiciona, edita ou apaga um
   gasto ou uma meta, **Then** a mudança é salva como na página Planejamento e aparece para os dois,
   na aba Casal da Home e no item "Gastos do Casal" do Planejamento de cada um.
5. **Given** o planejamento do casal confirmado, **When** o usuário toca em "Acessar planejamento" na
   aba Casal, **Then** vai à página de planejamento do casal (não ao fluxo).
6. **Given** o planejamento do casal do mês não confirmado, **When** alguém abre a página de
   planejamento do casal, **Then** vai ao fluxo do casal.

---

### Edge Cases

- Usuário com casal abre o endereço do fluxo individual: é levado ao fluxo do casal. Usuário sem
  casal abre o endereço do fluxo do casal: continua como hoje (spec 012, FR-001).
- Um membro está no meio de uma etapa do fluxo do casal quando o outro confirma: o próximo **Salvar**
  ou a próxima navegação leva à página de planejamento do casal; o que não foi salvo se perde, com o
  alerta de dados não salvos se ele tentar sair.
- Usuário sem casal confirma o mês pela página Planejamento e depois abre o fluxo individual: vai à
  página Planejamento.
- Na página do casal, a renda não aparece; para mudar a renda, cada um usa a própria página
  Planejamento, e os totais do casal se atualizam (a renda é compartilhada).
- Usuário planeja sozinho e forma o casal no meio do mês: o planejamento individual continua feito;
  a aba Casal passa a mostrar o convite para planejar o casal; quando o casal salva a etapa Gastos
  planejados, o item "Gastos do Casal" passa a aparecer no Planejamento.
- O casal se desfaz: o item "Gastos do Casal" some do Planejamento; os gastos do casal que o usuário
  já registrou continuam no Controle individual com o coração.
- Renda do casal zero: a proporção de cada um é 50% (como na spec 014) e o item "Gastos do Casal"
  usa esse valor.
- Etapa Gastos planejados do casal salva sem gastos em um momento ou parte: o item "Gastos do Casal"
  daquele momento ou parte não aparece (valor zero).
- O casal muda os gastos planejados depois de o usuário confirmar o planejamento individual: o item
  "Gastos do Casal" acompanha o novo valor, e a confirmação individual continua valendo.
- Usuário sem casal que planeja pela página Planejamento em vez do fluxo: o mês só conta como
  planejado depois de tocar em "Confirmar planejamento individual" ali.
- Usuário que tinha ganhos no mês atual antes desta feature: o mês já conta como confirmado.
- Centavos que não fecham na proporção: a parte do usuário é arredondada com a mesma regra da Revisão
  do casal (spec 012, FR-022), para as partes dos dois somarem o total do casal.
- Mês fechado no Controle: os gastos do casal aparecem com o coração, só para consulta, como os
  individuais.
- Usuário com casal na aba Individual com o mês sem planejamento individual: o botão **Planejar** leva
  ao fluxo do casal se o casal ainda não confirmou o mês, e à página Planejamento se já confirmou.

## Requirements *(mandatory)*

### Functional Requirements

**Home e entrada da jornada**

- **FR-001**: Sem aba indicada no endereço, a Home MUST abrir na aba Casal para quem tem casal
  formado e na aba Individual para quem não tem. Uma aba indicada no endereço MUST prevalecer. Isso
  altera a regra atual, em que a Home sempre abre na Individual.
- **FR-002**: Cada aba MUST mostrar o convite "Faça o planejamento de <mês>" quando o mês atual não
  está planejado nela, e a Home como hoje quando está (specs 009 e 014).
- **FR-003**: O botão **Planejar** MUST levar: na aba Casal, ao fluxo do casal; na aba Individual de
  quem não tem casal, ao novo fluxo individual; na aba Individual de quem tem casal, ao fluxo do
  casal se o planejamento do casal do mês não está confirmado, e à página Planejamento se está.
- **FR-004**: Um mês MUST contar como planejado no individual só quando o planejamento individual do
  mês está confirmado (clarificação), no **Confirmar planejamento** do fluxo individual (FR-015) ou
  no botão "Confirmar planejamento individual" da página Planejamento (FR-004a). Ter ganhos, gastos
  ou metas não basta. Isso substitui a regra da spec 010 (FR-006, "ao menos um ganho"). Os meses que
  já têm ao menos um ganho antes desta feature MUST contar como confirmados.
- **FR-004a**: Com o planejamento individual do mês atual não confirmado, a página Planejamento MUST
  mostrar, junto ao aviso "Faça o planejamento de <mês>", o botão "Confirmar planejamento
  individual", com ou sem casal. Ao tocar, o mês passa a contar como planejado, o botão e o aviso
  somem, e o usuário continua na página. Confirmar MUST exigir renda total maior que zero, com uma
  mensagem quando não houver. Depois de confirmado, editar o planejamento não desfaz a confirmação.

**Fluxo de planejamento individual**

- **FR-005**: O fluxo individual MUST estar disponível só para quem não tem casal formado; quem tem
  casal e abre o fluxo MUST ser levado ao fluxo do casal.
- **FR-006**: O fluxo MUST ter as mesmas três etapas, o mesmo cabeçalho, título, indicador de etapas,
  rodapé, salvamento só no botão **Salvar**, estado de carregamento, tratamento de erro, alerta de
  saída com dados não salvos (no app e no navegador) e "Copiar dados anteriores" do fluxo do casal
  (spec 012, FR-003 a FR-013, FR-026 e FR-027), aplicados ao planejamento individual. "Copiar dados
  anteriores" copia do planejamento individual do mês anterior.
- **FR-007**: A etapa Receita MUST ter um único bloco de renda, do usuário, sem proporção nem renda
  do casal. As fontes de renda MUST ser as do Planejamento individual do mês (editar em um lugar muda
  no outro).
- **FR-008**: A etapa Receita MUST ter os dois sliders da página Planejamento (clarificação), com o
  mesmo comportamento e os mesmos limites: a divisão da receita entre Momento Presente e Momento
  Futuro e a divisão do Momento Presente entre Gastos Essenciais e Livre, mostrando a porcentagem e
  o valor de cada momento e de cada parte a partir da renda na tela. As divisões MUST ser salvas
  junto com a renda, ao tocar em **Salvar**, e passam a ser as do Planejamento individual do mês.
- **FR-009**: Salvar a etapa Receita MUST exigir renda total maior que zero.
- **FR-010**: A etapa Gastos planejados MUST ter os grupos Gastos essenciais e Gastos livres (Momento
  Presente) e Metas (Momento Futuro), com os mesmos campos e regras do fluxo do casal, e MUST salvar
  tudo como gastos planejados e metas do Planejamento individual do mês; os gastos essenciais vão
  para a parte Gastos Essenciais e os livres para a parte Livre.
- **FR-011**: Salvar a etapa Gastos planejados MUST substituir os gastos planejados e as metas
  individuais do mês pelo que está na tela, e MUST ser aceito com os três grupos vazios.
- **FR-012**: A Revisão MUST mostrar só dados do planejamento individual: a renda do mês anterior, a
  divisão entre Momento Presente e Momento Futuro e entre Gastos Essenciais e Livre (porcentagem e
  valor), o planejado de cada grupo, o total planejado de cada momento e o que sobra em cada momento
  e em cada parte (valor reservado − planejado). MUST NOT mostrar proporção, parceiro nem nada de
  gastos do casal.
- **FR-013**: Com o planejado de um momento ou de uma parte acima do valor reservado a ele, a Revisão
  MUST mostrar um alerta com o valor excedido; restantes negativos MUST aparecer em vermelho e com o sinal de menos.
- **FR-014**: A Revisão MUST só abrir com as etapas 1 e 2 salvas; sem elas, o fluxo leva à primeira
  etapa não salva.
- **FR-015**: **Confirmar planejamento** MUST marcar o planejamento individual do mês como feito e
  levar o usuário à Home na aba Individual. O fluxo do casal continua levando à aba Casal (spec 012).

**Fluxos fechados depois de confirmados e página do casal**

- **FR-015a**: Com o planejamento individual do mês atual confirmado (por qualquer caminho do FR-004),
  toda página do fluxo individual MUST redirecionar para a página Planejamento.
- **FR-015b**: Com o planejamento do casal do mês atual confirmado, toda página do fluxo do casal
  MUST redirecionar para a página de planejamento do casal. Isso substitui a regra da spec 012 de que
  abrir o fluxo já confirmado leva à Revisão; o **Editar** da Revisão continua valendo só antes de
  confirmar.
- **FR-015c**: A página de planejamento do casal MUST mostrar o mês atual e só as abas Momento
  Presente (Gastos essenciais e Gastos livres) e Momento Futuro (Metas) do casal, com os mesmos
  campos, regras de validação, totais e itens com categoria do fluxo do casal. Ela MUST NOT ter aba
  nem bloco de Receita.
  > **Nota (feature 016)**: o erro que impedia a página de abrir (a função da aba exportada de um
  > arquivo `"use client"` e chamada no servidor) foi corrigido na spec 016, FR-001.
- **FR-015d**: Na página de planejamento do casal, adicionar, editar e apagar gastos e metas MUST
  salvar como na página Planejamento individual, sem botão Salvar de etapa, e alterar o
  planejamento do casal do mês para os dois membros (vale o último que salvar, spec 012).
- **FR-015e**: A página de planejamento do casal MUST estar disponível só para os dois membros do
  casal e só com o planejamento do casal do mês confirmado; antes disso, MUST redirecionar para o
  fluxo do casal; sem casal formado, MUST redirecionar para a Home.
- **FR-015f**: O atalho "Acessar planejamento" da aba Casal (spec 014, FR-020) MUST levar à página de
  planejamento do casal.

**Aviso de planejamento individual pendente**

- **FR-016**: Na aba Casal, com o mês atual escolhido, o planejamento do casal do mês confirmado e o
  planejamento individual do usuário no mês não feito (regra do FR-004), a aba MUST mostrar um aviso
  para fazer o planejamento individual, com um botão que leva à página Planejamento.
- **FR-017**: O aviso MUST NOT aparecer em meses anteriores, sem planejamento do casal confirmado ou
  com o planejamento individual do usuário feito; ele vale só para o próprio usuário (o parceiro não
  vê o aviso do outro).

**"Gastos do Casal" no Planejamento individual**

- **FR-018**: Para quem tem casal, assim que a etapa Gastos planejados do casal do mês for salva
  (confirmada ou não, clarificação), a aba Momento
  Presente da página Planejamento MUST mostrar o item "Gastos do Casal" com o valor da proporção do
  usuário × os gastos planejados do casal no Momento Presente, e a aba Momento Futuro MUST mostrar o
  item "Gastos do Casal" com a proporção do usuário × as metas do casal. A proporção é a da spec 012
  (renda do usuário ÷ renda do casal). No Momento Presente, o item MUST ser separado por parte
  (clarificação): um "Gastos do Casal" em Gastos Essenciais, com a proporção × os gastos essenciais
  do casal, e outro em Livre, com a proporção × os gastos livres do casal.
- **FR-019**: O item "Gastos do Casal" MUST ficar bloqueado: sem editar nem apagar, com ícone e texto
  que indicam o bloqueio e que o valor vem do planejamento do casal. Não pode ser copiado pelo
  "Copiar dados anteriores" do fluxo individual.
- **FR-020**: O item "Gastos do Casal" MUST contar como gasto planejado do Planejamento individual:
  entra no total do momento, na parte em que fica (FR-018), no que sobra, nos alertas de planejado
  acima do limite e nos resumos das abas.
- **FR-021**: O valor do item MUST ser sempre recalculado a partir do planejamento do casal e das
  rendas atuais do mês; MUST NOT ser um valor guardado que fique desatualizado.
- **FR-022**: Sem casal formado, sem a etapa Gastos planejados do casal salva no mês, ou com valor
  zero no momento ou parte, o item MUST NOT aparecer.

**Gastos do casal no Controle individual**

- **FR-023**: O Controle individual MUST listar, além dos gastos individuais do usuário, todos os
  gastos do casal registrados pelo próprio usuário no mês, na categoria e na parte com que foram
  registrados. Gastos do casal registrados pelo parceiro MUST NOT aparecer.
- **FR-024**: Cada gasto do casal na lista MUST ter um coração rosa e o rótulo "Gasto do casal" (a
  informação não pode vir só da cor), e MUST NOT ter as opções de editar nem apagar.
- **FR-025**: Os gastos do casal do usuário MUST contar em todas as métricas do Controle individual
  e do painel da aba Individual da Home (gasto do mês, de cada momento e de cada parte, disponível,
  usado, barras e gráfico), pelo valor integral registrado. Isso altera a spec 014 (FR-022), que
  separava os gastos do casal do individual; os gastos do casal continuam contando também na aba
  Casal como hoje.

**Acesso, idioma e visual**

- **FR-026**: O planejamento individual e o Controle individual MUST continuar visíveis e alteráveis
  só pelo próprio usuário (spec 010); o item "Gastos do Casal" e os gastos do casal no Controle
  mostram ao usuário só dados que ele já pode ver (o planejamento do casal e os próprios gastos).
- **FR-027**: Todos os textos novos MUST existir nos idiomas do app, e os valores MUST usar a moeda e
  o formato do idioma (spec 008).
- **FR-028**: As telas novas e alteradas MUST seguir o visual do fluxo do casal (spec 012) e da
  página Planejamento, funcionar nos temas claro e escuro, a partir de 360 px, com alvos de 44 px e
  contraste AA. O coração rosa usa a cor da marca.

### Key Entities

- **Planejamento individual do mês** (spec 010): fontes de renda, divisão da receita, partes do
  Momento Presente, gastos planejados e metas do usuário no mês; ganha a marca de confirmado
  (FR-004), que é o que faz o mês contar como planejado no individual.
- **Planejamento do casal do mês** (spec 012): gastos planejados e metas do casal e a marca de
  confirmado; os gastos salvos (mesmo sem confirmação) fornecem os valores do item "Gastos do
  Casal".
- **Página de planejamento do casal**: não é um dado novo; é a vista livre do planejamento do casal
  do mês (gastos e metas), sem a renda.
- **Item "Gastos do Casal"**: calculado, não guardado: proporção do usuário × gastos do casal de uma
  parte (Gastos Essenciais ou Livre) ou das metas. Aparece até duas vezes no Momento Presente e uma
  no Momento Futuro do Planejamento individual.
- **Gasto do casal** (spec 014): nome, valor, categoria, parte, data e quem registrou; passa a
  aparecer e contar também no Controle individual de quem o registrou.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% das aberturas da Home sem aba no endereço, quem tem casal cai na aba Casal e
  quem não tem cai na aba Individual.
- **SC-002**: Um usuário sem casal planeja o mês pelo fluxo individual (renda, divisão, gastos e
  confirmação) em menos de 5 minutos, sem precisar abrir a página Planejamento.
- **SC-003**: Depois de confirmar o fluxo individual, a página Planejamento mostra exatamente a
  mesma renda, divisão, gastos e metas registrados no fluxo em 100% dos casos.
- **SC-004**: Para o exemplo do US4 e para casos com centavos que não fecham, o item "Gastos do
  Casal" das duas pessoas soma exatamente o total do casal em cada momento em 100% dos casos.
- **SC-005**: Em 100% dos casos de teste, o aviso de planejamento individual pendente aparece só para
  quem tem casal confirmado e não fez o individual, e some depois que ele faz.
- **SC-006**: A soma dos gastos do Controle individual é igual aos gastos individuais mais os gastos
  do casal registrados pelo usuário em 100% dos meses testados, e nenhum gasto do casal do parceiro
  aparece.
- **SC-007**: As telas novas e alteradas funcionam a partir de 360 px, nos temas claro e escuro e nos
  dois idiomas.
- **SC-008**: Em 100% das tentativas de abrir uma etapa de um fluxo já confirmado, o usuário cai na
  página livre respectiva (Planejamento ou planejamento do casal).

## Assumptions

- **Mês e renda do fluxo individual**: como no fluxo do casal e no Planejamento individual, o fluxo
  planeja o mês atual com a renda do mês anterior.
- **Aba Casal de quem não tem casal**: continua existindo, com o estado da spec 011 (convite para
  formar o casal); só a aba que abre por padrão muda.
- **Gastos do casal no Controle pelo valor integral**: o usuário pagou o gasto inteiro, então conta o
  valor todo no Controle dele, não só a proporção; o item "Gastos do Casal" do planejamento usa a
  proporção porque prevê quanto cada um cobre ao longo do mês.
- **Edição dos gastos do casal**: continua fora do escopo (spec 014, FR-021); nesta feature eles só
  aparecem bloqueados no Controle individual.
- **Aviso só no mês atual**: meses fechados não podem ser planejados, então o aviso não aparece
  neles.
- **Coração rosa**: usa o token da marca (rosa), sempre junto do rótulo "Gasto do casal", em
  conformidade com o Princípio VI da constituição.
