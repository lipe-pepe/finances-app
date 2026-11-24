# Research: Novo planejamento do casal

**Feature**: `012-couple-new-planning` | **Date**: 2026-11-15 | **Spec**: [spec.md](./spec.md)

Decisões técnicas tomadas para o plano. Cada uma cita os requisitos da spec que resolve.

## R1. Rotas: uma página por etapa

- **Decision**: `src/app/[lang]/couple-planning/` com `page.tsx` (entrada que só redireciona),
  `income/page.tsx`, `expenses/page.tsx` e `review/page.tsx`. Cada etapa é um Server Component que
  busca os dados e renderiza um Client Component da etapa. A entrada e cada etapa aplicam a mesma
  regra de acesso (R9): sem casal → Home na aba Casal; etapa futura → primeira etapa não salva.
- **Rationale**: "a tela recarrega na próxima etapa" (input do usuário) fica natural: depois do
  salvamento, `router.push` para a rota da próxima etapa, que busca os dados atualizados no
  servidor (Princípio III). O indicador de etapas usa links comuns, que o guard de não salvos já
  intercepta (R6).
- **Alternatives considered**: uma página só com `?step=` (estado de etapa misturado a uma página
  grande e mais JavaScript no cliente); um único Client Component com as três etapas em memória
  (contradiz salvar por etapa e o SSR).

## R2. Salvar só no botão: estado da etapa no cliente com React Hook Form

- **Decision**: cada etapa é **um** formulário React Hook Form cujos valores são as listas da etapa
  (`useFieldArray`): na Receita, `people[0].incomes` e `people[1].incomes`; nos Gastos planejados,
  `essentials`, `free` e `goals`. Adicionar, editar, apagar e copiar alteram só esses arrays
  (`append`, `update`, `remove`, `replace`). O formulário de adicionar de cada bloco e a edição no
  próprio item são formulários RHF pequenos que, ao enviar, chamam `append`/`update` do formulário
  da etapa. Totais e proporção são derivados de `useWatch` (nenhum `useState` por campo). O botão
  **Salvar** envia os arrays de uma vez para uma Server Action.
- **Rationale**: atende ao Princípio IV (todo formulário em RHF, sem `useState` por campo) e dá o
  `formState.isDirty` da etapa de graça para o aviso de não salvos (R6). Uma ida ao servidor por
  salvamento (FR-006, SC-003).
- **Alternatives considered**: `useReducer` com as listas (funciona, mas reimplementa o `isDirty` e
  foge do padrão RHF); salvar cada item na hora como no Planejamento individual (o usuário pediu o
  contrário).
- **Detalhe**: os valores ficam em centavos (`amountCents: number`) nos arrays; o texto digitado é
  convertido pelo `createAmountSchema(locale)` já existente no formulário de adicionar/editar. Um
  item em edição no próprio item marca a etapa como suja (FR-011, US4 cenário 4): o formulário da
  etapa guarda `editingCount` como campo registrado, ou o componente de edição informa a etapa por
  callback — a escolha fica na implementação, o teste cobre o comportamento.

## R3. Salvar a etapa = substituir tudo (vale o último que salvar)

- **Decision**: as Server Actions de etapa recebem a lista completa e, numa transação Prisma,
  **apagam** os itens daquele escopo e **recriam** os da tela, na ordem da tela
  (`deleteMany` + `createMany`). Escopos: renda = `incomes` de cada membro do casal no mês atual;
  gastos = `couple_expenses` e `couple_goals` do planejamento do casal do mês atual. Não há checagem
  de versão.
- **Rationale**: é a regra da clarificação ("vale o último que salvar", FR-008) com o menor código e
  sem estados intermediários: o resultado é sempre igual à tela de quem salvou. Ids mudam a cada
  salvamento, o que não afeta ninguém: `incomes` não é referenciada por outras tabelas, e as listas
  do casal também não.
- **Alternatives considered**: diff por id (cria/atualiza/apaga) — mais código e, com o outro
  apagando um item na mesma hora, o "update" sumiria em silêncio; o resultado final seria o mesmo
  da substituição. Controle otimista por versão — rejeitado na clarificação.
