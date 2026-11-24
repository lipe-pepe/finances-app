# Feature Specification: Correções de interface

**Feature Branch**: `018-ui-fixes`

**Created**: 2026-11-23

**Status**: Draft

**Input**: User description: "Ajustes. Na página Controle do casal, os filtros \"Todos, Pessoa 1,
Pessoa 2\" devem sair e dar lugar ao \"Quem gastou\" e \"Tipo de gasto\"; mudar isso muda o gráfico,
a barra e os outros dados da página. O seletor \"Quem gastou\" / \"Tipo de gasto\" sai de logo acima
do gráfico, onde está hoje. Na página de login, ter a opção de ver a senha com o olhinho no campo, e
corrigir o bug que mostra \"Não foi possível salvar. Verifique sua conexão e tente novamente.\" logo
depois de um login que deu certo, pouco antes de ir para a Home. Na página de perfil, as opções de cor
ficam dentro de um select, e não espalhadas como um grupo de rádios."

**Depends on**: `specs/017-ui-adjustments` (seletor "Quem gastou" / "Tipo de gasto" e linha "Tudo"),
`specs/016-couple-pages` (Controle do casal e filtro de quem pagou), `specs/014-couple-home` (barra e
gráfico por pessoa da aba Casal da Home), `specs/013-user-colors` (cores das pessoas e cor do parceiro
indisponível), `specs/001-financial-planning` (login).

## Clarifications

### Session 2026-11-23

- Q: Na visão "Quem gastou", tocar numa pessoa na barra também filtra a lista de gastos? → A: Sim:
  a pessoa escolhida filtra o resumo, o gráfico e a lista (só os gastos que ela pagou).
- Q: O select de cor substitui a grade também na confirmação do convite de parceiro? → A: Sim, nas
  duas telas (perfil e confirmação do convite).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver o Controle do casal por pessoa ou por tipo de gasto (Priority: P1)

Um membro do casal abre o Controle do casal. No lugar do filtro "Todos / Pessoa 1 / Pessoa 2", no
topo do painel, junto do filtro de categoria, fica o seletor "Quem gastou" / "Tipo de gasto". Ele não
aparece mais logo acima do gráfico. A visão escolhida muda o painel inteiro:

- **Quem gastou**: a barra de uso mostra as duas pessoas e Juntos (como na aba Casal da Home), o
  resumo (Limite, Gasto, Disponível, Usado) e o gráfico mostram as duas pessoas e Juntos. Tocar numa
  pessoa na barra filtra o painel e a lista de gastos por ela; tocar de novo, ou em Juntos, volta ao
  casal.
- **Tipo de gasto**: a barra de uso mostra Gastos Essenciais e Livre, o gráfico mostra Essenciais,
  Livre e Tudo, e tocar numa parte filtra o painel e a lista por ela, como hoje.

**Why this priority**: hoje a página tem dois controles que fazem quase a mesma coisa (o filtro de
quem pagou e o seletor do gráfico), e só o gráfico muda com o seletor. É o ajuste que o usuário mais
sente.

**Independent Test**: abrir o Controle do casal com gastos dos dois nas duas partes; conferir que não
há mais "Todos / Pessoa 1 / Pessoa 2"; alternar entre as visões e ver barra, resumo, gráfico e lista
mudarem juntos; escolher uma pessoa e depois uma parte.

**Acceptance Scenarios**:

1. **Given** o Controle do casal aberto, **When** o membro olha o topo do painel, **Then** vê o
   seletor "Quem gastou" / "Tipo de gasto" junto do filtro de categoria, não vê os botões "Todos",
   "Ana" e "Bruno" de quem pagou, e não há seletor logo acima do gráfico.
2. **Given** a visão "Quem gastou" (a inicial), **When** a página abre, **Then** a barra de uso tem
   as duas pessoas (com o primeiro nome junto da cor) e Juntos, o resumo mostra o limite e o gasto do
   casal, e o gráfico mostra as duas pessoas e Juntos com os mesmos limites e cores da aba Casal da
   Home.
3. **Given** a visão "Quem gastou", **When** o membro toca em "Bruno" na barra, **Then** o resumo
   mostra o limite e o gasto do Bruno, o gráfico mostra só a linha dele e a lista mostra só os gastos
   que ele pagou; **When** toca de novo em "Bruno" ou em Juntos, **Then** tudo volta ao casal.
