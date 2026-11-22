# Feature Specification: Home do casal

**Feature Branch**: `014-couple-home`

**Created**: 2026-11-15

**Status**: Draft

**Input**: User description: "Home do casal. Design aprovado em docs/design/home-couple/README.md:
siga o que a tela mostra e confirme as 'Escolhas do design'. O painel de gastos do mês no mesmo
estilo da Individual, com Pessoa 1, Pessoa 2 e Juntos no lugar das partes; um aviso para quem passar
do próprio limite; o formulário 'Registrar gasto do casal'; e os atalhos. O select de mês fica à
esquerda das abas e vale para as duas. Confirme as regras que tiver dúvida."

**Design**: [`docs/design/home-couple/README.md`](../../docs/design/home-couple/README.md) (telas em
`docs/design/home-couple/screens/`).

**Depends on**: `specs/006-present-moment-parts` (partes do Momento Presente, que perdem Educação),
`specs/009-home-dashboard` (Home individual, painel, formulário e estados do mês),
`specs/011-couple-planning` (casal formado e aba Casal), `specs/012-couple-new-planning`
(planejamento do casal, renda compartilhada e divisão proporcional), `specs/013-user-colors` (cor de
cada pessoa e primeiro nome na aba Casal), `specs/008-i18n-currency` (idiomas e moeda).

## Clarifications

### Session 2026-11-15

- Q: Os gastos planejados do casal que formam o limite incluem as metas? → A: Não; só os gastos
  essenciais e livres (Momento Presente), como na Individual. Metas não entram no limite.
- Q: Quais opções o campo Parte do formulário oferece? → A: Só Gastos Essenciais e Livre. A parte
  Educação sai do projeto inteiro, nas abas Casal e Individual (planejamento, Controle e Home).
- Q: Onde fica a lista dos gastos do casal (editar e apagar) e para onde leva "Ver controle
  completo" na aba Casal? → A: Fica para uma feature futura; por enquanto o atalho "Ver controle
  completo" não aparece na aba Casal.
- Q: Para qual parte vão os dados que já existem em Educação (porcentagem da divisão e gastos
  planejados e realizados, de todos os meses)? → A: Tudo para Gastos Essenciais: a porcentagem de
  Educação soma na de Essenciais e os gastos passam a Essenciais.
- Q: A categoria "Educação" (ícone de livro) também sai do app? → A: Não; a categoria continua
  existindo. Só a parte Educação do Momento Presente sai.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver os gastos do casal no mês (Priority: P1)

Um dos dois abre a Home na aba Casal. Abaixo do casal ("Ana e Bruno"), vê o painel "Gastos do casal
no mês", no mesmo estilo do painel da aba Individual, mas com Ana, Bruno e Juntos no lugar das
partes: a barra de uso com um trecho por pessoa, a legenda com a fatia do limite de cada um
("Ana 60%", "Bruno 40%", "Juntos 100%"), o Disponível em destaque, Gasto, Limite e Usado do casal e o
gráfico de gasto acumulado por dia, com uma linha por pessoa e uma de Juntos, cada uma com o seu
limite tracejado.

**Why this priority**: é o coração da feature; sem o painel, o casal não sabe quanto já gastou do
que planejou junto.

**Independent Test**: com um casal formado, planejamento do casal confirmado no mês atual (rendas de
R$ 9.000,00 e R$ 6.000,00, R$ 10.000,00 de gastos essenciais e livres planejados) e gastos registrados pelos dois, abrir a
aba Casal e conferir limites, gastos, Disponível, barra, legenda e gráfico.

**Acceptance Scenarios**:

1. **Given** o exemplo acima, **When** a aba Casal é exibida, **Then** a legenda mostra "Ana 60%",
   "Bruno 40%" e "Juntos 100%", o Limite do casal é R$ 10.000,00, o de Ana R$ 6.000,00 e o de Bruno
   R$ 4.000,00.
