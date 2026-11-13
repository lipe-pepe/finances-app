# Feature Specification: Idiomas e moeda do usuário

**Feature Branch**: `008-i18n-currency`

**Created**: 2026-11-13

**Status**: Draft

**Input**: User description: "Internacionalização: No header, agora teremos um seletor de idiomas
com duas opções: português BR e inglês US. A feature deve ser desenvolvida usando o
Internationalization do Next.js. Requisitos: todo texto no app precisa ser internacionalizado e
exibido de acordo com o idioma selecionado; ao clicar num idioma no seletor, a página deve
atualizar todos os textos; o título do app (Finanças Pessoais) é o único texto hardcoded, sem
tradução, e deve mudar para 'finances', tudo minúsculo; o ícone rosa ao lado esquerdo do título
deve mudar para o ícone de Wallet, ainda rosa; no Perfil, uma das configurações do usuário será a
moeda, editável, com as opções reais brasileiros, dólares americanos, dólares canadenses e libras
europeias, padrão reais brasileiros; o texto da moeda aparece nas telas conforme a moeda do perfil;
idioma e moeda são independentes (inglês com reais é válido); ao mudar a moeda nenhum dado é
convertido e um aviso pede confirmação, mantendo a moeda anterior se o usuário cancelar. Outros
ajustes: todo componente clicável (botões, avatar) deve ter cursor pointer. Fora de escopo: outros
idiomas."

## Clarifications

### Session 2026-11-13

- Q: "Libras europeias" refere-se à Libra esterlina (GBP) ou ao Euro (EUR)? → A: Ambas; as opções
  de moeda passam a ser cinco: BRL, USD, CAD, GBP e EUR.
- Q: O endereço de cada página deve conter o idioma ou o idioma fica só como preferência do
  navegador? → A: O idioma fica no endereço para os dois idiomas (ex.: `/pt-BR/planning` e
  `/en-US/planning`); endereços sem idioma redirecionam para o idioma lembrado ou detectado.
- Q: Os separadores de milhar e decimal dos valores seguem o idioma ou o país da moeda? → A: Seguem
  o idioma; a moeda define apenas o símbolo (ex.: inglês + real → "R$1,500.00"; português +
  dólar americano → "US$ 1.500,00").
- Q: O idioma escolhido fica lembrado só no navegador ou é salvo na conta do usuário? → A: Só no
  navegador; cada dispositivo/navegador guarda a própria escolha e o perfil não armazena idioma.
- Q: Quando aparece o aviso de que os valores não serão convertidos? → A: O seletor de moeda fica
  sempre editável, fora do formulário de nome e sobrenome; o aviso aparece assim que o usuário
  escolhe outra moeda; confirmar salva automaticamente, cancelar volta o seletor para a moeda
  anterior.

**Depends on**: `specs/005-user-profile` (cabeçalho com avatar, página e edição do perfil) e
`specs/004-visual-redesign` (tokens de tema, cor rosa da marca, responsividade).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Trocar o idioma da plataforma (Priority: P1)

Em qualquer página logada, o usuário encontra no cabeçalho um seletor de idioma com duas opções:
Português (Brasil) e English (US). Ao escolher uma delas, todos os textos da página que ele está
vendo passam a ser exibidos no idioma escolhido, sem que ele perca o lugar onde estava. A escolha
vale para as próximas páginas e visitas.

**Why this priority**: é o núcleo da feature; sem o seletor e as traduções, nada mais da
internacionalização tem efeito para o usuário.

**Independent Test**: entrar na plataforma, trocar o idioma para inglês no Planejamento, conferir
que todos os textos visíveis (navegação, títulos, botões, rótulos, mensagens, avisos) estão em
inglês, navegar para Controle e Perfil e conferir o mesmo; voltar para português e conferir o
inverso.

**Acceptance Scenarios**:

1. **Given** um usuário logado em qualquer página, **When** a página é exibida, **Then** o
   cabeçalho mostra um seletor de idioma indicando o idioma atual, com as opções "Português
   (Brasil)" e "English (US)", cada uma identificada pelo próprio nome no seu idioma.
