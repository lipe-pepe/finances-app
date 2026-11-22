# Feature Specification: Planejamento por mês

**Feature Branch**: `010-monthly-planning`

**Created**: 2026-11-13

**Status**: Draft

**Input**: Separada da feature 009 (Home) em 2026-11-13. Na clarificação da 009, o usuário decidiu
que o planejamento passa a ser por mês: cada mês tem sua receita, divisão e gastos planejados, e um
mês novo começa sem planejamento. Para reduzir o tamanho da Home, essa mudança virou esta feature,
que vem antes da 009.

**Required by**: `specs/009-home-dashboard` (a Home lê o planejamento de cada mês, o primeiro mês
planejado e se o mês tem planejamento).

**Depends on**: `specs/001-financial-planning`, `specs/002-planning-tabs`,
`specs/006-present-moment-parts` e `specs/007-planning-adjustments` (o que o Planejamento cadastra
hoje) e `specs/003-spending-control` (o Controle usa os limites do planejamento).

## Clarifications

### Session 2026-11-13

- Q: Ao começar um mês novo, o que o usuário encontra no Planejamento? → A: O mês vazio, com a
  divisão no padrão, e só a mesma mensagem da Home ("Faça o planejamento de <mês>"); nada é
  copiado e não há opção de copiar o mês anterior.
- Q: Quais meses recebem o planejamento que cada usuário já tem quando a mudança entrar no ar? → A:
  Todos os dados existentes são de novembro de 2026; o planejamento atual de cada usuário passa a
  ser o planejamento de novembro de 2026, sem preencher meses anteriores.
- Q: Quando um mês é considerado "planejado"? → A: Quando tem ao menos um ganho cadastrado.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Planejar o mês atual (Priority: P1)

O usuário abre o Planejamento e vê qual mês está planejando (o mês atual). Tudo o que ele cadastra
ou altera ali — ganhos, divisão da receita, divisão do Momento Presente em partes, gastos planejados
e metas — vale só para esse mês.

**Why this priority**: é a base de todo o resto; sem o planejamento ligado a um mês, não existe
mês novo, mês fechado nem histórico.

**Independent Test**: no mês atual, cadastrar ganhos, mudar a divisão, cadastrar gastos planejados e
metas e conferir que o Planejamento mostra o nome do mês e que o Controle usa esses valores como
limites.

**Acceptance Scenarios**:

1. **Given** um usuário logado, **When** ele abre o Planejamento, **Then** vê o nome do mês que está
   sendo planejado (ex.: "Novembro de 2026"), que é sempre o mês atual.
2. **Given** o Planejamento do mês atual, **When** o usuário cadastra, edita ou apaga ganhos, gastos
   planejados ou metas, ou move os sliders de divisão, **Then** as mudanças valem só para o mês
   atual.
3. **Given** um planejamento no mês atual, **When** o usuário abre o Controle, **Then** os limites
   do Controle são os do planejamento do mês atual.

---

### User Story 2 - Começar um mês novo (Priority: P1)

Quando o mês vira, o mês novo começa sem planejamento. O Planejamento abre vazio para o novo mês e
o usuário cadastra a receita e o resto a partir do zero. Enquanto o mês não tem planejamento, o
Controle continua permitindo registrar gastos, com limite zerado.

**Why this priority**: é a regra que dá sentido ao planejamento por mês e à mensagem "Faça o
planejamento de <mês>" da Home.

**Independent Test**: simular a virada do mês com um usuário que tem planejamento no mês anterior e
conferir que o mês novo começa sem ganhos, gastos planejados e metas, com a divisão no padrão, e
que o mês anterior não muda.

**Acceptance Scenarios**:

1. **Given** um usuário com planejamento em novembro, **When** chega dezembro, **Then** o
   Planejamento de dezembro abre sem ganhos, sem gastos planejados e sem metas, com a divisão da
   receita e das partes no padrão de uma conta nova.
2. **Given** o mês atual sem nenhum ganho, **When** o Planejamento é exibido, **Then** ele mostra a
   mensagem "Faça o planejamento de <mês>" (a mesma da Home), sem opção de copiar o mês anterior.
3. **Given** o mês atual sem planejamento, **When** o usuário abre o Controle, **Then** pode
   registrar gastos normalmente e os limites aparecem zerados (gastos acima do limite).
4. **Given** o mês atual sem planejamento, **When** o usuário cadastra o primeiro ganho, **Then** o
   mês passa a ser considerado planejado.

---

### User Story 3 - Preservar o planejamento de meses fechados (Priority: P1)

O planejamento de um mês que já passou fica guardado como estava quando o mês terminou e não pode
mais ser alterado. Mudanças feitas no mês atual não afetam os meses anteriores.