2. **Given** Ana gastou R$ 3.000,00 e Bruno R$ 4.550,00, **When** o painel é exibido sem filtro,
   **Then** Gasto mostra R$ 7.550,00, Disponível R$ 2.450,00 e Usado 76%, e a barra tem um trecho
   para Ana e outro para Bruno, cada um na cor da pessoa.
3. **Given** o painel sem filtro, **When** o usuário toca em "Bruno 40%" na legenda, **Then**
   Disponível, Gasto, Limite, Usado e o gráfico passam a ser só de Bruno (Disponível
   "Acima do limite em R$ 550,00", em destaque de alerta e com ícone); **When** toca de novo,
   **Then** volta ao casal inteiro (Juntos). Tocar em "Juntos 100%" mostra o casal inteiro.
4. **Given** o gráfico sem filtro, **When** ele é exibido, **Then** há uma linha de gasto acumulado
   por dia para cada pessoa e uma para Juntos, cada uma com a linha tracejada do próprio limite, e
   um resumo em texto para leitores de tela.
5. **Given** a aba Casal, **When** ela é exibida, **Then** cada pessoa aparece com o primeiro nome
   junto da sua cor (na barra, na legenda e no gráfico), nunca só pela cor.

---

### User Story 2 - Saber quem passou do próprio limite (Priority: P1)

Acima do painel, aparece um aviso para cada pessoa que já gastou mais do que o próprio limite no
mês: "Bruno gastou R$ 550,00 além do planejado."

**Why this priority**: é o alerta que o casal mais precisa ver, e a regra de limite proporcional
não aparece em nenhum outro lugar da tela.

**Independent Test**: com o exemplo da US1, conferir o aviso de Bruno; registrar gastos de Ana até
passar de R$ 6.000,00 e conferir os dois avisos; voltar abaixo do limite e conferir que os avisos
somem.

**Acceptance Scenarios**:

1. **Given** Bruno gastou R$ 4.550,00 com limite de R$ 4.000,00, **When** a aba Casal é exibida,
   **Then** aparece acima do painel o aviso "Bruno gastou R$ 550,00 além do planejado.", com ícone de
   alerta (não só pela cor).
2. **Given** as duas pessoas acima do próprio limite, **When** a aba é exibida, **Then** aparecem dois
   avisos, um por pessoa, na mesma ordem das pessoas na aba.
3. **Given** ninguém acima do próprio limite (gasto igual ao limite não conta como acima), **When** a
   aba é exibida, **Then** nenhum aviso aparece.
4. **Given** a legenda filtrada em Ana, **When** Bruno está acima do limite, **Then** o aviso de
   Bruno continua aparecendo.
5. **Given** um aviso, **When** um leitor de tela chega a ele, **Then** ouve o texto completo do
   aviso.

---

### User Story 3 - Registrar um gasto do casal (Priority: P1)

Ao lado do painel (ou pelo botão fixo no celular), o usuário usa o formulário "Registrar gasto do
casal", igual ao da aba Individual (Nome, Valor, Categoria, Parte, Data). O gasto conta para quem o
registrou e atualiza na hora o painel, os avisos e o gráfico.

**Why this priority**: sem registrar gastos, o painel fica sempre vazio.

**Independent Test**: no mês atual com planejamento do casal confirmado, registrar um gasto com
cada um dos dois usuários e conferir que cada gasto entra no trecho, na linha e no limite de quem o
registrou, e que o outro membro vê os mesmos totais.

**Acceptance Scenarios**:

1. **Given** o mês atual com planejamento do casal confirmado, **When** a aba Casal é exibida em
   tela larga, **Then** o formulário "Registrar gasto do casal" aparece ao lado do painel, com os
   mesmos campos, regras e mensagens do formulário da Individual (data restrita ao mês atual).
2. **Given** o formulário preenchido por Ana, **When** ela registra o gasto, **Then** o gasto conta
   como de Ana: o Gasto de Ana, o de Juntos, a barra, o gráfico e os avisos se atualizam, e Bruno vê
   os mesmos valores ao abrir a aba.
