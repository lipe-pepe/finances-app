# Contract: Server Actions

**Feature**: 020-settings-page

As actions seguem o padrão do projeto: `authenticatedAction` (sem sessão → `UNAUTHENTICATED`),
retorno `ActionResult` com `ok()` ou `fieldError(campo, chaveDeMensagem)`, e validação Zod repetida
no servidor.

## `saveCoupleSplit(input)` — `src/features/couple-settings/actions.ts`

**Input**: `{ mode: "equal" | "proportional" | "custom"; leftPercent?: number }`

| Situação | Resultado |
|---|---|
| Sem sessão | `UNAUTHENTICATED` |
| Input inválido (modo desconhecido; `leftPercent` fora de 0–100, não inteiro, ou ausente em `custom`) | `VALIDATION` com o erro nos campos `mode` ou `leftPercent` (`validation.splitModeInvalid` / `validation.splitPercentInvalid`), nada gravado |
| Usuário sem casal ativo | `fieldError("split", "couple.errors.notPaired")` |
| Válido | upsert em `couple_split_settings (couple_id, mês atual)`; em `custom`, grava `custom_user_id` = quem convidou e `custom_percent` = `leftPercent`; nos outros modos, copia a porcentagem lembrada da regra vigente; `updated_by` = usuário; revalida o layout raiz; `ok()` |

Invariantes: só grava no casal do usuário autenticado; nunca grava em meses passados.

## `dissolveCouple()` — `src/features/couple-settings/actions.ts`

**Input**: nenhum.

| Situação | Resultado |
|---|---|
| Sem sessão | `UNAUTHENTICATED` |
| Usuário sem casal ativo (inclusive se o parceiro desfez antes) | `fieldError("couple", "couple.errors.notPaired")` |
| Com casal | Em uma transação: (1) grava os snapshots das duas pessoas para os meses anteriores ao atual com a etapa Gastos salva, com a divisão de cada mês; (2) `couples.dissolved_at = now()`; (3) apaga as duas linhas de `couple_members`. Revalida o layout raiz; `ok()` |

Invariantes: só desfaz o casal do próprio usuário (FR-016); não apaga dados do casal (FR-015); não
mexe em planejamentos e gastos individuais.

## `acceptInvite(input)` — `src/features/couple/actions.ts` (contrato externo sem mudança)

A entrada, os erros e o redirecionamento continuam iguais. Muda só `acceptPartnerInvite`
(`features/couple/invites.ts`):

| Situação | Resultado |
|---|---|
| Já existe casal com o mesmo par e `dissolved_at` preenchido | recria as duas linhas de `couple_members` nesse casal, `dissolved_at = null`, apaga os `couple_share_snapshots` desse casal; devolve o `coupleId` antigo |
| Não existe casal com o par | cria o casal com `member_low_id`/`member_high_id` preenchidos (como hoje, mais o par) |

As corridas continuam tratadas como hoje: a violação de unicidade vira `already-paired`.

## Consultas (server-only)

| Função | Arquivo | Contrato |
|---|---|---|
| `getCoupleSplitRule(coupleId, month)` | `features/couple-settings/split-rule.ts` (módulo próprio, sem dependência circular) | regra vigente no mês (maior `month <= M`); sem linha → `{ mode: "proportional", customUserId: null, customPercent: null }` |
| `getCoupleSettings(userId)` | `features/couple-settings/queries.ts` | `null` sem casal; senão `{ partner, people (ordem do slider), rule (mês atual), initialLeftPercent }` |
| `getCoupleShareOfMonth(userId, month)` | `features/couple-planning/queries.ts` | casal ativo com Gastos salva no mês → cálculo ao vivo com a regra do mês; senão snapshot `(userId, month)`; senão `null` |
| `getCoupleReview`, `getCouplePlanPageData`, `getCoupleHomeMonthData`, `getCoupleControlData` | atuais | passam a dividir com `getSplitWeights(regra do mês, …)` |
