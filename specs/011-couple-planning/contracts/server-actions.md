# Contract: Server Actions, rota de aceite e consultas

**Feature**: `011-couple-planning`

Tipos comuns: os de `specs/001-financial-planning/contracts/server-actions.md` e da feature 008.

## Server Actions — `src/features/couple/actions.ts`

| Action | Entrada | Sucesso (`data`) | Erros |
|---|---|---|---|
| `createPartnerInvite()` | — | `{ token: string; expiresAt: string }` | `UNAUTHENTICATED`, `VALIDATION` (`fieldErrors.invite = ["couple.errors.alreadyPaired"]` se o usuário já tem casal), `UNKNOWN` |
| `acceptInvite({ token, locale })` | `token`: string; `locale` (feature 008) | — (`redirect("/<locale>?view=couple")`) | `UNAUTHENTICATED`, `VALIDATION` (`fieldErrors.invite = ["couple.errors.<código>"]`, um por `InviteError`), `UNKNOWN` |

Regras de `createPartnerInvite`: `authenticatedAction`; transação que marca `pending` anteriores do
usuário como `replaced` e cria o novo (R2); devolve o token **uma única vez**.

Regras de `acceptInvite`: `authenticatedAction`; chama `acceptPartnerInvite(userId, token)` (refaz
todas as checagens, R4); sucesso → `revalidatePath(HOME_ROUTE, "page")` e `redirect` para a aba
Casal no idioma recebido; recusa → `VALIDATION` com a chave da mensagem do código (a tela troca a
confirmação pelo aviso). É a **única** forma de formar casal (POST, com a proteção de origem das
Server Actions).

## Convite — `src/features/couple/invites.ts` (`server-only`)

| Função | Retorno |
|---|---|
| `previewPartnerInvite(viewerId, token)` | `InvitePreview` (data-model.md): `{ ok: true; inviter: { displayName; initials } }` ou `{ ok: false; error: InviteError }` |
| `acceptPartnerInvite(acceptorId, token)` | `{ ok: true; coupleId }` ou `{ ok: false; error: InviteError }` |

`previewPartnerInvite` só lê: mesmas checagens e mesma ordem do aceite (R4, passos 1–3), sem
transação nem escrita; carrega o nome de quem convidou (perfil ou email, R10) só quando o convite
vale. `acceptPartnerInvite`: ordem e erros em R4.

## Página — `src/app/[lang]/invite/[token]/page.tsx`

Substitui o Route Handler `route.ts` (removido). Server Component, **sem efeito colateral**.

| Situação | Resposta |
|---|---|
| Sem sessão | (proxy) `307 → /<lang>/login?next=/invite/<token>` |
| Convite válido | `200` com `InviteConfirmation` (iniciais, nome, "Aceitar", "Agora não") |
| Convite que não vale | `200` com `InviteRefusal` (aviso do código + link para a Home) |

Testes obrigatórios: integração de `previewPartnerInvite` (cada caso, e que nada é gravado) e de
`acceptInvite` (sucesso com redirect e `revalidatePath`, cada recusa, sem sessão, aceite
simultâneo); unitários da página (confirmação × recusa) e dos dois componentes.

## Login com destino (`src/features/auth/actions.ts`, `src/proxy.ts`, `src/lib/auth-redirect.ts`)

- `resolveAuthRedirect`: rota protegida sem sessão → `/login?next=<rest>` **somente** quando `rest`
  casa com `^/invite/[A-Za-z0-9_-]{43}$`; demais casos como hoje.
- `signIn(input)`: aceita `next` (no objeto de entrada); se casar com a mesma regex, `redirect(next)`
  (a tela de confirmação, nunca o aceite direto);
  senão `redirect(HOME_PATH)`. Qualquer outro valor é ignorado (sem redirecionamento aberto).

## Consultas — `src/features/couple/queries.ts` (`server-only`)

| Função | Retorno | Regras |
|---|---|---|
| `getCouple(userId)` | `CoupleView \| null` | membros do casal do usuário; perfis via Prisma (`where userId in …`), email do parceiro via `$queryRaw` em `auth.users` (só o id do parceiro), fotos por URL assinada com a sessão do usuário |
