# Feature Specification: Cores dos usuários

**Feature Branch**: `013-user-colors`

**Created**: 2026-11-15

**Status**: Draft

**Input**: User description: "Cores dos Usuários. Um usuário poderá personalizar a cor relacionada a
seu perfil. Na edição do perfil, um campo 'Cor' com as opções Azul, Azul claro, Verde, Verde limão,
Amarelo, Laranja, Vermelho, Roxo, Ciano, Rosa e Violeta, na ordem do espectro de cores. Ao
selecionar uma cor, ela fica no contorno do avatar (hoje cinza). A cor só é salva ao clicar em
salvar. Um usuário não pode escolher a cor que o parceiro já usa. A cor do usuário aparece nas telas
do planejamento do casal, nos componentes que usam cor para se referir a uma pessoa. Todo novo
perfil recebe Azul, a não ser que já seja criado com um parceiro que usa Azul; nesse caso, recebe
Amarelo. Outros ajustes: na aba Casal da Home, só o primeiro nome de cada pessoa ('Michael e Jay');
na etapa Receita do planejamento do casal, o bloco Renda total do casal perde a borda verde grossa e
fica com a borda normal dos outros blocos; no indicador de etapas do planejamento do casal, círculos
menores, a linha sempre por trás dos círculos e sem aparecer através deles (sem círculos vazados), e
o texto um pouco menor."

## Clarifications

### Session 2026-11-15

- Q: Quando duas pessoas que já usam a mesma cor formam um casal, o que acontece com as cores? → A:
  Nenhuma cor muda sozinha: quem aceita o convite escolhe uma cor nova na tela de confirmação do
  convite.
- Q: Como tratar o conflito entre as cores dos usuários e as cores reservadas pela constituição? → A:
  Emendar a constituição (Princípio VI): cores de pessoa podem usar qualquer matiz, sempre com o
  nome da pessoa junto.

**Depends on**: `specs/005-user-profile` (perfil e avatar), `specs/011-couple-planning` (casal e
aba Casal da Home), `specs/012-couple-new-planning` (telas do planejamento do casal e as cores
provisórias de cada pessoa).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Escolher a própria cor no perfil (Priority: P1)

Na edição do perfil, a pessoa vê o campo **Cor** com as 11 opções em ordem do espectro: Vermelho,
Laranja, Amarelo, Verde limão, Verde, Ciano, Azul claro, Azul, Violeta, Roxo e Rosa. A cor atual
aparece marcada. Ao tocar em outra cor, o contorno do avatar muda na hora para a cor escolhida, como
prévia. Nada é salvo até ela tocar em **Salvar**; ao salvar, a cor nova passa a valer em todo o
aplicativo. Se sair sem salvar, a cor continua a anterior.

**Why this priority**: é o núcleo da feature; sem a escolha da cor, nada mais tem o que exibir.

**Independent Test**: abrir a edição do perfil, escolher Verde, conferir o contorno do avatar verde,
salvar, recarregar a página e ver Verde marcado e o contorno verde.

**Acceptance Scenarios**:

1. **Given** a pessoa com a cor Azul, **When** ela abre a edição do perfil, **Then** vê as 11 cores
   na ordem do espectro, com nome escrito em cada uma, e Azul marcada.
2. **Given** a edição do perfil aberta, **When** ela toca em Laranja, **Then** o contorno do avatar
   na tela fica laranja e Laranja aparece marcada, sem salvar nada.
3. **Given** Laranja escolhida e não salva, **When** ela toca em Salvar, **Then** a cor é salva e
   continua Laranja ao recarregar a página.
4. **Given** Laranja escolhida e não salva, **When** ela sai da edição sem salvar (cancelar ou outra
   página), **Then** a cor salva continua a anterior.

---

### User Story 2 - Cor diferente da do parceiro (Priority: P1)

Quem está em casal não pode usar a mesma cor do parceiro. No campo Cor, a cor do parceiro aparece
indisponível, com a indicação de que é a cor do parceiro, e não pode ser escolhida. Se, entre abrir a
tela e salvar, o parceiro passar a usar a cor escolhida, o salvamento é recusado com um aviso e a
pessoa escolhe outra.

**Why this priority**: a cor serve para distinguir as duas pessoas nas telas do casal; duas pessoas
com a mesma cor tornam essas telas ambíguas.