**Why this priority**: sem isso, o histórico (que a Home vai mostrar) teria limites errados.

**Independent Test**: com planejamentos em dois meses, alterar o mês atual e conferir que o
planejamento do mês anterior continua igual e que não há como editá-lo.

**Acceptance Scenarios**:

1. **Given** planejamentos em outubro e novembro (atual), **When** o usuário altera ganhos, divisão,
   gastos planejados ou metas de novembro, **Then** o planejamento de outubro não muda.
2. **Given** um mês fechado, **When** alguém tenta alterar o planejamento dele (inclusive
   contornando a tela), **Then** a alteração é recusada e nada muda.
3. **Given** um mês fechado, **When** os limites daquele mês são consultados, **Then** são calculados
   com o planejamento daquele mês.

---

### User Story 4 - Manter o que cada usuário já planejou (Priority: P1)

Quando a mudança entra no ar, ninguém perde nada: todos os dados existentes são de novembro de
2026, então o planejamento que cada usuário tem hoje passa a ser o planejamento de novembro de
2026. O mês continua editável, igual a antes.

**Why this priority**: evita perda de dados e mantém o mês atual exatamente como o usuário deixou.

**Independent Test**: com um usuário que tem ganhos, divisão, gastos planejados e metas, aplicar a
mudança e conferir que tudo aparece no Planejamento de novembro de 2026 e que o Controle mostra os
mesmos limites de antes.

**Acceptance Scenarios**:

1. **Given** um usuário com planejamento, **When** a mudança é aplicada, **Then** seus ganhos,
   divisão da receita, divisão das partes, gastos planejados e metas passam a pertencer a novembro
   de 2026.
2. **Given** a mudança aplicada, **When** o usuário abre o Planejamento e o Controle, **Then** vê
   exatamente os mesmos valores, limites e itens de antes.
3. **Given** a mudança aplicada, **When** os meses planejados do usuário são consultados, **Then** o
   primeiro (e único) mês planejado é novembro de 2026, se ele tiver ao menos um ganho.
4. **Given** um usuário sem nenhum dado, **When** a mudança é aplicada, **Then** nenhum mês é criado
   para ele e o mês atual fica sem planejamento.

---

### User Story 5 - Saber quais meses têm planejamento (Priority: P2)

O sistema sabe, para cada usuário, quais meses têm planejamento e qual é o primeiro mês planejado,
para que outras telas (a Home, na feature 009) listem os meses e mostrem os limites de cada um.

**Why this priority**: é o que a Home precisa; sem tela própria nesta feature.

**Independent Test**: com planejamentos em alguns meses, conferir que o primeiro mês planejado e a
lista de meses com e sem planejamento estão corretos.

**Acceptance Scenarios**:

1. **Given** um usuário com planejamento de setembro a novembro, **When** o primeiro mês planejado é
   consultado, **Then** a resposta é setembro.
2. **Given** um mês sem nenhum ganho, **When** se pergunta se ele tem planejamento, **Then** a
   resposta é não, mesmo que haja gastos realizados nele.

### Edge Cases

- **Virada do mês com a página aberta**: ao salvar algo no Planejamento depois da meia-noite do
  último dia, a mudança vale para o mês novo (o "mês atual" é o do momento em que se salva) e o mês
  anterior fica intacto.
- **Mês pulado**: um usuário que não acessa em dezembro e volta em janeiro não ganha planejamento em
  dezembro; dezembro fica sem planejamento.
- **Gastos realizados num mês sem planejamento**: continuam existindo e passam a ser comparados com
  os limites assim que o mês for planejado.
- **Mês atual com gastos planejados mas sem ganho**: o mês é considerado sem planejamento (regra do
  primeiro ganho); os gastos planejados continuam lá.
- **Apagar todos os ganhos do mês atual**: o mês volta a ser considerado sem planejamento; os outros
  itens do mês continuam.
- **Categoria apagada pelo administrador**: as regras atuais de categorias valem para todos os meses
  (o planejamento de meses fechados continua mostrando a categoria como estava, ou "sem categoria"
  nas metas, como hoje).
- **Fuso**: "mês atual" segue o fuso da aplicação (`America/Sao_Paulo`), como no Controle.

## Requirements *(mandatory)*

### Functional Requirements

**Planejamento ligado a um mês**

- **FR-001**: Todo o planejamento — ganhos, divisão da receita entre Momento Presente e Momento
  Futuro, divisão do Momento Presente em partes, gastos planejados e metas — MUST pertencer a um
  usuário e a um mês (mês e ano).
- **FR-002**: A página Planejamento MUST planejar sempre o mês atual e MUST mostrar o nome desse mês
  no idioma do usuário (ex.: "Novembro de 2026" / "November 2026").
