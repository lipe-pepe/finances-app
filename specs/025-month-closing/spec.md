# Feature Specification: Fechamento do mês

**Feature Branch**: `025-month-closing`

**Created**: 2026-12-19

**Status**: Draft

**Input**: User description: "Fechamento do mês — resumo de um mês já encerrado (quanto foi gasto, comparação com o planejado e, no casal, quem deve quanto a quem), nas abas Casal e Individual. Mês encerrado no select da Home abre o Fechamento; o select lista os meses a partir do cadastro; no dia 1 a Home abre no Fechamento do mês anterior com 'Planejar <mês novo>' e 'Dispensar'; mês fechado é somente leitura; mês sem planejamento confirmado mostra só um aviso. Conteúdo: total gasto, resultado (economizou ou gastou além), no casal cada pessoa frente à sua parte e o card 'Acerto entre vocês', gráfico igual ao da Home e do Controle com os mesmos filtros, lista de gastos com o total exibido e CTA de planejamento. Acerto: valor devido = gasto além do planejado de quem passou × parte de quem deve; compensação quando os dois passam (a confirmar); 'Marcar como acertado' e 'Desfazer', por qualquer pessoa do casal. Design: board 'Finanças Pessoais — Redesign', Rodada 9; briefing em docs/design/fechamento-briefing.md."

## Clarifications

### Session 2026-12-19

- Q: Quando as duas pessoas passam da parte, compensar os valores ou mostrar duas dívidas? → A: Compensar e mostrar só a diferença, com um único "Marcar como acertado" (FR-018).
- Q: Com o mês novo já planejado na aba, o que fazer com o botão "Planejar <mês novo>" do Fechamento? → A: O bloco que contém o botão some (FR-006, FR-030).
- Q: O card do acerto pago mostra quem marcou e quando? → A: Não; mostra só "<devedor> pagou R$ X a <credor>" (FR-020).
- Q: Na aba Casal, "Dispensar" vale só para quem dispensou ou para as duas pessoas? → A: Só para quem dispensou; a outra continua vendo a faixa até dispensar ou até o planejamento do casal do mês novo ser confirmado (FR-025).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver o Fechamento de um mês encerrado (Priority: P1)

A pessoa escolhe, no select de mês da Home, um mês que já terminou. No lugar do painel do mês
aparece o Fechamento: o título "Fechamento de <mês>", o total gasto e o resultado do mês. Se gastou
menos que o planejado, o resultado aparece em destaque positivo: "Você economizou R$ X, gastando
menos que o planejado". Se gastou mais, aparece como alerta: "Você gastou R$ X além do planejado".
Junto ficam o Planejado, o Gasto e o Usado (em %). Abaixo vêm o gráfico do mês e a lista de gastos.
Nada ali pode ser editado ou apagado. O mês corrente continua abrindo a Home normal.

**Why this priority**: é o coração da feature: dar à pessoa uma leitura clara de como foi o mês.
Sozinha, já entrega valor na aba Individual, sem casal e sem acerto.

**Independent Test**: com um usuário que planejou e registrou gastos num mês anterior, abrir a Home,
escolher esse mês no select e conferir título, total, resultado, gráfico e lista, sem botões de
editar ou apagar. Voltar ao mês corrente e ver a Home normal.

**Acceptance Scenarios**:

1. **Given** um mês encerrado com planejamento confirmado e gasto total menor que o planejado, **When** a pessoa o escolhe no select, **Then** vê "Fechamento de <mês>", o total gasto e "Você economizou R$ X, gastando menos que o planejado", com X = planejado − gasto.
2. **Given** um mês encerrado com gasto total maior que o planejado, **When** a pessoa o abre, **Then** vê "Você gastou R$ X além do planejado" em estilo de alerta (cor, ícone e texto), com X = gasto − planejado.
3. **Given** um mês encerrado com gasto igual ao planejado, **When** a pessoa o abre, **Then** vê a mensagem positiva "Você gastou exatamente o planejado", e não "economizou R$ 0,00".
4. **Given** o Fechamento aberto, **When** a pessoa olha a lista de gastos, **Then** não há ações de editar nem de apagar em nenhum gasto.
5. **Given** o Fechamento aberto, **When** a pessoa escolhe o mês corrente no select, **Then** vê a Home normal do mês corrente.
6. **Given** um Fechamento aberto pelo select com o mês corrente já planejado na aba, **When** a pessoa rola até o fim, **Then** não há o bloco "Planejar <mês novo>".
7. **Given** o select de mês, **When** a pessoa o abre, **Then** vê do mês do seu cadastro até o mês corrente, do mais recente para o mais antigo, e nenhum mês anterior ao cadastro.

