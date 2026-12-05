# Feature Specification: Ajustes gerais

**Feature Branch**: `022-general-adjustments`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Ajustes gerais — cabeçalho sem marcador rosa e sem ícones, alternância de tema claro/escuro, datas no formato brasileiro nos formulários de gasto, gráficos sem o botão 'Juntos', elemento 'Adicionar da lista de desejos' mais discreto, botão 'Adicionar' alinhado aos campos, planejamento individual igual ao do casal, ajustes nos indicadores das listagens, categorias nos desejos, tooltip sem cursor de clique nos ícones de categoria e nova categoria 'Vestuário'."

## Clarifications

### Session 2026-12-05

- Q: Com o app em inglês, a data dos formulários de gasto deve aparecer como DD/MM/YYYY ou MM/DD/YYYY? → A: Segue o idioma do app: português DD/MM/AAAA, inglês MM/DD/YYYY.
- Q: A escolha de tema fica salva no navegador ou no perfil? → A: No navegador: cada aparelho lembra a própria escolha; sem escolha, segue o sistema. Sem mudança no perfil.
- Q: Sem a linha rosa, como o link atual do cabeçalho se diferencia? → A: Texto em cor de destaque (branco) e em negrito/seminegrito; o outro link fica com peso normal.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Planejamento individual no mesmo formato do casal (Priority: P1)

A pessoa abre o planejamento individual ("/planning") e vê a mesma estrutura do planejamento do
casal ("/planning/couple"): os gastos essenciais primeiro e, logo abaixo, os gastos livres, sem o
seletor que alternava entre as duas partes. Os formulários de registrar gasto e os itens da
listagem são idênticos aos do casal: cada item mostra só o nome do gasto (sem a categoria nem o
tipo de gasto embaixo), com o ícone da categoria como nas demais telas.

**Why this priority**: é a maior mudança de fluxo do pacote — tira um passo (trocar de parte) e
deixa as duas telas de planejamento consistentes.

**Independent Test**: abrir "/planning" com gastos essenciais e livres cadastrados e confirmar
que as duas seções aparecem na ordem certa, sem seletor, e que formulários e itens têm a mesma
aparência e os mesmos campos de "/planning/couple".

**Acceptance Scenarios**:

1. **Given** um planejamento individual com gastos essenciais e livres, **When** a pessoa abre "/planning", **Then** vê a seção de gastos essenciais e, depois dela, a de gastos livres, sem seletor de parte.
2. **Given** a tela "/planning", **When** a pessoa compara os formulários de registrar gasto com os de "/planning/couple", **Then** os campos, a ordem, os rótulos e o visual são os mesmos.
3. **Given** um gasto listado em "/planning", **When** a pessoa olha o item, **Then** vê o ícone da categoria, o nome e o valor, sem o nome da categoria nem o tipo (essencial ou livre) embaixo do nome.
4. **Given** a seção de gastos livres de "/planning", **When** a pessoa procura o "Adicionar da lista de desejos", **Then** ele aparece no mesmo lugar e com o mesmo visual de "/planning/couple" (ver US4).

---

### User Story 2 - Desejos com categoria (Priority: P1)

Ao cadastrar um desejo (individual ou do casal), a pessoa escolhe também a categoria dele, como já
faz nos gastos. O ícone da categoria aparece na listagem de desejos, como nas outras páginas, e,
quando o desejo vira um gasto livre no planejamento, o gasto já nasce com essa categoria.

**Why this priority**: é a única mudança de dados do pacote e dá sentido à lista de desejos ao
lado das demais telas, que já mostram o ícone da categoria.

**Independent Test**: cadastrar um desejo com a categoria "Vestuário", ver o ícone na lista,
adicioná-lo ao planejamento e conferir que o gasto criado tem a categoria "Vestuário".

**Acceptance Scenarios**:

1. **Given** o formulário de novo desejo, **When** a pessoa o abre, **Then** há um campo de categoria obrigatório com as mesmas opções dos gastos.
2. **Given** um desejo salvo com categoria, **When** a lista é exibida, **Then** o item mostra o ícone da categoria, com tooltip do nome dela.
3. **Given** um desejo existente, **When** a pessoa o edita, **Then** pode trocar a categoria além de nome, valor e link.
4. **Given** um desejo com categoria X, **When** a pessoa o adiciona ao planejamento pelo "Adicionar da lista de desejos", **Then** o gasto livre criado tem a categoria X.
5. **Given** um desejo cadastrado antes desta mudança (sem categoria), **When** a lista é exibida, **Then** ele aparece com a categoria "Outros".
6. **Given** o formulário de novo desejo, **When** a pessoa tenta salvar sem categoria, **Then** vê uma mensagem de erro no campo e nada é gravado.

---

### User Story 3 - Alternar tema claro e escuro (Priority: P2)

No cabeçalho, ao lado do seletor de idioma, a pessoa encontra um controle para alternar entre o
tema claro e o escuro. A troca acontece com uma transição suave, e a escolha fica lembrada nas
próximas visitas.

**Why this priority**: hoje o tema só segue o sistema; dar controle à pessoa é uma melhoria
visível, mas não bloqueia nenhum fluxo.

**Independent Test**: clicar no controle, ver a interface mudar de tema com transição suave,
recarregar a página e confirmar que o tema escolhido continua.

**Acceptance Scenarios**:

1. **Given** o cabeçalho, **When** a pessoa olha ao lado do seletor de idioma, **Then** vê o controle de tema, com ícone e nome acessível que indicam o tema para o qual vai trocar.
2. **Given** o tema claro ativo, **When** a pessoa aciona o controle, **Then** a interface passa para o escuro com uma transição suave, sem piscar nem pular.
3. **Given** que a pessoa escolheu um tema, **When** recarrega a página ou volta outro dia no mesmo navegador, **Then** a página já abre no tema escolhido, sem mostrar o outro tema antes.
4. **Given** que a pessoa nunca escolheu um tema, **When** abre o app, **Then** o tema segue a preferência do sistema, como hoje.
5. **Given** que a pessoa prefere movimento reduzido no sistema, **When** troca o tema, **Then** a troca acontece sem animação.

---

### User Story 4 - "Adicionar da lista de desejos" discreto e alinhado (Priority: P2)

Na seção de gastos livres das telas de planejamento, o elemento "Adicionar da lista de desejos"
deixa de parecer um botão: vira um elemento pequeno e discreto, com ícone e texto, na mesma linha
do título "Gastos livres", encostado à direita. Texto e ícone usam a cor de texto secundário e
ficam brancos (cor de destaque) ao passar o mouse. O menu que abre ao clicar continua como está.

**Why this priority**: refinamento visual pedido diretamente; o fluxo já funciona.

**Independent Test**: abrir "/planning/couple" e conferir posição, tamanho e cores do elemento em
repouso e no hover, e que o menu abre como antes.

**Acceptance Scenarios**:

1. **Given** a seção de gastos livres, **When** a pessoa olha o título, **Then** "Adicionar da lista de desejos" está na mesma linha, no lado direito, sem fundo nem borda de botão.
2. **Given** o elemento em repouso, **When** o ponteiro passa sobre ele ou ele recebe foco, **Then** texto e ícone ficam na cor de destaque (branco no tema escuro).
3. **Given** o elemento, **When** a pessoa o aciona, **Then** o mesmo menu de desejos de hoje abre, sem mudança de comportamento.
4. **Given** uma tela de 360 px, **When** a pessoa olha o título, **Then** título e elemento cabem sem rolagem horizontal e o elemento mantém área de toque de 44 × 44 px.

---

### User Story 5 - Datas no formato brasileiro nos formulários de gasto (Priority: P2)

Nos formulários de registrar gasto da Home, de "/control" e de "/control/couple", a data aparece
no formato DD/MM/AAAA quando o app está em português, em vez de mês primeiro.

**Why this priority**: o formato atual confunde a leitura da data e pode levar a erro de
registro.

**Independent Test**: com o app em português, abrir o formulário de gasto em cada uma das três
telas e confirmar que a data aparece e é digitada como DD/MM/AAAA, e que o gasto é salvo no dia
certo.

**Acceptance Scenarios**:

1. **Given** o app em português, **When** a pessoa abre um formulário de registrar gasto, **Then** a data padrão aparece como DD/MM/AAAA (ex.: 05/12/2026).
2. **Given** o app em português, **When** a pessoa informa 03/04/2026, **Then** o gasto é salvo em 3 de abril de 2026.
3. **Given** o app em inglês, **When** a pessoa abre o formulário, **Then** a data segue o formato do inglês americano (MM/DD/YYYY).
4. **Given** uma data inválida (ex.: 31/02/2026), **When** a pessoa tenta salvar, **Then** vê erro de validação e nada é gravado.

---

### User Story 6 - Gráficos sem o botão "Juntos" (Priority: P3)

Nos gráficos por pessoa da Home e de "/control/couple", o botão "Juntos" some. Sem nenhuma pessoa
selecionada, o gráfico mostra os dados juntos, como hoje; clicar numa pessoa filtra por ela e
clicar de novo nela volta a mostrar tudo — igual ao gráfico de tipo de gasto.

**Why this priority**: simplificação visual; o dado continua disponível.

**Independent Test**: abrir o gráfico, confirmar que não há botão "Juntos", que a visão inicial é
a conjunta, e que selecionar e desmarcar uma pessoa alterna entre a visão dela e a conjunta.

**Acceptance Scenarios**:

1. **Given** o gráfico por pessoa, **When** a página abre, **Then** não há botão "Juntos" e o gráfico mostra os dados do casal juntos.
2. **Given** nenhuma pessoa selecionada, **When** a pessoa clica no nome de alguém, **Then** o gráfico mostra só os dados dessa pessoa e o nome fica marcado como selecionado.
3. **Given** uma pessoa selecionada, **When** a pessoa clica de novo nela, **Then** a seleção sai e o gráfico volta aos dados juntos.
4. **Given** uma pessoa selecionada, **When** a pessoa clica na outra, **Then** a seleção passa para a outra.

---

### User Story 7 - Ajustes finos no cabeçalho, listagens e formulários (Priority: P3)

Pequenos ajustes visuais em vários pontos:

- Cabeçalho: os links "Planejamento" e "Lista de Desejos" ficam sem ícone e sem a linha rosa
  embaixo do link atual; o link atual continua destacado pelo texto.
- "/planning/couple" e "/planning": na versão web (telas largas), o botão "Adicionar" de todos os
  formulários tem a mesma altura dos campos e fica alinhado com eles em cima e em baixo.
- "/planning/couple": os itens da listagem de gastos mostram só o nome do gasto, sem o nome da
  categoria embaixo.
- "/control/couple": o indicador "Pago por <nome>" embaixo do nome do gasto usa a mesma cor e o
  mesmo tamanho dos textos ao lado dele.
- "/control": no indicador "Gasto do casal", o coração fica menor, com outro desenho de coração,
  no mesmo tom de rosa do botão de registrar gasto; o texto "Gasto do casal" usa a cor dos outros
  textos embaixo do nome do gasto.
- "/wishlist": desejos com link ficam sem sublinhado (o ícone de link continua); o formulário de
  desejo deixa de mostrar a mensagem "Ao clicar no desejo, o link abre em uma nova aba.".
- Ícones de categoria, em qualquer página: continuam com tooltip do nome, mas sem cursor de
  clique (mãozinha).
- Nova categoria "Vestuário", disponível em gastos e desejos, com ícone próprio.

**Why this priority**: cada ajuste é pequeno e independente; juntos deixam a interface mais
limpa.

**Independent Test**: percorrer cada tela citada e conferir o item correspondente da lista acima.

**Acceptance Scenarios**:

1. **Given** o cabeçalho em qualquer página, **When** a pessoa olha os links "Planejamento" e "Lista de Desejos", **Then** não há ícones nem linha rosa embaixo; o link da área atual aparece em texto de destaque e mais forte que o outro.
2. **Given** "/planning/couple" ou "/planning" numa tela larga, **When** a pessoa olha qualquer formulário de registrar gasto, **Then** o botão "Adicionar" tem a mesma altura dos campos e suas bordas de cima e de baixo coincidem com as deles.
3. **Given** a listagem de "/control/couple", **When** um gasto tem "Pago por <nome>", **Then** esse texto tem a mesma cor e tamanho dos demais textos da mesma linha.
4. **Given** a listagem de "/control", **When** um gasto é do casal, **Then** o indicador mostra um coração menor, no rosa do botão de registrar gasto, e o texto "Gasto do casal" na cor dos outros textos daquela linha.
5. **Given** um desejo com link em "/wishlist", **When** a pessoa olha o nome, **Then** ele não tem sublinhado, mas mostra o ícone de link e continua abrindo o endereço em nova aba.
6. **Given** um ícone de categoria em qualquer tela, **When** o ponteiro passa sobre ele, **Then** o tooltip com o nome aparece e o cursor não vira mãozinha.
7. **Given** o campo de categoria de um gasto ou desejo, **When** a pessoa abre as opções, **Then** "Vestuário" está entre elas, com ícone próprio.

