# Contrato: Rotas e telas

**Feature**: `015-planning-journey`

Todas as rotas ficam sob `/[lang]` e exigem sessão (`requireUserId`).

## Mapa de redirecionamentos

| Rota | Sem casal | Com casal, mês não confirmado | Com casal, mês confirmado |
|---|---|---|---|
| `/personal-planning` e etapas | individual confirmado → `/planning`; senão a etapa (entrada → `resolvePlanningStep`) | → `/couple-planning` | → `/couple-planning` |
| `/couple-planning` e etapas | → Home `?view=couple` (como hoje) | a etapa (como hoje) | → `/planning/couple` |
| `/planning/couple` | → Home `?view=couple` | → `/couple-planning` | abre |
| `/planning` | abre | abre | abre |

- "Confirmado" é sempre o mês atual: `personal_plannings.confirmed_at` no individual e
  `couple_plannings.confirmed_at` no casal.
- A proteção é feita em cada `page.tsx`, e não no layout (research R4). As etapas mantêm as regras de
  ordem da spec 012 (`canOpenStep`).

## Home (`/`)

- Aba inicial: `?view=` vale; sem ele, a aba Casal com casal e a Individual sem casal.
- `UnplannedMonthCard` da aba Individual: `href` = `resolveIndividualPlanHref(...)`
  (`/personal-planning`, `/couple-planning` ou `/planning`, FR-003).
- Aba Casal:
  - `PersonalPlanningNotice` acima do painel, quando `personalPlanningPending` é verdadeiro. Texto:
    "Falta o seu planejamento individual de <mês>". Botão "Fazer planejamento individual" → `/planning`.
  - O atalho "Acessar planejamento" leva a `/planning/couple`.
- O painel da aba Individual inclui os gastos do casal do usuário (`source = "couple"`).

## Fluxo individual (`/personal-planning/*`)

O fluxo do casal serve de modelo (spec 012, design em `docs/design/new-planning/`), com estas
diferenças:

| Etapa | Conteúdo |
|---|---|
| Receita | título "Planejamento de <mês>"; subtítulo "Registre a renda que você recebeu em <mês anterior>"; um bloco de renda (sem avatar do casal, proporção ou renda do casal); `PersonalAllocationFields` com os dois sliders em modo controlado e os valores em dinheiro; rodapé com **Salvar** |
| Gastos planejados | o mesmo `ExpensesStep`, com subtítulo "Registre os seus gastos planejados para <mês>." e a action individual; "Copiar dados anteriores" copia do planejamento individual do mês anterior |
| Revisão | cards "Renda de <mês anterior>", "Divisão" (Momento Presente, partes e Momento Futuro, com % e valor), "Planejado para <mês>" por grupo, e o restante de cada momento e parte; alerta por momento ou parte acima do reservado; **Editar**, **Voltar** e **Confirmar planejamento** → Home `?view=individual` |

Como no fluxo do casal: alerta de dados não salvos (no app e no navegador), botão em carregamento e
erro mantendo os dados. `ALREADY_CONFIRMED` leva a `/planning` e `HAS_COUPLE` leva a `/couple-planning`.

## Página Planejamento (`/planning`)

- Com `hasPlanning = false`: `PlanMonthNotice` mais o botão `ConfirmPersonalPlanningButton`
  ("Confirmar planejamento individual"), com carregamento e a mensagem de `INCOME_REQUIRED`.
- Momento Presente: um `CoupleShareRow` em Gastos Essenciais e outro em Livre, quando o valor for
  maior que zero. Momento Futuro: um `CoupleShareRow` em Metas. Cada linha mostra o nome "Gastos do
  Casal", o valor, o ícone `Lock` e o texto "Vem do planejamento do casal", sem editar nem apagar.
- Totais, resumos das abas e alertas de planejado acima do limite incluem essas linhas.

## Página do casal (`/planning/couple`)

- Cabeçalho da Home, título "Planejamento do casal de <mês>".
- Abas (`SummaryTabCard`): **Momento Presente** (cartão laranja, grupos Gastos essenciais e Gastos
  livres) e **Momento Futuro** (cartão azul, grupo Metas). Não há aba Receita.
- Cada grupo: formulário de adicionar (nome, valor e categoria, obrigatória ou opcional como no
  fluxo), lista com **Editar** (nome e valor) e **Apagar** (com confirmação, `DeleteConfirmDialog`),
  e o total. Cada ação salva na hora.

## Controle (`/control`)

- A lista inclui os gastos do casal do usuário. Cada um mostra `Heart` (preenchido, token
  `text-brand`), o rótulo "Gasto do casal" e a categoria, sem editar nem apagar.
- Barras, disponível, usado e gráfico usam a soma dos gastos individuais e dos gastos do casal do
  usuário.

## Textos (i18n, `src/i18n/messages.ts`, pt-BR e en-US)

Chaves novas sob `personalPlanning.*` (fluxo e Revisão), `couplePlanPage.*` (página do casal),
`planning.coupleShare.*` (linha bloqueada), `planning.confirmIndividual*`,
`home.personalPlanningPending*` e `control.coupleExpenseLabel`.

## Acessibilidade e visual (Princípio VI)

- Todas as telas funcionam a partir de 360 px, nos temas claro e escuro, com alvos de 44 px e
  contraste AA.
- O cadeado e o coração sempre aparecem com texto, para a informação não depender só da cor. O
  coração usa o token da marca (rosa).
- Divergência registrada: o fluxo individual não tem design próprio em `docs/design/` e segue o do
  fluxo do casal sem as partes do casal.