2. **Given** a página em português, **When** o usuário escolhe "English (US)", **Then** todos os
   textos da página passam a aparecer em inglês, ele continua na mesma página (mesma aba e mesma
   parte selecionada, quando houver) e nenhum dado digitado em um formulário já salvo é perdido.
3. **Given** o idioma inglês escolhido, **When** o usuário navega para outra página ou volta à
   plataforma em outra visita no mesmo navegador, **Then** os textos continuam em inglês.
4. **Given** qualquer idioma, **When** o cabeçalho é exibido, **Then** o título da plataforma
   aparece como "finances" (tudo minúsculo), idêntico nos dois idiomas.
5. **Given** o idioma inglês, **When** o sistema mostra mensagens geradas por ele (erros de
   validação, confirmações de salvamento, avisos de limite excedido, estados vazios), **Then**
   essas mensagens também aparecem em inglês.
6. **Given** o idioma inglês, **When** datas, meses e números (porcentagens, quantidades) são
   exibidos, **Then** seguem as convenções de formatação do inglês americano.
7. **Given** um usuário que navega só pelo teclado, **When** ele foca o seletor de idioma, **Then**
   consegue abrir, percorrer e escolher uma opção pelo teclado, e o seletor é anunciado por
   tecnologias assistivas com um nome que indica sua função.

---

### User Story 2 - Escolher a moeda no perfil (Priority: P1)

Na página de perfil, o usuário vê a moeda configurada para a sua conta (por padrão, Real
brasileiro) num seletor sempre editável, separado do formulário de edição de nome e sobrenome —
não é preciso entrar em "Editar perfil" para trocá-la. Ao escolher outra moeda no seletor, aparece
na hora um aviso explicando que os valores já registrados não serão convertidos — os números
continuam os mesmos, apenas passam a ser exibidos na nova moeda — e pedindo confirmação. Se ele
confirmar, a nova moeda é salva automaticamente, sem botão "Salvar"; se cancelar, o seletor volta
para a moeda anterior e nada é salvo.

**Why this priority**: a moeda é a outra metade do pedido e afeta todas as telas com valores; o
aviso de não conversão protege o usuário de um mal-entendido sobre seus dados financeiros.

**Independent Test**: abrir o perfil de uma conta sem moeda escolhida e conferir "Real
brasileiro"; escolher dólar americano no seletor, cancelar o aviso e conferir que o seletor voltou
a "Real brasileiro" e nada mudou; repetir confirmando e conferir que a nova moeda fica salva
(inclusive ao recarregar a página) e que os valores registrados mantêm os mesmos números.

**Acceptance Scenarios**:

1. **Given** um usuário que nunca escolheu moeda (inclusive contas já existentes antes desta
   feature), **When** ele abre o perfil, **Then** o seletor de moeda mostra Real brasileiro.
2. **Given** o perfil em modo de leitura (sem entrar em "Editar perfil"), **When** o usuário abre o
   seletor de moeda, **Then** vê as cinco opções — Real brasileiro, Dólar americano, Dólar
   canadense, Libra esterlina e Euro — com o nome no idioma atual e o símbolo de cada moeda.
3. **Given** o seletor de moeda, **When** o usuário escolhe uma moeda diferente da atual, **Then**
   aparece imediatamente um aviso informando que os valores já registrados não serão convertidos e
   perguntando se ele quer confirmar a troca, com as opções de confirmar e de cancelar.
4. **Given** o aviso aberto, **When** o usuário confirma, **Then** a nova moeda é salva
   automaticamente (sem outro botão de salvar), o seletor mostra a nova moeda e uma mensagem
   confirma o salvamento.
5. **Given** o aviso aberto, **When** o usuário cancela (pelo botão, pela tecla Esc ou tocando
   fora do aviso), **Then** o seletor volta para a moeda anterior e nada é salvo.
6. **Given** o seletor de moeda, **When** o usuário escolhe a mesma moeda que já está configurada,
   **Then** nenhum aviso aparece e nada é salvo.
