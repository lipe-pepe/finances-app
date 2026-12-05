# Feature Specification: Lista de Desejos

**Feature Branch**: `021-wishlist`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Lista de Desejos. No header, dois links: 'Planejamento' (a home, leva a
'/') e 'Lista de Desejos' (leva a '/wishlist'). Na página '/wishlist' o usuário gerencia a lista de
desejos do casal e a individual, separadas por abas como na home. A lista mostra todos os desejos;
desejos do casal aparecem para as duas pessoas do casal, desejos individuais só para o próprio
usuário. Cada desejo pode ser editado ou excluído. Um desejo tem Nome (ex.: Camisa listrada), Link
(pode ser vazio) e Valor. O link não aparece na tela: só torna o desejo clicável, abrindo o endereço
em uma nova aba. Há um formulário para adicionar um desejo novo. Nas telas de planejamento (do casal,
individual e de novo planejamento), na parte de gastos livres, aparece um elemento 'Adicionar da
lista de desejos' que abre os desejos do casal (telas do casal) ou os individuais (telas
individuais); ao escolher um, ele é adicionado como gasto livre. O desejo não some da lista ao ser
adicionado ao planejamento; o usuário o remove manualmente quando quiser."

## Clarifications

### Session 2026-12-05

- Q: Ao escolher um desejo no planejamento, ele vira gasto na hora (categoria "Outros") ou abre o
  formulário preenchido para escolher a categoria? → A: Vira gasto livre na hora, na categoria
  "Outros"; a pessoa troca a categoria depois, se quiser.
- Q: A lista deve mostrar quais desejos já foram adicionados ao planejamento do mês atual? → A: Sim:
  selo "No planejamento deste mês" e o mesmo desejo não pode ser adicionado duas vezes no mesmo mês.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Gerenciar a lista de desejos individual (Priority: P1)

A pessoa clica em "Lista de Desejos" no cabeçalho e chega à página da lista. Na aba "Individual",
vê todos os desejos que cadastrou, cada um com nome e valor. Pelo formulário, cadastra um desejo novo
com nome, valor e, se quiser, um link. Os desejos com link são clicáveis e abrem o endereço em uma
nova aba; o link em si não aparece na tela. Cada desejo pode ser editado ou excluído.

**Why this priority**: é o núcleo da feature; sem uma lista para guardar desejos, nada mais funciona.
A lista individual não depende de ter parceiro, então serve a todos os usuários.

**Independent Test**: com um usuário sem parceiro, cadastrar, editar, abrir pelo link e excluir
desejos na aba Individual, e conferir que outro usuário não os vê.

**Acceptance Scenarios**:

1. **Given** uma pessoa logada em qualquer página com o cabeçalho, **When** ela clica em "Lista de
   Desejos", **Then** vai para a página da lista de desejos.
2. **Given** a página da lista de desejos, **When** a pessoa preenche "Camisa listrada", valor 120,00
   e nenhum link e salva, **Then** o desejo aparece na lista com nome e valor, e um aviso de sucesso
   é mostrado.
3. **Given** um desejo cadastrado com o link `https://loja.exemplo/camisa`, **When** a pessoa clica
   no desejo, **Then** o endereço abre em uma nova aba e a página da lista continua aberta.
4. **Given** um desejo cadastrado sem link, **When** a pessoa o vê na lista, **Then** ele não tem
   aparência nem comportamento de link.
5. **Given** a lista, **When** a pessoa olha qualquer desejo, **Then** o endereço do link não aparece
   escrito na tela.
6. **Given** um desejo na lista, **When** a pessoa escolhe editar, muda nome, valor ou link e salva,
   **Then** a lista mostra os novos dados; se cancelar, nada muda.
7. **Given** um desejo na lista, **When** a pessoa escolhe excluir e confirma, **Then** o desejo some
   da lista; se não confirmar, ele continua lá.
8. **Given** o formulário de novo desejo, **When** a pessoa tenta salvar sem nome, sem valor, com
   valor zero ou negativo, ou com um link que não é um endereço web válido, **Then** o desejo não é
   salvo e aparece uma mensagem explicando o problema no campo.
