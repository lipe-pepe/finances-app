# Data Model: Configurações (Perfil e Casal)

**Feature**: 020-settings-page | **Date**: 2026-12-04

Migração: `prisma/migrations/20261204000000_couple_settings/` (Prisma Migrate, com o SQL manual de
backfill, CHECK e RLS).

## Couple (alterada) — `couples`

| Campo | Tipo | Regra |
|---|---|---|
| `memberLowId` / `member_low_id` | uuid, nulo só em dados antigos inválidos | o menor dos dois `user_id` do casal |
| `memberHighId` / `member_high_id` | uuid, idem | o maior dos dois `user_id` |
| `dissolvedAt` / `dissolved_at` | timestamptz, nulo | preenchido quando a parceria é desfeita; nulo = ativo |

- `UNIQUE (member_low_id, member_high_id)`: cada par de pessoas tem no máximo um casal (R3).
- `CHECK (member_low_id < member_high_id)`.
- Backfill: para cada casal com exatamente 2 linhas em `couple_members`, `least`/`greatest` dos
  dois ids.
- Novas relações: `splitSettings CoupleSplitSetting[]` e `shareSnapshots CoupleShareSnapshot[]`.

**Estados**:

```text
ativo (2 membros, dissolved_at nulo)
  ──desfazer──▶ desfeito (0 membros, dissolved_at preenchido, dados guardados)
  ◀──convite aceito entre as mesmas duas pessoas── (membros recriados, dissolved_at nulo,
                                                    snapshots do casal apagados)
```

Uma pessoa de um casal desfeito pode entrar em outro casal (com outro par) a qualquer momento.

## CoupleMember (sem mudança de schema) — `couple_members`

Continua sendo a fonte do vínculo **ativo** (e de `public.my_couple_id()`). Desfazer apaga as duas
linhas do casal; refazer cria as duas de novo, com um `joined_at` novo.

## CoupleSplitSetting (nova) — `couple_split_settings`

Divisão do casal valendo a partir de um mês (FR-017 a FR-027, R5).

| Campo | Tipo | Regra |
|---|---|---|
| `coupleId` / `couple_id` | uuid, FK `couples` (cascade) | parte da chave |
| `month` | date | dia 1 do mês a partir do qual vale; parte da chave |
| `mode` | enum `couple_split_mode` (`equal`, `proportional`, `custom`) | obrigatório |
| `customUserId` / `custom_user_id` | uuid, nulo | pessoa dona de `custom_percent`; deve ser membro do par |
| `customPercent` / `custom_percent` | smallint, nulo | 0 a 100: a parte da pessoa `custom_user_id` |
| `updatedBy` / `updated_by` | uuid | quem salvou por último |
| `updatedAt` / `updated_at` | timestamptz | `@updatedAt` |

- Chave: `(couple_id, month)`.
- `CHECK (custom_percent BETWEEN 0 AND 100)`.
- `CHECK ((custom_user_id IS NULL) = (custom_percent IS NULL))`.
- `CHECK (mode <> 'custom' OR custom_percent IS NOT NULL)`.
- Divisão do mês M = a linha com o maior `month <= M`; sem linha, `proportional`.
- Salvar = upsert em `(couple_id, mês atual)`; a última gravação do mês vale para o mês inteiro.
- Ao salvar um modo diferente de `custom`, a porcentagem lembrada (a da linha vigente) é copiada.
- RLS: habilitado; `SELECT` para `couple_id = public.my_couple_id()`; sem políticas de escrita
  (só o servidor grava pelo Prisma, filtrando pelo casal do usuário autenticado).

## CoupleShareSnapshot (nova) — `couple_share_snapshots`

Parte congelada de uma pessoa nos gastos do casal num mês anterior ao fim da parceria (FR-015a, R6).

| Campo | Tipo | Regra |
|---|---|---|
| `userId` / `user_id` | uuid | parte da chave |
| `month` | date | dia 1; parte da chave |
| `coupleId` / `couple_id` | uuid, FK `couples` (cascade) | casal de origem |
| `essentials` | Decimal(12,2) | parte nos gastos essenciais do casal |
| `free` | Decimal(12,2) | parte nos gastos livres |
| `goals` | Decimal(12,2) | parte nas metas |
| `createdAt` / `created_at` | timestamptz | |

- Chave: `(user_id, month)`; índice em `couple_id`.
- `CHECK` de valores não negativos.
- Criados ao desfazer, para as duas pessoas, em todo mês anterior ao mês atual cuja etapa Gastos do
  casal esteja salva, com a divisão daquele mês.
- Apagados quando o mesmo casal é refeito.
- RLS: habilitado; `SELECT` para `user_id = auth.uid()`; sem políticas de escrita.

## Tipos de domínio (código)

- `CoupleSplitMode = "equal" | "proportional" | "custom"`.
- `CoupleSplitRule = { mode; customUserId: string | null; customPercent: number | null }`.
- `SplitPerson = { incomeCents: number; weight?: number }`: o peso divide o planejado; sem peso,
  vale a renda (comportamento atual).
- `getSplitWeights(rule, { firstId, secondId, firstIncomeCents, secondIncomeCents })` →
  `{ first: number; second: number }`.

## Validação (cliente e servidor)

`coupleSplitSchema` (Zod, `features/couple-settings/schemas.ts`):

- `mode`: um dos três valores.
- `leftPercent`: inteiro de 0 a 100, obrigatório quando `mode = "custom"`; é a porcentagem da
  pessoa da esquerda do slider (quem convidou). O servidor a converte para `custom_user_id` +
  `custom_percent` usando a ordem do casal ativo.
