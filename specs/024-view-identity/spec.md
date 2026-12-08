# Feature Specification: Identidade do casal e do individual, navegação e ajustes gerais

**Feature Branch**: `024-view-identity`

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Ajustes gerais — novas categorias (Pets, Trabalho, Compras); amarelo de usuário mais amarelo no tema claro e nova cor rosa claro (depois unificada com o rosa, ver Clarifications); botões de ação e demais elementos na cor da marca nas telas do casal e na cor do usuário nas telas individuais; atalhos da Home mais sutis; cabeçalho com links Planejamento (/planning) e Controle (/control) e menu no mobile com links, idioma e tema; abas Casal e Individual em /planning e /control, com título e Voltar conforme a aba; botões de adicionar na cor da aba em /planning, /control, /lists e nas páginas de novo planejamento."

## Clarifications

### Session 2026-12-08

- Q: Qual tom de amarelo usar no tema claro, já que um amarelo vivo fica abaixo de 3:1 com o fundo? → A: `#EAB308`, com texto escuro nos botões (o contorno foi retirado depois, ver FR-027).
- Q: O "Rosa" de usuário é igual ao da marca; manter? → A: Não. "Rosa" e "Rosa claro" viram uma cor só: o "Rosa" de usuário passa a ser o rosa claro `#F472B6`, diferente do rosa da marca. Continuam 11 cores.
- Q: Os endereços antigos do casal precisam redirecionar? → A: Não, "/planning/couple" e "/control/couple" podem deixar de existir.
- Q: Os links do cabeçalho mantêm a aba em que a pessoa está? → A: Sim, os links e a logo mantêm a aba atual; vindo de uma página sem abas, vale o contexto dela (casal ou individual).
- Q: Sem planejamento do casal confirmado no mês, a aba "Casal" de "/planning" mostra um convite ou leva direto ao fluxo? → A: Mostra o convite para planejar o mês, com o botão "Planejar" que leva ao fluxo.
- Q: Qual tom o "Rosa" de usuário tem no tema escuro, em que a marca já usa `#F472B6`? → A: `#FBCFE8`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Planejamento e Controle com abas Casal e Individual (Priority: P1)

A pessoa abre "/planning" ou "/control" e encontra as mesmas abas "Casal" e "Individual" da Home e
das Listas. Trocar de aba mostra o planejamento (ou o controle) do casal ou o individual, sem sair
da página. O título acompanha a aba e o "Voltar" leva à Home na aba em que a pessoa estava.

**Why this priority**: junta quatro páginas em duas e é a base dos links do cabeçalho (US3) e da cor
por aba (US2).

**Independent Test**: com um casal com planejamento confirmado, abrir "/planning", alternar as abas,
conferir título e conteúdo, clicar em "Voltar" e ver a Home na mesma aba. Repetir em "/control".

**Acceptance Scenarios**:

1. **Given** uma pessoa com casal, **When** abre "/planning?view=couple", **Then** vê a aba "Casal" selecionada, o título "Planejamento do casal" e o conteúdo que antes ficava em "/planning/couple".
2. **Given** a aba "Casal" de "/planning", **When** a pessoa escolhe "Individual", **Then** vê o título "Planejamento individual" e o próprio planejamento.
3. **Given** "/control", **When** a pessoa alterna as abas, **Then** o título é "Controle do casal" ou "Controle individual" e os gastos, o gráfico e o formulário de registro são os da aba.
4. **Given** que a pessoa abriu a página numa aba e trocou para a outra, **When** clica em "Voltar", **Then** a Home abre na última aba vista.
5. **Given** a aba "Individual" aberta por uma pessoa com casal, **When** ela recarrega a página, **Then** continua na aba "Individual".
6. **Given** uma pessoa sem casal, **When** abre a aba "Casal", **Then** vê o mesmo convite para formar casal mostrado em "/lists".
7. **Given** um casal sem planejamento confirmado no mês, **When** a pessoa abre a aba "Casal" de "/planning" ou "/control", **Then** vê o convite para planejar o mês e ainda consegue trocar para "Individual".

---

### User Story 2 - Cor da marca no casal, cor do usuário no individual (Priority: P1)

