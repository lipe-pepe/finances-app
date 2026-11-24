# Data Model: Cores dos usuários (013)

## Enum `UserColor` (novo, `user_color` no banco)

Valores na ordem do espectro, que é a ordem de exibição (FR-002):

| Valor | Nome pt-BR | Nome en-US |
|---|---|---|
| `red` | Vermelho | Red |
| `orange` | Laranja | Orange |
| `yellow` | Amarelo | Yellow |
| `lime` | Verde limão | Lime green |
| `green` | Verde | Green |
| `cyan` | Ciano | Cyan |
| `light_blue` | Azul claro | Light blue |
| `blue` | Azul | Blue |
| `violet` | Violeta | Violet |
| `purple` | Roxo | Purple |
| `pink` | Rosa | Pink |

## `Profile` (existente, tabela `profiles`)

| Campo | Mudança |
|---|---|
| `color` | **Novo**. `UserColor`, `NOT NULL`, padrão `blue` (FR-009). |

Regras:

- Sem linha em `profiles`, a cor lida é `blue`.
- Dentro de um casal, as duas linhas MUST ter cores diferentes. Garantido pelas Server Actions com
  trava nas duas linhas (research R2), não por constraint.
- Desfazer o casal não muda `color`.
- RLS: as políticas atuais de `profiles` continuam; a cor do parceiro e de quem convidou é lida no
  servidor pelo Prisma, filtrando pelo casal ou convite do usuário autenticado.

## Migração `20261117000000_user_colors`

1. `CREATE TYPE user_color AS ENUM (…)` na ordem acima.
2. `ALTER TABLE profiles ADD COLUMN color user_color NOT NULL DEFAULT 'blue'`.
3. Para cada casal, quem aceitou o convite (convite `accepted` entre os dois; sem convite, o membro
   com `joined_at` maior, desempate pelo maior `user_id`) recebe `yellow`:
   `INSERT INTO profiles (user_id, color, updated_at) … ON CONFLICT (user_id) DO UPDATE SET color =
   'yellow'`.

## Tipos de leitura

- `ProfileView` ganha `color: UserColor`.
- `CouplePerson` (aba Casal) ganha `firstName: string` (primeiro nome ou email) e `color`.
- `CouplePlanningPerson` ganha `color`.
- Prévia do convite (`previewPartnerInvite`, caso válido) ganha `inviter.color` e `viewerColor`.