9. **Given** a pessoa ainda não cadastrou nenhum desejo, **When** abre a aba, **Then** vê uma
   mensagem dizendo que a lista está vazia e o formulário para adicionar o primeiro desejo.
10. **Given** dois usuários diferentes, **When** cada um abre a aba Individual, **Then** cada um vê
    apenas os próprios desejos individuais.

---

### User Story 2 - Adicionar um desejo individual ao planejamento (Priority: P1)

Na parte de gastos livres do planejamento individual (a tela de planejamento do mês e a de novo
planejamento), a pessoa abre "Adicionar da lista de desejos", vê os próprios desejos individuais e
escolhe um. O desejo vira um gasto livre com o mesmo nome e valor. O desejo continua na lista de
desejos.

**Why this priority**: é o motivo de a lista existir dentro de um app de planejamento: transformar
um desejo em gasto planejado sem digitar tudo de novo.

**Independent Test**: com desejos individuais cadastrados, abrir a parte de gastos livres no
planejamento individual e no novo planejamento individual, escolher um desejo e conferir o gasto
livre criado e o desejo ainda na lista.

**Acceptance Scenarios**:

1. **Given** a parte de gastos livres do planejamento individual, **When** a pessoa abre "Adicionar
   da lista de desejos", **Then** vê os próprios desejos individuais, com nome e valor, e nenhum
   desejo do casal.
2. **Given** a lista aberta no planejamento, **When** a pessoa escolhe "Camisa listrada – 120,00",
   **Then** aparece um gasto livre "Camisa listrada" de 120,00 na categoria "Outros", e o total dos
   gastos livres e os alertas de limite são atualizados como em qualquer gasto livre.
3. **Given** um desejo adicionado ao planejamento, **When** a pessoa volta à página da lista de
   desejos, **Then** o desejo continua lá, sem alteração.
4. **Given** o gasto livre criado a partir de um desejo, **When** a pessoa edita o gasto no
   planejamento, **Then** o desejo na lista não muda; e editar ou excluir o desejo não muda o gasto
   já criado.
8. **Given** um desejo já adicionado ao planejamento do mês atual, **When** a pessoa abre a página da
   lista de desejos ou "Adicionar da lista de desejos", **Then** o desejo aparece com o selo "No
   planejamento deste mês" e, no seletor do planejamento, não pode ser escolhido de novo.
9. **Given** um desejo com o selo, **When** a pessoa exclui do planejamento o gasto criado a partir
   dele, **Then** o selo some e o desejo volta a poder ser adicionado.
10. **Given** um desejo adicionado ao planejamento de um mês, **When** o mês seguinte começa, **Then**
    o desejo aparece sem selo e pode ser adicionado ao planejamento do novo mês.
5. **Given** a tela de novo planejamento individual (etapa de gastos), **When** a pessoa adiciona um
   desejo, **Then** ele entra como gasto livre do rascunho e é gravado junto com os demais gastos
   quando a etapa é salva, seguindo as mesmas regras de rascunho e saída sem salvar da etapa.
6. **Given** a pessoa não tem desejos individuais, **When** abre "Adicionar da lista de desejos",
   **Then** vê uma mensagem dizendo que a lista está vazia, com um link para a página da lista de
   desejos.
7. **Given** a parte de gastos essenciais, **When** a pessoa olha a tela, **Then** não há opção de
   adicionar da lista de desejos ali.

---

### User Story 3 - Lista de desejos do casal (Priority: P2)

Na página da lista de desejos, a aba "Casal" mostra os desejos do casal, que as duas pessoas veem e
podem cadastrar, editar e excluir. Sem parceiro, a aba mostra que a pessoa ainda não tem um parceiro,
do mesmo jeito que a Home do casal.

**Why this priority**: depende de o casal existir e atende só parte dos usuários; a lista individual
já entrega valor sozinha.

**Independent Test**: com um casal formado, uma pessoa cadastra um desejo na aba Casal e a outra o
vê, edita e exclui; com um usuário sem parceiro, a aba mostra o aviso de sem parceiro.