Nas telas do casal, os botões de ação e os outros elementos na cor da marca continuam rosa. Nas telas
individuais, esses mesmos elementos usam a cor que a pessoa escolheu no perfil. Assim ela reconhece
de imediato se está na parte do casal ou na própria.

**Why this priority**: é o objetivo central do pedido: diferenciar casal e individual.

**Independent Test**: com a cor de usuário "Verde", alternar as abas na Home, em "/planning",
"/control" e "/lists" e conferir que os botões de ação ficam rosa em "Casal" e verdes em "Individual".

**Acceptance Scenarios**:

1. **Given** a aba "Casal" de qualquer página com abas, **When** a pessoa olha os botões de ação, **Then** eles têm a cor da marca.
2. **Given** a aba "Individual", **When** a pessoa olha os botões de ação e os ícones antes na cor da marca, **Then** eles têm a cor dela.
3. **Given** o formulário de metas na aba "Individual" de "/planning", **When** a pessoa olha o botão de adicionar, **Then** ele tem a cor dela, e não o azul do Momento Futuro; na aba "Casal", ele é rosa.
4. **Given** o fluxo de novo planejamento, **When** é o do casal, **Then** botões e indicador de etapas são rosa; **When** é o individual, **Then** usam a cor da pessoa.
5. **Given** que a pessoa troca a cor no perfil, **When** volta a uma tela individual, **Then** os elementos já estão na cor nova.
6. **Given** um gasto do casal listado no controle individual, **When** a pessoa olha o indicador "Gasto do casal", **Then** o coração continua rosa, porque representa o casal.
7. **Given** um botão de excluir ou um alerta numa tela individual, **When** a pessoa o vê, **Then** ele continua com a cor de alerta.

---

### User Story 3 - Cabeçalho com Planejamento, Controle e menu no celular (Priority: P2)

O cabeçalho passa a ter os links "Planejamento" ("/planning"), "Controle" ("/control") e "Listas"
("/lists"). No celular, os links, o idioma e o tema ficam dentro de um menu, e o cabeçalho mostra só
a logo, o botão do menu e o avatar.

**Why this priority**: dá acesso direto às páginas principais e libera espaço no celular.

**Independent Test**: numa tela larga, usar os três links; numa de 360 px, abrir o menu, navegar,
trocar idioma e tema.

**Acceptance Scenarios**:

1. **Given** uma tela larga, **When** a pessoa olha o cabeçalho, **Then** vê os três links, o tema, o idioma e o avatar, sem botão de menu.
2. **Given** "/control", **When** a pessoa olha o cabeçalho, **Then** "Controle" está marcado como atual; na Home, nenhum link está.
3. **Given** uma tela de celular, **When** a pessoa toca no botão do menu, **Then** abre um painel com os três links, o idioma e o tema.
4. **Given** o menu aberto, **When** a pessoa escolhe um link, **Then** a página abre e o menu se fecha.
5. **Given** uma pessoa com casal na aba "Individual" de "/planning", **When** clica em "Controle", em "Listas" ou na logo, **Then** a página abre na aba "Individual"; a partir da aba "Casal", abre em "Casal".
6. **Given** o menu aberto, **When** a pessoa toca fora, usa o botão de fechar ou a tecla Esc, **Then** ele se fecha e o foco volta ao botão do menu.

---

### User Story 4 - Cores de usuário: amarelo de verdade e rosa mais claro (Priority: P2)

No tema claro, o "Amarelo" deixa de parecer marrom. O "Rosa" de usuário fica mais claro e
deixa de ser igual ao rosa da marca.

**Why this priority**: a cor do usuário passa a ocupar muito mais espaço na interface (US2), e o
amarelo atual ficaria ruim nos botões.

**Independent Test**: escolher "Amarelo" e depois "Rosa" no perfil e conferir avatar, botões e
gráficos nos dois temas.

**Acceptance Scenarios**:

1. **Given** uma pessoa com a cor "Amarelo" no tema claro, **When** olha o avatar e os botões individuais, **Then** a cor é reconhecível como amarelo, e o texto dos botões é legível.
2. **Given** uma pessoa com a cor "Rosa", **When** alterna entre as abas "Casal" e "Individual" em qualquer tema, **Then** vê dois tons de rosa diferentes: o da marca no casal e um mais claro no individual.
3. **Given** uma pessoa que já usava "Rosa", **When** abre o app depois da mudança, **Then** continua com "Rosa", no tom novo, sem precisar escolher de novo.
4. **Given** o campo Cor do perfil, **When** a pessoa abre as opções, **Then** vê as mesmas 11 cores, com um único "Rosa".

