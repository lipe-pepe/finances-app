# Feature Specification: Configurações (Perfil e Casal)

**Feature Branch**: `020-settings-page`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Configurações. No dropdown do avatar no header, 'Perfil' vira
'Configurações' com ícone de engrenagem e leva à página 'settings', que substitui a página 'profile'.
A página tem um menu lateral com 'Perfil' (as configurações de hoje, iguais) e 'Casal'. Em Casal: sem
parceiro, mostra 'Você ainda não tem um parceiro' com botão de convidar (como na Home do casal); com
parceiro, mostra o parceiro e 'Desfazer parceria' (em vermelho, com alerta de confirmação e aviso de
sucesso). Há a 'Divisão do casal': Meio a meio, Proporcional ou Personalizado (com slider nas cores
de cada pessoa, primeiro nome e porcentagem, e botão salvar). As páginas que calculam a parte de cada
pessoa devem seguir a divisão escolhida; hoje é sempre proporcional."

## Clarifications

### Session 2026-12-04

- Q: O que acontece com os dados do casal ao desfazer a parceria? → A: São guardados sem acesso e
  voltam a aparecer se as mesmas duas pessoas formarem o casal de novo.
- Q: Em quais meses a divisão salva vale? → A: Do mês atual em diante; meses passados mantêm a
  divisão que valia neles.
- Q: Depois de desfeita a parceria, o planejamento individual ainda mostra "Gastos do Casal" nos
  meses em que o casal existia? → A: Some do mês atual em diante; nos meses passados a pessoa
  continua vendo a própria parte, congelada.
- Q: Ao refazer o casal com os papéis trocados (quem aceitou agora convida), a porcentagem
  personalizada continua com a mesma pessoa? → A: Sim, a porcentagem segue a pessoa, não o papel.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Escolher como o casal divide os gastos (Priority: P1)

Quem tem parceiro abre Configurações › Casal e escolhe a "Divisão do casal": **Meio a meio** (cada
pessoa paga 50% dos gastos do casal), **Proporcional** (cada pessoa paga a fração da sua renda na
renda do casal) ou **Personalizado** (divisão definida à mão). Ao escolher Personalizado aparece um
slider: cada lado tem a cor de uma pessoa do casal e, acima dele, o primeiro nome e a porcentagem de
cada um. Ao salvar, todas as páginas que mostram a parte de cada pessoa nos gastos do casal passam a
usar a nova divisão.

**Why this priority**: é a regra de negócio nova; hoje o casal fica preso à divisão proporcional,
que não serve a todos os casais.

**Independent Test**: com um casal com rendas diferentes, salvar cada uma das três opções e conferir
as porcentagens e valores de cada pessoa no planejamento do casal, na Home do casal e em "Gastos do
Casal" no planejamento individual.

**Acceptance Scenarios**:

1. **Given** um casal que nunca mudou a divisão, **When** a seção Casal abre, **Then** a opção
   marcada é "Proporcional" e os valores mostrados no app são os mesmos de antes desta feature.
2. **Given** um casal com rendas de 6.000 e 4.000, **When** a pessoa salva "Meio a meio", **Then**
   cada pessoa passa a ter 50% dos gastos do casal em todas as páginas que mostram a divisão.
3. **Given** a seção Casal, **When** a pessoa escolhe "Personalizado", **Then** aparece o slider com
   o primeiro nome e a porcentagem de cada pessoa acima, cada lado na cor da pessoa, e as duas
   porcentagens somam sempre 100%.
4. **Given** "Personalizado" escolhido, **When** a pessoa arrasta o slider até 70% / 30% e salva,
   **Then** quem ficou com 70% passa a ter 70% dos gastos do casal em todas as páginas que mostram a
   divisão.
5. **Given** uma divisão alterada mas não salva, **When** a pessoa sai da seção ou da página, **Then**
   nada muda nos cálculos.
6. **Given** uma pessoa do casal salvou uma divisão, **When** a outra abre Configurações › Casal,
   **Then** vê a mesma opção e as mesmas porcentagens (a divisão é do casal, não de cada pessoa).
7. **Given** a divisão foi salva, **When** a gravação termina, **Then** aparece um aviso de sucesso;
   se falhar, aparece um aviso de erro e a divisão anterior continua valendo.