7. **Given** o perfil em modo de edição de nome e sobrenome, **When** o usuário salva ou cancela
   essa edição, **Then** a moeda não é afetada; a moeda não faz parte desse formulário.
8. **Given** uma troca de moeda confirmada, **When** o usuário consulta qualquer valor registrado
   antes da troca, **Then** o número é exatamente o mesmo de antes (ex.: 1.500,00 continua
   1.500,00), apenas acompanhado do símbolo da nova moeda.

---

### User Story 3 - Ver valores na moeda configurada (Priority: P2)

Em todas as telas que mostram dinheiro — Planejamento, Controle, resumos, gráficos, avisos e
campos de valor dos formulários — os valores aparecem com o símbolo da moeda configurada no
perfil, independentemente do idioma escolhido.

**Why this priority**: é a consequência visível da escolha de moeda; depende da história 2 para
haver uma moeda diferente da padrão.

**Independent Test**: com a moeda Dólar americano e o idioma português, percorrer Planejamento e
Controle e conferir que todo valor usa o símbolo do dólar; trocar o idioma para inglês com a
moeda Real brasileiro e conferir que os valores usam o símbolo do real com o texto em inglês.

**Acceptance Scenarios**:

1. **Given** a moeda Real brasileiro e o idioma inglês, **When** qualquer tela com valores é
   exibida, **Then** os textos estão em inglês e os valores aparecem em reais.
2. **Given** a moeda Dólar americano e o idioma português, **When** qualquer tela com valores é
   exibida, **Then** os textos estão em português e os valores aparecem em dólares americanos.
3. **Given** qualquer moeda, **When** um formulário com campo de valor é exibido, **Then** o rótulo
   ou a indicação do campo mostra o símbolo da moeda configurada (ex.: "Valor (US$)").
4. **Given** qualquer moeda, **When** uma mensagem de validação cita um valor (ex.: valor máximo
   permitido), **Then** o valor da mensagem usa a moeda configurada e o idioma atual.
5. **Given** dólar americano e dólar canadense, **When** valores são exibidos, **Then** as duas
   moedas são distinguíveis entre si (ex.: "US$" e "CA$"), sem depender só do símbolo "$".

---

### User Story 4 - Nova identidade do título e cursor nos itens clicáveis (Priority: P3)

O título da plataforma passa a ser "finances", em minúsculas, acompanhado de um ícone de carteira
(wallet) na cor rosa da marca, em todos os lugares onde o título aparece. Além disso, todo
elemento clicável da interface mostra o cursor de mão (pointer) ao passar o mouse.

**Why this priority**: são ajustes visuais de baixo risco que não bloqueiam as outras histórias.

**Independent Test**: conferir o título e o ícone no cabeçalho e na tela de login; passar o mouse
sobre botões, avatar, abas, itens de menu, seletor de idioma, opções de moeda e links e conferir o
cursor de mão em todos.

**Acceptance Scenarios**:

1. **Given** qualquer página onde o título da plataforma aparece (cabeçalho logado e tela de
   login), **When** ela é exibida, **Then** o título é "finances", em minúsculas, ao lado de um
   ícone de carteira na cor rosa da marca.
2. **Given** o título da aba do navegador, **When** qualquer página é aberta, **Then** o nome da
   plataforma exibido é "finances".
3. **Given** um dispositivo com mouse, **When** o usuário passa o ponteiro sobre qualquer elemento
   clicável habilitado (botões, avatar, itens de menu, abas, seletor de idioma, opções de moeda,
   links, controles de slider), **Then** o cursor muda para a mão (pointer).
4. **Given** um elemento clicável desabilitado, **When** o usuário passa o ponteiro sobre ele,
   **Then** o cursor não sugere que ele pode ser clicado.

---

### Edge Cases

- **Primeiro acesso sem idioma escolhido**: o idioma inicial segue a preferência de idioma do
  navegador quando ela for português ou inglês; em qualquer outro caso, Português (Brasil).
