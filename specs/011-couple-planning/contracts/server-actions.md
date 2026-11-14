# Contract: Server Actions, rota de aceite e consultas

**Feature**: `011-couple-planning`

Tipos comuns: os de `specs/001-financial-planning/contracts/server-actions.md` e da feature 008.

## Server Action — `src/features/couple/actions.ts`

| Action | Entrada | Sucesso (`data`) | Erros |
|---|---|---|---|
| `createPartnerInvite()` | — | `{ token: string; expiresAt: string }` | `UNAUTHENTICATED`, `VALIDATION` (`fieldErrors.invite = ["couple.errors.alreadyPaired"]` se o usuário já tem casal), `UNKNOWN` |

Regras: `authenticatedAction`; transação que marca `pending` anteriores do usuário como `replaced` e
cria o novo (R2); devolve o token **uma única vez** (não é recuperável depois).

## Aceite — `src/features/couple/invites.ts` (`server-only`)

| Função | Retorno |
|---|---|
| `acceptPartnerInvite(acceptorId, token)` | `{ ok: true; coupleId }` ou `{ ok: false; error: InviteError }` |

Ordem e erros: research.md R4.

## Rota — `src/app/[lang]/invite/[token]/route.ts` (`GET`)

| Situação | Resposta |
|---|---|
| Sem sessão | (o proxy já redireciona) `307 → /<lang>/login?next=/invite/<token>` |
| Aceite com sucesso | `307 → /<lang>?view=couple` + `revalidatePath("/[lang]", "page")` |
| Erro | `307 → /<lang>?view=couple&invite=<InviteError>` |

Teste de integração obrigatório (endpoint): sucesso, cada `InviteError`, sem sessão, aceite
simultâneo (só um casal).

## Login com destino (`src/features/auth/actions.ts`, `src/proxy.ts`, `src/lib/auth-redirect.ts`)

- `resolveAuthRedirect`: rota protegida sem sessão → `/login?next=<rest>` **somente** quando `rest`
  casa com `^/invite/[A-Za-z0-9_-]{43}$`; demais casos como hoje.
- `signIn(input)`: aceita `next` (no objeto de entrada); se casar com a mesma regex, `redirect(next)`;
  senão `redirect(HOME_PATH)`. Qualquer outro valor é ignorado (sem redirecionamento aberto).

## Consultas — `src/features/couple/queries.ts` (`server-only`)

| Função | Retorno | Regras |
|---|---|---|
| `getCouple(userId)` | `CoupleView \| null` | membros do casal do usuário; perfis via Prisma (`where userId in …`), email do parceiro via `$queryRaw` em `auth.users` (só o id do parceiro), fotos por URL assinada com a sessão do usuário |
