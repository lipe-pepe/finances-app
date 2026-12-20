# Feature Specification: Emails de fechamento do mês e logo oficial

**Feature Branch**: `026-closing-emails`

**Created**: 2026-12-19

**Status**: Draft

**Input**: User description: "Emails. Design: board EmailLastDay, EmailFirstDay. EMAILS 1. Último dia do mês: 'Último dia de <mês>! Hora de fechar o mês'. Lembra de registrar todos os ganhos. Botão 'Registrar ganhos'. 2. Primeiro dia do mês: '<mês anterior> fechou! Seu Fechamento está pronto'. Prévia do resultado ('Você economizou R$ X' ou 'R$ X além do planejado'). Botão 'Ver fechamento'. Os dois levam a logo, rodapé com descadastro e usam o tema claro. LOGO Usar a logo oficial (public/logoBright.png no tema claro, public/logoDark.png no escuro) onde houver logo, inclusive nos emails."

Referências: board "Finanças Pessoais — Redesign", Rodada 9, telas EmailLastDay e EmailFirstDay;
briefing em `docs/design/fechamento-briefing.md` (seções "Emails" e "Logo"). O Fechamento em si foi
entregue pela spec 025 (month-closing), que deixou estes emails e a logo fora do escopo.

## Clarifications

### Session 2026-12-19

- Q: No email do dia 1, quem tem casal deve ver a prévia individual e a do casal, ou só uma delas? → A: Só a do casal quando o casal teve planejamento confirmado no mês anterior; senão, a individual (FR-002, FR-006).
- Q: O email do último dia deve ir para todo mundo cadastrado, ou só para quem confirmou o planejamento daquele mês? → A: Só para quem tem planejamento confirmado no mês, individual ou do casal; o email passa a se chamar "Último dia do mês" (FR-008).
- Q: Em que idioma os emails devem sair, já que o app tem português e inglês mas não guarda o idioma de cada pessoa? → A: No último idioma que a pessoa usou no app, guardado a cada visita; sem esse dado, português do Brasil (FR-013, FR-025).
- Q: Para quem tem casal, o botão "Registrar ganhos" do email "Último dia do mês" deve abrir os ganhos do casal ou os individuais? → A: Os do casal quando o casal tem planejamento confirmado no mês; senão, os individuais (FR-010).
- Q: O descadastro deve desligar os dois emails de uma vez, ou a pessoa pode escolher cada um separadamente? → A: Uma opção só, "Receber emails de fechamento do mês"; o link do rodapé desliga os dois (FR-018, FR-020).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Email do primeiro dia: o Fechamento está pronto (Priority: P1)

No dia 1 de cada mês, a pessoa recebe um email com o assunto e o título "<mês anterior> fechou! Seu
Fechamento está pronto". O email traz uma prévia do resultado do mês que acabou: "Você economizou
R$ X" quando gastou menos que o planejado, ou "R$ X além do planejado" quando gastou mais. O botão
"Ver fechamento" abre o Fechamento daquele mês no app.

**Why this priority**: é o email que fecha o ciclo do Fechamento (spec 025): leva a pessoa de volta
ao app no momento em que o resumo do mês ficou pronto, com o principal número já à vista.

**Independent Test**: com um usuário que tinha planejamento confirmado em novembro e gastou menos que
o planejado, disparar o envio do dia 1º de dezembro e conferir o assunto "Novembro fechou! Seu
Fechamento está pronto", a frase "Você economizou R$ X" com o valor certo e o botão que abre o
Fechamento de novembro.

**Acceptance Scenarios**:

1. **Given** uma pessoa que, no mês anterior, tinha planejamento individual confirmado e gastou menos que o planejado, **When** chega o dia 1, **Then** ela recebe o email "<mês anterior> fechou! Seu Fechamento está pronto" com "Você economizou R$ X", em que X = planejado − gasto, igual ao que o Fechamento mostra.
2. **Given** uma pessoa que gastou mais que o planejado no mês anterior, **When** chega o dia 1, **Then** a prévia diz "R$ X além do planejado", em que X = gasto − planejado, com estilo de alerta (cor e texto, não só cor).
3. **Given** uma pessoa que gastou exatamente o planejado, **When** chega o dia 1, **Then** a prévia diz "Você gastou exatamente o planejado", e não "economizou R$ 0,00".
4. **Given** uma pessoa que faz parte de um casal com planejamento do casal confirmado no mês anterior, **When** chega o dia 1, **Then** o email traz só a prévia do casal ("Vocês economizaram R$ X" ou "R$ X além do planejado"), mesmo que ela também tenha planejamento individual confirmado, e "Ver fechamento" abre a aba Casal.
5. **Given** o email recebido, **When** a pessoa toca em "Ver fechamento", **Then** o app abre (depois do login, se necessário) no Fechamento do mês anterior, na aba da prévia mostrada.
6. **Given** uma pessoa sem planejamento confirmado no mês anterior em nenhuma aba (nem individual, nem do casal), **When** chega o dia 1, **Then** ela não recebe este email.
7. **Given** um casal sem planejamento do casal confirmado no mês anterior, **When** chega o dia 1, **Then** cada pessoa com planejamento individual confirmado recebe o email com a prévia individual, e "Ver fechamento" abre a aba Individual.

---

### User Story 2 - Email "Último dia do mês": hora de fechar o mês (Priority: P1)

No último dia de cada mês, quem tem planejamento confirmado naquele mês recebe o email "Último dia do
mês", com o assunto e o título "Último dia de <mês>!
Hora de fechar o mês". O texto lembra de registrar todos os ganhos do mês antes que ele feche, para
que o Fechamento saia certo. O botão "Registrar ganhos" leva à tela do app onde se registram os ganhos
do mês corrente.

**Why this priority**: sem os ganhos registrados, o planejamento e o Fechamento ficam incompletos; o
lembrete no último dia é a última chance de corrigir isso antes de o mês virar.

**Independent Test**: disparar o envio do email "Último dia do mês" de dezembro para um usuário com planejamento confirmado em dezembro e conferir
o assunto "Último dia de dezembro! Hora de fechar o mês", o lembrete dos ganhos e o botão que abre a
tela de ganhos de dezembro.

**Acceptance Scenarios**:

1. **Given** uma pessoa com planejamento confirmado no mês (individual ou do casal) que não se descadastrou, **When** chega o último dia do mês, **Then** ela recebe o email "Último dia do mês": "Último dia de <mês>! Hora de fechar o mês" com o lembrete de registrar todos os ganhos e o botão "Registrar ganhos".
2. **Given** o email recebido por quem só tem planejamento individual confirmado, **When** a pessoa toca em "Registrar ganhos", **Then** o app abre (depois do login, se necessário) na tela de ganhos individuais do mês do email.
3. **Given** o email recebido por alguém cujo casal tem planejamento confirmado no mês, **When** a pessoa toca em "Registrar ganhos", **Then** o app abre na tela de ganhos do casal do mês do email, mesmo que ela também tenha planejamento individual.
4. **Given** meses com 28, 29, 30 e 31 dias, **When** o sistema decide o dia de envio, **Then** o email sai sempre no último dia real do mês (ex.: 28 ou 29 de fevereiro, 30 de abril).
5. **Given** uma pessoa que já registrou ganhos no mês, **When** chega o último dia, **Then** ela também recebe o email (o lembrete é para conferir que todos estão lá).
6. **Given** uma pessoa sem planejamento confirmado no mês em nenhuma aba, **When** chega o último dia, **Then** ela não recebe o email "Último dia do mês".
7. **Given** um casal com planejamento do casal confirmado no mês, **When** chega o último dia, **Then** as duas pessoas recebem o email, mesmo que uma delas não tenha planejamento individual.

---

### User Story 3 - Descadastrar-se dos emails (Priority: P2)

Todo email tem, no rodapé, um link para deixar de receber os emails de fechamento. Ao tocar nele, a
pessoa vê uma confirmação de que não receberá mais esses emails, sem precisar entrar no app. Em
Configurações › Perfil, ela pode ver e trocar a mesma opção ("Receber emails de fechamento do mês"),
inclusive para voltar a receber.

**Why this priority**: o descadastro é obrigatório para emails recorrentes e protege a confiança no
produto, mas não entrega o valor principal da feature.

