# Contracts: Server Actions (013)

Todas seguem o `ActionResult` e o `authenticatedAction` existentes; sem sessão → `UNAUTHENTICATED`.

## `updateProfile(formData)` (alterada, `src/features/profile/actions.ts`)

Entrada (FormData): `firstName`, `lastName`, `photo`, `removePhoto` (como hoje) + **`color`**.

| Caso | Resultado |
|---|---|
| `color` ausente | Mantém a cor atual (clientes antigos). |
| `color` fora do enum | `fieldError("color", "validation.colorInvalid")`, nada gravado. |
| `color` igual à do parceiro atual (checada com trava, research R2) | `fieldError("color", "profile.color.takenByPartner")`, nada gravado (nem nome nem foto). |
| Válida | Grava junto com nome e foto; `revalidatePath(ROOT_LAYOUT_ROUTE, "layout")`. |

A checagem da cor acontece antes do upload da foto, para não subir arquivo que será descartado.

## `acceptInvite({ token, locale, color? })` (alterada, `src/features/couple/actions.ts`)

`acceptPartnerInvite(acceptorId, token, color?)` faz, dentro da transação atual, depois de
`checkInvite` e antes de criar o casal:

| Caso | Resultado |
|---|---|
| `color` presente e fora do enum | `fieldError("color", "validation.colorInvalid")`. |
| Cor final de quem aceita (a enviada, ou a atual) igual à de quem convidou | `fieldError("color", "couple.confirm.colorTaken")`; convite continua `pending`. |
| Caso válido | Grava `color` de quem aceita (se enviada), marca o convite e cria o casal; redireciona para a aba Casal como hoje. |

Os erros do convite (`invite`) continuam iguais; o cliente distingue pelo campo do erro.

## `previewPartnerInvite(userId, token)` (alterada, só leitura)

Caso válido passa a devolver `inviter: { displayName, initials, color }` e `viewerColor`.

## Testes de integração exigidos (Princípio II)

- `updateProfile`: sem sessão; grava cor; cor inválida; cor do parceiro recusada; sem casal aceita
  qualquer cor; sem `color` mantém a atual.
- `acceptInvite`: cores iguais sem `color` → recusa e convite `pending`; com cor diferente → casal
  formado e cor gravada; `color` igual à de quem convidou → recusa; cores diferentes sem `color` →
  forma o casal sem mudar cores.