3. **Given** uma tela estreita, **When** a aba Casal é exibida, **Then** há um botão fixo "Registrar
   gasto do casal" no rodapé, que abre o mesmo formulário num painel com o mesmo título.
4. **Given** valores inválidos (nome vazio, valor zero ou negativo, data fora do mês atual), **When**
   o usuário tenta registrar, **Then** vê as mesmas mensagens da Individual e nada é salvo; o
   servidor repete a validação.

---

### User Story 4 - Mês no topo e estados do mês (Priority: P2)

O select do mês sai de dentro da aba e fica numa linha só com as abas: o select (e o selo FECHADO) à
esquerda, as abas Casal e Individual à direita. Ele vale para as duas abas. Mês fechado e mês sem
planejamento do casal seguem os mesmos estados da Home individual.

**Why this priority**: organiza a Home para as duas abas e deixa o casal ver meses anteriores.

**Independent Test**: trocar de mês e de aba em várias ordens e conferir que o mês escolhido se
mantém nas duas abas e que cada estado (mês atual, fechado, sem planejamento) aparece corretamente
na aba Casal.

**Acceptance Scenarios**:

1. **Given** a Home em tela larga, **When** é exibida, **Then** o select do mês (e o selo FECHADO,
   quando houver) fica à esquerda e as abas à direita, na mesma linha, com o máximo de espaço entre
   eles; em telas estreitas, a linha quebra sem rolagem horizontal.
2. **Given** outubro escolhido na aba Individual, **When** o usuário troca para a aba Casal, **Then**
   a aba Casal mostra outubro (e vice-versa); trocar de aba ou de mês desativa o filtro da legenda.
3. **Given** um mês fechado com planejamento do casal, **When** a aba Casal é exibida, **Then** mostra
   o selo FECHADO, o painel e os avisos daquele mês e, no lugar do formulário (e do botão fixo), o
   aviso "Este mês está fechado. Os gastos são registrados só no mês atual." e o botão "Ir para
   <mês atual>".
4. **Given** o mês atual sem planejamento do casal confirmado, **When** a aba Casal é exibida,
   **Then** no lugar do painel e do formulário aparecem "Faça o planejamento de <mês>" e o botão
   **Planejar**, que abre o planejamento do casal (spec 012).
5. **Given** um mês fechado sem planejamento do casal confirmado, **When** a aba Casal é exibida,
   **Then** mostra o selo FECHADO e o aviso "Este mês não foi planejado.", sem botão Planejar.

---

### User Story 5 - Atalho da aba Casal (Priority: P3)

No fim da aba Casal, o atalho "Acessar planejamento". "Ver controle completo" não aparece na aba
Casal nesta feature, porque o Controle do casal (lista com editar e apagar) fica para uma feature
futura.

**Why this priority**: acabamento de navegação; o painel funciona sem ele.

**Independent Test**: conferir que a aba Casal mostra só "Acessar planejamento", que ele abre o
planejamento do casal e que a aba Individual continua com os dois atalhos.

**Acceptance Scenarios**:

1. **Given** a aba Casal com casal formado, **When** é exibida, **Then** mostra no fim só o atalho
   "Acessar planejamento", em qualquer estado do mês, e não mostra "Ver controle completo".
2. **Given** a aba Casal, **When** o usuário toca em "Acessar planejamento", **Then** abre o
   planejamento do casal (spec 012).
3. **Given** a aba Individual, **When** é exibida, **Then** continua com "Acessar planejamento" e "Ver
   controle completo", como na spec 009.

---

### User Story 6 - Educação sai do projeto (Priority: P2)

A parte Educação deixa de existir em todo o app. O Momento Presente individual passa a ter só duas
partes, Gastos Essenciais e Livre, no planejamento, no Controle e na Home; o formulário de gasto
(individual e do casal) oferece só essas duas.

**Why this priority**: precisa sair junto com o formulário do casal, para os dois formulários serem
iguais; os dados já registrados em Educação não podem se perder.