- **Efeito conhecido**: com o Planejamento individual aberto em outra aba, editar um ganho cujo id
  mudou devolve `NOT_FOUND` (mensagem já existente); a pessoa recarrega. Registrado no
  [data-model.md](./data-model.md).

## R4. Renda compartilhada com o Planejamento individual (FR-016a, FR-032)

- **Decision**: a etapa Receita lê e grava a tabela `incomes` existente, mês = mês atual, para os
  **dois** membros. A Server Action resolve o casal do usuário logado no servidor e só aceita os
  dois `userId` desse casal (qualquer outro → `NOT_FOUND`). O Planejamento individual continua com
  as suas actions, que só mexem no próprio usuário.
- **RLS** (Princípio V): novas políticas `incomes_*_partner` (SELECT, INSERT, UPDATE, DELETE) para o
  parceiro do mesmo casal, usando `public.my_couple_id()` (feature 011); INSERT/UPDATE/DELETE com a
  mesma regra de mês atual das políticas `*_own`. As demais tabelas do Planejamento individual
  (`allocations`, `expenses`, `goals`) **não** ganham políticas de parceiro (FR-032).
- **Rationale**: é a única forma de "editar em um lugar muda no outro" sem duplicar dados; o RLS
  deixa a exceção explícita no banco, e o Prisma repete o filtro (constituição).
- **Alternatives considered**: tabela de renda do casal sincronizada com `incomes` (dois lugares
  para a mesma verdade).
- **Revalidação**: salvar a Receita revalida `PLANNING_ROUTE`, `HOME_ROUTE` e as rotas do fluxo; a
  Home e o Planejamento individual das duas pessoas leem a renda nova.

## R5. Gastos e metas do casal em tabelas próprias (FR-016b)

- **Decision**: tabelas novas `couple_plannings` (uma por casal e mês, com os carimbos das etapas),
  `couple_expenses` (grupo `essentials` ou `free`) e `couple_goals`. Ver
  [data-model.md](./data-model.md). Categoria: a mesma `categories` global; gasto do casal com
  `ON DELETE RESTRICT` (como `expenses`), meta com `SET NULL` (como `goals`).
- **Rationale**: os gastos do casal não podem aparecer no Planejamento individual nem mexer nos
  limites dele; tabelas separadas tornam isso impossível por construção. Ligar os itens ao
  `couple_planning` (e não ao usuário) faz os dois membros enxergarem o mesmo conjunto.
- **Alternatives considered**: reaproveitar `expenses`/`goals` com uma coluna `couple_id` opcional
  — todas as consultas do Planejamento individual e do Controle teriam de passar a excluir essas
  linhas, com risco alto de vazamento nos limites.
- **Enum**: novo `couple_expense_group` (`essentials`, `free`) em vez de reaproveitar
  `present_part`, porque Educação não existe no casal (FR-018) e o banco deve recusar esse valor.

## R6. Aviso de dados não salvos (FR-011 a FR-013)

- **Decision**: mover `useUnsavedChangesGuard` de `src/features/profile/hooks/` para
  `src/hooks/use-unsaved-changes-guard.ts` (o Perfil passa a importá-lo de lá, teste existente
  movido junto) e reutilizá-lo nas etapas com `isDirty` = formulário da etapa sujo **ou** item em
  edição. Ele já cobre: clique em link interno (cabeçalho, indicador de etapas, **Editar** e
  **Voltar** da Revisão, que são links) com o alerta do app (`AlertDialog`, mesmo texto do Perfil
  adaptado), e `beforeunload` para fechar/recarregar a aba (alerta nativo).
- **Após salvar**: a action devolve `ok`; a etapa chama `reset(valoresSalvos)` (ou desliga o guard)
  **antes** do `router.push`, para não disparar o aviso (FR-013, US4 cenário 5).