**Independent Test**: tocar no link de descadastro de um email recebido, ver a confirmação, disparar
os dois envios e conferir que a pessoa não recebe nenhum; depois religar a opção em Configurações e
conferir que volta a receber.

**Acceptance Scenarios**:

1. **Given** um email de fechamento recebido, **When** a pessoa toca em "Descadastrar" no rodapé, **Then** vê uma página de confirmação "Você não vai mais receber os emails de fechamento do mês", sem pedir login.
2. **Given** uma pessoa descadastrada, **When** chegam o último e o primeiro dia do mês, **Then** ela não recebe nenhum dos dois emails.
3. **Given** uma pessoa descadastrada, **When** abre Configurações › Perfil, **Then** vê a opção "Receber emails de fechamento do mês" desligada e pode ligá-la de novo.
4. **Given** um link de descadastro alterado ou inválido, **When** alguém o abre, **Then** nenhuma preferência muda e aparece uma mensagem de link inválido com o caminho para Configurações.
5. **Given** um casal, **When** uma pessoa se descadastra, **Then** a outra continua recebendo os emails.

---

### User Story 4 - Logo oficial em todo lugar, inclusive nos emails (Priority: P3)

Onde houver logo, aparece a logo oficial: a versão clara (`logoBright.png`) no tema claro e a escura
(`logoDark.png`) no tema escuro. Nos emails, que usam sempre o tema claro, aparece a versão clara no
topo.

**Why this priority**: as telas do app já usam a logo oficial; o que falta é garanti-la nos emails e
conferir que nenhum lugar ficou com uma logo antiga.

**Independent Test**: abrir os dois emails e ver a logo clara no topo; percorrer login, convite e
cabeçalho do app nos dois temas e conferir a versão certa em cada um.

**Acceptance Scenarios**:

1. **Given** qualquer um dos dois emails, **When** a pessoa o abre, **Then** vê a logo oficial clara no topo, com o nome do app como texto alternativo (para quando as imagens estão bloqueadas).
2. **Given** qualquer tela do app com logo, **When** a pessoa usa o tema claro, **Then** vê a logo clara; **When** usa o tema escuro, **Then** vê a logo escura.
3. **Given** o app inteiro, **When** se procura por logos, **Then** não existe nenhuma logo diferente da oficial (texto estilizado, imagem antiga ou ícone no lugar da logo).

---

### Edge Cases

- **Mês que vira no fuso do usuário**: o dia do envio é avaliado no fuso de referência (ver Assumptions); quem está em outro fuso pode receber um pouco antes ou depois da meia-noite local.
- **Envio que falha**: se o envio para uma pessoa falha, o sistema tenta de novo ao longo do mesmo dia; não envia o mesmo email duas vezes para a mesma pessoa no mesmo mês.
- **Rodada repetida**: se a rotina de envio rodar duas vezes no mesmo dia (ex.: reinício), quem já recebeu não recebe de novo.
- **Planejamento confirmado no último dia**: quem confirma o planejamento do mês no último dia, depois do envio daquele dia, não recebe o email "Último dia do mês" desse mês.
- **Cadastro no mês anterior sem planejamento**: quem se cadastrou no mês que acabou mas não confirmou planejamento não recebe o email do dia 1 (cenário 1.6).
- **Casal desfeito**: depois de desfeita a parceria, os dados do casal ficam sem acesso (spec 020), então o email do dia 1 não traz a prévia do casal: traz a individual, se houver planejamento individual confirmado no mês anterior, ou não sai.
- **Valores e moeda**: os valores usam a moeda escolhida no perfil de quem recebe e a mesma regra de cálculo do Fechamento; o email nunca mostra um número diferente do que a pessoa verá ao abrir o Fechamento.
- **Link aberto sem login ou com outra conta**: os botões levam à tela certa depois do login; se a pessoa estiver logada com outra conta, vê os dados da conta logada (o link não carrega dados).
- **Imagens bloqueadas no leitor de email**: o email continua legível; a logo mostra o nome do app como texto alternativo e o botão funciona como link.
- **Leitor de email no modo escuro**: o email foi feito para o tema claro; o conteúdo continua legível mesmo que o leitor tente escurecê-lo.
- **Email sem endereço confirmado ou conta excluída**: não há envio.