4. **Given** a visão "Tipo de gasto", **When** a página mostra o painel, **Then** a barra de uso tem
   Gastos Essenciais e Livre com a porcentagem do limite, o gráfico tem Essenciais, Livre e Tudo, e o
   resumo mostra o limite do Momento Presente do casal.
5. **Given** a visão "Tipo de gasto", **When** o membro toca em "Livre" na barra, **Then** o resumo, o
   gráfico (sem "Tudo") e a lista passam a considerar só os gastos livres.
6. **Given** uma pessoa escolhida em "Quem gastou", **When** o membro troca para "Tipo de gasto",
   **Then** a escolha da pessoa é desfeita e o painel mostra o casal inteiro por parte (e o inverso
   para uma parte escolhida).
7. **Given** uma categoria escolhida no filtro de categoria, **When** o membro alterna as visões,
   **Then** a categoria continua aplicada à barra, ao resumo, ao gráfico e à lista nas duas visões.
8. **Given** a visão "Tipo de gasto", **When** o membro recarrega a página ou troca de idioma,
   **Then** a visão continua a mesma (como na spec 017).

---

### User Story 2 - Entrar sem ver uma mensagem de erro falsa (Priority: P1)

Uma pessoa digita o email e a senha certos e toca em "Entrar". Hoje aparece por um instante a
mensagem "Não foi possível salvar. Verifique sua conexão e tente novamente." antes de a Home abrir.
Depois da correção, o login certo nunca mostra mensagem de erro: o botão fica em "Entrando…" até a
Home (ou o convite) abrir.

**Why this priority**: é um bug na primeira tela do produto, e a mensagem diz que algo deu errado
quando deu certo, o que tira a confiança de quem entra.

**Independent Test**: entrar com credenciais certas e conferir que nenhuma mensagem de erro aparece
até a Home abrir; entrar com senha errada e conferir que a mensagem de credenciais inválidas continua
aparecendo.

**Acceptance Scenarios**:

1. **Given** email e senha certos, **When** a pessoa toca em "Entrar", **Then** nenhuma mensagem de
   erro aparece em nenhum momento, o botão mostra "Entrando…" e fica desabilitado até a Home abrir.
2. **Given** email e senha certos e um link de convite como destino, **When** a pessoa entra,
   **Then** vai para o convite sem mensagem de erro.
3. **Given** email ou senha errados, **When** a pessoa toca em "Entrar", **Then** vê a mesma mensagem
   genérica de credenciais inválidas de hoje, e o botão volta a "Entrar".
4. **Given** uma falha real de conexão durante o login, **When** a pessoa toca em "Entrar", **Then**
   vê a mensagem de conexão, como hoje.

---

### User Story 3 - Ver a senha enquanto digita (Priority: P2)

No campo de senha do login há um botão com um ícone de olho, dentro do campo, à direita. Tocar nele
mostra a senha em texto; tocar de novo esconde. O ícone muda (olho / olho riscado) e o nome do botão
diz o que ele vai fazer ("Mostrar senha" / "Ocultar senha").

**Why this priority**: evita erro de digitação, principalmente no celular, mas não impede ninguém de
entrar.

**Independent Test**: digitar uma senha, tocar no olho e ver o texto; tocar de novo e ver os pontos;
conferir que o formulário não foi enviado e que a senha digitada continua igual.

**Acceptance Scenarios**:

1. **Given** o login aberto, **When** a pessoa olha o campo de senha, **Then** a senha está escondida
   e há um botão "Mostrar senha" com o ícone de olho dentro do campo.
2. **Given** uma senha digitada, **When** a pessoa toca em "Mostrar senha", **Then** a senha aparece
   em texto, o ícone vira o olho riscado e o botão passa a se chamar "Ocultar senha"; o formulário não
   é enviado e o texto não muda.
3. **Given** a senha visível, **When** a pessoa toca em "Ocultar senha", **Then** a senha volta a
   ficar escondida.
4. **Given** a senha visível, **When** a pessoa envia o formulário, **Then** o login funciona como com
   a senha escondida.
5. **Given** o teclado, **When** a pessoa navega com Tab, **Then** chega ao botão do olho depois do
   campo de senha e consegue acioná-lo com Enter ou Espaço.

---

### User Story 4 - Escolher a cor num select (Priority: P3)

