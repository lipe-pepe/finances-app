# Feature Specification: Planejamento de casal — convite e vínculo

**Feature Branch**: `011-couple-planning`

**Created**: 2026-11-13

**Status**: Draft

**Input**: User description: "Planejamento de casal. Na aba 'Casal', se o usuário ainda não tiver
um casal, ao invés de qualquer informação, deve aparecer um aviso 'Você ainda não tem um parceiro'
e um botão 'Convidar parceiro'. Ao clicar no botão, um link deve ser copiado e um toast deve
aparecer avisando que o link foi copiado. O usuário irá enviar esse link para seu parceiro. Quando
o parceiro clicar no link, ele será levado para a página do app. Se ele não estiver logado, o app
deve pedir seu login e após logar, ele será registrado como parceiro do usuário que enviou. Se já
estiver logado, ele será registrado como parceiro do usuário que enviou. Ao ser registrado como
parceiro, o usuário deve ser levado à página home na aba casal. Na aba 'Casal', se o usuário logado
já tiver um casal, deve aparecer no topo os avatares de ambos os usuários do casal e os nomes dos
dois no formato 'Fulano e Ciclano'. Os avatares devem estar um pouquinho sobrepostos, bem no canto,
para dar um efeito bonito. A aba casal deve possuir um ícone de coração sem fundo. A aba individual
deve possuir um ícone de user (uma única pessoa) sem fundo. Fora de escopo: colocar dados de gastos
ou de planejamento na aba 'Casal'."

**Depends on**: `specs/009-home-dashboard` (Home com as abas Casal e Individual, hoje só visuais),
`specs/005-user-profile` (avatar, nome e foto do usuário), `specs/008-i18n-currency` (idiomas).

## Clarifications

### Session 2026-11-14

- Q: Por quanto tempo o link de convite vale e ele pode ser usado mais de uma vez? → A: Vale 7 dias
  e é de uso único; gerar um link novo cancela o anterior.
- Q: O link vale para qualquer pessoa que o abrir e entrar, ou só para um email escolhido? → A: Para
  qualquer pessoa: quem abrir o link e entrar vira o parceiro; o link não fica preso a um email.
- Q: Se o parceiro ainda não tiver conta, o convite permite criar uma? → A: Não; é preciso ter uma
  conta criada pelo administrador. A tela de login aberta pelo convite explica isso.
- Q: Com a nova tela de confirmação antes de formar o casal, o que ela mostra sobre quem convidou?
  → A: O avatar e o nome de quem convidou: "Fulano te convidou para formar um casal"; sem nome no
  perfil, o email (mesma regra da aba Casal). No design, o avatar da confirmação mostra só as
  iniciais: a foto é privada e só fica visível para o parceiro depois de o casal ser formado.
- Q: Quando o convite não vale, em que momento e como a pessoa vê a recusa? → A: Na própria tela do
  convite, ao abrir o link: sem confirmação, sem botões e sem dados de quem convidou, só um aviso
  com o motivo (não vale mais, expirou, próprio convite, você já está em casal, quem convidou já
  está em casal) e um link para a Home. A checagem é refeita ao confirmar.
- Q: Na tela de confirmação, o que acontece quando a pessoa escolhe não aceitar? → A: "Agora não"
  volta para a Home, e o convite continua valendo até expirar, ser usado ou ser substituído.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Convidar o parceiro (Priority: P1)

O usuário abre a aba Casal da Home e, como ainda não tem parceiro, vê o aviso "Você ainda não tem
um parceiro" e o botão "Convidar parceiro". Ao tocar no botão, um link de convite é copiado e um
aviso rápido confirma que o link foi copiado. O usuário envia esse link ao parceiro pelo canal que
preferir.

**Why this priority**: é o início do fluxo; sem convite não há casal.

**Independent Test**: com um usuário sem parceiro, abrir a aba Casal, conferir o aviso e o botão,
tocar no botão e conferir que um link foi copiado e que o aviso de confirmação apareceu.

**Acceptance Scenarios**:

1. **Given** um usuário sem parceiro, **When** ele abre a aba Casal, **Then** vê apenas o aviso "Você
   ainda não tem um parceiro" e o botão "Convidar parceiro", sem nenhum dado de gastos ou
   planejamento.