**Independent Test**: num casal em que o parceiro usa Verde, abrir a edição do perfil e conferir que
Verde não pode ser escolhida e mostra que é a cor do parceiro.

**Acceptance Scenarios**:

1. **Given** a pessoa em casal com parceiro de cor Verde, **When** ela abre a edição do perfil,
   **Then** Verde aparece indisponível, com o texto de que é a cor do parceiro (não só pela
   aparência), e não pode ser marcada.
2. **Given** a pessoa escolheu Roxo sem salvar e o parceiro salvou Roxo nesse meio-tempo, **When**
   ela toca em Salvar, **Then** o salvamento é recusado com o aviso de que o parceiro já usa essa
   cor, e a cor salva continua a anterior.
3. **Given** a pessoa sem casal, **When** ela abre a edição do perfil, **Then** todas as 11 cores
   estão disponíveis.

---

### User Story 3 - Cor de cada pessoa no planejamento do casal (Priority: P2)

Nas telas do planejamento do casal, tudo o que usa cor para indicar uma pessoa passa a usar a cor
dela, no lugar dos cinzas provisórios: a barra de proporção, as marcas da legenda da renda total, a
divisão por pessoa e o contorno dos avatares. O nome de cada pessoa continua escrito junto da cor.

**Why this priority**: é onde a cor tem valor prático para o casal; depende da US1 para existir uma
cor escolhida.

**Independent Test**: num casal em que uma pessoa usa Laranja e a outra Ciano, abrir a etapa Receita
e conferir que os trechos da barra de proporção, as marcas da legenda e os avatares usam laranja e
ciano, cada um junto do nome certo.

**Acceptance Scenarios**:

1. **Given** um casal com cores Laranja e Ciano, **When** um dos dois abre qualquer etapa do
   planejamento do casal, **Then** cada elemento que indica uma pessoa usa a cor dela, ao lado do
   nome dela.
2. **Given** uma pessoa troca e salva a sua cor, **When** o parceiro abre (ou recarrega) uma tela do
   planejamento do casal, **Then** vê a cor nova.

---

### User Story 4 - Cor padrão de perfis novos (Priority: P2)

Todo perfil novo começa com a cor Azul. Quando quem recebe o convite usa a mesma cor de quem
convidou, a tela de confirmação do convite mostra o campo Cor (com a cor de quem convidou
indisponível) e a pessoa só consegue aceitar depois de escolher outra cor. Nos casais que já
existem antes desta feature, quem aceitou o convite recebe Amarelo.

**Why this priority**: garante que toda pessoa tenha uma cor e que o casal nunca fique com cores
iguais, sem exigir ação de ninguém.

**Independent Test**: criar um usuário novo e conferir que a cor inicial é Azul; abrir o convite de
alguém com a mesma cor e conferir que é preciso escolher outra cor antes de aceitar.

**Acceptance Scenarios**:

1. **Given** um usuário recém-criado, **When** ele abre a edição do perfil, **Then** a cor marcada é
   Azul.
2. **Given** quem convidou e quem recebeu o convite com cor Azul, **When** quem recebeu abre a tela
   de confirmação do convite, **Then** vê o campo Cor com Azul indisponível (indicada como a cor de
   quem convidou) e o botão de aceitar só funciona depois de escolher outra cor.
3. **Given** a tela de confirmação com outra cor escolhida, **When** a pessoa aceita, **Then** o
   casal é formado e a cor escolhida é salva no perfil dela.
4. **Given** quem convidou e quem recebeu com cores diferentes, **When** quem recebeu abre a tela de
   confirmação, **Then** o campo Cor não aparece e nenhuma cor muda ao aceitar.
5. **Given** quem recebeu escolheu "Agora não", **When** volta para a Home, **Then** a cor dele não
   muda.
6. **Given** um casal já existente antes desta feature, **When** a feature entra no ar, **Then** os
   dois ficam com cores diferentes (quem convidou Azul, quem aceitou Amarelo).

---

### User Story 5 - Ajustes visuais da Home e do planejamento do casal (Priority: P3)