**Independent Test**: com um usuário que tem divisão, gastos planejados e gastos realizados em
Educação, aplicar a mudança e conferir que Educação não aparece em lugar nenhum, que os itens e a
porcentagem foram para Gastos Essenciais e que o total do Momento Presente não mudou.

**Acceptance Scenarios**:

1. **Given** o Planejamento individual, **When** a divisão do Momento Presente é exibida, **Then** o
   slider tem só Gastos Essenciais e Livre, e as duas somam 100% do Momento Presente.
2. **Given** um usuário com Essenciais 60%, Educação 5% e Livre 5% do Momento Presente de 70%,
   **When** a mudança é aplicada, **Then** a divisão passa a Essenciais 65% e Livre 5%, e o valor do
   Momento Presente não muda.
3. **Given** gastos planejados e gastos realizados em Educação (de qualquer mês, inclusive fechados),
   **When** a mudança é aplicada, **Then** eles passam a Gastos Essenciais, com os mesmos valores,
   e os limites e totais de Essenciais os incluem.
4. **Given** o formulário de gasto (Home individual, Controle e aba Casal), **When** o campo Parte é
   aberto, **Then** oferece só Gastos Essenciais e Livre.
5. **Given** a Home individual e o Controle, **When** o painel é exibido, **Then** a barra, a legenda e
   o gráfico têm só Gastos Essenciais e Livre.

### Edge Cases

- **Sem parceiro**: a aba Casal continua com o estado da spec 011 ("Você ainda não tem um parceiro"
  e "Convidar parceiro"), sem painel, formulário, avisos ou atalhos; o select do mês continua no
  topo e vale para a aba Individual.
- **Renda de uma pessoa zero**: o limite dela é zero (0%) e o outro fica com o limite inteiro;
  qualquer gasto dela gera o aviso.
- **Rendas somando zero** (possível se a renda for apagada no Planejamento individual depois da
  confirmação): o limite de cada pessoa é metade dos gastos planejados do casal (50% cada).
- **Arredondamento**: os limites de cada pessoa são arredondados aos centavos e somam exatamente o
  limite de Juntos, com a sobra para quem entrou no casal por último (mesma regra do FR-022 da spec
  012); as porcentagens da legenda são inteiras e somam 100%.
- **Renda ou planejamento alterados no meio do mês**: os limites e os avisos passam a usar os
  valores novos assim que a tela é aberta de novo.
- **Gastos planejados zero**: com o planejamento confirmado mas sem gastos, todos os limites são
  zero; Usado aparece sem porcentagem e qualquer gasto aparece como acima do limite.
- **Os dois registrando ao mesmo tempo**: os dois gastos são salvos; cada um vê o gasto do outro ao
  abrir a aba de novo.
- **Mês antes de o casal existir**: o select pode listar meses em que só havia planejamento
  individual; na aba Casal, esses meses aparecem como sem planejamento do casal (FR-016/FR-017).
- **Pessoa sem nome no perfil**: onde aparece o primeiro nome (casal, legenda, gráfico, avisos),
  aparece o email (mesma regra da aba Casal).
- **Cor de Juntos**: Juntos tem uma cor própria, que não é cor de pessoa e é sempre identificada
  pelo texto "Juntos".
- **Celular**: a partir de 360 px, sem rolagem horizontal, com alvos de 44 px.

## Requirements *(mandatory)*

### Functional Requirements

**Topo da Home (as duas abas)**

- **FR-001**: O topo da Home MUST ter uma linha só com o select do mês (e o selo FECHADO, quando o
  mês for fechado) à esquerda e as abas Casal e Individual à direita, com o máximo de espaço entre
  eles, quebrando a linha em telas estreitas. Isso altera o FR-005 da spec 009 (o select ficava
  abaixo das abas).
- **FR-002**: O select do mês MUST valer para as duas abas: o mês escolhido se mantém ao trocar de
  aba. O resto do funcionamento do select (formato, abrir sempre no mês atual, não ir para o
  endereço) não muda.