8. **Given** o casal trocou de Proporcional para Meio a meio neste mês, **When** alguém vê um mês
   passado, **Then** as partes desse mês continuam proporcionais; o mês atual e os seguintes usam
   Meio a meio.

---

### User Story 2 - Página de Configurações com Perfil (Priority: P1)

O item "Perfil" do menu do avatar no cabeçalho passa a se chamar "Configurações", com ícone de
engrenagem, e leva à página de Configurações. A página tem um menu lateral à esquerda com as seções
"Perfil" e "Casal". A seção Perfil mostra exatamente o que a página de Perfil mostra hoje.

**Why this priority**: é a porta de entrada da seção Casal; sem ela a User Story 1 não é acessível.

**Independent Test**: abrir o menu do avatar, clicar em Configurações e editar o perfil como hoje.

**Acceptance Scenarios**:

1. **Given** o menu do avatar aberto, **When** a pessoa o vê, **Then** o item é "Configurações"
   (en-US: "Settings") com ícone de engrenagem, no lugar de "Perfil".
2. **Given** o item Configurações, **When** a pessoa clica, **Then** abre a página de Configurações
   com a seção Perfil selecionada.
3. **Given** a seção Perfil, **When** ela abre, **Then** mostra os mesmos campos, textos e
   comportamentos da página de Perfil atual (foto, nome, moeda, cor etc.), sem mudança.
4. **Given** o menu lateral, **When** a pessoa seleciona "Casal", **Then** a seção Casal aparece e o
   item selecionado fica destacado de forma visível (não só por cor).
5. **Given** um link ou favorito para o endereço antigo da página de Perfil, **When** a pessoa o
   abre, **Then** cai na seção Perfil da página de Configurações.
6. **Given** um link direto para a seção Casal, **When** a pessoa o abre, **Then** a página abre já
   na seção Casal.

---

### User Story 3 - Convidar parceiro pelas Configurações (Priority: P2)

Quem ainda não tem parceiro vê, na seção Casal, a mensagem "Você ainda não tem um parceiro" e um
botão para convidar, que funciona igual ao da Home do casal: gera o link de convite, copia e mostra o
aviso de que o link foi copiado.

**Why this priority**: dá um segundo caminho para algo que já existe; a Divisão do casal não aparece
para quem não tem parceiro.

**Independent Test**: com uma conta sem parceiro, abrir Configurações › Casal e convidar.

**Acceptance Scenarios**:

1. **Given** uma pessoa sem parceiro, **When** abre a seção Casal, **Then** vê "Você ainda não tem um
   parceiro" e o botão de convidar, e não vê a Divisão do casal nem "Desfazer parceria".
2. **Given** o botão de convidar, **When** a pessoa clica, **Then** o link de convite é gerado e
   copiado e aparece o aviso de link copiado, como na Home do casal.
3. **Given** o navegador não permite copiar, **When** a pessoa clica em convidar, **Then** o link
   aparece para ser copiado à mão, como na Home do casal.

---

### User Story 4 - Desfazer a parceria (Priority: P2)

Quem tem parceiro vê, na seção Casal, o parceiro (foto ou iniciais, nome e cor) e a ação "Desfazer
parceria", em vermelho por ser perigosa. Ao clicar, um alerta pergunta se a pessoa tem certeza.
Confirmando, a parceria é desfeita, o alerta fecha e aparece um aviso de que a parceria foi
desfeita. Cancelando, o alerta fecha e nada muda.

**Why this priority**: hoje não há como sair de um casal; é necessário, mas usado raramente.

**Independent Test**: com um casal, desfazer a parceria e conferir que as duas pessoas passam a ver
o estado "sem parceiro".

**Acceptance Scenarios**:

1. **Given** uma pessoa com parceiro, **When** abre a seção Casal, **Then** vê o parceiro e a ação
   "Desfazer parceria" em vermelho, com texto (não só cor) que indica que é destrutiva.
2. **Given** a ação "Desfazer parceria", **When** a pessoa clica, **Then** abre um alerta pedindo
   confirmação, com as opções confirmar e cancelar.
3. **Given** o alerta aberto, **When** a pessoa cancela (inclusive por tecla Esc), **Then** o alerta
   fecha e a parceria continua.
