# Feature Specification: Listas (Pendências, Desejos e Metas)

**Feature Branch**: `023-lists`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Novas listas: A página 'wishlist' de Lista de Desejos vai passar a
englobar a Lista de Desejos e mais duas listas. A Lista de Desejos está relacionada a gastos
opcionais, livre, e contém itens que podem ser adicionados a planejamentos na parte de Gastos Livres.
A Lista de Pendências está relacionada a gastos essenciais e contém itens que podem ser adicionados a
planejamentos na parte de Gastos Essenciais. A Lista de Metas está relacionada a Metas e contém itens
que podem ser adicionados a planejamentos na parte de Momento Futuro, em Metas. Regras: as listas de
pendências e de metas se comportam exatamente como a lista de desejos; a lista de metas não possui
link; há a mesma distinção de casal e individual; o valor na lista de metas se chama 'Valor total';
nos formulários de gastos essenciais das telas de planejamento há um 'Adicionar da lista de
pendências', idêntico ao 'Adicionar da lista de desejos', e o mesmo para metas, cada um mostrando só
a sua lista; esse componente passa a ser padrão nesses formulários; o ícone passa a ser um ícone de
lista, único, sem o ícone de presente; adicionar um item da lista de metas preenche o formulário de
meta sem o valor, que a pessoa digita e salva; abaixo do nome de uma meta já criada aparece, em texto
menos destacado, 'Total: <valor>'; no cabeçalho, 'Lista de Desejos' passa a ser 'Listas'; as seções
aparecem em sequência na mesma página, na ordem Pendências, Desejos, Metas, cada uma com uma descrição
curta; nos formulários das listas, nome, valor e categoria ficam lado a lado, e o link fica abaixo
com o botão de adicionar ao lado; a página 'wishlist' passa a ser 'lists'; os placeholders mudam por
lista (Pendências: Conserto do carro / mecanica.com; Desejos: Camisa nova / loja.com/camisa; Metas:
Apartamento)."

## Clarifications

### Session 2026-12-07

- Q: Textos das descrições das três listas? → A: Pendências "Gastos essenciais que estão por vir.";
  Desejos "Coisas que você quer comprar."; Metas "Objetivos para guardar dinheiro aos poucos."
- Q: O "Total" de uma meta criada pela lista acompanha edições/exclusão do item? → A: Não; guarda o
  valor total da hora em que a meta foi criada e continua aparecendo mesmo se o item for excluído.
- Q: A categoria de um item da Lista de Metas é obrigatória ou opcional? → A: Opcional, com a opção
  "Sem categoria", igual às metas do planejamento.
- Q: Ao copiar as metas do mês anterior no novo planejamento, a meta copiada continua ligada ao item
  da Lista de Metas? → A: Sim; mantém o vínculo e o "Total" gravado, e o selo e o bloqueio de
  repetição passam a valer no mês novo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Página "Listas" com as três listas (Priority: P1)

A pessoa clica em "Listas" no cabeçalho e chega à página das listas. Na mesma página, uma abaixo da
outra, estão a Lista de Pendências, a Lista de Desejos e a Lista de Metas. Cada seção tem título, uma
descrição curta do que ela representa, a lista de itens e um formulário para adicionar um item novo.
As abas "Casal" e "Individual" continuam como hoje e valem para as três listas.

**Why this priority**: é a base da feature; sem as novas listas, os seletores nas telas de
planejamento não têm o que mostrar.

**Independent Test**: com um usuário sem parceiro, abrir "Listas" pelo cabeçalho, ver as três seções
na ordem certa e cadastrar, editar e excluir um item em cada uma.

**Acceptance Scenarios**:

1. **Given** qualquer página com o cabeçalho, **When** a pessoa olha os links, **Then** vê
   "Planejamento" e "Listas" (não mais "Lista de Desejos"); clicar em "Listas" leva à página das
   listas, no endereço "/lists".
2. **Given** a página das listas, **When** ela abre, **Then** as seções aparecem em sequência, na
   ordem Lista de Pendências, Lista de Desejos e Lista de Metas, cada uma com a sua descrição curta
   logo abaixo do título.