Três ajustes pequenos: (a) na aba Casal da Home, o casal aparece só com o primeiro nome de cada
pessoa ("Michael e Jay", não "Michael Kyle e Jay Kyle"); (b) na etapa Receita do planejamento do
casal, o bloco Renda total do casal perde a borda verde grossa e fica com a mesma borda dos outros
blocos; (c) no indicador de etapas do planejamento do casal, os círculos ficam menores, a linha que
liga as etapas fica sempre por trás dos círculos, nenhum círculo deixa ver a linha através dele
(todos com fundo preenchido) e o texto das etapas fica um pouco menor.

**Why this priority**: são correções de acabamento, independentes da cor, com baixo risco.

**Independent Test**: abrir a aba Casal da Home de um casal com sobrenomes e ver só os primeiros
nomes; abrir a etapa Receita e conferir a borda do bloco Renda total e o indicador de etapas.

**Acceptance Scenarios**:

1. **Given** um casal "Michael Kyle" e "Jay Kyle", **When** um dos dois abre a aba Casal da Home,
   **Then** lê "Michael e Jay".
2. **Given** uma pessoa do casal sem nome no perfil, **When** a aba Casal é exibida, **Then** aparece
   o email dela no lugar do nome, como hoje.
3. **Given** a etapa Receita aberta, **When** a pessoa olha o bloco Renda total do casal, **Then** a
   borda dele é igual à dos outros blocos da tela.
4. **Given** qualquer etapa do planejamento do casal, nos temas claro e escuro e na largura de 360
   px, **When** a pessoa olha o indicador de etapas, **Then** a linha não aparece por cima nem
   através de nenhum círculo, os círculos são menores que hoje e o texto das etapas é menor que hoje,
   sem quebrar o layout.

---

### Edge Cases

- A pessoa escolhe a cor e sai da tela sem salvar: nada muda (o aviso de dados não salvos segue a
  regra que a edição do perfil já tem hoje).
- A pessoa escolhe a mesma cor que já tem e salva: nada muda, sem erro.
- O parceiro troca de cor enquanto a tela está aberta: a cor antiga do parceiro só fica disponível
  ao recarregar; a cor nova do parceiro, se escolhida, é recusada ao salvar (US2, cenário 2).
- O casal é desfeito: as duas pessoas mantêm a cor que tinham; todas as cores voltam a ficar
  disponíveis para elas.
- Cores claras (Amarelo, Verde limão, Ciano, Azul claro) num fundo claro, ou escuras num fundo
  escuro: o contorno e os trechos coloridos têm contraste mínimo de 3:1 com o fundo nos dois temas.
- Nome com um só nome (sem sobrenome) ou com espaços sobrando: a aba Casal mostra o primeiro nome
  sem espaços extras.
- Pessoa sem casal: nenhuma cor fica indisponível.
- Quem convidou troca para a cor que quem recebeu escolheu (ou que já usa) enquanto a tela de
  confirmação está aberta: ao aceitar, o servidor recusa com um aviso e a pessoa escolhe outra cor.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Todo usuário MUST ter exatamente uma cor, entre: Vermelho, Laranja, Amarelo, Verde
  limão, Verde, Ciano, Azul claro, Azul, Violeta, Roxo e Rosa.
- **FR-002**: A edição do perfil MUST ter o campo **Cor**, com as 11 opções exibidas nessa ordem
  (espectro), cada uma com o nome escrito (não só a amostra de cor) e a cor atual marcada.
- **FR-003**: Ao escolher uma cor, o contorno do avatar na tela de perfil MUST mostrar a cor escolhida
  na hora, como prévia, antes de salvar.
- **FR-004**: A cor MUST ser salva apenas ao tocar em **Salvar**, junto com os outros dados do
  perfil; sair sem salvar MUST manter a cor anterior.
- **FR-005**: Para quem está em casal, a cor do parceiro MUST aparecer indisponível, com texto
  indicando que é a cor do parceiro, e MUST NOT poder ser escolhida.
- **FR-006**: O sistema MUST recusar, no servidor, salvar uma cor igual à do parceiro atual, com uma
  mensagem clara, mantendo a cor anterior.
- **FR-007**: O contorno do avatar, hoje cinza, MUST usar a cor do usuário em todos os lugares onde o
  avatar com contorno aparece.
- **FR-008**: Nas telas do planejamento do casal, todo elemento que usa cor para indicar uma pessoa
  (barra de proporção, marcas de legenda, divisão por pessoa, contorno dos avatares) MUST usar a cor
  dessa pessoa, sempre acompanhada do nome dela.