4. **Given** o alerta aberto, **When** a pessoa confirma, **Then** a parceria é desfeita, o alerta
   fecha, aparece o aviso "Parceria desfeita" e a seção Casal passa a mostrar o estado sem parceiro.
5. **Given** uma parceria desfeita, **When** o ex-parceiro abre o app, **Then** ele também está sem
   parceiro (vê o estado sem parceiro na Home do casal e em Configurações › Casal).
6. **Given** a parceria desfeita, **When** qualquer uma das duas pessoas convida alguém, **Then** o
   convite funciona normalmente, inclusive para formar o casal de novo com a mesma pessoa.
7. **Given** um casal desfeito, **When** as mesmas duas pessoas formam o casal de novo, **Then** os
   planejamentos, gastos, metas e a divisão do casal antigo voltam a aparecer para as duas.
8. **Given** um casal desfeito, **When** uma das pessoas forma casal com outra pessoa, **Then** o
   novo casal começa sem dados e ninguém vê os dados do casal antigo.
9. **Given** um casal desfeito em dezembro, **When** uma das pessoas abre o planejamento individual
   de novembro, **Then** vê a própria parte em "Gastos do Casal" como estava; em dezembro e depois,
   a linha não aparece.
10. **Given** falha ao desfazer, **When** a gravação não acontece, **Then** aparece um aviso de erro
   e a parceria continua.

---

### Edge Cases

- **Proporcional com renda do casal zero**: a divisão fica 50% / 50%, como já acontece hoje.
- **Meio a meio ou Personalizado com valor ímpar em centavos**: as partes das duas pessoas somam
  exatamente o total; o centavo que sobra vai para a mesma pessoa que já o recebe hoje (quem aceitou
  o convite).
- **Personalizado nos extremos**: o slider vai de 0% a 100% em passos de 1%; 0% / 100% é permitido
  (uma pessoa paga tudo).
- **Personalizado aberto pela primeira vez**: o slider começa na divisão que está valendo naquele
  momento (ex.: a proporcional atual arredondada, ou 50% / 50% se vinha de Meio a meio).
- **Voltar de Personalizado para outra opção**: a porcentagem personalizada salva antes é lembrada e
  volta a aparecer se a pessoa escolher Personalizado de novo.
- **As duas pessoas editam ao mesmo tempo**: vale a última divisão salva.
- **Várias trocas no mesmo mês**: vale a última divisão salva para o mês inteiro.
- **Casal refeito depois de meses separados**: os meses em que o casal esteve desfeito não têm
  dados; a divisão volta a ser a última salva pelo casal, com cada pessoa mantendo a sua
  porcentagem mesmo que os papéis de quem convidou e quem aceitou tenham se invertido.
- **Mesma cor nas duas pessoas**: o slider continua legível, porque o nome e a porcentagem de cada
  pessoa ficam acima de cada lado (a cor nunca aparece sozinha).
- **Nomes sem sobrenome ou vazios**: mostra o nome inteiro; sem nome, usa o mesmo texto que o app já
  usa para a pessoa em outros lugares.
- **Parceria desfeita enquanto o ex-parceiro está com o app aberto**: na próxima ação ou navegação
  ele vê o estado sem parceiro, sem erro na tela.
- **Convite pendente ao desfazer**: a parceria desfeita não reativa convites antigos já aceitos.
- **Tela de 360 px**: o menu lateral vira uma navegação que cabe na largura (sem rolagem
  horizontal), e o slider tem alvo de toque de pelo menos 44 × 44 px.

## Requirements *(mandatory)*

### Functional Requirements

**Menu e página de Configurações**

- **FR-001**: O menu do avatar no cabeçalho MUST mostrar "Configurações" (en-US: "Settings") com
  ícone de engrenagem no lugar do item "Perfil".
- **FR-002**: O item Configurações MUST levar à página de Configurações, com endereço "settings",
  que substitui a página "profile".
- **FR-003**: O endereço antigo da página de Perfil MUST levar à seção Perfil da página de
  Configurações.
- **FR-004**: A página de Configurações MUST ter um menu lateral à esquerda com as seções "Perfil" e
  "Casal" (en-US: "Profile" e "Couple"); a seção selecionada MUST ficar destacada por mais do que
  cor, e cada seção MUST poder ser aberta por link direto.