---

### User Story 5 - Novas categorias (Priority: P3)

A pessoa pode classificar gastos, metas e itens das listas como "Pets", "Trabalho" ou "Compras".

**Why this priority**: pequena e independente, mas útil no dia a dia.

**Independent Test**: registrar um gasto em cada categoria nova e conferir nome, ícone e cor.

**Acceptance Scenarios**:

1. **Given** qualquer campo de categoria, **When** a pessoa abre as opções, **Then** "Pets", "Trabalho" e "Compras" estão entre elas, em ordem alfabética.
2. **Given** um gasto numa dessas categorias, **When** ele aparece numa listagem, **Then** mostra ícone e cor próprios, com o nome no tooltip.
3. **Given** o app em inglês, **When** a pessoa abre as opções, **Then** os nomes são "Pets", "Work" e "Shopping".

---

### User Story 6 - Atalhos da Home mais sutis (Priority: P3)

No fim da Home, "Acessar planejamento" e "Ver controle completo" viram links de texto pequenos, sem
contorno ou fundo, com uma seta antes e alinhados à esquerda.

**Why this priority**: refinamento visual; o acesso principal passa a ser o cabeçalho (US3).

**Independent Test**: abrir a Home em cada aba, conferir o visual dos links e o destino de cada um.

**Acceptance Scenarios**:

1. **Given** a Home, **When** a pessoa chega ao fim da página, **Then** vê os dois links em texto simples e pequeno, sem contorno nem fundo, com uma seta antes, alinhados à esquerda.
2. **Given** a aba "Casal" da Home, **When** a pessoa usa um dos links, **Then** a página abre na aba "Casal"; a partir da "Individual", abre na "Individual".

### Edge Cases

- Endereço sem aba ou com aba inválida: abre "Casal" para quem tem casal e "Individual" para quem não
  tem, como na Home. Vale para endereços digitados ou salvos; os links do cabeçalho indicam a aba (FR-028).
- Links, botões e redirecionamentos que hoje levam a "/planning" ou "/control" querendo a parte
  individual passam a indicar a aba "Individual"; sem isso, quem tem casal cairia na aba "Casal".
- Pessoa com a cor "Vermelho": os botões de ação ficam vermelhos; os de excluir continuam
  identificados pelo texto ou ícone e pelo estilo próprio.
- Pessoa com a cor "Rosa": os contextos se diferenciam pelo tom (FR-013) e, como para todos, pela aba ou
  pelo título (FR-014).
- Formulário com texto ainda não salvo ao trocar de aba: o texto é descartado, como já acontece nas
  Listas.
- Painéis abertos sobre a página (registrar gasto no celular, diálogos, menus) seguem a cor da aba de
  onde foram abertos.
- Girar o celular ou alargar a janela com o menu aberto não deixa o painel preso sobre o cabeçalho
  completo.

## Requirements *(mandatory)*

### Functional Requirements

**Abas em Planejamento e Controle**

- **FR-001**: "/planning" e "/control" MUST ter as abas "Casal" e "Individual", com o mesmo visual,
  ícones, uso por teclado e parâmetro de endereço ("view") da Home e de "/lists".
- **FR-002**: A aba "Casal" MUST mostrar o conteúdo que hoje está em "/planning/couple" e
  "/control/couple"; a "Individual", o que hoje está em "/planning" e "/control". Os dados, cálculos e
  regras desses conteúdos MUST NOT mudar.
- **FR-003**: As páginas "/planning/couple" e "/control/couple" MUST deixar de existir, sem
  redirecionamento; nenhum link do app MUST apontar para elas.
- **FR-004**: O título MUST ser "Planejamento do casal" ou "Planejamento individual" em "/planning" e
  "Controle do casal" ou "Controle individual" em "/control", conforme a aba, e MUST mudar junto com
  ela.