2. **Given** a aba Casal sem parceiro, **When** o usuário toca em "Convidar parceiro", **Then** um
   link de convite é copiado para a área de transferência e aparece um aviso rápido "Link copiado"
   (com instrução de enviá-lo ao parceiro), que some sozinho.
3. **Given** o navegador não permite copiar automaticamente, **When** o usuário toca em "Convidar
   parceiro", **Then** o link aparece na tela, selecionável, com a orientação para copiá-lo
   manualmente.
4. **Given** um convite já gerado, **When** o usuário toca de novo em "Convidar parceiro", **Then**
   um novo link é gerado e copiado, e o link anterior deixa de valer.

---

### User Story 2 - Aceitar o convite (Priority: P1)

O parceiro recebe o link e o abre. Se já estiver logado, vê uma tela de confirmação com o avatar e
o nome de quem convidou e, ao confirmar, é registrado como parceiro e levado à Home, na aba Casal.
Se não estiver logado, o app pede o login e, depois de entrar, mostra a mesma tela de confirmação.

**Why this priority**: é o que cria o casal; sem isso o convite não serve para nada.

**Independent Test**: com dois usuários sem parceiro, gerar o convite com o primeiro, abrir o link
com o segundo (logado e, em outro teste, deslogado) e conferir que os dois passam a formar um casal
e que o segundo cai na aba Casal da Home.

**Acceptance Scenarios**:

1. **Given** um link de convite válido e o parceiro logado e sem casal, **When** ele abre o link,
   **Then** vê uma tela de confirmação com as iniciais e o nome de quem convidou ("Fulano te
   convidou para formar um casal"), e nenhum casal é criado ainda.
2. **Given** a tela de confirmação, **When** o parceiro confirma, **Then** é registrado como
   parceiro de quem convidou e levado à Home, na aba Casal, que já mostra o casal; **When** ele
   escolhe "Agora não", **Then** volta para a Home, nenhum casal é criado e o link continua valendo.
3. **Given** um link de convite válido e o parceiro deslogado, **When** ele abre o link, **Then** vê a
   tela de login com o aviso de que foi convidado e de que precisa de uma conta criada pelo
   administrador; ao entrar, vê a tela de confirmação do cenário 1, sem precisar abrir o link de
   novo.
4. **Given** o casal formado, **When** quem convidou abre a aba Casal, **Then** também vê o casal.
5. **Given** quem abre o link é o próprio usuário que convidou, **When** o link é aberto, **Then**
   não vê a confirmação, nenhum casal é criado e a tela do convite mostra só um aviso explicando
   que ele precisa enviar o link a outra pessoa.
6. **Given** um link inválido, expirado, já usado ou substituído por um mais novo, **When** alguém o
   abre, **Then** não vê a confirmação, nenhum casal é criado e a tela do convite mostra só um aviso
   de que o convite não vale mais (ou expirou) e de que deve pedir um novo.
7. **Given** quem abre o link (ou quem convidou) já faz parte de outro casal, **When** o link é
   aberto, **Then** não vê a confirmação, nenhum casal é criado e a tela do convite mostra só um
   aviso com o motivo.
8. **Given** a tela de confirmação aberta, **When** o convite deixa de valer antes de a pessoa
   confirmar (ex.: quem convidou gerou outro link ou formou outro casal), **Then** confirmar não
   cria casal e a pessoa vê o aviso com o motivo.

---

### User Story 3 - Ver o casal na aba Casal (Priority: P2)

Com o casal formado, a aba Casal mostra no topo os avatares dos dois, levemente sobrepostos no
canto, e os nomes no formato "Fulano e Ciclano". Nenhum dado de gastos ou planejamento aparece
ainda.

**Why this priority**: é o resultado visível do vínculo; prepara a aba para o planejamento de casal
futuro.

**Independent Test**: com um casal formado, abrir a aba Casal com cada um dos dois usuários e
conferir os dois avatares sobrepostos e os nomes, com o usuário logado primeiro.

**Acceptance Scenarios**:

1. **Given** um usuário com parceiro, **When** ele abre a aba Casal, **Then** vê no topo os dois
   avatares (foto ou iniciais) levemente sobrepostos e o texto "<seu nome> e <nome do parceiro>".
2. **Given** um usuário ou parceiro sem nome no perfil, **When** a aba Casal é exibida, **Then** o
   lugar do nome mostra o email daquela pessoa (mesma regra do avatar do cabeçalho).
3. **Given** a aba Casal com casal, **When** ela é exibida, **Then** não há gastos, valores nem
   planejamento (fora de escopo).
4. **Given** um leitor de tela, **When** ele chega aos avatares, **Then** ouve os nomes das duas
   pessoas, não apenas "imagem".

---

### User Story 4 - Ícones das abas (Priority: P3)

A aba Casal tem um ícone de coração e a aba Individual um ícone de uma pessoa, ambos sem fundo, ao
lado do texto.

**Why this priority**: acabamento visual.

**Independent Test**: conferir os ícones nas duas abas, nos dois temas.

**Acceptance Scenarios**:

1. **Given** a Home, **When** as abas são exibidas, **Then** "Casal" tem um ícone de coração e
   "Individual" um ícone de pessoa, só em traço (sem fundo), ao lado do texto.
2. **Given** um leitor de tela, **When** ele chega às abas, **Then** ouve só "Casal" e "Individual"
   (os ícones são decorativos).

### Edge Cases

- **Abas trocadas**: a aba Casal deixa de ser só visual nesta feature (mostra o convite ou o casal);
  a aba Individual continua com o conteúdo atual da Home.
- **Parceiro sem conta**: o cadastro é feito pelo administrador; quem não tem conta não consegue
  aceitar o convite até ter uma. A tela de login mostrada pelo link explica isso e não oferece
  cadastro (clarificação); com a conta criada, basta abrir o link de novo dentro dos 7 dias.
- **Link aberto em outro idioma**: o link funciona em qualquer idioma; a pessoa vê o app no idioma
  dela (feature 008).
- **Login com outra conta**: se o parceiro entrar com uma conta que não seja a esperada, o vínculo é
  feito com a conta com que ele entrou (o link não está preso a um email).
- **Convite aceito duas vezes ao mesmo tempo** (ex.: dois cliques em "Aceitar"): só um casal é
  criado.
- **Link aberto sem intenção** (ex.: alguém manda o link a uma pessoa logada, ou um aplicativo de
  mensagens abre o link para gerar a prévia): abrir o link nunca forma casal; só "Aceitar" forma.
- **Quem convidou formou casal com outra pessoa antes de o link ser aceito**: o link não vale mais
  (cenário 7 da US2).
- **Desfazer o casal**: fora do escopo desta feature; o casal formado permanece.
- **Mudança de nome ou foto**: a aba Casal sempre mostra o nome e a foto atuais de cada pessoa.

## Requirements *(mandatory)*

### Functional Requirements

**Aba Casal**

- **FR-001**: A aba Casal da Home MUST deixar de ser apenas visual: para um usuário sem parceiro,
  MUST mostrar somente o aviso "Você ainda não tem um parceiro" e o botão "Convidar parceiro"; para
  um usuário com parceiro, MUST mostrar o casal (FR-011).
- **FR-002**: A aba Casal MUST NOT mostrar dados de gastos ou planejamento nesta feature.
- **FR-003**: A Home MUST poder ser aberta diretamente na aba Casal (destino depois de aceitar um
  convite); sem essa indicação, continua abrindo na aba Individual.

**Convite**

- **FR-004**: Tocar em "Convidar parceiro" MUST gerar um link de convite pessoal de quem convidou,
  copiá-lo para a área de transferência e mostrar um aviso rápido de confirmação ("Link copiado"),
  que some sozinho e é anunciado a leitores de tela.
- **FR-005**: Se a cópia automática falhar, o link MUST aparecer na tela para cópia manual.
- **FR-006**: Cada usuário MUST ter no máximo um convite válido por vez: gerar um novo invalida o
  anterior.
- **FR-007**: Um convite MUST valer por 7 dias e ser de uso único; depois de aceito, expirado ou
  substituído, MUST ser recusado.

**Aceite**

- **FR-008**: Ao abrir um link de convite válido logado, o usuário MUST ver uma tela de confirmação
  com as iniciais e o nome de quem convidou (sem nome no perfil, o email; a foto não aparece antes
  de o casal existir); abrir o link MUST NOT formar o casal. A tela MUST ter as opções "Aceitar" e
  "Agora não". Só ao aceitar o usuário MUST ser registrado como parceiro de quem convidou e levado
  à Home, na aba Casal; "Agora não" MUST levar à Home sem alterar o convite, que continua valendo
  até expirar, ser usado ou ser substituído.
- **FR-009**: Ao abrir um link de convite deslogado, o usuário MUST ver a tela de login com um aviso
  de que foi convidado para formar um casal e de que precisa de uma conta criada pelo administrador
  para aceitar; depois de entrar, o usuário MUST ver a tela de confirmação do FR-008, sem precisar
  abrir o link de novo. O convite MUST NOT oferecer criação de conta.
- **FR-010**: O convite MUST ser recusado, sem criar casal, quando: o link for inválido, expirado,
  já usado ou substituído; quem abre for quem convidou; quem abre ou quem convidou já tiver um
  parceiro. A recusa MUST ser mostrada na própria tela do convite, ao abrir o link, no lugar da confirmação:
  só um aviso com o motivo, no idioma do usuário, sem os botões, sem os dados de quem convidou e
  com um link para a Home. As mesmas condições MUST ser verificadas de novo ao confirmar.

**Casal**

- **FR-011**: Um casal MUST ser formado por exatamente dois usuários, e cada usuário MUST fazer parte
  de no máximo um casal. Os dois veem o mesmo casal.
- **FR-012**: Com casal formado, a aba Casal MUST mostrar no topo os avatares dos dois (foto ou
  iniciais, como no cabeçalho), levemente sobrepostos, e os nomes no formato "<nome do usuário
  logado> e <nome do parceiro>"; sem nome no perfil, MUST usar o email.
- **FR-013**: Os dados de um casal (quem são os dois) MUST ser visíveis só para os dois membros.

**Abas e textos**

- **FR-014**: A aba Casal MUST ter um ícone de coração e a aba Individual um ícone de pessoa, ambos
  só em traço (sem fundo) e decorativos para leitores de tela.
- **FR-015**: Todos os textos novos MUST existir em pt-BR e en-US e seguir os temas claro e escuro,
  a largura mínima de 360 px, alvos de 44 px e o contraste AA da plataforma.

### Key Entities

- **Convite de parceiro**: criado por um usuário; tem um código único usado no link, validade de 7
  dias e um estado (válido, aceito, expirado ou substituído). Cada usuário tem no máximo um válido.
- **Casal**: o vínculo entre exatamente dois usuários, criado quando um convite é aceito. Cada
  usuário pertence a no máximo um casal. Guarda quando foi formado.
- **Usuário**: já existente; seu perfil (nome e foto, feature 005) aparece na aba Casal.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário sem parceiro gera e copia o convite em 1 toque a partir da aba Casal.
- **SC-002**: Um parceiro já logado forma o casal em 2 toques (abrir o link e confirmar) e cai na
  aba Casal; um parceiro deslogado, com 1 login a mais. Abrir o link sozinho nunca forma um casal.
- **SC-003**: 100% dos convites inválidos, expirados, usados, substituídos, abertos por quem convidou
  ou envolvendo alguém que já tem casal são recusados sem criar casal, com mensagem.
- **SC-004**: Em 100% dos casos, nenhum usuário pertence a mais de um casal.
- **SC-005**: Os dois membros veem o mesmo casal (mesmos avatares e nomes) logo após o aceite.
- **SC-006**: A aba Casal funciona a partir de 360 px, nos temas claro e escuro e nos dois idiomas.

## Assumptions

- O cadastro de contas continua feito pelo administrador; o convite não cria contas.
- A tela de confirmação mostra o nome (ou o email) e as iniciais de quem convidou para quem tiver o
  link e estiver logado, mesmo antes de o casal existir (clarificação). A foto continua visível só
  para o parceiro, depois do casal formado.
- O link de convite não está ligado a um email específico (confirmado na clarificação): quem abrir
  e entrar vira o parceiro.
- Validade de 7 dias e uso único confirmados na clarificação.
- Desfazer o casal, trocar de parceiro e ver o convite pendente estão fora do escopo.
- Planejamento, gastos e qualquer dado financeiro na aba Casal ficam para uma feature futura.
- O aviso rápido ("toast") é um componente visual novo na plataforma, reaproveitável por outras
  telas.
