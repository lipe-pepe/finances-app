# Data Model: Páginas do casal

Sem mudança de schema nem migration (research R6). Esta feature lê e escreve entidades que já
existem e define tipos de leitura para o Controle do casal.

## Entidades persistidas (existentes)

### CoupleActualExpense (`couple_actual_expenses`, spec 014)

| Campo | Tipo | Regra nesta feature |
|-------|------|---------------------|
| `id` | uuid | identifica o gasto nas actions de edição e exclusão |
| `coupleId` | uuid | definido pela sessão na criação; filtro obrigatório de toda escrita e leitura |
| `userId` | uuid | quem pagou = quem registrou; definido pela sessão na criação; **nunca muda** (FR-013) |
| `name` | varchar(100) | editável |
| `amount` | decimal(12,2) | editável; `> 0` e `≤ 999.999.999,99` (check do banco + schema) |
| `categoryId` | uuid | editável; categoria precisa existir |
| `spentOn` | date | editável; precisa estar no mês atual (mesmo schema do Controle) |
| `part` | `essentials` \| `free` | editável |
| `createdAt` | timestamptz | desempate da ordenação |

RLS: SELECT só para membros do casal; sem policies de escrita (escrita só pelo servidor via Prisma).

### CouplePlanning + CouplePlannedExpense + CouplePlannedGoal (spec 012)

Itens planejados do casal, sem autor (FR-003). O Controle do casal lê só os gastos planejados
(`group` = `essentials` | `free`) do planejamento **confirmado** do mês atual para os limites; as
metas não entram.

### CoupleMember / perfil

Fonte do primeiro nome e da cor de cada membro (`getCouplePlanningPeople`).

## Tipos de leitura (novos)

### CoupleControlPerson

| Campo | Tipo | Origem |
|-------|------|--------|
| `userId` | string | membro do casal |
| `firstName` | string | primeiro nome ou email (regra existente) |
| `color` | `UserColor` | cor da pessoa (spec 013) |
| `isMe` | boolean | o usuário logado vem primeiro |

### CoupleControlExpense

`ActualExpenseItem` (de `features/control/queries.ts`) com `source: "couple"` +
`paidByUserId: string` (= `CoupleActualExpense.userId`).

### CoupleControlData (retorno de `getCoupleControlData(userId, today)`)

```text
null                                   → sem casal (página redireciona à Home, aba Individual)
{ status: "unplanned" }                → casal sem planejamento confirmado no mês de `today`
{ status: "open",
  today: "YYYY-MM-DD",
  categories: CategoryOption[],
  people: [CoupleControlPerson, CoupleControlPerson],   // eu primeiro
  expenses: CoupleControlExpense[],    // do casal, mês de today, spentOn desc, createdAt desc
  presentLimitCents: number,           // essentials + free planejados
  partLimitCents: { essentials, free },
  partPercentages: { essentials, free } // % sobre presentLimitCents, somam 100 (ou 0/0)
}
```

Toda consulta parte de `getCoupleContext(userId)`; os gastos filtram por `coupleId` e pelo intervalo
do mês.

## Regras derivadas (funções puras em `src/lib/couple-control.ts`)

- `getCouplePartPercentages(partLimitCents)`: com total 0 → `{ essentials: 0, free: 0 }`; senão
  `essentials = round(100 × essentials / total)`, `free = 100 − essentials`.
- `filterByPayer(items, payerUserId | null)`: null devolve todos; senão só os de `paidByUserId`.
- `parsePayer(value, people)`: id de um dos dois membros ou null (Todos).

## Estado de interface (não persistido)

| Estado | Onde | Inicial | Persistência |
|--------|------|---------|--------------|
| parte ativa | `CoupleControlDashboard` | nenhuma | troca de idioma (`control.part`) |
| categoria | `CoupleControlDashboard` | Todos | não |
| quem pagou | `CoupleControlDashboard` | Todos (null) | troca de idioma (`coupleControl.payer`) |
| aba do planejamento do casal | endereço `?tab=` | `present` | `replaceState` |