**Acceptance Scenarios**:

1. **Given** a página da lista de desejos, **When** ela abre, **Then** há duas abas, "Casal" e
   "Individual", no mesmo padrão das abas da Home, e a aba inicial segue a mesma regra da Home.
2. **Given** um casal formado, **When** uma pessoa cadastra um desejo na aba Casal, **Then** a outra
   pessoa o vê na aba Casal dela.
3. **Given** um desejo do casal cadastrado por uma pessoa, **When** a outra o edita ou exclui,
   **Then** a mudança vale para as duas.
4. **Given** uma pessoa sem parceiro, **When** abre a aba Casal, **Then** vê a mensagem de que ainda
   não tem um parceiro e o botão de convidar, como na Home do casal, e nenhum formulário de desejo.
5. **Given** um desejo individual de uma pessoa do casal, **When** a outra pessoa abre a lista,
   **Then** não o vê em nenhuma aba.
6. **Given** um casal que desfez a parceria, **When** qualquer uma das pessoas abre a aba Casal,
   **Then** não vê mais os desejos do casal; se as mesmas duas pessoas voltarem a formar o casal,
   os desejos voltam a aparecer.

---

### User Story 4 - Adicionar um desejo do casal ao planejamento do casal (Priority: P2)

Na parte de gastos livres do planejamento do casal (a tela de planejamento do casal e a de novo
planejamento do casal), qualquer pessoa do casal abre "Adicionar da lista de desejos", vê os desejos
do casal e escolhe um, que vira um gasto livre do casal.

**Why this priority**: completa o fluxo do casal; depende das User Stories 2 e 3.

**Independent Test**: com desejos do casal cadastrados, adicionar um deles na tela de planejamento
do casal e na etapa de gastos do novo planejamento do casal, e conferir o gasto livre do casal e o
desejo ainda na lista.

**Acceptance Scenarios**:

1. **Given** a parte de gastos livres do planejamento do casal, **When** a pessoa abre "Adicionar da
   lista de desejos", **Then** vê apenas os desejos do casal, nenhum desejo individual.
2. **Given** a lista aberta, **When** a pessoa escolhe um desejo, **Then** ele vira um gasto livre do
   casal com o mesmo nome e valor, na categoria "Outros", e as partes de cada pessoa são recalculadas
   pela divisão do casal como em qualquer gasto do casal.
3. **Given** a etapa de gastos do novo planejamento do casal, **When** a pessoa adiciona um desejo,
   **Then** ele entra no rascunho e é gravado quando a etapa é salva.
4. **Given** um desejo do casal adicionado ao planejamento, **When** qualquer pessoa abre a lista de
   desejos, **Then** o desejo continua lá, com o selo "No planejamento deste mês" para as duas
   pessoas, e não pode ser adicionado de novo ao planejamento do casal no mesmo mês.

---

### User Story 5 - Navegação no cabeçalho (Priority: P3)

O cabeçalho passa a ter dois links: "Planejamento", que leva à Home, e "Lista de Desejos", que leva
à página da lista. O link da área em que a pessoa está aparece marcado como atual.

**Why this priority**: é a porta de entrada da página nova, mas a página também pode ser aberta
pelos links das telas de planejamento; a marcação de link atual é acabamento.

**Independent Test**: em telas do planejamento e na lista de desejos, clicar nos dois links e
conferir o destino e qual link aparece como atual.

**Acceptance Scenarios**:

1. **Given** qualquer página com o cabeçalho, **When** a pessoa clica em "Planejamento", **Then** vai
   para a Home.
2. **Given** a pessoa está na página da lista de desejos, **When** olha o cabeçalho, **Then**
   "Lista de Desejos" aparece marcado como atual, de um jeito que não depende só da cor.
3. **Given** a pessoa está na Home ou em qualquer tela de planejamento, **When** olha o cabeçalho,
   **Then** "Planejamento" aparece marcado como atual.
4. **Given** uma tela de 360 px de largura, **When** a pessoa olha o cabeçalho, **Then** os dois
   links, a logo e o avatar cabem sem rolagem horizontal e cada link tem alvo de toque de no mínimo
   44 × 44 px.