- **Botão Voltar do navegador**: **não interceptado**, como no Perfil (feature 005, research R9): o
  App Router não oferece bloqueio de `popstate`, e as soluções com entrada falsa no histórico
  quebram a navegação do Next. `Link.onNavigate` (Next 16) só cobre links. **Divergência registrada**
  na spec (US4 cenário 1 e Edge Cases).
- **Alternatives considered**: `Link.onNavigate` em cada link do fluxo — não cobre o cabeçalho
  compartilhado; o listener de clique em captura do hook já cobre todos os links.

## R7. Divisão entre o casal: função pura em centavos (FR-022, FR-023)

- **Decision**: `src/lib/couple-split.ts` com `splitCouplePlanning({ first, second, plannedCents })`,
  em que `first` é quem convidou e `second` é quem aceitou o convite (quem "entrou por último"):
  - `incomeTotal = first.incomeCents + second.incomeCents`;
  - se `incomeTotal > 0`: `firstShare = Math.round(plannedCents × first.incomeCents / incomeTotal)`
    (aritmética inteira com `BigInt` para não perder precisão em valores grandes),
    `secondShare = plannedCents − firstShare`; `firstPercent = Math.round(100 × first / total)`,
    `secondPercent = 100 − firstPercent`;
  - se `incomeTotal = 0` (só possível se a renda for apagada pelo Planejamento individual depois de
    salvar a etapa): porcentagens 0 e 0, partes 0 e 0;
  - `remaining = income − share` (pode ser negativo); `excess = max(0, plannedCents − incomeTotal)`.
  - A tela apresenta o usuário logado primeiro, mas o cálculo usa sempre a ordem
    convidou/aceitou, então os dois veem os mesmos valores.
- **Quem aceitou**: `partner_invites.accepted_by` do convite `accepted` cujo `inviter_id` é membro do
  casal (os dois `couple_members` são criados no mesmo comando, com o mesmo `joined_at`, então essa
  coluna não desempata). Lido junto com o casal em `getCouplePlanningPeople` (R9).
- **Rationale**: a regra é testável sem banco (SC-005) e roda igual no cliente (barra de proporção
  da Receita, ao vivo) e no servidor (Revisão).
- **Exemplo do design** (teste unitário): 900000 / 600000 centavos, planejado 1082000 →
  60% / 40%, partes 649200 / 432800, restantes 250800 / 167200.

## R8. Copiar dados anteriores sem ida ao servidor (FR-026, FR-027)

- **Decision**: a página de cada etapa já busca, junto com os dados do mês, os itens do mês anterior
  (renda de cada membro em `incomes` do mês anterior; `couple_expenses` e `couple_goals` do
  `couple_planning` do mês anterior) e os passa ao Client Component. "Copiar dados anteriores" faz
  `replace` no array do bloco (sem ids; R3 recria tudo). Lista anterior vazia → aviso no próprio
  bloco ("Não há dados de <mês anterior> para copiar."), anunciado com `role="status"`.
- **Rationale**: a cópia continua só na tela até o Salvar (FR-026) e não cria requisição extra
  (motivação do usuário). O volume é pequeno (dezenas de itens).
- **Alternatives considered**: uma Server Action de leitura sob demanda — uma ida a mais por clique,
  sem ganho.

## R9. Estado do planejamento e regras de acesso às etapas

- **Decision**: `couple_plannings` guarda `income_saved_at`, `expenses_saved_at` e `confirmed_at`.
  Regras (função pura `resolveCouplePlanningStep` em `src/lib/couple-planning-step.ts`):
  - entrada (`/couple-planning`): confirmado ou as duas etapas salvas → Revisão; só a Receita salva
    → Gastos; senão → Receita;
  - Receita sempre abre; Gastos exige `income_saved_at`; Revisão exige os dois carimbos — senão,
    redireciona para a primeira etapa não salva (FR-025, Edge Cases);
  - salvar uma etapa de novo depois de confirmado mantém `confirmed_at` (Edge Cases).
