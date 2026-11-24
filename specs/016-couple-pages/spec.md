# Feature Specification: Páginas do casal

**Feature Branch**: `016-couple-pages`

**Created**: 2026-11-22

**Status**: Draft

**Input**: User description: "Páginas do casal. Agora temos que adicionar as páginas de Planejamento e
Controle do Casal. Obs: algumas coisas já estão feitas. Correções: na página de Planejamento do casal,
está dando erro: Attempted to call parseCouplePlanTab() from the server but parseCouplePlanTab is on
the client. Requisitos: as páginas devem seguir o funcionamento das respectivas páginas individuais,
mas com os gastos do casal. Todo gasto cadastrado nas páginas ou abas de casal é do casal e
proveniente do usuário que cadastrou. Na tela de Controle do casal, cada gasto deve exibir quem foi
que pagou/cadastrou."

**Depends on**: `specs/015-planning-journey` (página livre de planejamento do casal, gastos do casal
no Controle individual), `specs/014-couple-home` (aba Casal, registro de gastos do casal, limites de
cada um), `specs/012-couple-new-planning` (planejamento do casal), `specs/003-spending-control` e
`specs/006-present-moment-parts` (página Controle individual).

## Clarifications

### Session 2026-11-22

- Q: Quem pode editar e apagar um gasto do casal no Controle do casal? → A: Qualquer um dos dois
  membros, inclusive o gasto que o outro registrou; quem pagou nunca muda.
- Q: Os itens planejados do casal (essenciais, livres e metas) guardam e mostram quem os cadastrou?
  → A: Não; só os gastos realizados têm autor (quem pagou). Os itens planejados são do casal, sem
  autor.
- Q: O Controle do casal tem filtro por quem pagou? → A: Sim: Todos, o usuário ou o outro membro;
  filtra a lista, o resumo, as barras e o gráfico, e os limites continuam os do casal.

## Contexto

Já existe, desde a spec 015, a página livre de planejamento do casal (abas Momento Presente e
Momento Futuro, sem a parte Receita), mas ela não abre: o servidor quebra ao ler a aba inicial do
endereço. Já existe também o registro de gastos realizados do casal pela aba Casal da Home (spec 014),
que guarda quem registrou; esses gastos aparecem no Controle individual de quem os registrou, sem
edição (spec 015). Falta a página Controle do casal, com a lista dos gastos do casal, que a spec 014
deixou fora do escopo (FR-021).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Abrir e usar a página de Planejamento do casal (Priority: P1)

Um membro do casal, com o planejamento do casal do mês confirmado, abre a página de Planejamento do
casal (pelo atalho da aba Casal da Home ou pelo endereço, com ou sem a aba no endereço). A página abre
sem erro, na aba pedida, e funciona como a página Planejamento individual: cartões de resumo que
trocam de aba, os grupos Essenciais e Livres no Momento Presente, as Metas no Momento Futuro, e
criar, editar e apagar itens um a um. Todo item criado ali é do casal, sem autor.

**Why this priority**: hoje a página quebra; sem ela o casal não ajusta o planejamento depois de
confirmado.

**Independent Test**: com um casal com planejamento confirmado no mês atual, abrir a página sem aba,
com `?tab=future` e com um valor inválido; criar, editar e apagar um item em cada grupo e conferir os
totais.

**Acceptance Scenarios**:

1. **Given** um casal com planejamento confirmado no mês atual, **When** um membro abre a página de
   Planejamento do casal sem aba no endereço, **Then** a página abre sem erro na aba Momento Presente.
2. **Given** o mesmo casal, **When** o membro abre a página pedindo a aba Momento Futuro no endereço,
   **Then** a página abre na aba Momento Futuro; com qualquer outro valor, abre no Momento Presente.
3. **Given** a página aberta, **When** o membro troca de aba, **Then** o endereço passa a indicar a
   aba atual sem recarregar a página, como na página Planejamento individual.
4. **Given** a página aberta, **When** o membro cria, edita ou apaga um item de um grupo, **Then** o
   total do grupo e o cartão de resumo da aba mudam, e o item muda para os dois membros.
5. **Given** um usuário sem casal formado, **When** abre a página, **Then** vai à Home; **Given** o
   planejamento do casal do mês não confirmado, **When** abre a página, **Then** vai ao fluxo do
   casal (comportamento da spec 015, mantido).
6. **Given** um item do casal alterado na página, **When** o membro abre o Planejamento individual,
   **Then** o item bloqueado "Gastos do Casal" já mostra a nova parte dele (spec 015, FR-019 a
   FR-022).

---

### User Story 2 - Ver os gastos do casal na página Controle do casal (Priority: P1)

