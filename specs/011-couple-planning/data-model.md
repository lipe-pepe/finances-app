# Data Model: Planejamento de casal — convite e vínculo

**Feature**: `011-couple-planning` | **Date**: 2026-11-14

## Couple (nova tabela `couples`)

| Campo (Prisma) | Coluna | Tipo | Regras |
|---|---|---|---|
| `id` | `id` | `UUID`, PK | `gen_random_uuid()` |
| `createdAt` | `created_at` | `TIMESTAMPTZ(6)` | quando o casal foi formado |

## CoupleMember (nova tabela `couple_members`)

| Campo (Prisma) | Coluna | Tipo | Regras |
|---|---|---|---|
| `userId` | `user_id` | `UUID`, **PK** | FK `auth.users(id) ON DELETE CASCADE` (SQL manual); PK = no máximo um casal por usuário (FR-011) |
| `coupleId` | `couple_id` | `UUID` | FK `couples(id) ON DELETE CASCADE`; índice |
| `joinedAt` | `joined_at` | `TIMESTAMPTZ(6)` | `now()` |

Exatamente dois membros por casal: garantido por `acceptPartnerInvite` (única forma de criar), que
insere os dois na mesma transação.

## PartnerInvite (nova tabela `partner_invites`)

| Campo (Prisma) | Coluna | Tipo | Regras |
|---|---|---|---|
| `id` | `id` | `UUID`, PK | |
| `inviterId` | `inviter_id` | `UUID` | FK `auth.users(id) ON DELETE CASCADE`; índice |
| `tokenHash` | `token_hash` | `CHAR(64)`, UNIQUE | sha256 hex do token do link; o token nunca é gravado |
| `status` | `status` | enum `partner_invite_status` (`pending`, `accepted`, `replaced`) | |
| `expiresAt` | `expires_at` | `TIMESTAMPTZ(6)` | `created_at + 7 dias` (FR-007) |
| `createdAt` | `created_at` | `TIMESTAMPTZ(6)` | |
| `acceptedBy` | `accepted_by` | `UUID?` | FK `auth.users(id) ON DELETE SET NULL` |
| `acceptedAt` | `accepted_at` | `TIMESTAMPTZ(6)?` | |

Regras: no máximo um `pending` não expirado por `inviter_id` (FR-006): criar um novo marca os
anteriores `pending` como `replaced` na mesma transação; índice parcial
`UNIQUE (inviter_id) WHERE status = 'pending'` reforça no banco. Expirado = `pending` com
`expires_at <= now()`.

### Transições

```text
pending --"Aceitar" na tela de confirmação--> accepted
pending --"Agora não" / só abrir o link--> pending (sem mudança)
pending --novo convite do mesmo usuário--> replaced
pending (expires_at <= now) = expirado (recusado no aceite, sem mudar o status)
```

## RLS (SQL manual na migração)

- `couples`: `SELECT` para membros (`EXISTS couple_members WHERE couple_id = id AND user_id =
  auth.uid()`); sem INSERT/UPDATE/DELETE para `authenticated` (só o servidor cria).
- `couple_members`: `SELECT` das linhas do próprio casal; sem escrita para `authenticated`.
- `partner_invites`: `SELECT` das próprias (`inviter_id = auth.uid()`); sem escrita para
  `authenticated`.
- `profiles`: nova política `profiles_select_partner` — `SELECT` do perfil do parceiro.
- `storage.objects` (bucket `avatars`): nova política `avatars_select_partner` — `SELECT` de objetos
  na pasta do parceiro.

O Prisma ignora RLS; toda consulta filtra pelo usuário autenticado (Princípio V).

## Tipos de leitura

- `CouplePerson`: `{ userId, displayName, initials, avatarUrl }` (regras de `getProfile`, 005).
- `CoupleView`: `{ me: CouplePerson, partner: CouplePerson }` ou `null`.
- `InviteError`: `"invalid" | "expired" | "own" | "already-paired" | "inviter-paired"`.
- `InvitePreview` (tela de confirmação, research R10): `{ ok: true; inviter: { displayName,
  initials } }` ou `{ ok: false; error: InviteError }`. Sem foto e sem nenhum dado de quem convidou
  nas recusas. Nenhuma tabela ou coluna nova: a tela de confirmação só lê.