- **FR-005**: O "Voltar" dessas páginas MUST levar à Home na aba selecionada no momento do clique.
- **FR-006**: Sem aba válida no endereço, MUST valer a regra da Home (casal para quem tem casal).
  Recarregar a página MUST manter a aba escolhida, nas quatro páginas com abas.
- **FR-007**: Todo link interno para a parte individual ou do casal dessas páginas MUST abrir a aba
  correspondente.
- **FR-008**: Na aba "Casal", quem não tem casal MUST ver o convite para formar casal; quem tem casal
  sem planejamento confirmado no mês MUST ver o convite para planejar o mês, com o botão "Planejar"
  que leva ao fluxo de novo planejamento do casal. Em nenhum dos casos a
  pessoa é levada a outra página ao abrir a aba, e as abas MUST continuar disponíveis. Isto substitui
  os redirecionamentos atuais de "/planning/couple" e "/control/couple".

**Cor do contexto**

- **FR-009**: Cada tela logada MUST ter um contexto: **casal** (cor da marca) ou **individual** (cor
  do usuário logado). São do casal: a aba "Casal" da Home, de "/planning", "/control" e "/lists", o
  fluxo de novo planejamento do casal e as configurações do casal. São individuais: as abas
  "Individual", o fluxo de novo planejamento individual e a seção Perfil das configurações.
- **FR-010**: Os botões de ação principais e os demais elementos que hoje usam a cor da marca (ícones
  em destaque, indicador de etapas, realces de seleção e de foco) MUST usar a cor do contexto,
  inclusive em painéis e diálogos abertos a partir da tela.
- **FR-011**: Os botões de adicionar e salvar dos formulários de "/planning", "/control", "/lists" e
  dos fluxos de novo planejamento MUST usar a cor do contexto, e não a cor do item adicionado
  (Receita, Momento Presente ou Momento Futuro).
- **FR-012**: MUST NOT mudar com o contexto: a logo, as cores de Receita, Momento Presente e Momento
  Futuro fora dos botões de ação (abas de parte, totais, barras, controles deslizantes), as cores de
  alerta e exclusão, as cores de categoria e de pessoa e o coração de "Gasto do casal". Telas sem
  login e a de convite MUST continuar na cor da marca.
- **FR-013**: A cor "Rosa" de usuário MUST ser visivelmente diferente da cor da marca nos dois temas,
  para que o contexto individual de quem a usa não se confunda com o do casal (ver FR-017).
- **FR-014**: O contexto MUST ser reconhecível também sem a cor, pela aba selecionada ou pelo título.
- **FR-015**: Com qualquer das 11 cores, nos dois temas, o texto e os ícones dos botões MUST ter
  contraste de no mínimo 4,5:1 com o fundo do botão, inclusive ao passar o mouse.

**Cores de usuário**

- **FR-016**: No tema claro, a cor "Amarelo" MUST ser `#EAB308`. No tema escuro, MUST continuar como
  está.
- **FR-017**: No tema claro, a cor "Rosa" de usuário MUST ser `#F472B6`. No tema escuro, em que esse é
  o tom da própria marca, MUST ser `#FBCFE8`. A cor da marca MUST
  NOT mudar, e MUST NOT ser criada uma opção "Rosa claro" separada.
- **FR-018**: As cores já escolhidas pelos usuários MUST ser mantidas; quem usa "Amarelo" ou "Rosa" só
  passa a ver o tom novo.
- **FR-027**: Cores de usuário MUST NOT ter contorno, nem no amarelo e no rosa do tema claro, mesmo
  ficando abaixo de 3:1 com o fundo (revisto após o teste no navegador).

**Home**

- **FR-019**: "Acessar planejamento" e "Ver controle completo" MUST ser links de texto simples e
  pequeno, sem contorno nem fundo, com uma seta antes, alinhados à esquerda
  do conteúdo, com área de toque de no mínimo 44 × 44 px, foco visível
  e destaque discreto ao passar o mouse. Cada um MUST abrir a página na aba atual da Home.

**Cabeçalho**

- **FR-020**: O cabeçalho MUST ter, nesta ordem, os links "Planejamento" ("/planning"), "Controle"
  ("/control") e "Listas" ("/lists"). A logo MUST continuar levando à Home.
- **FR-028**: Os links do cabeçalho (inclusive dentro do menu do celular) e a logo MUST abrir a página
  de destino na aba selecionada no momento do clique. Nas páginas sem abas, MUST valer o contexto da
  página (FR-009): casal abre "Casal" e individual abre "Individual".