- **FR-003**: O select MUST listar do primeiro mês com planejamento individual do usuário ou com
  planejamento do casal confirmado (o que vier primeiro) até o mês atual, do mais recente para o
  mais antigo; sem nenhum, só o mês atual.

**Casal e avisos (com casal formado)**

- **FR-004**: A aba Casal MUST mostrar no topo o casal como na spec 013 (avatares sobrepostos e só os
  primeiros nomes, "Ana e Bruno"), e substituir o bloco simples da spec 012 (FR-002) pelo conteúdo
  desta feature.
- **FR-005**: O limite de cada pessoa MUST ser a renda total da pessoa ÷ (renda total da pessoa +
  renda total do parceiro) × os gastos planejados do casal no mês; o limite de Juntos MUST ser os
  gastos planejados do casal. A renda de cada pessoa é a do Planejamento individual dela no mês
  (spec 012, FR-016a). Os gastos planejados do casal que formam o limite são só os gastos
  essenciais e livres do planejamento do casal (Momento Presente); as metas (Momento Futuro) MUST NOT
  entrar no limite.
- **FR-006**: Para cada pessoa cujo gasto no mês for maior que o próprio limite, a aba MUST mostrar
  acima do painel o aviso "<primeiro nome> gastou <valor> além do planejado.", com o valor excedente
  e ícone de alerta; sem ninguém acima do limite, nenhum aviso. Os avisos MUST aparecer qualquer que
  seja o filtro da legenda.

**Painel do mês**

- **FR-007**: Para um mês com planejamento do casal confirmado, a aba Casal MUST mostrar o painel
  "Gastos do casal no mês", com o mesmo estilo e comportamento do painel da Individual (spec 009,
  FR-009 a FR-013), tendo as duas pessoas e Juntos no lugar das partes.
- **FR-008**: A barra de uso MUST ter um trecho por pessoa (gasto dela), na cor dela; Juntos
  corresponde à barra inteira.
- **FR-009**: A legenda MUST mostrar "<primeiro nome> <porcentagem>%" de cada pessoa (a fatia dela
  no limite do casal) e "Juntos 100%", e funcionar como filtro: tocar numa pessoa restringe
  Disponível, Gasto, Limite, Usado e o gráfico a ela; tocar de novo, ou em Juntos, volta ao casal
  inteiro. Trocar de mês ou de aba MUST desativar o filtro.
- **FR-010**: Disponível, Gasto, Limite e Usado MUST ser do casal (Juntos) sem filtro, e da pessoa
  filtrada com filtro. Disponível negativo MUST aparecer em destaque de alerta com "Acima do limite
  em <valor>" e ícone.
- **FR-011**: O gráfico MUST mostrar o gasto acumulado por dia com uma linha por pessoa e uma de
  Juntos, cada uma com a linha tracejada do próprio limite; com filtro, só a linha da pessoa
  filtrada (área preenchida, como no Controle). MUST ter resumo em texto para leitores de tela.
- **FR-012**: Os valores do painel e dos avisos MUST considerar todos os gastos do casal registrados
  no mês escolhido. A Home MUST NOT mostrar a lista de gastos do casal.
- **FR-013**: Todo elemento colorido por pessoa MUST usar a cor da pessoa (spec 013) e ter o primeiro
  nome junto; Juntos MUST ter uma cor própria, diferente das cores de pessoa e identificada pelo
  texto.

**Registro de gastos do casal**

- **FR-014**: Com o mês atual escolhido e planejamento do casal confirmado, a aba Casal MUST mostrar
  o formulário "Registrar gasto do casal" ao lado do painel (botão fixo e painel que sobe com o mesmo
  título no celular), com os mesmos campos, regras e mensagens do formulário da Individual (Nome,
  Valor, Categoria, Parte e Data restrita ao mês atual), validado também no servidor. O campo Parte
  MUST oferecer só Gastos Essenciais e Livre (FR-026); a parte não muda o painel do casal, que divide
  por pessoa.