---

### Edge Cases

- Desejos já adicionados ao planejamento antes desta mudança: os gastos criados continuam com a
  categoria que já têm ("Outros"); só os desejos ganham "Outros" como categoria inicial.
- Desejo cuja categoria deixe de existir: ele passa a usar "Outros", mantendo o mesmo
  comportamento dos gastos.
- Navegador sem permissão para guardar dados locais: o controle de tema funciona durante a visita,
  mas a escolha não é lembrada e a próxima visita segue o sistema.
- Trocar o tema várias vezes seguidas e rápido não deixa a interface num estado misto.
- No gráfico por pessoa, se o casal só tem uma pessoa com gastos no período, selecionar a outra
  mostra o gráfico vazio com a mensagem de vazio já existente.
- Nas telas estreitas (celular), o formulário continua empilhado como hoje; o alinhamento do botão
  "Adicionar" é exigido nas telas largas.
- Texto do "Adicionar da lista de desejos" longo (ex.: em inglês) numa tela estreita: título e
  elemento não se sobrepõem; o título quebra linha antes de empurrar o elemento para fora.
- O link atual do cabeçalho, sem a linha rosa, ainda precisa ser identificável por quem não
  distingue cores.

## Requirements *(mandatory)*

### Functional Requirements

**Cabeçalho e tema**

- **FR-001**: Os links "Planejamento" e "Lista de Desejos" do cabeçalho MUST NOT ter ícones.
- **FR-002**: O link da área atual MUST NOT ter a linha rosa embaixo. Ele MUST continuar
  identificável pelo texto em cor de destaque (branco) e em negrito ou seminegrito, enquanto o outro
  link fica com peso normal (sinal que não depende só de cor), e MUST continuar anunciado como página atual para leitores de
  tela. Isto substitui o FR-002 da spec 021.
- **FR-003**: O cabeçalho MUST ter, ao lado do seletor de idioma, um controle para alternar entre
  os temas claro e escuro, com ícone que indique o tema e nome acessível que diga a ação.
- **FR-004**: A troca de tema MUST acontecer com uma transição suave de cores (sem piscar), com
  duração curta (até cerca de meio segundo); com a preferência de movimento reduzido ativa, a troca
  MUST ser imediata.
- **FR-005**: A escolha de tema MUST ser lembrada no mesmo navegador entre visitas, e a página MUST
  já abrir no tema escolhido, sem mostrar o outro tema antes, inclusive nas telas sem login. Sem
  escolha salva, o tema MUST seguir a preferência do sistema. A escolha MUST NOT ser gravada no
  perfil; cada navegador guarda a sua.
- **FR-006**: Todas as telas MUST continuar atendendo ao contraste AA nos dois temas quando o tema
  for escolhido pelo controle.
- **FR-007**: O cabeçalho com o novo controle MUST caber em telas a partir de 360 px sem rolagem
  horizontal, com alvos de toque de no mínimo 44 × 44 px.

**Datas nos formulários de gasto**

- **FR-008**: Nos formulários de registrar gasto da Home, de "/control" e de "/control/couple", a
  data MUST ser exibida e digitada no formato DD/MM/AAAA quando o app estiver em português, e no
  formato MM/DD/YYYY quando estiver em inglês, independentemente do idioma do navegador.
- **FR-009**: A data informada MUST ser gravada como o mesmo dia do calendário que a pessoa vê, e
  datas inexistentes MUST ser rejeitadas na tela e no servidor.

**Gráficos por pessoa**