3. **Given** a aba Individual, **When** a pessoa cadastra "Conserto do carro", 800,00, categoria
   "Transporte", na Lista de Pendências, **Then** o item aparece só na Lista de Pendências, com um
   aviso de sucesso.
4. **Given** a Lista de Metas, **When** a pessoa olha o formulário e os itens, **Then** o valor se
   chama "Valor total" e não há campo de link nem ícone de link.
5. **Given** a Lista de Pendências ou a Lista de Desejos, **When** a pessoa cadastra um item com
   link, **Then** ele se comporta como os desejos de hoje: o endereço não aparece escrito, o item
   mostra o ícone de link e abre o endereço em uma nova aba.
6. **Given** um item em qualquer lista, **When** a pessoa o edita ou exclui, **Then** o comportamento
   é o mesmo da lista de desejos de hoje (edição com cancelar, exclusão com confirmação).
7. **Given** uma lista sem itens, **When** a pessoa abre a página, **Then** aquela seção mostra a
   mensagem de lista vazia junto do formulário, e as outras seções continuam normais.
8. **Given** alguém que abre o endereço antigo "/wishlist" (por favorito ou link salvo), **When** a
   página carrega, **Then** é levado para "/lists", mantendo a aba escolhida.

---

### User Story 2 - Formulário e textos de cada lista (Priority: P2)

Os formulários das três listas seguem o mesmo layout: Nome, Valor e Categoria lado a lado; na linha
de baixo, o Link e, ao lado dele, o botão de adicionar. Os exemplos dentro dos campos mudam por lista.

**Why this priority**: é acabamento visual e de texto; as listas já funcionam sem ele.

**Independent Test**: abrir a página das listas em tela larga e em 360 px e conferir layout e
placeholders de cada formulário.

**Acceptance Scenarios**:

1. **Given** uma tela larga, **When** a pessoa olha o formulário da Lista de Pendências ou de Desejos,
   **Then** Nome, Valor e Categoria estão na mesma linha, e Link e o botão de adicionar estão na linha
   de baixo, lado a lado.
2. **Given** o formulário da Lista de Metas, **When** a pessoa o olha, **Then** Nome, Valor total e
   Categoria estão na mesma linha e o botão de adicionar fica na linha de baixo, sem campo de link.
3. **Given** os formulários vazios, **When** a pessoa olha os campos, **Then** os exemplos são:
   Pendências — nome "Conserto do carro", link "mecanica.com"; Desejos — nome "Camisa nova", link
   "loja.com/camisa"; Metas — nome "Apartamento".
4. **Given** uma tela de 360 px, **When** a pessoa olha os formulários, **Then** os campos se
   empilham sem rolagem horizontal.

---

### User Story 3 - Adicionar uma pendência aos gastos essenciais (Priority: P1)

Na parte de gastos essenciais das telas de planejamento, a pessoa abre "Adicionar da lista de
pendências", vê só as pendências (do casal nas telas do casal, individuais nas telas individuais) e
escolhe uma. Ela vira um gasto essencial com o mesmo nome, valor e categoria, como acontece hoje com
os desejos nos gastos livres.

**Why this priority**: é o motivo de a Lista de Pendências existir.

**Independent Test**: com pendências cadastradas, escolher uma no planejamento individual do mês e
na etapa de gastos do novo planejamento, e conferir o gasto essencial criado e a pendência ainda na
lista.

**Acceptance Scenarios**:

1. **Given** a parte de gastos essenciais de qualquer tela de planejamento, **When** a pessoa olha o
   título, **Then** vê "Adicionar da lista de pendências", com o mesmo visual e no mesmo lugar do
   "Adicionar da lista de desejos" dos gastos livres.
2. **Given** o seletor aberto, **When** a pessoa olha as opções, **Then** vê só as pendências da
   lista correspondente (casal ou individual), nenhum desejo nem meta.
3. **Given** o seletor aberto, **When** a pessoa escolhe "Conserto do carro – 800,00", **Then** um
   gasto essencial com esse nome, valor e categoria é criado, e o total e os alertas da seção são
   atualizados como em qualquer gasto essencial.
4. **Given** uma pendência adicionada ao planejamento do mês, **When** a pessoa vê a página das
   listas ou o seletor, **Then** ela aparece com o selo "No planejamento deste mês" e não pode ser
   escolhida de novo no mesmo mês; a pendência continua na lista.