- **Endereço antigo sem idioma**: links e favoritos salvos antes desta feature continuam abrindo a
  página correspondente, no idioma escolhido ou detectado.
- **Endereço com idioma não suportado** (ex.: `/fr-FR/planning`): o usuário é levado à mesma página
  no idioma lembrado ou detectado, sem tela de erro.
- **Tela de login**: não tem cabeçalho nem seletor; é exibida no último idioma escolhido naquele
  navegador ou, sem escolha, no idioma detectado. Depois do login, o usuário continua no mesmo
  idioma.
- **Sair da conta**: o idioma escolhido continua valendo na tela de login seguinte, no mesmo
  navegador.
- **Troca de idioma com formulário aberto e não salvo**: os rótulos e mensagens mudam de idioma; se
  a troca exigir recarregar a página, o comportamento é o mesmo de sair da página com dados não
  salvos (sem perda silenciosa de dados já salvos).
- **Falha ao salvar a moeda** (ex.: sem conexão): o usuário vê uma mensagem de erro no idioma atual,
  o seletor volta para a moeda anterior e ela continua valendo em todas as telas.
- **Troca de moeda durante a edição de nome e sobrenome**: o seletor de moeda continua funcionando
  de forma independente; confirmar a troca salva só a moeda e não salva nem descarta as alterações
  em andamento no formulário de nome e sobrenome.
- **Moeda inválida enviada contornando a tela**: o servidor rejeita qualquer moeda fora das cinco
  opções e mantém a moeda atual.
- **Valores muito grandes**: o limite máximo de valor continua o mesmo número em qualquer moeda e
  o valor cabe nas telas a partir de 360 px de largura com qualquer símbolo de moeda.
- **Textos mais longos em um idioma**: rótulos, botões e abas não quebram o layout nem causam
  rolagem horizontal em nenhum dos dois idiomas, a partir de 360 px.
- **Dados digitados pelo usuário** (nomes de gastos, categorias e metas criadas por ele, nome e
  sobrenome): não são traduzidos; aparecem exatamente como foram registrados.

## Requirements *(mandatory)*

### Functional Requirements

**Idioma**

- **FR-001**: O sistema MUST oferecer dois idiomas: Português (Brasil) e Inglês (Estados Unidos).
  Nenhum outro idioma faz parte desta feature.
- **FR-002**: O cabeçalho de todas as páginas logadas MUST exibir um seletor de idioma que indica o
  idioma atual e permite escolher entre os dois idiomas, cada um rotulado no próprio idioma.
- **FR-003**: Ao escolher um idioma, o sistema MUST exibir todos os textos da página atual no
  idioma escolhido, mantendo o usuário na mesma página e no mesmo contexto (aba, parte ou seção
  selecionada).
- **FR-004**: Todo texto exibido pelo sistema MUST estar disponível nos dois idiomas, incluindo:
  navegação, títulos, rótulos, botões, textos de ajuda, placeholders, estados vazios, mensagens de
  validação, mensagens de sucesso e erro, avisos e diálogos de confirmação, textos de gráficos,
  nomes de meses, nomes das partes do planejamento e das categorias fornecidas pelo sistema,
  textos acessíveis (rótulos e descrições lidas por leitores de tela) e o título da aba do
  navegador.
- **FR-005**: O único texto sem tradução MUST ser o nome da plataforma, "finances", exibido sempre
  em minúsculas e idêntico nos dois idiomas.
- **FR-006**: Dados digitados pelo usuário (nomes de itens, categorias e metas criadas por ele,
  nome e sobrenome) MUST NOT ser traduzidos.
- **FR-007**: O idioma escolhido MUST ser lembrado no mesmo navegador entre páginas, visitas e
  sessões (inclusive depois de sair e entrar de novo). O idioma MUST NOT ser salvo na conta do
  usuário: outro navegador ou dispositivo começa no idioma detectado (FR-008).
- **FR-008**: Sem idioma escolhido, o sistema MUST usar a preferência de idioma do navegador quando
  ela corresponder a um dos dois idiomas, e Português (Brasil) nos demais casos.