Um membro do casal abre a página Controle do casal, que funciona como o Controle individual mas com
os gastos do casal: o mês atual, o limite do Momento Presente do casal, a barra de uso por parte
(Essenciais e Livres) que filtra os gastos, o filtro por categoria, o filtro por quem pagou, o
resumo, o gráfico e a lista dos gastos realizados do casal. Cada gasto da lista mostra quem pagou
(quem o registrou), pelo nome e pela cor da pessoa.

**Why this priority**: é a página que falta; sem ela o casal registra gastos mas não vê a lista nem
quanto já usou de cada parte.

**Independent Test**: com um casal com planejamento confirmado e gastos registrados pelos dois
membros, abrir o Controle do casal com cada membro e conferir a lista (com quem pagou em cada gasto),
os totais, as barras por parte, o filtro por categoria, o filtro por quem pagou e o gráfico.

**Acceptance Scenarios**:

1. **Given** um casal com planejamento confirmado no mês atual e gastos do casal registrados pelos
   dois membros, **When** um membro abre o Controle do casal, **Then** vê todos os gastos do casal do
   mês, dos dois membros, e cada um mostra o primeiro nome de quem pagou junto da cor dessa pessoa (a
   cor nunca sozinha).
2. **Given** a mesma situação, **When** o membro vê o resumo, **Then** o limite do Momento Presente é
   a soma dos gastos essenciais e livres planejados do casal (sem as metas), e o usado é a soma de
   todos os gastos do casal do mês, dos dois membros.
3. **Given** a mesma situação, **When** o membro toca numa parte (Essenciais ou Livres) ou escolhe
   uma categoria, **Then** a lista, o resumo e o gráfico mostram só os gastos daquela parte ou
   categoria, como no Controle individual.
4. **Given** o outro membro registra um gasto do casal, **When** o membro abre ou recarrega o
   Controle do casal, **Then** o novo gasto aparece com o nome do outro membro.
5. **Given** o Controle do casal aberto com o filtro de quem pagou em "Todos", **When** o membro
   escolhe uma pessoa (ele ou o outro membro), **Then** a lista, o resumo, as barras por parte e o
   gráfico mostram só os gastos pagos por essa pessoa, somados aos filtros de parte e categoria
   ativos, e os limites continuam os do casal; ao voltar para "Todos", aparecem os gastos dos dois.
6. **Given** um usuário sem casal formado, **When** tenta abrir o Controle do casal, **Then** vai à
   Home, na aba Individual.
7. **Given** um casal sem planejamento confirmado no mês atual, **When** um membro abre o Controle do
   casal, **Then** vê o convite para planejar o casal, que leva ao fluxo do casal, em vez do painel.

---

### User Story 3 - Registrar, editar e apagar gastos no Controle do casal (Priority: P2)

No Controle do casal há o mesmo formulário de registro do Controle individual (no card ao lado no
desktop e no botão fixo que abre um painel no celular). Todo gasto registrado ali é do casal e de quem
o registrou. Os gastos da lista podem ser editados e apagados como no Controle individual, por qualquer um
dos dois membros, inclusive o gasto que o outro registrou.

**Why this priority**: o registro já existe pela aba Casal; aqui ele fica junto da lista, e a edição
corrige gastos digitados errado.

**Independent Test**: registrar um gasto pelo Controle do casal, conferir que ele aparece no Controle
do casal (com o nome de quem registrou), na aba Casal e no Controle individual de quem registrou (com
o coração, sem edição); editar e apagar esse gasto e conferir a mudança nos três lugares.

**Acceptance Scenarios**:

1. **Given** um membro no Controle do casal, **When** registra um gasto com nome, valor, categoria,
   data e parte válidos, **Then** o gasto entra na lista do Controle do casal como pago por ele,
   conta na aba Casal da Home e aparece no Controle individual dele com o coração e sem edição.
2. **Given** um gasto do casal na lista, registrado por ele ou pelo outro membro, **When** ele edita o valor, a
   categoria, a data ou a parte, **Then** a mudança aparece no Controle do casal, na aba Casal e no
   Controle individual de quem registrou; quem pagou não muda.
3. **Given** um gasto do casal na lista, registrado por ele ou pelo outro membro, **When** ele apaga o gasto e
   confirma, **Then** o gasto some do Controle do casal, da aba Casal e do Controle individual de quem
   registrou.
4. **Given** um usuário que não é membro do casal, **When** tenta editar ou apagar um gasto desse
   casal chamando o servidor direto, **Then** o servidor recusa e nada muda.