- **FR-010**: Os gráficos por pessoa da Home e de "/control/couple" MUST NOT ter o botão "Juntos".
- **FR-011**: Sem pessoa selecionada, esses gráficos MUST mostrar os dados do casal juntos;
  selecionar uma pessoa MUST filtrar por ela; selecionar de novo a mesma pessoa MUST voltar aos
  dados juntos; selecionar a outra MUST trocar a seleção. O comportamento MUST seguir o do gráfico
  de tipo de gasto.
- **FR-012**: O estado selecionado de uma pessoa MUST ser visível por um sinal além da cor e MUST
  ser anunciado a leitores de tela.

**Planejamento**

- **FR-013**: "/planning" MUST NOT ter o seletor entre gastos essenciais e gastos livres; MUST
  mostrar a seção de gastos essenciais e, depois dela, a de gastos livres, na mesma estrutura de
  "/planning/couple".
- **FR-014**: Os formulários de registrar gasto de "/planning" MUST ser idênticos aos de
  "/planning/couple" em campos, ordem, rótulos e visual.
- **FR-015**: Os itens da listagem de gastos de "/planning" e de "/planning/couple" MUST mostrar o
  ícone da categoria (com tooltip), o nome e o valor, sem o nome da categoria e sem o tipo de gasto
  embaixo do nome.
- **FR-016**: Em telas largas, o botão "Adicionar" de todos os formulários de "/planning" e
  "/planning/couple" MUST ter a mesma altura dos campos do formulário e ficar alinhado com eles em
  cima e em baixo.
- **FR-017**: Na seção de gastos livres de todas as telas de planejamento que têm o elemento
  "Adicionar da lista de desejos", ele MUST ficar na mesma linha do título "Gastos livres",
  alinhado à direita, com ícone e texto em tamanho menor que o do título, sem fundo nem borda de
  botão.
- **FR-018**: Em repouso, texto e ícone desse elemento MUST usar a cor de texto secundário; no
  hover e no foco do teclado MUST usar a cor de destaque (branco no tema escuro), com indicador de
  foco visível e área de toque de no mínimo 44 × 44 px.
- **FR-019**: O menu aberto pelo elemento e o resultado de escolher um desejo MUST continuar como
  hoje (spec 021), exceto pela categoria do gasto criado (FR-024).

**Controle (listagens)**

- **FR-020**: Em "/control/couple", o texto "Pago por <nome>" MUST usar a mesma cor e o mesmo
  tamanho dos outros textos da mesma linha embaixo do nome do gasto.
- **FR-021**: Em "/control", o indicador "Gasto do casal" MUST usar um ícone de coração menor e de
  desenho diferente do atual, no mesmo tom de rosa do botão de registrar gasto; o texto "Gasto do
  casal" MUST usar a cor dos outros textos embaixo do nome do gasto.

**Lista de desejos**

- **FR-022**: Todo desejo (individual ou do casal) MUST ter uma categoria, escolhida entre as mesmas
  categorias dos gastos. O campo MUST ser obrigatório ao cadastrar e editável ao editar, com
  validação na tela e no servidor.
- **FR-023**: A listagem de desejos MUST mostrar o ícone da categoria de cada desejo, com tooltip do
  nome, no mesmo padrão das outras telas.
- **FR-024**: O gasto criado a partir de um desejo MUST receber a categoria do desejo, em vez de
  "Outros" fixo. Isto substitui a regra de categoria do FR-023 da spec 021.
- **FR-025**: Desejos existentes antes desta mudança MUST passar a ter a categoria "Outros". Gastos já
  criados a partir de desejos MUST NOT mudar.
- **FR-026**: O nome de um desejo com link MUST NOT ter sublinhado; o ícone de link MUST continuar
  visível e o link MUST continuar abrindo em nova aba.
- **FR-027**: O formulário de desejo MUST NOT mostrar a mensagem "Ao clicar no desejo, o link abre
  em uma nova aba.".

**Categorias**

- **FR-028**: Os ícones de categoria MUST mostrar tooltip com o nome da categoria em todas as páginas
  em que aparecem, e MUST NOT mostrar cursor de clique (mãozinha), já que não são clicáveis.
- **FR-029**: MUST existir a categoria "Vestuário", disponível em gastos (planejados e reais) e em
  desejos, com ícone e cor próprios no padrão das demais categorias.

**Gerais**