---

### User Story 2 - Fechamento do casal e acerto entre as duas pessoas (Priority: P1)

Na aba Casal, o Fechamento mostra o total gasto pelo casal e o resultado no plural ("Vocês
economizaram…" / "Vocês gastaram…"). Em seguida vem "Cada um na sua parte": para cada pessoa, quanto
gastou nas despesas do casal, qual era a sua parte e quanto ficou abaixo ou além dela. Por fim, o
card "Acerto entre vocês" diz quem deve quanto a quem. Quem pagou mais do que a sua parte tem
crédito, e a outra pessoa deve a ela o valor além do planejado multiplicado pela própria
porcentagem.

**Why this priority**: o acerto é o diferencial do produto para casais e responde a pergunta mais
comum depois de um mês: "quem deve para quem?".

**Independent Test**: com um casal (Ana 60%, Bruno 40%) e um mês encerrado em que Bruno gastou
R$ 1.300,00 além da parte dele e Ana ficou abaixo, abrir a aba Casal do Fechamento e ver "Ana deve
R$ 780,00 a Bruno".

**Acceptance Scenarios**:

1. **Given** um mês encerrado do casal em que só Bruno passou da parte, em R$ 1.300,00, e a parte de Ana é 60%, **When** a pessoa abre a aba Casal, **Then** vê "Ana deve R$ 780,00 a Bruno".
2. **Given** um mês em que as duas pessoas passaram da parte, **When** a pessoa abre a aba Casal, **Then** os dois valores devidos se compensam e ela vê só a diferença (ex.: Bruno passou R$ 1.300,00 e Ana passou R$ 350,00 → Ana deve R$ 780,00, Bruno deve R$ 140,00 → "Ana deve R$ 640,00 a Bruno").
3. **Given** um mês em que ninguém passou da própria parte, **When** a pessoa abre a aba Casal, **Then** vê "Sem acerto este mês".
4. **Given** um mês em que os dois valores devidos se anulam exatamente, **When** a pessoa abre a aba Casal, **Then** vê "Acerto zerado".
5. **Given** o card "Cada um na sua parte", **When** a pessoa o lê, **Then** vê, para cada pessoa, o primeiro nome, a porcentagem, quanto gastou, o valor da parte e "R$ X abaixo da parte" ou "R$ X além da parte" (este com ícone de alerta).
6. **Given** um usuário sem casal, **When** abre a Home num mês encerrado, **Then** vê só o Fechamento individual, sem a aba Casal.

---

### User Story 3 - Marcar o acerto como pago (Priority: P2)

Depois de acertar a dívida fora do app, qualquer uma das duas pessoas toca em "Marcar como
acertado". O card fica discreto e passa a dizer "Fulano pagou R$ X a Ciclano". A outra pessoa vê o
mesmo estado ao abrir o Fechamento. Se alguém marcou por engano, "Desfazer" volta o card ao estado
anterior.

**Why this priority**: completa o ciclo do acerto, mas o Fechamento já é útil sem ele.

**Independent Test**: com um mês em que "Ana deve R$ 780,00 a Bruno", Ana marca como acertado; Bruno
entra com a própria conta, abre o mesmo mês e vê "Ana pagou R$ 780,00 a Bruno"; Bruno toca em
"Desfazer" e os dois voltam a ver "Ana deve R$ 780,00 a Bruno".

**Acceptance Scenarios**:

1. **Given** um acerto pendente, **When** qualquer pessoa do casal toca em "Marcar como acertado", **Then** o card fica com menos destaque, mostra "Dívida acertada" e o texto "<devedor> pagou R$ X a <credor>".
2. **Given** um acerto marcado por uma pessoa, **When** a outra pessoa abre o Fechamento do mesmo mês, **Then** vê o acerto como pago.
3. **Given** um acerto pago, **When** qualquer pessoa do casal toca em "Desfazer", **Then** o card volta a "<devedor> deve R$ X a <credor>" com o botão "Marcar como acertado".
4. **Given** "Sem acerto este mês" ou "Acerto zerado", **When** a pessoa vê o card, **Then** não há botão de marcar como acertado.

---

### User Story 4 - Home no começo do mês (Priority: P2)

Quando o mês vira, a Home deixa de abrir no mês novo e abre direto no Fechamento do mês que acabou.
No topo aparece a faixa "<mês> acabou. Hora de planejar <mês novo>.", com o botão "Planejar <mês
novo>" e a ação "Dispensar". A Home volta ao normal quando a pessoa dispensa ou quando confirma o
planejamento do mês novo. Isso vale separadamente para cada aba.

**Why this priority**: leva a pessoa ao Fechamento no momento certo e emenda com o planejamento do
mês novo, mas depende da US1.

**Independent Test**: com um usuário que planejou o mês anterior e ainda não planejou o mês novo,
abrir a Home no mês novo e ver o Fechamento do mês anterior com a faixa. Tocar em "Dispensar" e ver a
Home do mês novo. Repetir com outro usuário e, em vez de dispensar, confirmar o planejamento do mês
novo: a Home passa a abrir no mês novo.

**Acceptance Scenarios**:

1. **Given** o primeiro acesso no mês novo, com planejamento confirmado no mês anterior, sem ter dispensado e sem planejamento confirmado no mês novo, **When** a pessoa abre a Home, **Then** vê o Fechamento do mês anterior com a faixa, o botão "Planejar <mês novo>" e "Dispensar".
2. **Given** a faixa visível, **When** a pessoa toca em "Dispensar", **Then** a Home mostra o mês corrente, e a faixa não volta mais naquele mês, inclusive em outro aparelho.
3. **Given** a faixa visível, **When** a pessoa toca em "Planejar <mês novo>", **Then** é levada ao fluxo de planejamento do mês novo da aba em que estava.
4. **Given** que a pessoa confirmou o planejamento individual do mês novo mas não o do casal (nem dispensou no casal), **When** abre a Home, **Then** a aba Individual abre no mês corrente e a aba Casal ainda abre no Fechamento do mês anterior.
5. **Given** a faixa já dispensada, **When** a pessoa escolhe o mês anterior no select, **Then** vê o Fechamento sem a faixa.
6. **Given** um mês anterior sem planejamento confirmado na aba, **When** o mês vira, **Then** a Home dessa aba abre normalmente no mês corrente (sem Fechamento automático).

---

### User Story 5 - Explorar os gastos do mês fechado (Priority: P3)

No Fechamento, o gráfico funciona como na Home e no Controle: seletor de categoria, botões por tipo
de gasto (Gastos Essenciais e Livre) com o gasto acumulado por dia e a linha de limite, e o resumo
Gasto, Planejado e Usado do que está filtrado. Na aba Casal, "Ver gráfico por" alterna entre "Quem
gastou" (cada pessoa e Juntos) e "Tipo de gasto" (Gastos Essenciais, Livre e Tudo). A lista abaixo
segue os mesmos filtros e mostra o total somado dos gastos exibidos.

**Why this priority**: aprofunda a leitura do mês, mas o resultado e o acerto já respondem às
perguntas principais.

**Independent Test**: num Fechamento com gastos em várias categorias e partes, escolher uma
categoria e uma parte e conferir que gráfico, resumo, lista e total mudam juntos e que o total é a
soma dos itens visíveis.

**Acceptance Scenarios**:

1. **Given** o Fechamento individual, **When** a pessoa escolhe a categoria "Alimentação", **Then** gráfico, resumo e lista mostram só gastos de Alimentação, e o total exibido é a soma deles.
2. **Given** o Fechamento individual, **When** a pessoa toca em "Livre", **Then** o gráfico mostra só a parte Livre com o limite dela, e a lista mostra só gastos da parte Livre.
3. **Given** a aba Casal em "Quem gastou", **When** a pessoa toca em "Bruno", **Then** gráfico, resumo e lista mostram só o que Bruno pagou, com a parte dele como limite.
4. **Given** a aba Casal em "Tipo de gasto", **When** a pessoa toca em "Gastos Essenciais", **Then** gráfico, resumo e lista mostram só os gastos essenciais do casal, com o limite dessa parte.
5. **Given** filtros que não deixam nenhum gasto, **When** a lista é exibida, **Then** aparece "Nenhum gasto registrado" e o total exibido é R$ 0,00.

---

### User Story 6 - Mês encerrado sem planejamento (Priority: P3)

Se a pessoa abre um mês encerrado em que a aba não tinha planejamento confirmado, o Fechamento não
tem o que comparar. Aparece só a mensagem "Você não fez planejamento e controle em <mês>" (no casal,
"Vocês não fizeram planejamento e controle em <mês>") e o botão "Planejar <mês novo>".

**Why this priority**: cobre um caso comum sem mostrar números enganosos.

**Independent Test**: com um usuário cadastrado há três meses que só planejou o mês passado, abrir o
mês retrasado no select e ver só a mensagem e o botão.

**Acceptance Scenarios**:

1. **Given** um mês encerrado sem planejamento individual confirmado, **When** a pessoa o abre na aba Individual, **Then** vê só "Você não fez planejamento e controle em <mês>" e o botão "Planejar <mês novo>".
2. **Given** o mesmo mês com planejamento do casal confirmado, **When** a pessoa troca para a aba Casal, **Then** vê o Fechamento completo do casal.
3. **Given** um mês encerrado sem planejamento e o mês corrente já planejado na aba, **When** a pessoa o abre, **Then** vê só a mensagem, sem o botão "Planejar <mês novo>".

---

### Edge Cases

- **Cadastro no mês corrente**: o select tem só o mês corrente, e não há Fechamento a mostrar.
- **Casal formado depois do mês**: na aba Casal, um mês anterior à formação do casal conta como mês sem planejamento do casal (US6).
- **Planejado zero**: com planejamento confirmado mas valor planejado zero, o Usado mostra "—", e qualquer gasto conta como gasto além do planejado.
- **Mês sem nenhum gasto**: o total é R$ 0,00, o resultado é "Você economizou R$ <planejado>…" e a lista mostra "Nenhum gasto registrado".
- **Parte zero no casal**: se a porcentagem de uma pessoa for 0%, todo gasto dela nas despesas do casal fica além da parte. Como a outra pessoa tem 100%, deve o valor inteiro.
- **Arredondamento**: o valor devido é arredondado ao centavo mais próximo (meio centavo para cima).
- **Desfazer o casal**: se o casal deixar de existir, a aba Casal some e o histórico do acerto deixa de ser exibido.
- **Duas pessoas marcando ao mesmo tempo**: marcar e desfazer valem pela última ação. A tela de cada pessoa mostra o estado atual ao ser aberta ou recarregada.
- **Virada de mês com a Home aberta**: o comportamento do dia 1 vale a partir do próximo carregamento da Home.
- **Mês corrente com o planejamento ainda não confirmado**: a Home normal mantém o convite "Faça o planejamento de <mês>", sem Fechamento.

## Requirements *(mandatory)*

### Functional Requirements

**Acesso e navegação**

- **FR-001**: O select de mês da Home MUST listar os meses do mês do cadastro do usuário até o mês corrente, do mais recente para o mais antigo, valendo para as duas abas.
- **FR-002**: Ao escolher um mês encerrado, a Home MUST mostrar o Fechamento desse mês no lugar do painel e do formulário de registro. O mês corrente MUST continuar mostrando a Home normal.
- **FR-003**: O Fechamento MUST existir nas abas Individual e Casal, cada uma calculada com o próprio planejamento e os próprios gastos. Usuário sem casal MUST ver só o individual.
- **FR-004**: Num mês encerrado, os gastos MUST ser somente leitura: sem registrar, editar nem apagar, na Home e em qualquer outra tela.
- **FR-005**: Se a aba não tiver planejamento confirmado no mês encerrado, o Fechamento MUST mostrar só "Você não fez planejamento e controle em <mês>" ("Vocês não fizeram…" no casal) e o botão "Planejar <mês novo>".

**Conteúdo**

- **FR-006**: O Fechamento MUST mostrar, nesta ordem: o título "Fechamento de <mês>" com o total gasto; o bloco de resultado; na aba Casal, "Cada um na sua parte" e "Acerto entre vocês"; o gráfico com seus filtros; a lista de gastos; e o bloco com o botão "Planejar <mês novo>" (só enquanto o mês novo não estiver planejado na aba, ver FR-030).
- **FR-007**: O bloco de resultado MUST mostrar "Você economizou R$ X, gastando menos que o planejado" quando o gasto total for menor que o planejado; "Você gastou R$ X além do planejado" quando for maior; e "Você gastou exatamente o planejado" quando forem iguais. Na aba Casal, as frases MUST usar "Vocês". O bloco MUST mostrar também Planejado, Gasto e Usado (gasto ÷ planejado, em %), sem subtítulo.
- **FR-008**: O resultado "economizou" MUST usar o estilo positivo, e o "além do planejado" MUST usar o estilo de alerta. Os dois MUST trazer ícone e texto, sem depender só da cor.
- **FR-009**: O planejado e o gasto do bloco de resultado MUST ser os mesmos valores que a Home e o Controle usam para o mês: na aba Individual, o Momento Presente individual e os gastos individuais; na aba Casal, os gastos planejados do casal e os gastos do casal.
- **FR-010**: O gráfico MUST ser o mesmo da Home e do Controle: gasto acumulado por dia ao longo do mês inteiro, linha de limite tracejada e rotulada, seletor de categoria com "Todos" como padrão, e botões por tipo de gasto (Gastos Essenciais e Livre) com a porcentagem de cada parte. O resumo do gráfico MUST mostrar Gasto, Planejado e Usado do que estiver filtrado, e "Sobrou R$ X" ou "Acima do limite em R$ X".
- **FR-011**: Na aba Casal, o gráfico MUST oferecer "Ver gráfico por" com "Quem gastou" (cada pessoa, pelo primeiro nome, e "Juntos") e "Tipo de gasto" (Gastos Essenciais, Livre e Tudo), como no Controle do casal. Trocar a visão MUST desfazer a pessoa ou a parte escolhida e manter a categoria.
- **FR-012**: A lista MUST mostrar os gastos que passam pelos filtros, do mais recente para o mais antigo, com nome, data, categoria (quando "Todos" estiver selecionado), quem pagou (na aba Casal) e valor. Abaixo dela MUST aparecer "Total dos gastos exibidos (N)" com a soma deles. Sem gastos, MUST aparecer "Nenhum gasto registrado".
- **FR-013**: O Fechamento MUST trazer um aviso de que o mês está fechado e os gastos não podem ser editados.

**Casal e acerto**

- **FR-014**: A parte de cada pessoa MUST ser a mesma porcentagem usada no planejamento do casal daquele mês (proporcional à renda). O valor da parte é essa porcentagem aplicada ao total planejado do casal.
- **FR-015**: "Cada um na sua parte" MUST mostrar, para cada pessoa: primeiro nome, porcentagem, quanto pagou nas despesas do casal no mês, o valor da parte, e "R$ X abaixo da parte" ou "R$ X além da parte" (este com ícone de alerta).
- **FR-016**: Excedente de uma pessoa = max(0, gasto da pessoa nas despesas do casal − valor da parte dela).
- **FR-017**: Quando só uma pessoa tiver excedente, a outra MUST dever a ela: excedente × porcentagem de quem deve, arredondado ao centavo. O card MUST mostrar "<devedor> deve R$ X a <credor>" e a linha que explica a origem ("<credor> gastou R$ E além da sua parte").
- **FR-018**: Quando as duas pessoas tiverem excedente, o sistema MUST calcular o valor devido de cada lado pela regra do FR-017, compensar os dois e mostrar só a diferença como uma única dívida ("Ana deve R$ 640,00 a Bruno"), junto das linhas de origem de cada lado e da linha da diferença. Há um único "Marcar como acertado", para essa diferença.
- **FR-019**: Sem excedente de ninguém, o card MUST mostrar "Sem acerto este mês". Se os valores devidos se anularem, MUST mostrar "Acerto zerado". Nesses dois casos não há botão de marcar como acertado.
- **FR-020**: Com dívida a pagar, o card MUST ter o botão "Marcar como acertado". Ao ser usado, o card MUST perder o destaque, mostrar "Dívida acertada" e o texto "<devedor> pagou R$ X a <credor>", e oferecer "Desfazer", que volta ao estado anterior. O card MUST NOT mostrar quem marcou nem quando.
- **FR-021**: Qualquer pessoa do casal MUST poder marcar como acertado e desfazer. O estado MUST ser salvo por casal e por mês, e as duas pessoas MUST ver o mesmo estado.
- **FR-022**: O card do acerto MUST NOT mostrar a fórmula do cálculo.

**Começo do mês**

- **FR-023**: Num mês corrente, se a aba tiver planejamento confirmado no mês anterior, não tiver planejamento confirmado no mês corrente e a pessoa não tiver dispensado, a Home dessa aba MUST abrir no Fechamento do mês anterior.
- **FR-024**: Nessa situação, o Fechamento MUST mostrar no topo a faixa "<mês anterior> acabou. Hora de planejar <mês novo>.", com o botão "Planejar <mês novo>" (leva ao fluxo de planejamento do mês novo da aba) e a ação "Dispensar".
- **FR-025**: "Dispensar" MUST levar a Home ao mês corrente e MUST ser lembrado por pessoa, por aba e por mês, valendo em qualquer aparelho. A faixa MUST NOT voltar naquele mês para aquela pessoa e aba. Na aba Casal, a dispensa de uma pessoa MUST NOT esconder a faixa da outra.
- **FR-026**: Confirmar o planejamento do mês novo numa aba MUST fazer a Home dessa aba voltar a abrir no mês corrente, mesmo sem dispensar.
- **FR-027**: Aberto pelo select (sem a condição do FR-023), o Fechamento MUST NOT mostrar a faixa.

- **FR-030**: Se o mês corrente já tiver planejamento confirmado na aba, o Fechamento MUST NOT mostrar o bloco final com "Planejar <mês novo>", nem o botão no aviso de mês sem planejamento (FR-005), que fica só com a mensagem.

**Geral**

- **FR-028**: Todos os textos MUST estar nos idiomas que o app já oferece, com os valores na moeda do usuário.
- **FR-029**: O Fechamento MUST seguir o visual da Rodada 9 do board, nos temas claro e escuro e a partir de 360 px de largura. A cor de ação segue a regra das abas: marca no Casal, cor do usuário no Individual.

### Key Entities

- **Fechamento (do mês)**: leitura de um mês encerrado, numa aba (Individual ou Casal). É calculado a partir do planejamento confirmado e dos gastos do mês, e não é guardado.
- **Acerto do casal**: resultado do cálculo dos excedentes para um casal e um mês: devedor, credor e valor (ou "sem acerto"/"zerado"). O que é guardado é só o **estado de pagamento**: se está marcado como acertado (quem marcou e quando não são exibidos).
- **Dispensa do Fechamento**: registro de que uma pessoa dispensou a faixa do começo do mês, por aba e por mês.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em teste com usuários, 9 de cada 10 pessoas dizem corretamente, em até 10 segundos após abrir o Fechamento, se economizaram ou gastaram além do planejado e quanto.
- **SC-002**: Em teste com casais, 9 de cada 10 pessoas dizem corretamente quem deve quanto a quem só olhando o card do acerto.
- **SC-003**: Em 100% dos casos de teste do cálculo (só um passou, os dois passaram, ninguém passou, valores que se anulam, parte zero), o valor devido bate com o cálculo manual, ao centavo.
- **SC-004**: Marcar ou desfazer o acerto por uma pessoa aparece para a outra no próximo carregamento da tela, em 100% das vezes.
- **SC-005**: Pelo menos 60% das pessoas que veem a faixa do começo do mês tocam em "Planejar <mês novo>" ou abrem o Fechamento antes de dispensar.
- **SC-006**: O total da lista confere com a soma dos gastos exibidos em 100% das combinações de filtros testadas.

## Assumptions

- **Fora do escopo**: os emails de último e primeiro dia do mês e a troca da logo, que ficam para outra spec. O briefing e o board continuam valendo como referência para elas.
- **Partes**: o app tem duas partes do Momento Presente, Gastos Essenciais e Livre. A parte Educação, que aparece no board, saiu na feature 014 e hoje é só categoria. O Fechamento usa as duas partes reais, e cada gasto conta na parte em que foi registrado (não pela categoria). Isso diverge do board, que derivava a parte da categoria e ainda mostrava Educação.
- **"Dia 1"** quer dizer "a partir da virada do mês": a regra do FR-023 vale em qualquer dia do mês corrente, até a pessoa dispensar ou confirmar o planejamento.
- **Virada do mês**: segue o dia que o app já usa para "hoje" ao decidir o mês corrente.
- **Mês do cadastro**: é o mês em que a conta foi criada. Hoje o select começa no primeiro mês planejado, e passa a começar no cadastro.
- **Mês encerrado somente leitura**: o app já só registra gastos no mês corrente. A feature garante que nenhuma tela edite ou apague gastos de meses anteriores.
- **Nomes**: o card usa o primeiro nome de cada pessoa, como na Home do casal.
- **Gastos individuais**: o Fechamento individual usa os mesmos gastos e o mesmo limite que a aba Individual da Home já mostra.
