# Feature Specification: Ajustes de interface

**Feature Branch**: `017-ui-adjustments`

**Created**: 2026-11-23

**Status**: Draft

**Input**: User description: "Ajustes. Na tela de planejamento do casal, o mês e ano deve estar como
subtítulo do título da página (\"Planejamento do casal\" / \"Novembro de 2026\"); hoje está
\"Planejamento do casal de novembro\". Ao fim dessa tela, deve exibir a porcentagem dos gastos
planejados destinada a cada pessoa do casal, com valor e porcentagem, nas duas abas (Momento Presente
e Momento Futuro). Na página de Controle do casal, o gráfico passa a depender de um filtro: por pessoa
(como na Home: pessoa 1, pessoa 2 e Juntos) ou por tipo de gasto (Essenciais, Livre e uma opção
\"Tudo\" que junta os dois, em cinza, também no gráfico); os nomes do filtro ficam a meu critério. No
Controle individual, também adicionar o \"Tudo\". Na lista de gastos das telas de Controle, tirar o
nome da categoria de baixo do nome do gasto e deixá-lo só como tooltip no ícone da categoria. Em todas
as telas que não sejam a Home, um botão \"Voltar\" no canto esquerdo, no início da tela, que volta para
a Home. No cabeçalho e onde mais tiver o título do projeto, colocar a logo (public/logoBright.png no
tema claro e public/logoDark.png no tema escuro), sem o ícone no título."

**Depends on**: `specs/016-couple-pages` (páginas Planejamento do casal e Controle do casal),
`specs/014-couple-home` (gráfico por pessoa da aba Casal, limites de cada um), `specs/012-couple-new-planning`
(proporção de cada pessoa e regra de arredondamento, FR-022), `specs/006-present-moment-parts`
(gráfico por parte do Controle individual), `specs/009-home-dashboard` (cabeçalho com o nome da
plataforma).

## Clarifications

### Session 2026-11-23

- Q: Quando alguém abre o Controle do casal, o gráfico começa em qual visão? → A: "Quem gastou"
  (cada pessoa e Juntos), igual à aba Casal da Home.
- Q: O bloco de divisão do Momento Presente mostra só o total ou também Essenciais e Livres? → A: Só
  o total da aba (essenciais + livres), uma linha por pessoa com valor e porcentagem.
- Q: O que acontece ao tocar em "Voltar" no meio de um fluxo de planejamento com mudanças não
  salvas? → A: Os fluxos de planejamento (individual e do casal) não têm o botão "Voltar".

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver a divisão do planejamento do casal entre os dois (Priority: P1)

Um membro do casal abre a página de Planejamento do casal. O título é "Planejamento do casal" e,
logo abaixo, como subtítulo, o mês e o ano do planejamento ("Novembro de 2026"). No fim de cada aba
(Momento Presente e Momento Futuro) há um bloco com a parte de cada pessoa no total planejado daquela
aba: o nome da pessoa, a cor dela, o valor e a porcentagem.

**Why this priority**: é a informação nova mais útil do pacote: cada um sabe quanto do planejamento
do casal sai do próprio bolso sem abrir a Revisão.

**Independent Test**: com um casal com planejamento confirmado e rendas diferentes, abrir a página,
conferir título e subtítulo, e conferir o bloco de divisão nas duas abas; criar um item e ver o bloco
mudar.

**Acceptance Scenarios**:

1. **Given** a página de Planejamento do casal de novembro de 2026, **When** o membro a abre,
   **Then** vê o título "Planejamento do casal" e, abaixo, o subtítulo "Novembro de 2026" (no idioma
   escolhido, com a primeira letra maiúscula), e não vê mais "Planejamento do casal de novembro".
2. **Given** um casal em que um ganha 60% da renda do casal e o outro 40%, com R$ 1.000,00 de gastos
   essenciais e livres planejados, **When** o membro vê o fim da aba Momento Presente, **Then** vê as
   duas pessoas, cada uma com o nome e a cor, com R$ 600,00 (60%) e R$ 400,00 (40%).
3. **Given** a mesma situação com R$ 500,00 de metas, **When** o membro vê o fim da aba Momento
   Futuro, **Then** vê R$ 300,00 (60%) e R$ 200,00 (40%).
4. **Given** a página aberta, **When** o membro cria, edita ou apaga um item, **Then** os valores do
   bloco de divisão da aba mudam junto com os totais; as porcentagens não mudam.

---

### User Story 2 - Escolher o que o gráfico do Controle do casal mostra (Priority: P1)

No Controle do casal, acima ou junto do gráfico, há um seletor de duas opções: **"Quem gastou"** e
**"Tipo de gasto"**. Em "Quem gastou", o gráfico mostra uma linha por pessoa e uma linha "Juntos",
como o gráfico da aba Casal da Home. Em "Tipo de gasto", mostra as linhas Essenciais, Livre e uma
linha "Tudo" (a soma das duas, em cinza).

**Why this priority**: hoje o gráfico do casal só mostra as partes; ver quanto cada um já gastou é a
pergunta mais comum do casal.

**Independent Test**: com gastos dos dois membros nas duas partes, alternar o seletor e conferir as
linhas, os limites e a legenda de cada visão; combinar com os filtros de parte, categoria e quem pagou.

**Acceptance Scenarios**:

1. **Given** o Controle do casal aberto pela primeira vez, **When** o membro olha o gráfico,
   **Then** o seletor está em "Quem gastou" e o gráfico mostra uma linha por pessoa e "Juntos".
2. **Given** o seletor em "Tipo de gasto", **When** o membro vê o gráfico, **Then** a linha "Tudo" é
   cinza, aparece na legenda com o nome "Tudo", soma os gastos essenciais e livres dia a dia e tem
   como limite o limite do Momento Presente do casal (essenciais + livres planejados).
3. **Given** o seletor em "Quem gastou", **When** o membro vê o gráfico, **Then** vê uma linha para
   cada pessoa, na cor e com o nome dela, com o limite de cada um igual ao da aba Casal da Home
   (spec 014), e uma linha "Juntos" com o limite do casal, como na Home.
4. **Given** o seletor em qualquer visão e uma parte ou categoria ativa, **When** o membro vê o
   gráfico, **Then** as linhas só contam os gastos daquela parte ou categoria, como hoje.
5. **Given** o seletor em "Tipo de gasto" e uma parte ativa (Essenciais ou Livres), **When** o membro
   vê o gráfico, **Then** vê só a linha daquela parte, sem "Tudo" (seria a mesma linha).
6. **Given** o seletor em "Quem gastou" e o filtro de quem pagou numa pessoa, **When** o membro vê o
   gráfico, **Then** vê só a linha daquela pessoa, sem "Juntos".
7. **Given** o seletor numa visão, **When** o membro troca de idioma ou recarrega a página, **Then**
   a visão escolhida continua.

---

### User Story 3 - Ver a linha "Tudo" no Controle individual (Priority: P2)

No Controle individual, o gráfico ganha a linha "Tudo" (em cinza), a soma dos gastos essenciais e
livres, com o limite do Momento Presente. Não há seletor: o individual só tem a visão por tipo de
gasto.

**Why this priority**: dá a visão do total do mês no mesmo gráfico, mas o Controle individual já
funciona sem ela.

**Independent Test**: com gastos nas duas partes, abrir o Controle individual e conferir a linha
"Tudo"; ativar uma parte e conferir que ela some.

**Acceptance Scenarios**:

1. **Given** o Controle individual sem parte ativa, **When** o usuário vê o gráfico, **Then** vê as
   linhas Essenciais, Livre e Tudo (cinza), com o limite de "Tudo" igual ao limite do Momento
   Presente.
2. **Given** uma parte ativa, **When** o usuário vê o gráfico, **Then** vê só a linha da parte.

---

### User Story 4 - Voltar para a Home de qualquer tela (Priority: P2)

Em toda tela da área logada que não seja a Home nem uma etapa de fluxo de planejamento, há um botão "Voltar" no início da tela, no canto
esquerdo, acima do título (o padrão conhecido como *back button* / navegação "para cima"). Ele
sempre leva à Home.

**Why this priority**: hoje só o logo do cabeçalho volta para a Home, e muita gente não percebe.

**Independent Test**: abrir cada tela listada no FR-012 e tocar em "Voltar".

**Acceptance Scenarios**:

1. **Given** o usuário em qualquer tela listada no FR-012, **When** olha o início
   da tela, **Then** vê o botão "Voltar" com uma seta para a esquerda, no canto esquerdo, antes do
   título.
2. **Given** o botão "Voltar" numa tela do casal (Planejamento do casal ou Controle do casal),
   **When** o usuário toca nele, **Then** vai à Home na aba Casal; nas demais telas, vai à
   Home na aba Individual.
3. **Given** a Home ou uma etapa de um fluxo de planejamento (individual ou do casal), **When** o
   usuário olha o início da tela, **Then** não há botão "Voltar".

---

### User Story 5 - Lista de gastos do Controle mais limpa (Priority: P3)

Nas listas de gastos do Controle individual e do Controle do casal, o nome da categoria deixa de
aparecer embaixo do nome do gasto. Ele aparece só como tooltip do ícone da categoria (ao passar o
mouse, ao focar pelo teclado ou ao tocar no ícone no celular).

**Why this priority**: reduz texto na tela; não muda nenhuma informação.

**Independent Test**: abrir as duas listas, conferir que o nome da categoria não aparece embaixo do
gasto e que o tooltip do ícone mostra o nome.

**Acceptance Scenarios**:

1. **Given** um gasto na lista do Controle, **When** o usuário vê a linha, **Then** vê o ícone, o
   nome do gasto e o que mais já aparecia (data, valor, quem pagou, marca de gasto do casal), mas não o
   nome da categoria.
2. **Given** a mesma linha, **When** o usuário passa o mouse, foca ou toca no ícone da categoria,
   **Then** vê o nome da categoria num tooltip.
3. **Given** um leitor de tela, **When** chega ao ícone, **Then** ouve o nome da categoria.

---

### User Story 6 - Logo do produto (Priority: P3)

O cabeçalho, a tela de login e a tela de convite mostram a logo do produto no lugar do ícone e do
nome escritos. A logo muda com o tema: a versão clara no tema claro e a escura no tema escuro.

**Why this priority**: identidade visual; não muda nenhum fluxo.

**Independent Test**: abrir o cabeçalho, o login e o convite nos dois temas.

**Acceptance Scenarios**:

1. **Given** o tema claro, **When** o usuário vê o cabeçalho, o login ou o convite, **Then** vê a
   logo da versão para tema claro e não vê o ícone da carteira nem o nome escrito ao lado.
2. **Given** o tema escuro, **When** o usuário vê as mesmas telas, **Then** vê a logo da versão para
   tema escuro.
3. **Given** o cabeçalho, **When** o usuário toca na logo, **Then** vai à Home, como hoje.
4. **Given** um leitor de tela, **When** chega à logo, **Then** ouve o nome do produto.

---

### Edge Cases

- Renda do casal zero no mês: cada pessoa fica com 50%, como na spec 014; o bloco de divisão mostra
  50% e metade do total para cada um.
- Total planejado da aba zero (nenhum item): o bloco mostra as porcentagens e R$ 0,00 para cada um.
- Centavos que não fecham na divisão: arredondados pela regra da Revisão do casal (spec 012, FR-022),
  para a soma das duas partes dar o total da aba.
- Porcentagens com casas decimais: mostradas como número inteiro, arredondadas de forma que as duas
  somem 100%.
- "Quem gastou" sem nenhum gasto de uma pessoa: a linha dela fica em zero, com o limite dela.
- Membro com o filtro de quem pagou numa pessoa e o seletor em "Tipo de gasto": as linhas Essenciais,
  Livre e Tudo contam só os gastos daquela pessoa, contra os limites do casal (como hoje).
- Categoria ausente ou apagada de um gasto: o tooltip mostra o mesmo texto que a lista mostrava
  para categoria ausente.
- Tela de login e convite (fora da área logada, sem Home acessível antes de entrar): não têm botão
  "Voltar".
- Imagem da logo que não carrega: o texto alternativo com o nome do produto aparece no lugar.

## Requirements *(mandatory)*

### Functional Requirements

**Planejamento do casal**

- **FR-001**: A página de Planejamento do casal MUST mostrar o título "Planejamento do casal" e, como
  subtítulo logo abaixo, o mês e o ano do planejamento por extenso, com a primeira letra maiúscula, no
  idioma escolhido (ex.: "Novembro de 2026", "November 2026").
- **FR-002**: No fim da aba Momento Presente, a página MUST mostrar um bloco com a parte de cada pessoa
  do casal no total planejado da aba (gastos essenciais + livres): uma linha por pessoa, com nome e cor
  (a cor nunca sozinha), valor e porcentagem; sem detalhe por grupo.
- **FR-003**: No fim da aba Momento Futuro, a página MUST mostrar o mesmo bloco para o total das metas
  do casal.
- **FR-004**: A porcentagem de cada pessoa MUST ser a proporção da renda dela na renda do casal no
  mês, a mesma usada na Revisão do casal (spec 012) e no item "Gastos do Casal" do Planejamento
  individual (spec 015); com renda do casal zero, 50% para cada um.
- **FR-005**: O valor de cada pessoa MUST ser a proporção × o total da aba, com a regra de
  arredondamento da spec 012 (FR-022), e MUST se atualizar quando um item da aba é criado, editado ou
  apagado.

**Gráfico do Controle**

- **FR-006**: O Controle do casal MUST ter um seletor do gráfico com duas opções, "Quem gastou" e
  "Tipo de gasto"; a opção inicial é "Quem gastou".
- **FR-007**: Em "Tipo de gasto", o gráfico MUST mostrar as linhas Essenciais, Livre e "Tudo". "Tudo"
  é o gasto acumulado das duas partes, em cinza (cor neutra do tema, com valor nos dois temas e
  contraste mínimo de 3:1), com o limite do Momento Presente do casal como linha tracejada.
- **FR-008**: Em "Quem gastou", o gráfico MUST mostrar uma linha por pessoa (com a cor e o nome dela)
  e a linha "Juntos", com os mesmos limites e cores do gráfico da aba Casal da Home (spec 014).
- **FR-009**: Os filtros existentes (parte, categoria e quem pagou) MUST continuar valendo para as
  linhas das duas visões. Com uma parte ativa, "Tipo de gasto" MUST mostrar só a linha da parte; com
  uma pessoa no filtro de quem pagou, "Quem gastou" MUST mostrar só a linha dessa pessoa.
- **FR-010**: A visão escolhida no seletor MUST continuar ao trocar de idioma e ao recarregar a página.
- **FR-011**: O Controle individual MUST mostrar a linha "Tudo" (mesma cor e regra do FR-007, com o
  limite do Momento Presente do usuário) quando não há parte ativa, e MUST NOT ter o seletor.

**Botão Voltar**

- **FR-012**: As telas da área logada abaixo MUST ter um botão "Voltar", com uma seta
  para a esquerda e o texto "Voltar", no canto esquerdo, no início do conteúdo, antes do título:
  Planejamento, Planejamento do casal, Controle, Controle do casal e Perfil.
- **FR-013**: O botão "Voltar" MUST levar sempre à Home (não ao histórico do navegador): na aba Casal a
  partir das telas do casal, e na aba Individual a partir das demais.
- **FR-014**: A Home, o login, o convite e as etapas dos fluxos de planejamento (individual e do
  casal: Receita, Gastos, Revisão) MUST NOT ter o botão "Voltar"; os fluxos mantêm só a navegação
  de etapas que já têm.

**Lista de gastos do Controle**

- **FR-015**: Nas listas de gastos do Controle individual e do Controle do casal, o nome da categoria
  MUST NOT aparecer como texto embaixo do nome do gasto.
- **FR-016**: O ícone da categoria nessas listas MUST mostrar o nome da categoria num tooltip ao passar
  o mouse, ao receber foco do teclado e ao ser tocado, e MUST ter o nome da categoria como nome
  acessível.
- **FR-017**: As listas de gastos fora do Controle (Planejamento, fluxos) MUST continuar como estão.

**Logo**

- **FR-018**: O cabeçalho da área logada, a tela de login e a tela de convite MUST mostrar a logo do
  produto no lugar do ícone e do nome escrito; o ícone de carteira MUST sair.
- **FR-019**: A logo MUST usar a versão para tema claro no tema claro e a versão para tema escuro no
  tema escuro, sem mostrar as duas ao mesmo tempo.
- **FR-020**: A logo MUST ter o nome do produto como texto alternativo; no cabeçalho, MUST continuar
  levando à Home, com alvo de toque de no mínimo 44 × 44 px.
- **FR-021**: O título da aba do navegador MUST continuar sendo o nome do produto em texto.

**Geral**

- **FR-022**: Todos os textos novos ("Voltar", "Quem gastou", "Tipo de gasto", "Tudo", rótulos do
  bloco de divisão) MUST existir em todos os idiomas do produto.
- **FR-023**: Todas as mudanças MUST funcionar a partir de 360 px de largura, nos dois temas, com
  contraste WCAG 2.1 AA.

### Key Entities

- **Divisão do planejamento do casal**: para cada aba, a parte de cada pessoa no total planejado
  (pessoa, porcentagem, valor); calculada na leitura a partir da renda do casal e dos itens, sem dado
  novo gravado.
- **Visão do gráfico do casal**: "Quem gastou" ou "Tipo de gasto"; preferência de tela, não é dado
  financeiro.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% dos casos, a soma dos valores do bloco de divisão é igual ao total da aba,
  centavo por centavo, e a soma das porcentagens é 100%.
- **SC-002**: Os valores do bloco de divisão são iguais aos do item "Gastos do Casal" do Planejamento
  individual de cada pessoa no mesmo mês (no Momento Presente, a soma dos dois itens, Gastos
  Essenciais e Livre), e as porcentagens são iguais às da aba Casal da Home.
- **SC-003**: Um membro do casal descobre quanto cada pessoa gastou no mês, no Controle do casal, com
  no máximo 1 toque a partir da página aberta.
- **SC-004**: De qualquer tela listada no FR-012, o usuário chega à Home com 1 toque no
  botão "Voltar".
- **SC-005**: Cada linha da lista de gastos do Controle tem uma linha de texto a menos que hoje, sem
  perder nenhuma informação (a categoria segue acessível no ícone).
- **SC-006**: A logo certa aparece nos dois temas em 100% das telas listadas no FR-018.

## Assumptions

- Nomes do seletor: "Quem gastou" e "Tipo de gasto" (o usuário deixou a escolha livre e não gostou de
  "Por pessoa"); a linha somada se chama "Tudo", como pedido, e a linha conjunta por pessoa continua
  "Juntos", como na Home.
- A visão escolhida é guardada no endereço da página, como a parte ativa e o filtro de quem pagou,
  para sobreviver à troca de idioma e ao recarregamento; não é gravada no perfil.
- "Porcentagem destinada a cada casal" foi entendida como a parte de cada pessoa do casal.
- O botão "Voltar" vai sempre à Home (pedido do usuário), e não à página anterior do navegador.
- "Onde mais tiver o título do projeto" foi entendido como o cabeçalho, o login e o convite (os
  lugares em que o nome aparece na tela hoje); o título da aba do navegador continua em texto.
- Os arquivos da logo já estão no projeto (`public/logoBright.png` e `public/logoDark.png`) e são
  usados como estão.
- O gráfico da aba Casal da Home não muda.
