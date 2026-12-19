# Research: Fechamento do mês (025)

Decisões técnicas para a spec. Cada item: decisão, motivo e alternativas.

## R1. Onde o Fechamento aparece

- **Decisão**: o Fechamento substitui, na Home, o conteúdo dos estados `closed` (mês encerrado com
  planejamento) das duas abas. `closedUnplanned` passa a mostrar a mensagem nova da US6. Nenhuma rota
  nova: a troca de mês continua no `HomeShell`, via `loadHomeMonth`, sem ir para o endereço.
- **Motivo**: a Home já tem o select, a aba, a carga sob demanda dos meses fechados e os dois estados
  de mês fechado. O Fechamento é uma nova renderização desses estados.
- **Alternativas**: rota própria (`/closing/2026-11`). Rejeitada porque a spec quer o Fechamento no
  select da Home e porque duplicaria a navegação por mês e aba.

## R2. Dados de um mês fechado

- **Individual**: `getHomeMonthData` já traz `actualExpenses` com nome, categoria, parte e origem, e
  os limites do mês (`getMonthLimits`). Basta usar esses dados no Fechamento individual.
- **Casal**: `getCoupleHomeMonthData` reduz os gastos (sem nome nem categoria). O Fechamento precisa
  da lista completa e dos limites por parte, que `getCoupleControlData` já monta, só que preso ao mês
  de `today`.
- **Decisão**: extrair de `getCoupleControlData` uma função `getCoupleMonthControl(userId, month)`
  que monta pessoas, gastos completos e limites por parte para qualquer mês. O Controle do casal
  passa a chamá-la com o mês corrente, e o Fechamento com o mês fechado. O `HomeMonthBundle` ganha
  `coupleClosing` (só em mês fechado com planejamento do casal confirmado) e `settlement` (estado do
  acerto).
- **Alternativas**: estender `CoupleHomeMonthData` com nome e categoria. Rejeitada porque ela é usada
  no mês corrente, que não precisa desses dados, e porque misturaria dois formatos de gasto.

## R3. Cálculo do acerto

- **Decisão**: função pura `computeCoupleSettlement` em `src/lib/couple-settlement.ts`. Entrada: as
  duas pessoas com `percent` (inteiro, o mesmo de `getCoupleLimits`), `limitCents` e `spentCents`.
  Saída: `{ kind: "none" }`, `{ kind: "zeroed", lines }` ou
  `{ kind: "debt", debtorId, creditorId, amountCents, lines }`.
  - Excedente = max(0, gasto − limite).
  - Devido de A para B = round(excedenteB × percentA / 100), arredondando meio centavo para cima.
  - Os dois devidos se compensam. A diferença define devedor, credor e valor (FR-018).
- **Motivo**: lógica financeira isolada e testável com tabelas de casos (SC-003), sem banco. Usar o
  `percent` inteiro garante que o número que a pessoa vê ("60%") é o que entra na conta.
- **Alternativas**: usar a proporção exata da renda. Rejeitada porque geraria diferenças de centavos
  em relação ao percentual exibido.

## R4. Resultado do mês e Usado

- **Decisão**: função pura `computeClosingResult({ plannedCents, spentCents })` →
  `{ kind: "saved" | "exact" | "over", amountCents, usedPercent | null }`. Usado é null com planejado
  zero (mostra "—"). Mesmos valores da Home: Momento Presente individual (`presentLimitCents`) ou
  limite de Juntos do casal.
- **Alternativas**: calcular no componente. Rejeitada porque a regra é testada em várias telas.

## R5. Estado "acertado"

- **Decisão**: tabela `couple_settlements` (`couple_id`, `month`, `settled_at`), com uma linha por
  casal e mês. A linha existir significa "acertado". "Desfazer" apaga a linha. RLS de leitura para os
  membros (`my_couple_id()`). A escrita passa só pelas Server Actions, como nas outras tabelas do
  casal. Não guarda o valor: como o mês fechado é somente leitura (R7) e a divisão do mês não muda, o
  valor recalculado é sempre o mesmo.
- **Alternativas**:
  - Guardar uma foto do valor e das pessoas. Rejeitada por duplicar dados que não mudam.
  - Coluna em `couple_plannings`. Rejeitada porque mistura planejamento e acerto e complica o "desfazer".