- **FR-003**: Cadastrar, editar ou apagar ganhos, gastos planejados ou metas e mover os sliders de
  divisão MUST afetar só o planejamento do mês atual.
- **FR-004**: O Controle MUST usar os limites do planejamento do mês atual.

**Mês novo**

- **FR-005**: Um mês MUST começar sem planejamento: sem ganhos, sem gastos planejados e sem metas,
  com a divisão da receita e das partes no padrão de uma conta nova. Nada MUST ser copiado
  automaticamente do mês anterior.
- **FR-006**: Um mês MUST ser considerado "com planejamento" quando tem ao menos um ganho cadastrado.
  > **Alterado pela spec 015 (FR-004):** "com planejamento" passa a ser o planejamento individual **confirmado** do mês, não mais "ao menos um ganho". Os meses que já tinham ganho foram marcados como confirmados pela migração.
- **FR-007**: Com o mês atual sem planejamento, o Planejamento MUST mostrar a mensagem "Faça o
  planejamento de <mês>" (nome do mês no idioma atual), a mesma da Home (feature 009), e nada mais
  além dos campos normais do Planejamento; MUST NOT oferecer cópia do mês anterior.
- **FR-008**: Com o mês atual sem planejamento, o Controle MUST continuar permitindo registrar gastos
  realizados, com os limites zerados.

**Meses fechados**

- **FR-009**: O planejamento de um mês anterior ao atual MUST ficar como estava e MUST NOT poder ser
  criado, alterado ou apagado, inclusive por pedidos que contornem a tela.
- **FR-010**: Os limites de um mês (Momento Presente e cada parte) MUST ser calculados com o
  planejamento daquele mês.

**Consulta por mês**

- **FR-011**: O sistema MUST permitir consultar, para o usuário logado, o planejamento e os limites
  de qualquer mês, se o mês tem planejamento e qual é o primeiro mês planejado (para uso da feature
  009).

**Dados existentes**

- **FR-012**: O planejamento que cada usuário tem hoje MUST ser preservado e passar a ser o
  planejamento de novembro de 2026 (todos os dados existentes são desse mês); nenhum mês anterior
  MUST ser preenchido.
- **FR-013**: Depois da mudança, o Planejamento e o Controle do mês atual MUST mostrar exatamente os
  mesmos valores, limites e itens de antes.
- **FR-014**: Usuários sem nenhum dado MUST NOT ganhar planejamento em nenhum mês.

**Isolamento e acessibilidade**

- **FR-015**: O planejamento de cada mês MUST continuar visível e alterável só pelo próprio usuário,
  como hoje.
- **FR-016**: Os textos novos (nome do mês no Planejamento, mensagem de mês sem planejamento) MUST
  existir em pt-BR e en-US e seguir os temas claro e escuro, a largura mínima de 360 px e o
  contraste AA, como o resto da plataforma.

### Key Entities

- **Mês de planejamento**: um mês e ano de um usuário. É "atual" quando corresponde ao mês de hoje
  (no fuso da aplicação) e "fechado" quando é anterior. Só o atual pode ser alterado.
- **Planejamento do mês**: reúne, para um usuário e um mês, os ganhos (cuja soma é a receita do
  mês), a divisão da receita entre Momento Presente e Momento Futuro, a divisão do Momento Presente
  em Gastos Essenciais, Educação e Livre, os gastos planejados e as metas. "Com planejamento" =
  ao menos um ganho.
- **Gasto realizado**: já existente; sua data define o mês a que pertence. Não muda nesta feature.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Depois da mudança, 100% dos usuários veem no Planejamento e no Controle de novembro de
  2026 os mesmos valores de antes.
- **SC-002**: 100% das alterações feitas no Planejamento afetam só o mês atual; nenhuma altera um mês
  fechado.
- **SC-003**: 100% das tentativas de alterar o planejamento de um mês fechado são recusadas.
- **SC-004**: Na virada do mês, 100% dos usuários encontram o mês novo sem planejamento e o mês
  anterior intacto.
- **SC-005**: O usuário identifica qual mês está planejando em 0 interações ao abrir o Planejamento.

## Assumptions

- Planejar meses futuros está fora do escopo: o Planejamento edita só o mês atual.
- Ver o planejamento de meses fechados numa tela está fora do escopo desta feature; a Home (009)
  mostra os limites desses meses.
- Copiar o planejamento do mês anterior para o mês novo está fora do escopo (confirmado na
  clarificação).
- A divisão padrão de um mês novo é a mesma de uma conta nova hoje (50% para o Momento Presente,
  Educação e Livre em 0%).
- A regra "com planejamento = ao menos um ganho" vale para todo o sistema; a Home (009) a usa para
  mostrar "Faça o planejamento de <mês>".
- O Controle continua mostrando só o mês atual.