5. **Given** a etapa de gastos de um novo planejamento, **When** a pessoa escolhe uma pendência,
   **Then** ela entra no rascunho como gasto essencial e só é gravada quando a etapa é salva.

---

### User Story 4 - Preencher uma meta a partir da Lista de Metas (Priority: P1)

Na parte de metas (Momento Futuro) das telas de planejamento, a pessoa abre "Adicionar da lista de
metas", vê as metas da lista correspondente e escolhe uma. Diferente das outras listas, nada é
gravado na hora: o formulário de meta é preenchido com nome e categoria, o campo de valor fica vazio
e a pessoa digita a parcela que vai guardar naquele mês e salva. Já gravada, a meta mostra abaixo do
nome, em texto menos destacado, "Total: <valor total>".

**Why this priority**: o valor na lista é o total da meta, mas o planejamento recebe só a parcela do
mês; preencher o valor automaticamente levaria a erros graves no planejamento.

**Independent Test**: com a meta "Apartamento" (valor total 300.000,00) na lista, escolhê-la na parte
de metas, conferir o formulário preenchido sem valor, digitar 1.500,00, salvar e ver a meta com
"Total: R$ 300.000,00" abaixo do nome.

**Acceptance Scenarios**:

1. **Given** a parte de metas de qualquer tela de planejamento, **When** a pessoa olha o título,
   **Then** vê "Adicionar da lista de metas", com o mesmo visual dos outros seletores.
2. **Given** o seletor aberto, **When** a pessoa olha as opções, **Then** vê só as metas da lista
   correspondente, com nome e valor total.
3. **Given** o seletor aberto, **When** a pessoa escolhe "Apartamento", **Then** nenhuma meta é
   gravada; o formulário de nova meta fica com nome "Apartamento" e a categoria da meta, o campo de
   valor fica vazio e recebe o foco.
4. **Given** o formulário preenchido a partir da lista, **When** a pessoa tenta salvar sem valor,
   **Then** vê a mensagem de erro de valor obrigatório, como em qualquer meta.
5. **Given** o formulário preenchido a partir da lista, **When** a pessoa digita 1.500,00 e salva,
   **Then** a meta é gravada com valor 1.500,00 e, abaixo do nome, aparece "Total: R$ 300.000,00",
   na moeda e no formato escolhidos pela pessoa, em texto menos destacado.
6. **Given** o formulário preenchido a partir da lista, **When** a pessoa limpa o formulário ou
   escolhe outro item da lista antes de salvar, **Then** o vínculo com o item anterior é desfeito e
   nada é gravado.
7. **Given** uma meta criada sem usar a lista, **When** a pessoa a vê no planejamento, **Then** não há
   linha de "Total".
8. **Given** uma meta da lista já usada no planejamento do mês, **When** a pessoa abre o seletor,
   **Then** ela aparece com o selo "No planejamento deste mês" e não pode ser escolhida de novo no
   mesmo mês.
9. **Given** a meta "Apartamento" criada pela lista no mês anterior, com "Total: R$ 300.000,00",
   **When** a pessoa copia as metas do mês anterior no novo planejamento e salva a etapa, **Then** a
   meta copiada mostra o mesmo "Total" e o item fica com o selo no mês novo.

---

### User Story 5 - Listas do casal (Priority: P2)

Na aba "Casal" da página das listas, as três listas do casal aparecem para as duas pessoas, que podem
cadastrar, editar e excluir itens. Nas telas de planejamento do casal, os três seletores mostram só
os itens das listas do casal.

**Why this priority**: depende de o casal existir; as listas individuais já entregam valor sozinhas.

**Independent Test**: com um casal formado, uma pessoa cadastra uma pendência e uma meta na aba Casal
e a outra as vê e usa no planejamento do casal.

**Acceptance Scenarios**:

1. **Given** um casal formado, **When** uma pessoa cadastra um item em qualquer lista do casal,
   **Then** a outra pessoa o vê na mesma lista da aba Casal.
2. **Given** uma pessoa sem parceiro, **When** abre a aba Casal, **Then** vê a mensagem de que ainda
   não tem um parceiro e o botão de convidar, sem nenhuma das três listas.
