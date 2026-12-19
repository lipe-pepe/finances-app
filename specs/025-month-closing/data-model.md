# Data Model: Fechamento do mês (025)

## Tabelas novas (Prisma + migração com RLS)

### `couple_settlements` (model `CoupleSettlement`)

Estado "acertado" do acerto de um casal num mês fechado (R5).

| Coluna | Tipo | Regras |
|---|---|---|
| `couple_id` | UUID | FK `couples.id`, ON DELETE CASCADE |
| `month` | DATE | Sempre o dia 1 do mês fechado |
| `settled_at` | TIMESTAMPTZ | DEFAULT now() |

- Chave primária: `(couple_id, month)`.
- Ter uma linha significa acertado. "Desfazer" apaga a linha.
- RLS: `SELECT` para `authenticated` com `couple_id = public.my_couple_id()`. Sem políticas de
  escrita: a escrita passa só pelas Server Actions (Prisma), que validam o casal da sessão.
- Quem marcou não é guardado nem exibido (Clarifications 2026-12-19).

### `closing_dismissals` (model `ClosingDismissal`)

Registro de que uma pessoa dispensou a faixa do começo do mês numa aba (R6).

| Coluna | Tipo | Regras |
|---|---|---|
| `user_id` | UUID | FK `auth.users.id`, ON DELETE CASCADE |
| `month` | DATE | Dia 1 do mês **fechado** cuja faixa foi dispensada |
| `view` | enum `closing_view` (`individual`, `couple`) | |
| `created_at` | TIMESTAMPTZ | DEFAULT now() |

- Chave primária: `(user_id, month, view)`. Gravar de novo não falha (upsert).
- RLS: `SELECT` para `authenticated` com `user_id = auth.uid()`. A escrita passa só pela Server Action.

## Tipos derivados (não guardados)

### `ClosingResult` (`src/lib/month-closing.ts`)

```text
{ kind: "saved" | "exact" | "over"; amountCents: number; plannedCents; spentCents; usedPercent: number | null }
```

- `saved`: gasto < planejado, amount = planejado − gasto.
- `exact`: gasto = planejado, amount = 0.
- `over`: gasto > planejado, amount = gasto − planejado.
- `usedPercent` = round(gasto / planejado × 100), ou null com planejado 0.

### `CoupleSettlementResult` (`src/lib/couple-settlement.ts`)

```text
SettlementPerson = { userId; firstName; percent; limitCents; spentCents }
Line = { fromUserId; toUserId; excessCents; owedCents }   // "<to> gastou E além…" → devido de <from>
Result =
  | { kind: "none" }
  | { kind: "zeroed"; lines: Line[] }
  | { kind: "debt"; debtorId; creditorId; amountCents; lines: Line[] }
```

- excesso(p) = max(0, spent − limit).
- devido(from → to) = roundHalfUp(excesso(to) × percent(from) / 100).
- net = devido(A→B) − devido(B→A). Se net > 0, A deve a B. Se net < 0, B deve a A. Se net = 0 e há
  linhas, `zeroed`. Sem linhas, `none`.

### `ClosingPerson` (aba Casal, "Cada um na sua parte")

Primeiro nome, cor, `percent`, `limitCents`, `spentCents` e `deltaCents` (positivo = além, negativo =
abaixo). Vem de `CoupleControlPerson` mais a soma dos gastos do mês por quem pagou.

## Tipos ampliados

### `HomeMonthBundle` (`src/features/home/queries.ts`)

```text
{
  individual: HomeMonthData;            // já existe
  couple: CoupleHomeMonthData | null;   // já existe
  coupleClosing: CoupleMonthControl | null;   // novo: só em mês fechado com o planejamento do casal confirmado
  settled: boolean;                     // novo: existe linha em couple_settlements para o mês
}
```

### `CoupleMonthControl` (`src/features/couple-control/queries.ts`)

O mesmo formato do `CoupleControlData` "open", sem `today`, com `month` e para qualquer mês. Ele vem
de `getCoupleMonthControl(userId, month)`, e o Controle do casal passa a usá-lo com o mês corrente.

### `HomeClosingFlags` (página da Home → `HomeShell`)

```text
{
  autoClosing: { individual: boolean; couple: boolean };     // shouldOpenClosing por aba (R6)
  currentPlanned: { individual: boolean; couple: boolean };  // FR-030
  previousMonth: string;                                     // "YYYY-MM-01"
}
```

## Transições de estado

- **Acerto**: `pendente` (sem linha) → Marcar → `acertado` (com linha) → Desfazer → `pendente`.
  Só vale quando o resultado é `debt`. Qualquer membro do casal faz as duas transições.
- **Faixa**: visível (regra R6 verdadeira) → Dispensar → oculta para a pessoa e a aba naquele mês.
  Ela também some quando o planejamento do mês corrente da aba é confirmado (`currentConfirmed`).

## Validações

- `month` das actions: formato "YYYY-MM-01", mês fechado (anterior ao corrente) e, no casal, dentro
  da lista de meses do usuário.
- Marcar acertado: casal existente, planejamento do casal do mês confirmado e resultado `debt`. Caso
  contrário, `NOT_FOUND`.
- Dispensar: `month` igual ao mês anterior ao corrente e `view` válida.
- Gastos (R7): qualquer edição ou exclusão com `spentOn` anterior ao mês corrente responde `CLOSED_MONTH`.