## Requirements *(mandatory)*

### Functional Requirements

**Email do primeiro dia**

- **FR-001**: No dia 1 de cada mês, o sistema MUST enviar o email "<mês anterior> fechou! Seu Fechamento está pronto" (assunto e título) a cada pessoa que tinha planejamento confirmado no mês anterior, individual ou do casal, e que não se descadastrou.
- **FR-002**: O email MUST trazer uma única prévia do resultado: a do casal quando o casal teve planejamento confirmado no mês anterior; senão, a individual. Textos: "Você economizou R$ X" (individual) ou "Vocês economizaram R$ X" (casal) quando o gasto ficou abaixo do planejado; "R$ X além do planejado" quando ficou acima; "Você gastou exatamente o planejado" / "Vocês gastaram exatamente o planejado" quando foi igual.
- **FR-003**: As duas pessoas do casal MUST receber a mesma prévia do casal, cada uma no seu email.
- **FR-004**: Os valores da prévia MUST ser calculados com as mesmas regras do Fechamento (spec 025) e MUST coincidir com o que a pessoa vê ao abrir o Fechamento daquele mês.
- **FR-005**: A prévia "além do planejado" MUST usar estilo de alerta com texto explícito; a de economia, estilo positivo. A informação MUST NOT depender só da cor.
- **FR-006**: O botão "Ver fechamento" MUST abrir o Fechamento do mês anterior no app, passando pelo login quando a pessoa não estiver logada. Com a prévia do casal, MUST abrir na aba Casal; com a individual, na aba Individual.
- **FR-007**: Pessoas sem planejamento confirmado no mês anterior em nenhuma aba MUST NOT receber este email.

**Email "Último dia do mês"**

- **FR-008**: No último dia de cada mês, o sistema MUST enviar o email "Último dia do mês" (assunto e título "Último dia de <mês>! Hora de fechar o mês") a cada pessoa que tem planejamento confirmado naquele mês, individual ou do casal, e que não se descadastrou. Pessoas sem planejamento confirmado no mês MUST NOT recebê-lo.
- **FR-009**: O email MUST lembrar a pessoa de registrar todos os ganhos do mês para que o Fechamento saia completo.
- **FR-010**: O botão "Registrar ganhos" MUST abrir, passando pelo login quando necessário, a tela de ganhos do mês do email: a do casal quando o casal tem planejamento confirmado no mês; senão, a individual (mesma regra de escolha da FR-002).
- **FR-011**: O último dia MUST ser o último dia real do mês (28, 29, 30 ou 31).

**Comum aos dois emails**

- **FR-012**: Os dois emails MUST ter a logo oficial clara no topo, usar o tema claro (o mesmo visual das telas EmailLastDay e EmailFirstDay do board) e ter um rodapé com o link de descadastro.
- **FR-013**: Os textos (assunto, título, corpo, botões e rodapé), o nome do mês e a formatação dos valores MUST seguir o último idioma usado no app por quem recebe (português do Brasil ou inglês dos EUA; português do Brasil quando ainda não houver esse dado). Os valores MUST usar a moeda do perfil de quem recebe.
- **FR-025**: O app MUST guardar, para cada pessoa logada, o idioma em que ela usou o app pela última vez, atualizando-o quando ela passar a usar outro idioma. A página de confirmação do descadastro MUST usar esse mesmo idioma.
- **FR-014**: Cada pessoa MUST receber no máximo um email de cada tipo por mês, mesmo que a rotina de envio rode mais de uma vez ou precise tentar de novo.
- **FR-015**: Um envio que falhe MUST ser tentado de novo no mesmo dia; falhas MUST ficar registradas para consulta da equipe.
- **FR-016**: Os emails MUST continuar legíveis com as imagens bloqueadas (texto alternativo na logo e botão funcionando como link) e MUST atender ao contraste AA no tema claro.
- **FR-017**: Os emails MUST NOT conter dados além do mês, dos valores da prévia e do primeiro nome de quem recebe; os links MUST NOT dar acesso a dados sem login.

**Descadastro**