- **FR-015**: Um gasto do casal MUST ser de quem o registrou (o formulário não tem campo "quem
  pagou") e contar no gasto dessa pessoa e no de Juntos; registrar MUST atualizar o painel, a barra,
  o gráfico e os avisos. Os dois membros MUST ver os mesmos totais.

**Estados do mês**

- **FR-016**: Um mês conta como planejado na aba Casal quando tem planejamento do casal confirmado
  (spec 012); o planejamento individual de cada um não conta para a aba Casal.
- **FR-017**: Mês fechado e mês sem planejamento MUST seguir os estados da Home individual (spec 009,
  FR-018, FR-019 e FR-019a), com estas diferenças: "Planejar" abre o planejamento do casal (spec 012).
- **FR-018**: Sem parceiro, a aba Casal MUST continuar com o estado da spec 011, sem painel,
  formulário, avisos nem atalho.

**Atalhos**

- **FR-019**: Com casal formado, a aba Casal MUST mostrar no fim só o atalho "Acessar
  planejamento", em qualquer estado do mês; "Ver controle completo" MUST NOT aparecer na aba Casal
  (divergência do design, registrada no plano). A aba Individual mantém os dois atalhos.
- **FR-020**: "Acessar planejamento" na aba Casal MUST abrir o planejamento do casal (spec 012).
  > **Alterado pela spec 015 (FR-015f):** na aba Casal, "Acessar planejamento" abre a página livre do casal (`/planning/couple`), e não mais o fluxo; sem confirmação, essa página leva ao fluxo.
- **FR-021**: A lista dos gastos do casal, com edição e exclusão (o Controle do casal), fica fora do
  escopo desta feature; um gasto do casal registrado não pode ser editado nem apagado até essa
  feature futura.
  > **Nota (feature 016)**: substituído pelo FR-019 da spec 016: a lista dos gastos do casal, com
  > edição e exclusão por qualquer membro, passou a existir no Controle do casal.
- **FR-022**: Os gastos do casal MUST ficar separados dos gastos individuais: não aparecem nem contam
  na aba Individual nem no Controle individual (como os gastos planejados do casal na spec 012,
  FR-016b).
  > **Alterado pela spec 015 (FR-025):** os gastos do casal que o próprio usuário registrou passam a aparecer e contar no Controle individual e na aba Individual, com o coração rosa e sem edição. Os do parceiro continuam fora.

**Saída da parte Educação**

- **FR-026**: A parte Educação MUST deixar de existir em todo o app: o Momento Presente individual
  passa a ter só Gastos Essenciais e Livre na divisão do planejamento (spec 006), nos gastos
  planejados, no formulário de gasto realizado (Home, Controle e aba Casal), na barra, na legenda e
  no gráfico. Isso altera as specs 006 e 009 (FR-015).
- **FR-027**: Os dados existentes em Educação MUST ser preservados em Gastos Essenciais
  (clarificação): a porcentagem de Educação de cada mês é somada à de Gastos Essenciais (o total do Momento Presente
  não muda), e os gastos planejados e realizados em Educação, de todos os meses, passam a Gastos
  Essenciais com os mesmos valores.
- **FR-028**: A categoria "Educação" MUST continuar existindo, com o mesmo ícone, e os gastos que a
  usam MUST manter a categoria; só a parte Educação sai (clarificação).

**Acesso, idioma e visual**

- **FR-023**: Os gastos do casal, os limites e os avisos MUST ser visíveis e registráveis só pelos
  dois membros do casal; qualquer outra pessoa MUST ser recusada. Cada membro vê os totais do outro
  (gasto, limite e excedente); o parceiro continua sem ver nada do Planejamento individual do outro
  além da renda (spec 012, FR-032).
- **FR-024**: Todos os textos novos MUST existir nos idiomas do app, e os valores MUST usar a moeda e
  o formato do idioma (spec 008).
- **FR-025**: A aba Casal MUST seguir o design aprovado em `docs/design/home-couple/`, funcionar nos
  temas claro e escuro, a partir de 360 px, com alvos de 44 px e contraste AA; divergências
  intencionais MUST ser registradas no plano.

### Key Entities

- **Gasto do casal**: nome, valor, categoria, parte (Gastos Essenciais ou Livre), data e a pessoa que registrou; pertence ao casal
  e ao mês da data. Separado dos gastos individuais.
- **Limite da pessoa no mês**: calculado, não guardado: proporção da renda × gastos planejados do
  casal no mês.
- **Planejamento do casal** (spec 012): fornece os gastos planejados do casal (só essenciais e
  livres contam para o limite) e se o mês está planejado (confirmado).
- **Parte do Momento Presente**: passa a ser só Gastos Essenciais ou Livre (Educação sai).
- **Renda da pessoa** (spec 012): as fontes de renda do Planejamento individual de cada um no mês.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Ao abrir a aba Casal, um membro do casal descobre em menos de 5 segundos quanto o
  casal ainda pode gastar no mês e se alguém passou do próprio limite.
- **SC-002**: Para o exemplo do design e para casos com centavos que não fecham, os limites das duas
  pessoas conferem com a regra do FR-005 e somam exatamente o limite de Juntos em 100% dos casos.
- **SC-003**: Em 100% dos casos de teste, aparece um aviso para cada pessoa acima do próprio limite,
  com o valor excedente correto, e nenhum aviso para quem está no limite ou abaixo.
- **SC-004**: Registrar um gasto do casal leva menos de 30 segundos, e o painel mostra o gasto novo
  logo após o registro.
- **SC-005**: O mês escolhido se mantém ao trocar de aba em 100% das trocas.
- **SC-006**: Nenhum usuário fora do casal consegue ver ou registrar gastos do casal.
- **SC-007**: A aba Casal funciona a partir de 360 px, nos temas claro e escuro e nos dois idiomas.
- **SC-008**: Depois da saída de Educação, nenhuma tela mostra a parte Educação, e o total do
  Momento Presente e a soma dos gastos de cada mês ficam iguais aos de antes em 100% dos usuários.

## Assumptions

- **Escolhas do design confirmadas**: o painel inteiro da Individual foi mantido (barra, legenda que
  filtra, Disponível, Gasto, Limite, Usado e gráfico), não só o gráfico; o formulário não tem campo
  "quem pagou" (o gasto é de quem registrou); o aviso de quem passou do limite aparece mesmo com a
  legenda filtrada em outra pessoa; o estado sem parceiro continua o da spec 011. O campo Parte não
  mantém as partes individuais do design: fica só com Gastos Essenciais e Livre (clarificação).
- **Respostas às perguntas em aberto do design** (sem nova pergunta, por já estarem decididas em
  specs anteriores ou terem padrão razoável): a renda de cada pessoa é a do Planejamento individual
  do mês (spec 012); os gastos planejados vêm do planejamento do casal do mês e "Acessar
  planejamento" abre esse fluxo; o mês só conta como planejado no casal com o planejamento do casal
  confirmado, então não importa se só um dos dois planejou o mês individual; na Home cada um vê só os
  totais do outro (não há lista); rendas somando zero dão 50% para cada um.
- Os gastos do casal só podem ser registrados no mês atual, como os individuais; meses fechados são
  só para consulta.
- A ordem das pessoas (casal, barra, legenda, gráfico e avisos) é a da aba Casal: o usuário logado
  primeiro.
- O filtro da legenda e o mês escolhido não vão para o endereço nem são lembrados (como na spec 009).
- Na saída de Educação, a cor que era de Educação deixa de ser usada pelas partes.
- Fora do escopo: o Controle do casal (lista, editar e apagar gastos do casal), desfazer o casal, dividir um gasto entre os dois, escolher quem pagou, metas do
  casal e listas do casal (Pendências, Lista de desejos).