5. **Given** dados inválidos no formulário (valor zerado, sem categoria, data fora do permitido),
   **When** o membro tenta salvar, **Then** vê os mesmos erros do Controle individual e nada é salvo.

---

### User Story 4 - Chegar às páginas do casal (Priority: P3)

Na aba Casal da Home, os atalhos levam à página de Planejamento do casal e à página Controle do casal,
como os atalhos da aba Individual levam às páginas individuais.

**Why this priority**: as páginas já são alcançáveis pelo endereço; o atalho só facilita o acesso.

**Independent Test**: com um casal com planejamento confirmado, abrir a aba Casal e tocar em cada
atalho.

**Acceptance Scenarios**:

1. **Given** um membro do casal na aba Casal da Home com o planejamento do mês confirmado, **When**
   toca no atalho de Planejamento, **Then** abre a página de Planejamento do casal.
2. **Given** a mesma situação, **When** toca no atalho de Controle, **Then** abre a página Controle do
   casal.

---

### Edge Cases

- Mês atual sem nenhum gasto do casal: o Controle do casal mostra o limite, o uso zerado e a lista
  vazia com a mensagem de lista vazia do Controle individual.
- Gastos do casal acima do limite: o resumo e as barras mostram o excesso como no Controle
  individual.
- Um membro sai do casal ou o casal é desfeito: os gastos do casal deixam de aparecer para quem saiu;
  o comportamento de dados segue o que já vale para o casal (fora do escopo desta spec).
- Categoria de um gasto do casal apagada ou indisponível: o gasto continua na lista com o
  comportamento do Controle individual para categoria ausente.
- O outro membro altera ou apaga um gasto enquanto a página está aberta: a página mostra a mudança ao
  recarregar; uma ação sobre um gasto que não existe mais mostra erro e atualiza a lista.
- Gasto do casal com data de um mês anterior: aparece só no Controle do mês dele, como no Controle
  individual (o Controle mostra o mês atual).
- Troca de idioma com uma parte ativa no Controle do casal: a parte continua ativa, como no Controle
  individual; o mesmo vale para o filtro de quem pagou.
- Filtro de quem pagou numa pessoa sem gastos no mês (ou na parte e categoria ativas): o resumo
  mostra uso zerado contra o limite do casal e a lista mostra a mensagem de lista vazia.

## Requirements *(mandatory)*

### Functional Requirements

**Planejamento do casal**

- **FR-001**: A página de Planejamento do casal MUST abrir sem erro com qualquer valor de aba no
  endereço (nenhum, Momento Presente, Momento Futuro ou inválido); valor inválido ou ausente abre o
  Momento Presente.
- **FR-002**: A página de Planejamento do casal MUST manter o comportamento definido na spec 015
  (FR-015c): abas Momento Presente e Momento Futuro, sem a parte Receita, com os grupos Essenciais,
  Livres e Metas e criação, edição e exclusão por item; e os mesmos redirecionamentos (sem casal vai à
  Home; sem planejamento do casal confirmado vai ao fluxo do casal).
- **FR-003**: Todo item criado na página de Planejamento do casal MUST pertencer ao planejamento do
  casal, sem autor (o item é um acordo dos dois, não um gasto de um deles); os dois membros veem e
  alteram os mesmos itens.
- **FR-004**: A troca de aba na página de Planejamento do casal MUST atualizar o endereço sem
  recarregar e sem criar entrada no histórico, como na página Planejamento individual.

**Controle do casal**

- **FR-005**: O sistema MUST oferecer a página Controle do casal, acessível só aos membros de um casal
  formado; quem não tem casal MUST ir à Home, na aba Individual.
- **FR-006**: Sem planejamento do casal confirmado no mês atual, o Controle do casal MUST mostrar o
  convite para planejar o casal (que leva ao fluxo do casal) em vez do painel.
- **FR-007**: O Controle do casal MUST mostrar o mês atual com o mesmo painel do Controle individual:
  resumo do Momento Presente, barra de uso por parte (que ativa e desativa uma parte), filtro por
  categoria, gráfico e lista dos gastos realizados, com o mesmo layout no desktop e no celular.
- **FR-008**: O painel do Controle do casal MUST considerar todos os gastos do casal do mês, dos dois
  membros, e nenhum gasto individual.
- **FR-009**: O limite do Momento Presente no Controle do casal MUST ser a soma dos gastos essenciais e
  livres planejados do casal no mês (sem as metas); o limite de cada parte MUST ser o total planejado
  do casal naquela parte (Essenciais ou Livres).
- **FR-010**: Cada gasto da lista do Controle do casal MUST mostrar quem pagou (quem registrou) pelo
  primeiro nome da pessoa e pela cor dela; a cor nunca aparece sem o nome.