## R6. Dispensa da faixa do começo do mês

- **Decisão**: tabela `closing_dismissals` (`user_id`, `month`, `view` ∈ {`individual`, `couple`},
  `created_at`), com chave `(user_id, month, view)`. `month` é o mês fechado. RLS: cada usuário lê só
  as próprias linhas. A escrita passa só pela Server Action.
- **Regra (pura)**: `shouldOpenClosing({ previousConfirmed, currentConfirmed, dismissed })` =
  `previousConfirmed && !currentConfirmed && !dismissed`. É calculada no servidor por aba, na página
  da Home.
- **HomeShell**: o mês selecionado começa como "automático". Em cada aba, o automático é o mês
  anterior se a regra valer para ela, ou o mês corrente se não valer. Escolher um mês no select ou
  dispensar fixa o mês explicitamente. Assim, a aba Individual pode abrir no mês corrente e a Casal no
  Fechamento (US4, cenário 4).
- **Alternativas**:
  - `localStorage`. Rejeitada porque a spec exige valer em qualquer aparelho.
  - Cookie. Rejeitada pelo mesmo motivo e porque não sobrevive a outro navegador.

## R7. Mês fechado somente leitura (FR-004)

- **Hoje**: `updateActualExpense`, `deleteActualExpense`, `updateCoupleActualExpense` e
  `deleteCoupleActualExpense` alteram qualquer gasto do usuário ou do casal, de qualquer mês. Só a
  data nova precisa estar no mês corrente.
- **Decisão**: incluir `spentOn >= primeiro dia do mês corrente` no filtro `where` das quatro
  actions. Um gasto de mês fechado passa a responder com o código novo `CLOSED_MONTH` (mensagem "Este
  mês está fechado e não pode ser alterado."). Para isso, ler antes o gasto pelo id e dono. Na
  interface, o Fechamento usa a lista em modo somente leitura (`readOnly`), sem os botões.
- **Alternativas**:
  - Só esconder os botões. Rejeitada porque a regra precisa valer no servidor (Princípio IV).
  - Trigger no banco. Rejeitada porque a regra depende do "hoje" da aplicação e do fuso.

## R8. Meses do select desde o cadastro (FR-001)

- **Decisão**: a data de cadastro vem de `supabase.auth.getUser()` (`user.created_at`), convertida
  para o fuso da aplicação (`America/Sao_Paulo`) e reduzida ao mês. Um helper novo
  `getCurrentUserSignupMonth()` em `src/lib/auth.ts` faz isso. `getHomeMonths(today, signupMonth)`
  passa a listar do mês do cadastro até o mês corrente, o que vale também para a validação de
  `loadHomeMonth`.
- **Alternativas**:
  - Coluna `created_at` em `profiles`. Rejeitada por exigir migração e preenchimento retroativo de
    um dado que o Auth já tem.
  - Consultar `auth.users` pelo Prisma. Rejeitada porque o schema `auth` não é do projeto.

## R9. Gráfico e lista no Fechamento

- **Individual**: reaproveitar o `ControlDashboard`, com dois props novos: `endDate` (último dia do
  mês, no lugar de `today`) e `readOnly` (lista sem editar nem apagar). A lista ganha o rodapé "Total
  dos gastos exibidos (N)".
- **Casal**: reaproveitar o `CoupleControlDashboard` (que já tem "Ver gráfico por", categoria, botões
  e lista com "Pago por"), com os mesmos props `endDate` e `readOnly`. A visão do gráfico continua no
  `?chart=` do endereço, como no Controle.
- **Motivo**: a spec exige "o mesmo gráfico" (FR-010, FR-011). Reaproveitar garante números e
  interações iguais.
- **Alternativa**: componentes novos. Rejeitada porque duplicaria filtros e somas já testados.

## R10. Botão "Planejar <mês novo>" (FR-030)

- **Decisão**: a página da Home já calcula o status do mês corrente das duas abas. O Fechamento
  recebe `currentPlanned` por aba e esconde o bloco final, ou o botão do aviso de mês sem
  planejamento, quando ela for verdadeira. Destino: `individualPlanHref` (que já existe) na aba
  Individual e `COUPLE_PLANNING_PATH` na Casal.