---

### Edge Cases

- **Mesmo desejo adicionado duas vezes no mesmo mês**: não é permitido; no seletor o desejo aparece
  com o selo e desabilitado. Se as duas pessoas do casal tentarem adicionar o mesmo desejo ao mesmo
  tempo, só um gasto é criado e a outra pessoa vê um aviso de que o desejo já está no planejamento.
- **Gasto que veio de um desejo, nas etapas de novo planejamento**: enquanto o gasto está no
  rascunho, o desejo já aparece desabilitado no seletor daquela etapa; se a pessoa sair sem salvar, o
  rascunho é descartado e o desejo volta a poder ser adicionado. O selo na página da lista só conta o
  que já foi gravado.
- **Desejo excluído depois de adicionado**: o gasto continua no planejamento, sem mudança.
- **Desejo editado depois de adicionado**: o gasto mantém o nome e o valor da hora em que foi criado;
  o desejo continua com o selo enquanto o gasto existir no mês.
- **Valor do desejo maior que o limite de gastos livres**: o gasto é adicionado normalmente e o
  alerta de limite excedido aparece, como em qualquer gasto livre.
- **Link sem protocolo** (ex.: `loja.exemplo/camisa`): o app completa com `https://` ao salvar, para
  que o clique funcione; endereços com outros protocolos (ex.: `javascript:`, `ftp:`) são recusados.
- **Desejo excluído por uma pessoa do casal enquanto a outra está com a lista aberta**: ao tentar
  editar, excluir ou adicionar ao planejamento um desejo que não existe mais, a pessoa vê um aviso de
  que o desejo não existe mais e a lista é atualizada.
- **Nome longo**: o nome segue o mesmo limite de tamanho dos gastos planejados (100 caracteres), para
  que caiba quando virar gasto; na lista, nomes longos quebram linha sem rolagem horizontal.
- **Lista grande**: com muitos desejos, a lista mostra todos (sem paginação) e o seletor no
  planejamento permite rolar a lista dentro dele.
- **Planejamento de um mês já confirmado ou sem planejamento**: o elemento de adicionar da lista de
  desejos aparece em todas as telas onde hoje é possível adicionar um gasto livre, e só nelas.
- **Moeda**: valores são mostrados e digitados na moeda e no formato já usados no resto do app.
- **Pessoa entra no casal depois de já ter desejos individuais**: os desejos individuais continuam
  individuais; nada passa para a lista do casal automaticamente.

## Requirements *(mandatory)*

### Functional Requirements

**Cabeçalho**

- **FR-001**: O cabeçalho MUST ter dois links de navegação: "Planejamento", que leva à Home, e
  "Lista de Desejos", que leva à página da lista de desejos.
- **FR-002**: O link da área atual MUST aparecer marcado como atual por um sinal que não seja só cor:
  "Lista de Desejos" na página da lista; "Planejamento" na Home e nas demais telas de planejamento.
- **FR-003**: O cabeçalho MUST continuar cabendo em telas a partir de 360 px sem rolagem horizontal,
  com alvos de toque de no mínimo 44 × 44 px.

**Página da lista de desejos**

- **FR-004**: A página da lista de desejos MUST ser acessível só a usuários logados, como as demais
  páginas do app.
- **FR-005**: A página MUST ter duas abas, "Casal" e "Individual", no mesmo padrão visual e de
  comportamento das abas da Home, inclusive a regra de qual aba abre primeiro e a aba ficar no
  endereço da página.
- **FR-006**: A aba Individual MUST mostrar todos os desejos individuais do usuário logado e nenhum
  desejo de outra pessoa.
- **FR-007**: A aba Casal MUST mostrar todos os desejos do casal atual do usuário, cadastrados por
  qualquer uma das duas pessoas.
- **FR-008**: Sem parceiro, a aba Casal MUST mostrar a mensagem de que a pessoa ainda não tem um
  parceiro e o botão de convidar, como a Home do casal, sem lista nem formulário.