- **FR-005**: A seção Perfil MUST oferecer exatamente os campos, textos e comportamentos da página
  de Perfil atual.
- **FR-006**: O título da página MUST ser "Configurações · Duplan" (en-US: "Settings · Duplan").
- **FR-007**: Em telas estreitas (a partir de 360 px), o menu lateral MUST se adaptar sem causar
  rolagem horizontal da página.

**Seção Casal – sem parceiro**

- **FR-008**: Sem parceiro, a seção Casal MUST mostrar "Você ainda não tem um parceiro" e um botão
  de convidar parceiro com o mesmo comportamento da Home do casal (gerar o link, copiar, aviso de
  link copiado e alternativa quando não é possível copiar).
- **FR-009**: Sem parceiro, a seção Casal MUST NOT mostrar a Divisão do casal nem "Desfazer
  parceria".

**Seção Casal – com parceiro**

- **FR-010**: Com parceiro, a seção Casal MUST mostrar o parceiro (foto ou iniciais, nome e cor).
- **FR-011**: A seção MUST oferecer "Desfazer parceria" com o visual de ação destrutiva (vermelho de
  alerta) e texto que deixe claro o efeito.
- **FR-012**: Clicar em "Desfazer parceria" MUST abrir um alerta de confirmação; cancelar (botão ou
  Esc) MUST fechar o alerta sem mudar nada.
- **FR-013**: Confirmar MUST desfazer a parceria para as duas pessoas, fechar o alerta e mostrar o
  aviso "Parceria desfeita"; a seção Casal MUST passar a mostrar o estado sem parceiro.
- **FR-014**: Depois de desfeita a parceria, as duas pessoas MUST poder convidar e formar um novo
  casal (inclusive entre si) pelo fluxo de convite existente.
- **FR-015**: Ao desfazer a parceria, os dados do casal (planejamentos, gastos planejados, metas,
  gastos realizados e divisão do casal) MUST ser guardados, sem acesso de nenhuma das duas pessoas
  enquanto a parceria estiver desfeita. Se as mesmas duas pessoas voltarem a formar um casal, esses
  dados MUST voltar a aparecer para as duas; se uma delas formar casal com outra pessoa, o novo
  casal MUST começar sem dados e sem acesso aos dados do casal antigo.
- **FR-015a**: Depois de desfeita a parceria, o planejamento individual de cada pessoa MUST deixar de
  mostrar "Gastos do Casal" do mês em que a parceria foi desfeita em diante; nos meses anteriores,
  MUST continuar mostrando a parte da pessoa como estava ao fim de cada mês (valor congelado, sem
  acesso aos itens do casal).
- **FR-016**: Só um membro do casal MUST poder desfazer a parceria daquele casal.

**Divisão do casal**

- **FR-017**: Com parceiro, a seção Casal MUST ter o formulário "Divisão do casal" com três opções,
  cada uma com sua descrição:
  - **Meio a meio** – "Cada pessoa paga 50% dos gastos do casal."
  - **Proporcional** – "Cada pessoa paga o proporcional a sua renda dos gastos do casal."
  - **Personalizado** – "Divisão personalizada dos gastos."
- **FR-018**: A divisão MUST ser única por casal: as duas pessoas veem e podem alterar a mesma
  configuração.
- **FR-019**: Um casal que nunca escolheu MUST ter "Proporcional" como divisão, de modo que os
  valores atuais não mudem com a chegada desta feature.
- **FR-020**: Ao escolher Personalizado, MUST aparecer um slider de 0% a 100% em passos de 1%, cada
  lado na cor de uma pessoa, com o primeiro nome e a porcentagem de cada pessoa acima; as duas
  porcentagens MUST somar sempre 100%. O slider MUST ser operável por teclado e anunciado por
  leitores de tela com o nome e a porcentagem de cada pessoa.
- **FR-021**: A mudança de divisão MUST valer só depois de a pessoa clicar em "Salvar"; ao salvar,
  MUST aparecer aviso de sucesso, e, em caso de falha, aviso de erro mantendo a divisão anterior.
- **FR-022**: A divisão MUST ser validada no servidor (opção válida; porcentagem inteira de 0 a 100
  quando Personalizado) antes de ser gravada.
- **FR-023**: A porcentagem personalizada salva MUST ser lembrada mesmo se o casal trocar para outra
  opção.