- **FR-009**: O endereço de toda página MUST começar pelo idioma em que ela é exibida, nos dois
  idiomas (ex.: `/pt-BR/planning` e `/en-US/planning`), de modo que compartilhar ou recarregar o
  endereço mostre a página no mesmo idioma. Endereços sem idioma (incluindo os anteriores a esta
  feature, como `/planning`) MUST redirecionar para a página equivalente no idioma lembrado
  (FR-007) ou detectado (FR-008). Trocar o idioma no seletor leva ao mesmo endereço com o outro
  idioma.
- **FR-010**: Datas, nomes de meses e números não monetários (porcentagens, quantidades) MUST
  seguir as convenções de formatação do idioma atual.
- **FR-011**: A tela de login MUST ser exibida no idioma escolhido ou detectado (FR-007/FR-008).
- **FR-012**: O idioma da página MUST ser informado a tecnologias assistivas e ao navegador, para
  pronúncia correta por leitores de tela.

**Moeda**

- **FR-013**: O perfil do usuário MUST ter a configuração de moeda, com cinco opções: Real
  brasileiro (BRL), Dólar americano (USD), Dólar canadense (CAD), Libra esterlina (GBP) e Euro
  (EUR).
- **FR-014**: A moeda padrão MUST ser Real brasileiro, inclusive para todas as contas existentes
  antes desta feature.
- **FR-015**: A página de perfil MUST exibir a moeda atual num seletor sempre editável, separado
  do formulário de edição de nome e sobrenome: ele MUST estar disponível sem entrar em "Editar
  perfil", e salvar ou cancelar esse formulário MUST NOT afetar a moeda.
- **FR-016**: Assim que o usuário escolher no seletor uma moeda diferente da atual, o sistema MUST
  exibir, antes de aplicar a troca, um aviso informando que os valores já registrados não serão
  convertidos e perguntando se o usuário confirma a troca. Escolher a moeda já configurada MUST
  NOT exibir aviso nem salvar nada.
- **FR-017**: Se o usuário confirmar o aviso, o sistema MUST salvar a nova moeda automaticamente,
  sem exigir outra ação de salvar, e confirmar o salvamento com uma mensagem; se cancelar, o
  seletor MUST voltar para a moeda anterior e nada MUST ser salvo. Se o salvamento falhar, o
  seletor MUST voltar para a moeda anterior e uma mensagem de erro MUST ser exibida.
- **FR-018**: A troca de moeda MUST NOT alterar nenhum valor registrado (receitas, gastos
  planejados, gastos realizados, metas, limites); apenas a moeda de exibição muda.
- **FR-019**: Todo valor monetário exibido no sistema — telas, resumos, gráficos, avisos, rótulos
  de campos de valor e mensagens de validação — MUST usar a moeda configurada no perfil.
- **FR-020**: A moeda e o idioma MUST ser independentes: qualquer combinação dos dois idiomas com as
  cinco moedas MUST ser válida (ex.: textos em inglês com valores em reais).
- **FR-021**: Os valores monetários MUST usar os separadores de milhar e decimal e a posição do
  símbolo do idioma atual, independentemente da moeda, e exibir o símbolo da moeda configurada de
  forma que Dólar americano e Dólar canadense sejam distinguíveis entre si. Exemplos para 1500:
  inglês + BRL → "R$1,500.00"; inglês + EUR → "€1,500.00"; português + USD → "US$ 1.500,00";
  português + GBP → "£ 1.500,00".
- **FR-022**: O servidor MUST rejeitar qualquer moeda fora das opções permitidas, mantendo a moeda
  atual.

**Identidade visual e interação**

- **FR-023**: Em todos os lugares onde o nome da plataforma aparece (cabeçalho logado, tela de
  login e título da aba do navegador), ele MUST ser "finances", em minúsculas.
- **FR-024**: O ícone ao lado do nome da plataforma MUST ser um ícone de carteira (wallet), mantido
  na cor rosa da marca.