- **FR-009**: Cada desejo na lista MUST mostrar nome e valor. O endereço do link MUST NOT aparecer
  escrito na tela.
- **FR-010**: Um desejo com link MUST ser clicável e abrir o endereço em uma nova aba, sem tirar a
  pessoa da página; um desejo sem link MUST NOT parecer nem agir como link.
- **FR-011**: Cada aba MUST ter um formulário para adicionar um desejo novo àquela lista, com os
  campos Nome (obrigatório), Valor (obrigatório) e Link (opcional).
- **FR-012**: Cada desejo MUST poder ser editado (nome, valor e link) e excluído. A exclusão MUST
  pedir confirmação.
- **FR-013**: Qualquer pessoa do casal MUST poder cadastrar, editar e excluir qualquer desejo do
  casal; só o dono MUST poder ver, editar e excluir um desejo individual.
- **FR-014**: Cadastrar, editar e excluir MUST mostrar um aviso de sucesso ou de erro; em caso de
  erro, a lista MUST ficar como estava.
- **FR-015**: Sem desejos, cada aba MUST mostrar uma mensagem de lista vazia junto do formulário.
- **FR-016**: A ordem da lista MUST ser do desejo cadastrado mais recentemente para o mais antigo.

**Validação**

- **FR-017**: O nome MUST ter entre 1 e 100 caracteres, sem contar espaços nas pontas.
- **FR-018**: O valor MUST ser maior que zero e seguir o mesmo limite máximo dos gastos planejados.
- **FR-019**: O link, quando preenchido, MUST ser um endereço web (`http` ou `https`); um endereço
  sem protocolo MUST ser completado com `https://`; outros protocolos MUST ser recusados com
  mensagem no campo.
- **FR-020**: As regras de validação MUST valer tanto na tela quanto no servidor, antes de gravar.

**Adicionar ao planejamento**

- **FR-021**: Na parte de gastos livres das quatro telas de planejamento — planejamento individual do
  mês, novo planejamento individual (etapa de gastos), planejamento do casal do mês e novo
  planejamento do casal (etapa de gastos) — MUST haver um elemento "Adicionar da lista de desejos".
  Ele MUST NOT aparecer na parte de gastos essenciais nem em outras seções.
- **FR-022**: Nas telas individuais, o elemento MUST listar só os desejos individuais do usuário; nas
  telas do casal, só os desejos do casal.
- **FR-023**: Ao escolher um desejo, o app MUST criar um gasto livre com o nome e o valor do desejo e
  a categoria "Outros"; a pessoa pode mudar a categoria e os demais dados do gasto depois, como em
  qualquer gasto.
- **FR-024**: O gasto criado MUST seguir a forma de gravar da tela: nas telas de planejamento do mês,
  é gravado como um gasto livre adicionado pelo formulário dessa tela; nas etapas de novo
  planejamento, entra no rascunho da etapa e só é gravado quando a etapa é salva.
- **FR-025**: Adicionar um desejo ao planejamento MUST NOT remover nem alterar o desejo na lista.
  O desejo só sai da lista quando a pessoa o exclui.
- **FR-026**: Mudar o gasto criado MUST NOT mudar o desejo, e mudar ou excluir o desejo MUST NOT mudar
  o gasto. A única ligação entre os dois é a origem do gasto, usada pelo selo (FR-033) e pelo
  bloqueio de repetição (FR-034).
- **FR-033**: Um desejo MUST aparecer com o selo "No planejamento deste mês" — na página da lista e
  no seletor do planejamento — enquanto existir, no planejamento do mês atual do mesmo dono
  (a pessoa, para desejos individuais; o casal, para desejos do casal), um gasto criado a partir
  dele. O selo MUST ter texto, não só cor. Se esse gasto for excluído, o selo MUST sumir.
- **FR-034**: Um desejo com o selo MUST NOT poder ser adicionado de novo ao planejamento do mesmo
  mês: no seletor ele aparece desabilitado, e o servidor MUST recusar a tentativa com um aviso. No
  mês seguinte, o desejo volta a poder ser adicionado.