- **FR-023a**: A porcentagem personalizada MUST ficar ligada a cada pessoa: se as mesmas duas
  pessoas refizerem o casal com os papéis trocados, cada uma MUST continuar com a mesma porcentagem
  de antes.

**Uso da divisão nos cálculos**

- **FR-024**: Todo cálculo e exibição da parte de cada pessoa nos gastos do casal MUST usar a
  divisão do casal: o planejamento do casal (renda/revisão e painel), a Home do casal (limites e
  porcentagens de cada pessoa) e os "Gastos do Casal" no planejamento individual de cada pessoa.
- **FR-025**: Em Meio a meio e Personalizado, as porcentagens MUST ser as configuradas,
  independentemente da renda; em Proporcional, MUST continuar a regra atual (incluindo 50% / 50%
  com renda do casal zero).
- **FR-026**: Em todas as opções, as partes das duas pessoas MUST somar exatamente o total do casal,
  com a sobra de centavo indo para a mesma pessoa que a recebe hoje.
- **FR-027**: A divisão salva MUST valer do mês atual em diante; cada mês já passado MUST manter a
  divisão que valia nele (a última salva até o fim daquele mês). Meses passados de antes desta
  feature MUST continuar com a divisão Proporcional.

### Key Entities

- **Divisão do casal**: configuração do casal, válida a partir de um mês, com o modo (Meio a meio, Proporcional ou
  Personalizado) e, para Personalizado, a porcentagem de uma pessoa identificada (a da outra é o
  complemento até 100%). Pertence ao casal, não a uma pessoa; a porcentagem fica ligada à pessoa,
  não ao papel de quem convidou ou aceitou.
- **Casal / Parceria**: vínculo existente entre duas pessoas; passa a poder ser desfeito e refeito
  pelas mesmas duas pessoas, recuperando os dados.
- **Histórico da divisão**: a divisão que valia em cada mês, para que meses passados mantenham seus
  valores.
- **Parte de cada pessoa**: valor e porcentagem que cabem a cada pessoa nos gastos do casal,
  derivados do total do casal, da divisão do casal e (no Proporcional) das rendas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A pessoa chega à seção Casal a partir de qualquer página em no máximo 3 cliques (avatar
  › Configurações › Casal).
- **SC-002**: Depois de salvar uma divisão, 100% das páginas que mostram a parte de cada pessoa nos
  gastos do casal exibem porcentagens e valores condizentes com ela, nas duas contas do casal.
- **SC-003**: Para qualquer total e qualquer divisão, a soma das partes das duas pessoas é igual ao
  total do casal, ao centavo.
- **SC-004**: Casais que não mexem na divisão veem exatamente os mesmos valores de antes da feature.
- **SC-005**: Desfazer a parceria exige uma confirmação explícita; nenhuma parceria é desfeita por
  um único clique.
- **SC-006**: A seção Perfil continua permitindo tudo o que a página de Perfil permitia, sem
  diferença visível de campos ou comportamento.
- **SC-007**: A página de Configurações funciona nos temas claro e escuro, a partir de 360 px, com
  contraste AA, inclusive o slider e a ação "Desfazer parceria".

## Assumptions

- A página de Configurações segue o idioma da URL, como as demais (pt-BR e en-US), e todos os textos
  novos têm versão nos dois idiomas.
- O botão "Salvar" vale para o formulário inteiro da Divisão do casal (as três opções), não só para o
  slider: trocar a opção sem salvar não muda nada.
- "Primeiro nome" é a primeira palavra do nome de exibição da pessoa.
- A ordem das pessoas no slider segue a ordem já usada nos cálculos do casal (quem convidou à
  esquerda, quem aceitou à direita).
- O alerta de "Desfazer parceria" avisa que os dados do casal deixam de aparecer e só voltam se as
  mesmas duas pessoas formarem o casal de novo.
- Desfazer a parceria não altera os planejamentos e gastos individuais de cada pessoa.
- Ao formar um casal novo (com outra pessoa), a divisão começa em "Proporcional".
- O menu lateral só tem as duas seções pedidas (Perfil e Casal); outras seções ficam fora do escopo.
- O alerta de confirmação e os avisos (toasts) reutilizam os padrões já existentes no app.
