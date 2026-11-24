# Research: Páginas do casal

Não há NEEDS CLARIFICATION no Technical Context; as decisões abaixo saem da leitura do código atual.

## R1 — Erro "parseCouplePlanTab is on the client" (FR-001)

- **Decision**: mover `COUPLE_PLAN_TABS`, `CouplePlanTab` e `parseCouplePlanTab` de
  `couple-plan-tabs.tsx` (arquivo `"use client"`) para `src/lib/couple-plan-tab.ts`, sem diretiva,
  no mesmo padrão de `src/lib/planning-tab.ts`. A página (`src/app/[lang]/planning/couple/page.tsx`)
  e o componente de abas importam de lá. Acrescentar `buildCouplePlanTabUrl(tab)` para o
  `replaceState` (mesmo papel de `buildPlanningTabUrl`).
- **Rationale**: toda exportação de um módulo `"use client"` vira uma referência de cliente no
  servidor; chamá-la num Server Component lança o erro relatado. Um módulo comum pode ser usado nos
  dois lados.
- **Alternatives considered**: ler a aba no cliente com `useSearchParams` (mais JS no cliente e
  flash da aba errada; contra o Princípio III); duplicar a função na página (duas fontes da regra).

## R2 — Endereço e proteção do Controle do casal (FR-005, FR-006)

- **Decision**: rota `src/app/[lang]/control/couple/page.tsx` (`/control/couple`), espelhando
  `/planning/couple`. Constantes `COUPLE_CONTROL_PATH = "/control/couple"` e
  `COUPLE_CONTROL_ROUTE = "/[lang]/control/couple"` em `app-routes.ts`. Sem casal: `redirect` para a
  Home com `HOME_INDIVIDUAL_SEARCH`. Casal sem planejamento confirmado no mês atual: a página
  renderiza `UnplannedMonthCard` com `href={COUPLE_PLANNING_PATH}` (o mesmo convite da aba Casal),
  sem redirecionar.
- **Rationale**: a spec pede convite em vez de redirecionamento (FR-006); o cartão já existe e já
  leva ao fluxo do casal.
- **Alternatives considered**: `/couple/control` (quebra o paralelo com `/planning/couple`);
  reaproveitar `guardCouplePlanPage` (redireciona ao fluxo, contra FR-006).

## R3 — Limites e porcentagens das partes no casal (FR-009)

- **Decision**: limites lidos do planejamento do casal confirmado do mês: `partLimitCents.essentials`
  = soma dos `CouplePlannedExpense` do grupo `essentials`, `partLimitCents.free` = soma do grupo
  `free`, `presentLimitCents` = soma dos dois (sem metas). Como o casal não divide a Receita por
  porcentagem, `PartUsageBar` recebe as porcentagens de cada parte **sobre o limite do Momento
  Presente** (`getCouplePartPercentages` em `src/lib/couple-control.ts`: essenciais = arredondado,
  livres = 100 − essenciais; 0/0 com limite zero) e um novo prop `percentBase: "revenue" | "limit"`
  troca os textos para "{part} · {percentage}% do limite" (novas chaves `parts.percentOfLimit` e
  `parts.toggleOfLimit`). O padrão continua `"revenue"`, sem mudar o Controle individual.
- **Rationale**: o `MonthOverview` e a barra exigem `partPercentages`; mostrar "% da Receita" no
  casal seria falso (a renda do casal não é dividida por porcentagem — Assumptions da spec).
- **Alternatives considered**: esconder a porcentagem no casal (exigiria outro componente de barra);
  calcular sobre a renda somada dos dois (números sem significado para o casal).

## R4 — Edição e exclusão por qualquer membro (FR-012, FR-013, FR-016)

- **Decision**: duas Server Actions novas em `src/features/couple-home/actions.ts`, ao lado de
  `createCoupleActualExpense`: `updateCoupleActualExpense(id, input)` e
  `deleteCoupleActualExpense(id)`. Ambas: `authenticatedAction` → `isValidId(id)` →
  `getCoupleContext(userId)` → `updateMany`/`deleteMany` com `where: { id, coupleId }`; `count === 0`
  → `NOT_FOUND`. O `data` da edição tem só `name`, `amount`, `categoryId`, `spentOn`, `part` — nunca
  `userId` nem `coupleId`. A validação (schema + categoria existente) sai de `control/actions.ts`
  para um helper server-only compartilhado (`src/features/control/parse-actual-expense.ts`), usado
  pelas actions individuais e do casal (as do casal hoje duplicam o código).