- **FR-018**: O link de descadastro MUST desligar os dois emails de fechamento para aquela pessoa com um toque, sem login, e mostrar uma página de confirmação.
- **FR-019**: O link de descadastro MUST ser único por pessoa e MUST NOT permitir alterar a preferência de outra pessoa; um link inválido MUST NOT alterar nada e MUST mostrar uma mensagem com o caminho para Configurações.
- **FR-020**: Configurações › Perfil MUST mostrar a opção "Receber emails de fechamento do mês", ligada por padrão, que a pessoa pode desligar e religar a qualquer momento.
- **FR-021**: A preferência MUST ser individual: o descadastro de uma pessoa do casal MUST NOT afetar a outra.
- **FR-022**: Uma mudança na preferência MUST valer a partir do próximo envio.

**Logo**

- **FR-023**: Toda logo do app MUST ser a logo oficial: `logoBright.png` no tema claro e `logoDark.png` no tema escuro.
- **FR-024**: Os emails MUST usar a logo oficial clara.

### Key Entities

- **Preferência de emails de fechamento**: por pessoa; ligada ou desligada; ligada por padrão; muda pelo link de descadastro ou em Configurações.
- **Último idioma usado**: por pessoa; português do Brasil ou inglês dos EUA; vazio até a primeira visita depois desta feature; atualizado quando a pessoa usa o app em outro idioma.
- **Registro de envio**: por pessoa, tipo de email ("Último dia do mês" ou primeiro dia) e mês de referência; guarda se foi enviado ou se falhou. Garante o "no máximo um por mês" e permite consultar falhas.
- **Prévia do Fechamento**: resultado da aba escolhida pela FR-002 (casal ou individual) no mês anterior (economizou, além do planejado ou exato, e o valor), derivado das mesmas regras do Fechamento; não é guardada separadamente.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% das pessoas elegíveis recebem cada email no dia certo (último dia real do mês e dia 1), medido no fuso de referência.
- **SC-002**: Nenhuma pessoa recebe o mesmo email duas vezes no mesmo mês.
- **SC-003**: Em 100% dos emails do dia 1, o valor da prévia é igual ao que a pessoa vê no Fechamento daquele mês.
- **SC-004**: Nenhuma pessoa descadastrada recebe email de fechamento a partir do envio seguinte ao descadastro.
- **SC-005**: Descadastrar-se pelo email leva no máximo um toque e menos de 10 segundos, sem login.
- **SC-006**: Os dois emails ficam legíveis, com a logo (ou seu texto alternativo) e o botão funcionando, nos leitores de email mais usados, no celular (a partir de 360 px) e no computador, com as imagens ligadas ou bloqueadas.
- **SC-007**: Nenhuma tela do app e nenhum email mostra uma logo diferente da oficial, nos dois temas.

## Assumptions

- **Fuso de referência**: o mês vira em America/Sao_Paulo (sugestão do briefing). Os emails saem pela manhã nesse fuso, para não chegarem de madrugada. O app ainda não guarda o fuso de cada pessoa.
- **Idioma**: hoje o idioma vem só do endereço da página; esta feature passa a guardar o último usado (Clarifications). Não há escolha explícita de idioma em Configurações.
- **Casal**: as duas pessoas recebem os emails, cada uma o seu. O email do dia 1 traz uma prévia só, a do casal quando houver (Clarifications), respondendo ao ponto em aberto 3 do briefing.
- **Onde se descadastra**: pelo link do email e em Configurações › Perfil (ponto em aberto 2 do briefing).
- **Envio pelo Supabase** (restrição do usuário): o envio e o agendamento dos emails MUST usar o Supabase, que já é o back-end do projeto. Os detalhes de como fazer isso ficam para o plano.
- **Logo nas telas**: login, convite e cabeçalho do app já usam a logo oficial nos dois temas (spec 017); esta feature confere que não sobrou nenhuma outra e a leva aos emails.
- **Textos e valores do board** (nomes, valores, categorias) são exemplos; o layout e os textos fixos seguem as telas EmailLastDay e EmailFirstDay.
- **Fora do escopo**: outros emails (boas-vindas, convite, resumo semanal), notificações no celular ou no navegador, escolha do horário de envio pela pessoa, guarda do fuso por pessoa e escolha explícita de idioma em Configurações.