3. **Given** a parte de gastos essenciais ou de metas do planejamento do casal, **When** a pessoa
   abre o seletor, **Then** vê só os itens da lista do casal correspondente.
4. **Given** um casal que desfaz a parceria e depois se refaz, **When** as pessoas abrem a aba Casal,
   **Then** as três listas seguem a mesma regra de guarda e reativação dos desejos do casal.

---

### User Story 6 - Ícone de lista padrão (Priority: P3)

Os três seletores ("Adicionar da lista de pendências", "Adicionar da lista de desejos" e "Adicionar
da lista de metas") usam o mesmo ícone de lista. O ícone de presente deixa de existir.

**Why this priority**: acabamento visual.

**Independent Test**: abrir as três seções em uma tela de planejamento e conferir o mesmo ícone de
lista nos três seletores.

**Acceptance Scenarios**:

1. **Given** qualquer tela de planejamento, **When** a pessoa olha os três seletores, **Then** todos
   têm o mesmo ícone de lista e nenhum tem o ícone de presente.

---

### Edge Cases

- **Item de uma lista no seletor de outra seção**: cada seletor mostra só a sua lista; uma pendência
  nunca aparece nos gastos livres, um desejo nunca nos essenciais, e assim por diante.
- **Meta da lista editada ou excluída depois de usada**: o "Total" abaixo da meta no planejamento
  continua mostrando o valor total da hora em que a meta foi criada; editar o item não muda o
  "Total", e excluir o item não remove a linha.
- **Formulário de meta preenchido pela lista e a pessoa troca o nome antes de salvar**: a meta
  continua ligada ao item da lista escolhido (o selo e o "Total" continuam valendo).
- **Meta copiada do mês anterior com o mesmo item já escolhido no rascunho**: se o item da lista já
  estiver no rascunho do mês novo (por cópia ou pelo seletor), ele fica desabilitado no seletor; a
  mesma meta da lista não entra duas vezes no mesmo mês.
- **Formulário de meta em modo de edição**: o seletor só preenche o formulário de nova meta; não
  altera uma meta que está sendo editada.
- **Desejos e gastos já existentes**: os desejos cadastrados continuam na Lista de Desejos, com seus
  dados e selos; nada é movido para as listas novas.
- **Pendência ou desejo excluído por uma pessoa do casal enquanto a outra tem o seletor aberto**: a
  pessoa vê o aviso de que o item não existe mais e a lista é atualizada, como hoje com os desejos.
- **Meta da lista excluída enquanto o formulário está preenchido com ela**: ao salvar, a meta é
  gravada normalmente, sem vínculo e sem a linha de "Total".
- **Valor total da meta menor que a parcela digitada**: é permitido; o app não valida a parcela
  contra o total.
- **Textos longos** (ex.: "Adicionar da lista de pendências" em inglês, numa tela estreita): título e
  seletor quebram linha sem rolagem horizontal, como hoje com os desejos.

## Requirements *(mandatory)*

### Functional Requirements

**Cabeçalho e página**

- **FR-001**: O link "Lista de Desejos" do cabeçalho MUST passar a se chamar "Listas" e levar à página
  "/lists", mantendo as regras atuais de link atual, tamanho de toque e largura mínima.
- **FR-002**: A página das listas MUST ficar no endereço "/lists". O endereço antigo "/wishlist" MUST
  levar para "/lists", preservando a aba indicada no endereço.
- **FR-003**: A página MUST manter as abas "Casal" e "Individual" de hoje; dentro de cada aba, MUST
  mostrar em sequência as seções Lista de Pendências, Lista de Desejos e Lista de Metas, nessa ordem.
- **FR-004**: Cada seção MUST ter título e, logo abaixo, uma descrição curta do que a lista representa:
  - Lista de Pendências: "Gastos essenciais que estão por vir."
  - Lista de Desejos: "Coisas que você quer comprar."
  - Lista de Metas: "Objetivos para guardar dinheiro aos poucos."
- **FR-005**: O título da página MUST refletir as três listas ("Listas"), inclusive no título da aba
  do navegador.

**Comportamento das listas**

- **FR-006**: A Lista de Pendências e a Lista de Metas MUST se comportar como a Lista de Desejos atual:
  mesmos campos (nome, valor, categoria e link opcional), mesmas validações (exceto a categoria da
  Lista de Metas, ver FR-008a), mesma ordem, mesma
  edição e exclusão com confirmação, mesmos avisos, mesma mensagem de lista vazia, mesmo selo "No
  planejamento deste mês" e mesmo bloqueio de repetição no mês, mesmas regras de casal e individual
  e de quem pode ver e alterar — com as diferenças de FR-007 a FR-009.
- **FR-007**: A Lista de Metas MUST NOT ter link: sem campo de link no formulário e sem ícone nem
  comportamento de link nos itens.
- **FR-008**: Na Lista de Metas, o rótulo do valor MUST ser "Valor total" em todos os lugares em que
  aparece (formulário, edição e seletor). A regra do valor é a mesma das outras listas.
- **FR-008a**: Na Lista de Metas, a categoria MUST ser opcional, com a opção "Sem categoria", como nas
  metas do planejamento; nas Listas de Pendências e de Desejos ela continua obrigatória. Um item sem
  categoria mostra o mesmo indicador de "sem categoria" usado nas metas.
- **FR-009**: Cada item MUST pertencer a uma única lista; o app MUST NOT permitir mover itens entre
  listas.
- **FR-010**: Os desejos já cadastrados MUST continuar na Lista de Desejos, sem perda de dados, selo
  nem vínculo com gastos já criados.

**Formulários das listas**

- **FR-011**: Nos formulários das três listas, Nome, Valor e Categoria MUST ficar lado a lado; Link
  MUST ficar na linha de baixo, com o botão de adicionar ao lado dele. Na Lista de Metas, sem link, o
  botão MUST ficar na linha de baixo. Em telas estreitas, os campos MUST se empilhar sem rolagem
  horizontal.
- **FR-012**: Os placeholders MUST ser, por lista: Pendências — nome "Conserto do carro", link
  "mecanica.com"; Desejos — nome "Camisa nova", link "loja.com/camisa"; Metas — nome "Apartamento".
  O placeholder de valor segue o padrão do app.

**Seletores nas telas de planejamento**

- **FR-013**: Nas quatro telas de planejamento (planejamento individual do mês, novo planejamento
  individual, planejamento do casal do mês e novo planejamento do casal), cada seção com formulário
  de registro MUST ter o seu seletor, no mesmo lugar e com o mesmo visual do "Adicionar da lista de
  desejos" de hoje: "Adicionar da lista de pendências" em Gastos Essenciais, "Adicionar da lista de
  desejos" em Gastos Livres e "Adicionar da lista de metas" em Metas.
- **FR-014**: Cada seletor MUST mostrar só os itens da sua lista: do casal nas telas do casal,
  individuais nas telas individuais.
- **FR-015**: Os três seletores MUST usar o mesmo ícone de lista; o ícone de presente MUST deixar de
  ser usado.
- **FR-016**: Escolher uma pendência MUST criar um gasto essencial com nome, valor e categoria da
  pendência, seguindo a forma de gravar da tela (gravação direta nas telas do mês; rascunho nas
  etapas de novo planejamento), como os desejos fazem hoje nos gastos livres.
- **FR-017**: Escolher uma meta da lista MUST NOT gravar nada: MUST preencher o formulário de nova
  meta com nome e categoria do item, deixar o campo de valor vazio e levar o foco a ele. A meta só é
  gravada quando a pessoa digita o valor e confirma, com as validações normais de meta.
- **FR-018**: Uma meta gravada a partir da lista MUST guardar de qual item veio, para o selo, o
  bloqueio de repetição no mês e a linha de "Total". Limpar o formulário ou escolher outro item antes
  de salvar MUST desfazer o vínculo anterior.
- **FR-018a**: Ao copiar as metas do mês anterior no novo planejamento (individual ou do casal), a
  meta copiada MUST manter o vínculo com o item da Lista de Metas e o mesmo "Total" gravado da meta
  original; uma vez gravada no mês novo, o item MUST mostrar o selo e ficar bloqueado no seletor
  daquele mês. Se o item tiver sido excluído da lista, a cópia mantém o "Total" e nada mais muda.
  Pendências e desejos copiados seguem a mesma regra, que já vale hoje para os desejos (feature 021,
  R9): a cópia mantém o vínculo com o item de origem.
- **FR-019**: Nas telas de planejamento, abaixo do nome de uma meta criada a partir da lista, MUST
  aparecer, em texto menos destacado, "Total: <valor>", na moeda e no formato escolhidos pela pessoa.
  O valor MUST ser o valor total do item no momento em que a meta foi gravada; editar ou excluir o
  item depois MUST NOT mudar nem remover essa linha. Metas criadas sem a lista MUST NOT mostrar essa
  linha.
- **FR-020**: Sem itens na lista correspondente, o seletor MUST mostrar a mensagem de lista vazia com
  um link para a seção certa da página das listas.

**Geral**

- **FR-021**: Todos os textos novos e alterados MUST existir nos idiomas já suportados pelo app.
- **FR-022**: A página das listas e os seletores MUST funcionar nos temas claro e escuro, com
  contraste AA, alvos de toque de no mínimo 44 × 44 px e sem rolagem horizontal a partir de 360 px.

### Key Entities

- **Item de lista**: algo que a pessoa ou o casal planeja pagar. Tem tipo (pendência, desejo ou meta),
  nome, valor (o valor total, no caso de meta), categoria (opcional só nas metas), link opcional (só pendências e desejos),
  dono (a pessoa ou o casal), quem cadastrou e data de cadastro. Não pertence a nenhum mês. Os
  desejos atuais passam a ser itens do tipo desejo.
- **Gasto essencial** (já existe): pode guardar de qual pendência veio, só para o selo e o bloqueio de
  repetição no mês.
- **Gasto livre** (já existe): continua podendo guardar de qual desejo veio.
- **Meta** (já existe, Momento Futuro): pode guardar de qual item da Lista de Metas veio, para o selo
  e o bloqueio de repetição, e o valor total do item no momento da gravação, para a linha "Total". O
  valor da meta continua sendo a parcela do mês.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Transformar uma pendência em gasto essencial leva no máximo 2 toques a partir da seção
  de gastos essenciais de qualquer uma das quatro telas de planejamento.
- **SC-002**: Registrar uma meta a partir da Lista de Metas leva no máximo 2 toques mais a digitação
  do valor.
- **SC-003**: Em 100% dos testes, escolher uma meta da lista não grava nada até a pessoa digitar o
  valor e confirmar, e o valor total da lista nunca é usado como valor da meta.
- **SC-004**: Em 100% dos testes, cada seletor mostra só itens da sua lista e do dono certo (casal ou
  pessoa).
- **SC-005**: 100% dos desejos cadastrados antes da mudança continuam na Lista de Desejos com os
  mesmos dados.
- **SC-006**: A página das listas e os seletores passam na verificação de contraste AA nos temas
  claro e escuro e não têm rolagem horizontal em 360 px.

## Assumptions

- "Se comportam exatamente como a lista de desejos" inclui o estado atual da lista de desejos depois
  da feature 022: categoria obrigatória (com "Outros" como padrão de itens antigos), selo "No
  planejamento deste mês" e bloqueio de repetição no mesmo mês.
- A categoria da Lista de Metas usa as mesmas opções das metas do planejamento, incluindo "Sem
  categoria" (FR-008a); ao preencher o formulário de meta, a categoria do item (ou "Sem categoria")
  é copiada.
- Para metas, o selo "No planejamento deste mês" e o bloqueio de repetição contam a partir do momento
  em que a meta é gravada; enquanto o formulário só está preenchido, nada muda na lista.
- As abas Casal e Individual ficam no topo da página e valem para as três seções ao mesmo tempo, e a
  aba inicial segue a regra atual.
- O seletor de metas só aparece onde já existe formulário de nova meta; o Momento Futuro não ganha
  outras seções.
- Os seletores das telas do mês seguem as mesmas regras atuais do "Adicionar da lista de desejos"
  (onde aparecem, mês confirmado, rascunho e saída sem salvar).
- O endereço "/lists" segue o mesmo padrão de idioma das demais páginas.