- **FR-027**: Sem desejos na lista correspondente, o elemento MUST mostrar uma mensagem de lista
  vazia com um link para a página da lista de desejos.
- **FR-028**: O elemento MUST mostrar nome e valor de cada desejo e permitir escolher com teclado e
  toque, com alvos de no mínimo 44 × 44 px.

**Casal**

- **FR-029**: Ao desfazer a parceria, os desejos do casal MUST deixar de aparecer para as duas
  pessoas e MUST ser guardados; se as mesmas duas pessoas voltarem a formar o casal, MUST voltar a
  aparecer (mesma regra dos demais dados do casal na feature 020).
- **FR-030**: Desejos individuais MUST continuar individuais quando a pessoa entra ou sai de um
  casal.

**Geral**

- **FR-031**: Todos os textos novos MUST existir nos idiomas já suportados pelo app.
- **FR-032**: A página da lista e o elemento nas telas de planejamento MUST funcionar nos temas claro
  e escuro, com contraste AA, e em telas a partir de 360 px sem rolagem horizontal.

### Key Entities

- **Desejo individual**: algo que uma pessoa quer comprar. Tem nome, valor, link opcional, dono (a
  pessoa) e data de cadastro. Não pertence a nenhum mês. Só o dono o vê.
- **Desejo do casal**: algo que o casal quer comprar. Tem nome, valor, link opcional, o casal a que
  pertence, quem o cadastrou e data de cadastro. Não pertence a nenhum mês. As duas pessoas do casal
  o veem e o alteram.
- **Gasto livre** (já existe): gasto planejado do Momento Presente na parte livre, individual ou do
  casal. Um gasto criado a partir de um desejo é um gasto livre comum que guarda de qual desejo veio,
  só para o selo e para o bloqueio de repetição no mês; se o desejo for excluído, o gasto continua.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Uma pessoa cadastra um desejo novo em menos de 30 segundos a partir de qualquer página
  com o cabeçalho.
- **SC-002**: Transformar um desejo em gasto livre leva no máximo 2 toques a partir da parte de gastos
  livres de qualquer uma das quatro telas de planejamento.
- **SC-003**: Em 100% dos testes, um desejo adicionado ao planejamento continua na lista de desejos.
- **SC-004**: Em 100% dos testes, nenhum usuário vê desejos individuais de outra pessoa nem desejos
  de um casal do qual não faz parte.
- **SC-005**: Um desejo do casal cadastrado por uma pessoa aparece para a outra na próxima vez que ela
  abre ou atualiza a página.
- **SC-006**: Clicar em um desejo com link abre o endereço em uma nova aba em 100% dos casos, sem
  sair da lista.
- **SC-007**: A página da lista e o cabeçalho passam na verificação de contraste AA nos temas claro e
  escuro e não têm rolagem horizontal em 360 px.

## Assumptions

- Escolher um desejo no planejamento o adiciona direto, sem formulário intermediário, com a categoria
  "Outros" (categoria global já existente), porque todo gasto exige categoria e o desejo não tem uma.
  A pessoa ajusta a categoria depois, se quiser.
- Os desejos não têm mês: ficam na lista até serem excluídos e podem ser usados em qualquer mês.
- Não há marcação de "comprado"; a pessoa exclui o desejo quando quiser, como pedido. O único sinal
  é o selo de "No planejamento deste mês" (FR-033).
- O valor do desejo é um valor estimado único, na moeda já usada pelo app; não há quantidade nem
  histórico de preço.
- "Telas de novo planejamento" são as etapas de gastos dos fluxos de novo planejamento individual e
  do casal; nelas o desejo vira gasto livre do rascunho, seguindo as regras atuais dessas etapas.
- A aba inicial e a forma de as abas ficarem no endereço seguem exatamente a regra da Home, para que
  as duas páginas se comportem igual.
- Os desejos do casal ficam presos ao casal e seguem a mesma regra de guarda e reativação definida na
  feature 020 para os demais dados do casal.
- O link é apenas um endereço guardado; o app não busca preço, imagem nem título na página do link.