Na página de perfil, ao editar, a cor da pessoa é escolhida num select (lista suspensa), e não numa
grade de 11 opções. O campo fechado mostra a amostra e o nome da cor escolhida; aberto, lista as 11
cores na ordem do espectro, cada uma com amostra e nome. A cor do parceiro aparece na lista
desabilitada, com o texto "Cor de {nome}". A confirmação do convite de parceiro, que tem a mesma
escolha de cor, passa a usar o mesmo select.

**Why this priority**: deixa o formulário de perfil mais curto e organizado, sem mudar o que a pessoa
consegue fazer.

**Independent Test**: abrir o perfil, editar, abrir o select de cor, escolher outra cor e salvar;
conferir que a cor do parceiro não pode ser escolhida.

**Acceptance Scenarios**:

1. **Given** o perfil em edição, **When** a pessoa olha o campo de cor, **Then** vê um select com o
   rótulo de cor que mostra a amostra e o nome da cor atual, e não vê mais a grade de opções.
2. **Given** o select aberto, **When** a pessoa olha as opções, **Then** vê as 11 cores na ordem do
   espectro, cada uma com amostra e nome, e a atual marcada.
3. **Given** uma pessoa com parceiro, **When** ela abre o select, **Then** a cor do parceiro aparece
   desabilitada com o texto "Cor de {nome do parceiro}" e não pode ser escolhida.
4. **Given** outra cor escolhida, **When** a pessoa salva o perfil, **Then** a cor nova é gravada como
   hoje, e um erro de validação da cor aparece junto do select.
5. **Given** o teclado, **When** a pessoa foca o select, **Then** consegue abri-lo, percorrer as cores
   com as setas e escolher uma com Enter.

---

### Edge Cases

- Controle do casal, "Quem gastou", pessoa sem gasto no mês: ao escolhê-la, o resumo mostra gasto
  zero e o limite dela, o gráfico mostra a linha dela zerada e a lista mostra o estado vazio.
- Controle do casal com limite do casal zero: as duas visões mostram limite zero sem erro, como hoje.
- Controle do casal: a visão "Quem gastou" com uma categoria que não tem gastos mostra barra, gráfico e
  resumo zerados e a lista vazia.
- Controle do casal: gastos com quem pagou que não é mais membro não existem (quem pagou é sempre um
  dos dois); não há caso a tratar.
- Login: a pessoa toca em "Entrar" duas vezes seguidas; o botão já fica desabilitado no primeiro toque.
- Login: o gerenciador de senhas do navegador preenche a senha; o botão do olho continua funcionando.
- Login: a senha visível nunca é guardada nem mostrada fora do campo; ao recarregar, volta escondida.
- Perfil: sem parceiro, nenhuma cor aparece desabilitada.
- Perfil: a cor salva é a mesma do parceiro (dado antigo); a opção aparece marcada e desabilitada, e
  salvar sem trocar mostra o erro de cor já existente.

## Requirements *(mandatory)*

### Functional Requirements

**Controle do casal**

- **FR-001**: O Controle do casal MUST deixar de ter o filtro de quem pagou ("Todos" e uma opção por
  pessoa).
- **FR-002**: O seletor "Quem gastou" / "Tipo de gasto" MUST ficar no topo do painel, junto do filtro
  de categoria, no lugar onde estava o filtro de quem pagou, e MUST deixar de aparecer logo acima do
  gráfico.
- **FR-003**: A visão escolhida MUST mudar a barra de uso, o resumo, o gráfico e a lista: em "Quem
  gastou", a barra mostra as duas pessoas e Juntos; em "Tipo de gasto", a barra mostra as partes do
  Momento Presente.
- **FR-004**: Em "Quem gastou", a barra de uso, o resumo e o gráfico MUST usar as mesmas
  porcentagens, limites, cores e textos da aba Casal da Home (spec 014), e a pessoa MUST sempre
  aparecer com o primeiro nome junto da cor.
- **FR-005**: Em "Quem gastou", tocar numa pessoa na barra MUST filtrar o resumo (limite e gasto
  dela), o gráfico (só a linha dela) e a lista (só os gastos que ela pagou); tocar de novo nela, ou em
  Juntos, MUST voltar ao casal.
- **FR-006**: Em "Tipo de gasto", a barra, o resumo, o gráfico (com "Tudo" sem parte ativa) e a lista
  MUST funcionar como o Controle do casal funciona hoje com uma parte ativa ou sem ela.