- **FR-030**: Todos os textos novos ou alterados MUST existir nos idiomas já suportados pelo app
  (incluindo o nome da categoria "Vestuário" e o nome acessível do controle de tema).
- **FR-031**: Todas as mudanças MUST funcionar nos temas claro e escuro e em telas a partir de
  360 px sem rolagem horizontal.

### Key Entities *(include if feature involves data)*

- **Desejo**: item da lista de desejos (individual ou do casal), com nome, valor, link opcional e,
  a partir desta feature, uma **categoria** obrigatória. A categoria passa para o gasto criado a
  partir do desejo.
- **Categoria**: lista global usada por gastos e, agora, por desejos. Ganha a entrada
  "Vestuário".
- **Preferência de tema**: escolha de tema (claro ou escuro) guardada no navegador da pessoa; quando
  ausente, vale a preferência do sistema.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em "/planning", a pessoa vê gastos essenciais e livres sem nenhum clique de troca de
  parte (hoje é preciso 1 clique para ver a outra parte).
- **SC-002**: 100% dos formulários de registrar gasto de "/planning" e "/planning/couple" têm os
  mesmos campos, ordem e rótulos, e, em telas largas, o botão "Adicionar" tem a mesma altura dos
  campos (diferença de 0 px nas bordas de cima e de baixo).
- **SC-003**: Com o app em português, 100% dos formulários de registrar gasto da Home, "/control" e
  "/control/couple" mostram a data como DD/MM/AAAA, e uma data informada é salva no mesmo dia em
  100% dos casos testados.
- **SC-004**: A pessoa troca o tema com 1 clique; a transição dura no máximo cerca de meio segundo, e
  ao recarregar a página o tema escolhido aparece desde o primeiro quadro, sem piscar o outro.
- **SC-005**: 100% dos desejos (novos e antigos) mostram um ícone de categoria, e 100% dos gastos
  criados a partir de um desejo novo têm a categoria do desejo.
- **SC-006**: Nenhum ícone de categoria, em nenhuma tela, mostra cursor de clique, e todos mostram
  tooltip com o nome.
- **SC-007**: Os gráficos por pessoa não têm o botão "Juntos", e a pessoa volta à visão conjunta com
  1 clique (desmarcando a pessoa selecionada).
- **SC-008**: Todas as telas alteradas passam na verificação de contraste AA nos dois temas e não têm
  rolagem horizontal a 360 px.

## Assumptions

- O formato da data segue o idioma do app (português → DD/MM/AAAA; inglês → MM/DD/YYYY), e não o do
  navegador. O pedido fala em formato brasileiro porque o app é usado em português; manter o inglês
  no formato americano evita uma regra estranha para quem escolheu inglês.
- O controle de tema tem dois estados (claro e escuro), sem opção "seguir o sistema" explícita; o
  sistema só decide enquanto a pessoa não escolheu. A escolha fica no navegador (não no perfil),
  então outro aparelho segue o próprio sistema até a pessoa escolher lá também.
- O link atual do cabeçalho mantém o texto em cor de destaque e ganha peso de fonte maior, para que
  a área atual não seja indicada só por cor (Princípio VI da constituição).
- Os ajustes do "Adicionar da lista de desejos", do botão "Adicionar" alinhado e da listagem sem
  categoria valem para as duas telas de planejamento (casal e individual), já que "/planning" passa
  a ser idêntica a "/planning/couple". As telas de planejamento do mês e da jornada que têm o mesmo
  elemento seguem o mesmo padrão visual do "Adicionar da lista de desejos".
- "Cor de destaque" no hover do "Adicionar da lista de desejos" é branca no tema escuro e a cor de
  texto principal no tema claro, onde branco não teria contraste.
- O "tom de rosa do botão de registrar gasto" é a cor da marca já usada nesse botão.
- "Vestuário" usa o ícone e uma cor da mesma família visual das demais categorias; a escolha exata
  fica para o plano.
- O tooltip dos ícones de categoria continua acessível por teclado e toque como hoje; só o cursor
  muda.
- Não há mudança no comportamento de cadastro, edição e exclusão de gastos além do formato da data.
- Depende das specs 021 (lista de desejos e "Adicionar da lista de desejos") e 011/012 (planejamento
  do casal), já implementadas.