- **FR-025**: Todo elemento clicável e habilitado da interface (botões, avatar, itens de menu, abas,
  links, seletor de idioma, opções de moeda, controles de slider e afins) MUST exibir o cursor de
  mão (pointer) ao passar o mouse; elementos desabilitados MUST NOT exibi-lo.
- **FR-026**: O seletor de idioma, a escolha de moeda e o aviso de troca de moeda MUST seguir o
  visual da plataforma, funcionar nos temas claro e escuro, ser operáveis por teclado e funcionar
  a partir de 360 px de largura.

### Key Entities

- **Idioma (locale)**: o idioma em que a interface é exibida. Valores: Português (Brasil) e Inglês
  (Estados Unidos). É uma preferência do navegador, não da conta; também define as convenções de
  formatação de datas e números.
- **Moeda (currency)**: a moeda em que os valores do usuário são exibidos. Pertence ao perfil do
  usuário (uma por conta), com cinco valores possíveis (BRL, USD, CAD, GBP, EUR) e padrão Real brasileiro. Não altera os
  valores registrados.
- **Perfil do usuário**: já existente (feature 005); passa a incluir a moeda, além de nome,
  sobrenome e foto.
- **Catálogo de textos**: o conjunto de todos os textos da interface, com uma versão para cada
  idioma.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Com o idioma inglês selecionado, 100% dos textos exibidos pelo sistema nas páginas de
  login, Planejamento, Controle e Perfil (incluindo mensagens, avisos e diálogos) estão em inglês,
  exceto o nome "finances" e os dados digitados pelo usuário.
- **SC-002**: Com o idioma português selecionado, nenhuma tela exibe texto do sistema em inglês
  (exceto "finances").
- **SC-003**: Depois de escolher um idioma no seletor, o usuário vê a página atual traduzida em até
  1 segundo, na mesma página e contexto em que estava.
- **SC-004**: Um usuário consegue trocar o idioma em no máximo 2 interações (abrir o seletor e
  escolher) a partir de qualquer página logada.
- **SC-005**: Depois de uma troca de moeda confirmada, 100% dos valores monetários de todas as
  telas usam a nova moeda e 100% dos valores registrados mantêm exatamente os mesmos números.
- **SC-006**: Em 100% das tentativas de troca de moeda, o aviso de não conversão aparece antes de a
  troca ser aplicada, e cancelar mantém a moeda anterior.
- **SC-007**: As 10 combinações de idioma e moeda exibem todas as telas corretamente, sem quebra de
  layout nem rolagem horizontal a partir de 360 px de largura, nos temas claro e escuro.
- **SC-008**: 100% dos elementos clicáveis e habilitados exibem o cursor de mão ao passar o mouse.

## Assumptions

- **Restrição técnica pedida pelo usuário**: a internacionalização será feita com o recurso de
  internacionalização nativo do framework da aplicação (Next.js), conforme o guia da versão
  instalada. Os detalhes de como isso é feito ficam para o plano.
- O seletor de idioma fica apenas no cabeçalho das páginas logadas, como pedido; a tela de login
  não tem seletor e usa o idioma lembrado ou detectado.
- O endereço de cada página passa a começar pelo idioma (`/pt-BR/...` ou `/en-US/...`), como é o
  padrão do recurso de internacionalização do framework (ver Clarifications).
- A formatação de números monetários segue o idioma (separadores) e a moeda (símbolo), conforme
  FR-021 e Clarifications.
- O limite máximo de valor aceito continua o mesmo número (999.999.999,99) em qualquer moeda.
- O seletor de moeda fica na página de perfil, fora do formulário de edição de nome e sobrenome
  da feature 005, e salva sozinho após a confirmação (ver Clarifications).
- Contas existentes recebem a moeda Real brasileiro sem ação do usuário.
- Textos de documentação interna (specs, comentários de código) não fazem parte da tradução.
- A regra de cursor de mão vale para dispositivos com mouse; em telas de toque não há cursor.
- Fora de escopo: outros idiomas além dos dois, conversão de valores entre moedas, cotações,
  moedas diferentes por item ou por mês, e tradução de dados digitados pelo usuário.