- **FR-007**: Trocar de visão MUST desfazer a pessoa ou a parte escolhida; o filtro de categoria MUST
  continuar aplicado nas duas visões.
- **FR-008**: A visão MUST continuar sendo guardada no endereço (spec 017): sobrevive ao
  recarregamento e à troca de idioma, e "Quem gastou" é a visão inicial.
- **FR-009**: A lista de gastos MUST continuar mostrando quem pagou cada gasto ("Pago por {nome}") nas
  duas visões.

**Login**

- **FR-010**: Um login com credenciais certas MUST NOT mostrar nenhuma mensagem de erro em nenhum
  momento; o botão MUST ficar em "Entrando…" e desabilitado até a página de destino (Home ou convite)
  abrir.
- **FR-011**: Credenciais erradas MUST continuar mostrando a mensagem genérica de credenciais
  inválidas, e uma falha real de conexão MUST continuar mostrando a mensagem de conexão.
- **FR-012**: O campo de senha MUST ter, dentro dele e à direita, um botão que alterna entre mostrar e
  esconder a senha, com o ícone de olho (escondida) ou olho riscado (visível) e o nome acessível
  "Mostrar senha" / "Ocultar senha" no idioma escolhido.
- **FR-013**: O botão do olho MUST NOT enviar o formulário nem mudar o texto digitado, MUST ser
  alcançável pelo teclado e MUST ter alvo de pelo menos 44 × 44 px.
- **FR-014**: A senha MUST começar escondida toda vez que o login abre.

**Perfil**

- **FR-015**: A cor da pessoa no perfil MUST ser escolhida num select, que mostra a amostra e o nome
  da cor escolhida quando fechado.
- **FR-016**: As opções do select MUST ser as 11 cores na ordem do espectro (spec 013), cada uma com
  amostra e nome; a cor nunca aparece sem o nome.
- **FR-017**: A cor do parceiro MUST aparecer desabilitada no select, com o texto "Cor de {nome}", e
  MUST NOT poder ser escolhida.
- **FR-018**: O select MUST ter rótulo visível, funcionar só com o teclado e mostrar o erro de
  validação da cor junto dele; salvar a cor MUST continuar como hoje.
- **FR-019**: O mesmo select MUST substituir a grade também na confirmação do convite de parceiro,
  onde a cor de quem convidou aparece desabilitada com o texto "Cor de {nome}", para a escolha de cor
  ser igual nas duas telas.

**Geral**

- **FR-020**: Todo texto novo MUST existir em pt-BR e en-US, e as telas MUST funcionar a partir de
  360 px de largura, nos temas claro e escuro.

### Key Entities

Nenhuma entidade nova nem alterada: a visão do Controle do casal é estado de tela (já guardada no
endereço desde a spec 017), a senha visível é estado da tela de login, e a cor continua sendo a mesma
preferência do perfil (spec 013).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: O Controle do casal tem um controle a menos no topo (sem o filtro de quem pagou), e 100%
  dos números da página (barra, resumo, gráfico e lista) mudam quando a visão muda.
- **SC-002**: Na visão "Quem gastou", as porcentagens e os limites de cada pessoa são iguais aos da
  aba Casal da Home no mesmo mês, em 100% dos casos.
- **SC-003**: Em 100% dos logins com credenciais certas, nenhuma mensagem de erro aparece antes da
  página de destino abrir.
- **SC-004**: Uma pessoa consegue mostrar e esconder a senha com um toque, sem perder o que digitou,
  com o mouse, com o toque e com o teclado.
- **SC-005**: A escolha de cor no perfil ocupa a altura de um campo quando fechada (em vez da grade de
  11 opções), e a cor do parceiro não pode ser escolhida em 100% das tentativas.

## Assumptions

- O seletor de visão continua com os nomes "Quem gastou" e "Tipo de gasto" (spec 017) e a mesma
  aparência de botões alternáveis do antigo filtro de quem pagou.
- A visão escolhida vai no endereço; a pessoa ou a parte escolhida não vai (continua como hoje: só
  passa para a troca de idioma).
- A mensagem de erro falsa vem do redirecionamento depois do login certo ser tratado como falha de
  conexão; a correção não muda o fluxo de login nem a regra de não revelar se o email existe.
- O botão do olho existe só no login; não há outros campos de senha no produto.
- Nenhuma mudança de dados, de permissões ou de banco.
