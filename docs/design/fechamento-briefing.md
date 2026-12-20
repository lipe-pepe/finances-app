# Briefing: Fechamento do mês

Design: board "Finanças Pessoais — Redesign" no Claude Design, https://claude.ai/artifact/9CDXzFGVkqbMdR34A3ByUQ
Telas da "Rodada 9": Closing (Individual, economizou), ClosingOver (estourou), ClosingCouple, ClosingCoupleSettled,
ClosingDay1 (Home no dia 1), ClosingNoPlan, ClosingMobile, ClosingCoupleMobile, EmailLastDay, EmailFirstDay.
No board, os valores, nomes e o mapa categoria → tipo de gasto são exemplos.

## O que é
O **Fechamento** é o resumo de um mês já encerrado: quanto foi gasto, como isso se compara ao planejado e, no casal,
quem deve quanto a quem. Vale para as abas **Casal** e **Individual**, cada uma com seu próprio planejamento.

## Regras
- No select de mês da Home, qualquer mês já encerrado abre o Fechamento no lugar da visão normal. O mês corrente abre a Home normal.
- **Dia 1 do mês:** a Home abre direto no Fechamento do mês anterior, com faixa "<mês> acabou. Hora de planejar <mês novo>.",
  botão "Planejar <mês novo>" e ação "Dispensar". A Home volta ao normal quando a pessoa dispensa ou confirma o planejamento
  do mês novo (`confirmedAt`, avaliado por aba). O Fechamento continua acessível pelo select de mês.
- Mês fechado é somente leitura: sem editar nem excluir gastos.
- Usuário sem casal só vê o Fechamento individual.
- Mês sem planejamento confirmado: só a mensagem "Você não fez planejamento e controle em <mês>" (no casal, em plural),
  mais o botão "Planejar <mês novo>". Casal e Individual são independentes.

## Conteúdo (de cima para baixo)
1. "Fechamento de <mês>" e o total gasto.
2. Resultado: verde, "Você economizou R$ X, gastando menos que o planejado"; ou vermelho, "Você gastou R$ X além do planejado".
   No casal, "Vocês". Sem subtítulo. Mostra Planejado, Gasto e Usado.
3. **Casal:** cada pessoa frente à sua parte (gastou, parte, quanto abaixo ou além). Depois o card "Acerto entre vocês".
4. Gráfico igual ao da Home e do Controle: seletor de categoria, botões por tipo de gasto (Gastos Essenciais, Educação, Livre),
   resumo (Gasto, Planejado, Usado), linha de limite. No Casal há também "Ver gráfico por": **Quem gastou** (Ana, Bruno, Juntos)
   ou **Tipo de gasto** (Gastos Essenciais, Livre, Tudo).
5. Lista de gastos abaixo, somente leitura, com o total somado dos gastos exibidos (muda com os filtros).
6. CTA "Planejar <mês novo>".

## Acerto do casal
- Quem gastou mais do que a sua parte previa (nas despesas do casal) gera crédito: a outra pessoa deve a ele.
- Valor devido = gasto além do planejado de quem passou × porcentagem (parte) de quem deve.
- Se os dois passaram, os valores se compensam e mostra-se só a diferença ("Ana deve R$ 640,00 a Bruno"). Decisão de design
  ainda a confirmar.
- Se ninguém passou: "Sem acerto este mês". Se os valores se anulam: "Acerto zerado".
- O botão "Marcar como acertado" deixa o card discreto e troca o texto para "Fulano pagou R$ X a Ciclano". "Desfazer" volta.

## Emails (2)
1. **Último dia do mês:** "Último dia de <mês>! Hora de fechar o mês". Lembra de registrar todos os ganhos. Botão "Registrar ganhos".
2. **Primeiro dia do mês:** "<mês anterior> fechou! Seu Fechamento está pronto". Prévia do resultado ("Você economizou R$ X" ou
   "R$ X além do planejado"). Botão "Ver fechamento".
Os dois levam a logo, rodapé com descadastro e usam o tema claro.

## Logo
Usar a logo oficial (`public/logoBright.png` no tema claro, `public/logoDark.png` no escuro) onde houver logo, inclusive nos emails.
O board já usa essa logo.

## Pontos em aberto (para o clarify)
1. "Acertado" precisa ser salvo: quem pode marcar (quem deve, quem recebe ou qualquer um), o outro vê o estado, e dá para desfazer sempre?
2. Emails: provedor de envio, agendador (o app usa Supabase), fuso em que o mês vira (sugestão: America/Sao_Paulo) e onde o usuário
   se descadastra (perfil ou Configurações).
3. Casal: os dois recebem o email? O resumo do email do dia 1 é individual ou do casal?
4. Meses anteriores ao lançamento: o select de mês abre o Fechamento deles ou só a partir do lançamento?
5. Limites por tipo de gasto: no board foram derivados das categorias; no app vêm do planejamento.
6. Compensação quando os dois passam da parte: confirmar a regra.