- **Mês**: sempre o mês atual (`getCurrentPlanningMonth`). As actions recebem o `month` que a tela
  mostrou e recusam se não for mais o mês atual (virada de mês com a tela aberta), com o erro
  `MONTH_CHANGED` (novo código do `ActionError`) e a mensagem "O mês mudou. Recarregue para planejar
  <mês>." — nenhum dado de mês fechado é alterado (FR-003).
- **Sem casal**: páginas do fluxo redirecionam para `/?view=couple`; actions devolvem `NOT_FOUND`
  (FR-031).

## R10. Bloco da aba Casal (FR-002)

- **Decision**: `CouplePanel` recebe `planning: { month, confirmed }` (lido no servidor pela Home com
  `getCouplePlanningStatus(userId, currentMonth)`) e, com casal, renderiza abaixo do `CoupleHeader`
  um card `CouplePlanningCard`: não confirmado → "Faça o planejamento de <mês>" e o botão
  **Planejar** (link para `/couple-planning`); confirmado → o atalho **Acessar planejamento** (mesmo
  link). A aba Casal hoje não tem select de mês (o select está dentro da aba Individual), então o
  bloco é sempre do mês atual — atende a "só com o mês atual" da spec sem depender do redesenho da
  Home do casal.
- **Confirmar**: `confirmCouplePlanning` devolve `ok`; o cliente faz `router.push("/?view=couple")`
  (FR-024).

## R11. Cor das pessoas e outras divergências do design

> **Nota**: a parte dos cinzas provisórios foi substituída pela feature 013 (`specs/013-user-colors`):
> as cores de pessoa vêm do perfil (`--user-*`) e `person-tone.ts` foi removido.

- **Decision**: até a feature da cor, avatares (contorno), trechos da barra de proporção e faixas
  dos cards da Revisão usam os tokens de cinza já usados pelo avatar (`border-border` /
  `bg-muted-foreground` — os nomes exatos são os do tema em `globals.css`). Os dois trechos da barra
  recebem tons de cinza distintos com contraste ≥ 3:1 entre si e com o fundo, um separador de 2 px
  e a legenda com nome; o nome está sempre escrito (FR-028, Princípio VI). Componentes recebem a cor
  por prop (`tone`) para a próxima feature só trocar a origem.
- **Divergências registradas** (Princípio VI): cor das pessoas em cinza (FR-028); botões
  Pendências / Lista de desejos / Metas do casal e a janela de escolha ausentes (FR-019); botão
  Voltar do navegador não interceptado (R6).

## R12. Moeda de cada pessoa

- **Decision**: os valores aparecem na moeda e no formato do **usuário logado** (feature 008), sem
  conversão; a renda do parceiro é mostrada como número na moeda de quem vê.
- **Rationale**: o app não converte moedas; casais com moedas diferentes no perfil são um caso raro
  e fora do escopo. Registrado como premissa no plano.

## R13. Testes (Princípio II)

- **Unitários**: `couple-split` (exemplo do design, centavos que não fecham, renda zero, uma pessoa
  com 0%, excedente), `couple-planning-step`, schemas das etapas, componentes das três etapas
  (adicionar/editar/apagar/copiar só na tela, totais, Salvar em carregamento, erro mantém dados,
  renda zero bloqueia), indicador de etapas, Revisão (valores, alerta, negativo com sinal),
  `CouplePlanningCard`, guard movido (testes atuais + uso nas etapas), spec 012 (`tests/unit/specs/
  012-couple-new-planning.spec.test.ts`).
- **Integração**: `saveCoupleIncomes`, `saveCoupleExpenses`, `confirmCouplePlanning` (sucesso, sem
  sessão, sem casal, usuário fora do casal, validação, `MONTH_CHANGED`, substituição total, último
  que salva vence, carimbos), `getCouplePlanningPage*` (dados do mês e do anterior, ordem
  convidou/aceitou), RLS (`incomes` do parceiro: lê e altera só o mês atual; `allocations`,
  `expenses` e `goals` do parceiro continuam invisíveis; tabelas novas só para membros), categoria
  em uso por gasto do casal não pode ser apagada.