- **FR-021**: O link da página atual MUST ser destacado como hoje. Os fluxos de novo planejamento MUST
  marcar "Planejamento"; a Home e as Configurações MUST NOT marcar nenhum.
- **FR-022**: Em telas de celular, os três links, o idioma e o tema MUST ficar só dentro de um menu
  aberto por um botão do cabeçalho; a logo e o avatar MUST continuar visíveis fora dele. Em telas
  largas, tudo MUST ficar visível, sem botão de menu.
- **FR-023**: O menu MUST fechar ao escolher um link, tocar fora, usar o botão de fechar ou a tecla
  Esc; MUST prender o foco enquanto aberto e devolvê-lo ao botão ao fechar; e o botão MUST ter nome
  acessível.

**Categorias**

- **FR-024**: MUST existir as categorias "Pets", "Trabalho" e "Compras", disponíveis em todos os campos
  de categoria, cada uma com ícone e cor próprios e nome em português e inglês. Registros existentes
  MUST NOT ser reclassificados.

**Gerais**

- **FR-025**: Todos os textos novos ou alterados MUST existir em português e inglês.
- **FR-026**: Todas as telas alteradas MUST funcionar nos temas claro e escuro e a partir de 360 px sem
  rolagem horizontal, com alvos de toque de no mínimo 44 × 44 px.

### Key Entities

- **Contexto da tela**: casal ou individual; define a cor dos elementos de ação. Não é gravado: vem da
  aba ou da página.
- **Cor do usuário**: escolha do perfil, entre 11 opções; passa a colorir também as telas
  individuais da própria pessoa.
- **Categoria**: lista global usada por gastos, metas e itens das listas; ganha três entradas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A pessoa alterna entre casal e individual em "/planning" e "/control" com 1 clique, sem
  passar pela Home.
- **SC-002**: De qualquer página logada, chega-se a Planejamento, Controle ou Listas com 1 clique em
  telas largas e no máximo 2 toques no celular.
- **SC-003**: Em 100% das telas listadas no FR-009, os botões de ação principais têm a cor do contexto;
  nenhum botão de adicionar usa a cor de Receita, Momento Presente ou Momento Futuro.
- **SC-004**: Em 100% dos casos, "Voltar" abre a Home na aba que estava selecionada.
- **SC-005**: Nenhum link ou redirecionamento do app leva a "/planning/couple" ou "/control/couple".
- **SC-006**: As 11 cores de usuário, nos dois temas, têm texto de botão com contraste de no mínimo 4,5:1
  e cor ou contorno com no mínimo 3:1 com o fundo.
- **SC-007**: Em nenhum dos dois temas a cor de uma das 11 opções de usuário é igual à cor da marca.
- **SC-008**: A 360 px, o cabeçalho ocupa uma única linha e nenhuma tela alterada tem rolagem
  horizontal.

## Assumptions

- "Mudanças análogas" em "/control" significa: abas, fim do endereço antigo, título, botões
  na cor da aba e "Voltar" conforme a aba.
- "/lists" mantém o título "Listas" e continua sem "Voltar"; ali só muda a cor dos botões.
- O avatar fica fora do menu do celular, porque o pedido cita só links, idioma e tema.
- "Celular" é a mesma largura em que o cabeçalho hoje passa os links para a segunda linha.
- As configurações não foram citadas no pedido; seguem a mesma lógica (Perfil individual, Casal na
  marca) para não haver exceção.
- A cor do contexto individual é sempre a de quem está logado, nunca a do parceiro.
- Ícones e cores das três categorias ficam para o plano, no padrão das demais.
- **Constituição**: o Princípio VI exige o nome da pessoa junto de todo elemento na cor dela. Esta
  feature depende de uma emenda que permita a cor do usuário como cor de ação nas telas individuais
  dele. A emenda deve ser feita no plano.
- Depende das specs 013 (cores de usuário), 015 e 016 (páginas do casal), 017 ("Voltar"), 022 (tema e
  cabeçalho) e 023 (listas), já implementadas. Substitui o destino do link "Planejamento" e a segunda
  linha de links no celular, definidos na 021.