- **FR-009**: Todo perfil novo MUST começar com a cor Azul. Nenhuma cor MUST mudar sem a escolha da
  pessoa ao formar um casal: quando quem recebe o convite usa a mesma cor de quem convidou, a tela de
  confirmação do convite MUST mostrar o campo Cor (mesmas regras de FR-002 e FR-005, com a cor de
  quem convidou indisponível) e MUST NOT permitir aceitar sem uma cor diferente; ao aceitar, a cor
  escolhida é salva junto com a formação do casal. Com cores diferentes, o campo não aparece. O
  servidor MUST refazer a checagem ao aceitar e recusar se as cores ficarem iguais.
- **FR-010**: Os usuários existentes antes desta feature MUST receber Azul; nos casais já formados,
  quem aceitou o convite MUST receber Amarelo.
- **FR-011**: Cada cor MUST ter versão para o tema claro e para o escuro, com contraste mínimo de 3:1
  com o fundo onde é usada.
- **FR-012**: Na aba Casal da Home, o nome de cada pessoa MUST ser só o primeiro nome do perfil
  (ex.: "Michael e Jay"); sem nome no perfil, continua o email.
- **FR-013**: Na etapa Receita do planejamento do casal, o bloco Renda total do casal MUST ter a mesma
  borda dos outros blocos da tela, sem a borda verde grossa.
- **FR-014**: No indicador de etapas do planejamento do casal, os círculos MUST ser menores que hoje e
  ter fundo preenchido (nenhum vazado); a linha entre as etapas MUST ficar sempre por trás dos
  círculos, sem aparecer por cima nem através deles; o texto das etapas MUST ser um pouco menor que
  hoje. O estado de cada etapa (atual, concluída, futura) MUST continuar distinguível sem depender só
  da cor.
- **FR-015**: A constituição MUST ser emendada (Princípio VI) para permitir que as cores de pessoa
  usem qualquer matiz, inclusive os reservados, com a condição de que todo elemento colorido por
  pessoa tenha o nome dela junto.

### Key Entities

- **Cor do usuário**: uma das 11 opções fixas, guardada no perfil de cada usuário; única dentro de um
  casal.
- **Perfil** (existente): ganha a cor.
- **Casal** (existente): define quem é o parceiro, cuja cor fica indisponível.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A pessoa troca a sua cor em menos de 30 segundos, a partir da edição do perfil.
- **SC-002**: Em 100% dos casais, as duas pessoas têm cores diferentes, inclusive logo após formar o
  casal e após a migração dos usuários existentes.
- **SC-003**: Em todas as telas do planejamento do casal, 100% dos elementos que indicam uma pessoa
  usam a cor dela e mostram o nome junto.
- **SC-004**: Todas as 11 cores atingem contraste mínimo de 3:1 com o fundo nos temas claro e escuro.
- **SC-005**: Nenhuma cor escolhida e não salva fica gravada após sair da tela.
- **SC-006**: Na largura de 360 px e nos dois temas, o indicador de etapas não mostra a linha sobre
  ou através de nenhum círculo.

## Assumptions

- Hoje as contas são criadas pelo administrador e o casal se forma depois, por convite (spec 011);
  por isso o conflito de cores é resolvido na tela de confirmação do convite (FR-009), e não na
  criação do perfil.
- Ordem do espectro adotada: Vermelho, Laranja, Amarelo, Verde limão, Verde, Ciano, Azul claro, Azul,
  Violeta, Roxo e Rosa (Roxo e Rosa, que não estão no arco-íris, ficam no fim, depois do Violeta).
- Os tons exatos de cada cor são escolhidos no design/plano, dentro dos tokens do tema, respeitando o
  contraste.
- A constituição (Princípio VI) reserva matizes com significado (Rosa marca, Verde Receita, Laranja
  Momento Presente, Azul Momento Futuro, Vermelho alertas). Esta feature inclui a emenda que permite
  às cores de pessoa usar qualquer um desses matizes, desde que o nome da pessoa esteja sempre junto
  (FR-015).
- A troca de cor de uma pessoa aparece para o parceiro ao abrir ou recarregar a tela, não em tempo
  real.
- Desfazer o casal não muda as cores.
- O aviso de dados não salvos na edição do perfil segue o comportamento que ela já tem.