- **FR-010a**: O Controle do casal MUST ter um filtro por quem pagou, com as opções "Todos" (padrão
  ao abrir), o usuário e o outro membro, cada pessoa pelo primeiro nome e pela cor. O filtro MUST se
  somar aos filtros de parte e de categoria e filtrar a lista, o resumo, as barras por parte e o
  gráfico; os limites MUST continuar os do casal. Como a parte ativa, o filtro não fica no endereço
  e continua ativo na troca de idioma.
- **FR-011**: O Controle do casal MUST ter o formulário de registro do Controle individual (mesmos
  campos, validações e mensagens); todo gasto registrado ali MUST ser do casal e de quem o registrou,
  definido pela sessão e nunca pelos dados enviados.
- **FR-012**: Os gastos do casal MUST poder ser editados e apagados no Controle do casal por
  qualquer um dos dois membros do casal, inclusive o gasto que o outro registrou. O servidor MUST
  recusar edição ou exclusão por quem não é membro do casal do gasto.
- **FR-013**: Editar um gasto do casal MUST manter quem pagou; só nome, valor, categoria, data e parte
  podem mudar, com as mesmas validações do registro.
- **FR-014**: Registrar, editar ou apagar um gasto do casal MUST atualizar o Controle do casal, a aba
  Casal da Home e o Controle individual (e o painel da aba Individual) de quem registrou o gasto.
- **FR-015**: No Controle individual, os gastos do casal MUST continuar sem edição nem exclusão, com o
  coração e o rótulo "Gasto do casal" (spec 015, FR-023 a FR-025); a alteração fica só no Controle do
  casal.
- **FR-016**: Os gastos do casal e o Controle do casal MUST ser visíveis e alteráveis só pelos dois
  membros do casal (spec 014, FR-023).

**Acesso**

- **FR-017**: Na aba Casal da Home, os atalhos MUST levar à página de Planejamento do casal e à página
  Controle do casal.
- **FR-018**: Todo texto novo das páginas do casal MUST existir nos idiomas já suportados pelo app.

**Escopo**

- **FR-019**: Esta spec substitui o FR-021 da spec 014 (lista dos gastos do casal com edição e
  exclusão fora do escopo): a lista e a edição passam a existir no Controle do casal.

### Key Entities

- **Gasto realizado do casal**: gasto do mês pago por um membro em nome do casal; tem nome, valor,
  categoria, data, parte do Momento Presente (Essenciais ou Livres), o casal e quem o registrou (quem
  pagou). Já existe (spec 014).
- **Planejamento do casal do mês**: gastos essenciais, livres e metas do casal, sem autor por item;
  define os limites do Controle do casal. Já existe (spec 012).
- **Membro do casal**: pessoa com primeiro nome e cor, usada para mostrar quem pagou cada gasto.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A página de Planejamento do casal abre sem erro em 100% das combinações de aba no
  endereço (nenhuma, Momento Presente, Momento Futuro, inválida).
- **SC-002**: Em 100% dos gastos listados no Controle do casal, quem pagou aparece pelo nome junto da
  cor.
- **SC-003**: O total usado no Controle do casal é igual, centavo a centavo, à soma dos gastos do casal
  do mês registrados pelos dois membros, e igual ao total mostrado na aba Casal da Home.
- **SC-004**: Um membro registra um gasto do casal pelo Controle do casal em menos de 1 minuto, e o
  gasto aparece nos três lugares (Controle do casal, aba Casal, Controle individual de quem registrou)
  ao abrir cada página em seguida.
- **SC-005**: 0 gastos do casal são alterados ou apagados por quem não é membro do casal, em
  tentativas chamando o servidor direto.
- **SC-006**: Um membro do casal chega a cada página do casal a partir da aba Casal da Home em um
  toque.

## Assumptions

- A página de Planejamento do casal continua sem a parte Receita (decisão da spec 015): a renda de
  cada um é editada no fluxo do casal e no Planejamento individual. "Seguir a página individual" vale
  para as abas, os cartões de resumo e a edição por item.
- O Controle do casal mostra só o mês atual, como o Controle individual.
- O casal não tem divisão por porcentagem entre Essenciais e Livres: o limite de cada parte é o total
  planejado do casal naquela parte.
- "Quem pagou" é sempre quem registrou o gasto; não há opção de registrar um gasto em nome do outro
  membro.
- O registro de gastos do casal pela aba Casal da Home continua existindo e segue as mesmas regras do
  registro pelo Controle do casal.
- O limite de cada membro (porcentagem do limite de Juntos, spec 014) continua na aba Casal da Home; o
  Controle do casal não repete esse painel por pessoa.