- **Rationale**: a sessão define o casal; filtrar por `coupleId` faz um não-membro cair em
  `NOT_FOUND` sem revelar que o gasto existe (mesmo padrão do `userId` no individual).
- **Alternatives considered**: `where: { id, userId }` (só o autor edita — contra a clarificação);
  policies RLS de UPDATE/DELETE (a escrita do projeto passa só pelo Prisma no servidor; R6).

## R5 — Formato dos gastos e "quem pagou" (FR-010)

- **Decision**: `CoupleControlExpense = ActualExpenseItem & { paidByUserId: string }` com
  `source: "couple"`, e a lista de pessoas do casal (`CoupleControlPerson`: `userId`, `firstName`,
  `color`, `isMe`, eu primeiro) vem de `getCouplePlanningPeople`. A `ActualExpenseList` ganha o prop
  opcional `couple?: { people }`: com ele, cada linha mostra o selo de quem pagou (ponto na cor
  `USER_COLOR_BG_CLASSES[color]` + primeiro nome, nunca só a cor) no lugar do coração, e o lápis e a
  lixeira de todos os itens usam as actions do casal. Sem o prop, o comportamento atual (coração, sem
  edição para `source = "couple"`) fica igual (FR-015).
- **Rationale**: reaproveita a lista, a ordenação (data desc, criação desc) e o formulário; a pessoa
  é resolvida por id no cliente, sem repetir nome e cor em cada item.
- **Alternatives considered**: lista nova só do casal (duplicaria a linha e o modo de edição).

## R6 — Banco e RLS

- **Decision**: sem migration. `couple_actual_expenses` já tem `user_id`, `couple_id`, RLS com
  SELECT para membros (`my_couple_id()`) e nenhuma policy de escrita: escrita só pelo servidor.
- **Rationale**: o modelo da spec 014 já cobre tudo o que a spec pede; a autorização das escritas
  fica nas actions (R4), como em toda a feature 014.
- **Alternatives considered**: coluna `updated_by` (fora do escopo; quem pagou nunca muda).

## R7 — Revalidação (FR-014)

- **Decision**: criar, editar e apagar um gasto do casal revalidam `HOME_ROUTE`, `CONTROL_ROUTE` e
  `COUPLE_CONTROL_ROUTE` (todos `"page"`; `revalidatePath("/[lang]/control", "page")` não cobre a
  página aninhada). `revalidateCouplePlanPage()` e as actions do fluxo do casal que mudam o
  planejado também revalidam `COUPLE_CONTROL_ROUTE`, porque mudam os limites.
- **Rationale**: o gasto aparece no Controle do casal, na aba Casal e no Controle individual do autor.
- **Alternatives considered**: revalidar o layout `/[lang]` inteiro (custo desnecessário).

## R8 — Filtro por quem pagou (FR-010a)

- **Decision**: estado `payer: string | null` (null = Todos) no `CoupleControlDashboard` (cliente),
  aplicado antes dos filtros de categoria e parte por `filterByPayer` (`src/lib/couple-control.ts`).
  `MonthOverview` recebe os gastos já filtrados por quem pagou e categoria, e os limites do casal sem
  mudança. Na troca de idioma, o valor viaja por `useLocaleSwitchCarry("coupleControl.payer", …)`;
  um id que não é de um dos dois volta a Todos. UI: grupo de botões alternáveis (`aria-pressed`),
  "Todos" + as duas pessoas com ponto de cor e primeiro nome, alvos de 44 px (`PayerFilter`).
- **Rationale**: mesmo comportamento da parte ativa (fora do endereço, preservada no idioma).
- **Alternatives considered**: `Select` (esconde as pessoas atrás de um toque; o grupo mostra a cor
  e o nome direto, como a legenda da aba Casal).

## R9 — Atalhos da aba Casal (FR-017)

- **Decision**: `HomeShortcuts` troca `showControl` por `controlHref?: string | null` (padrão
  `CONTROL_PATH`); a aba Casal passa `planningHref={COUPLE_PLAN_PAGE_PATH}` e
  `controlHref={COUPLE_CONTROL_PATH}`.
- **Rationale**: a spec 014 escondia o atalho de Controle por não existir página do casal.

## R10 — Gasto alterado ou apagado pelo outro membro (Edge Cases)

- **Decision**: no alvo casal, o formulário de edição e o diálogo de exclusão tratam `NOT_FOUND`
  mostrando a mensagem genérica de `runAction` e chamando `router.refresh()` (via `onErrorCode`),
  para a lista atualizar.
- **Rationale**: a spec pede erro + lista atualizada; o resto da página é dado do servidor.
