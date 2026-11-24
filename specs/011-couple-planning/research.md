# Research: Planejamento de casal — convite e vínculo

**Feature**: `011-couple-planning` | **Date**: 2026-11-14

---

## R1 — Modelo do casal: `couples` + `couple_members`

**Decision**: tabela `couples` (`id`, `created_at`) e `couple_members` (`user_id` **PK**, FK para
`auth.users`; `couple_id` FK `couples ON DELETE CASCADE`; `joined_at`). A PK em `user_id` garante no
banco que cada usuário está em no máximo um casal (FR-011, SC-004), inclusive com dois aceites ao
mesmo tempo. Um `CHECK` não expressa "exatamente dois membros"; isso é garantido pela única forma de
criar o casal (R4), que insere os dois membros na mesma transação.

**Alternatives considered**: `couples(user_a_id, user_b_id)` com `UNIQUE` em cada coluna — não impede
o mesmo usuário em `user_a` de um casal e `user_b` de outro.

---

## R2 — Convite: token aleatório, só o hash no banco

**Decision**: tabela `partner_invites` (`id`, `inviter_id`, `token_hash` UNIQUE, `expires_at`,
`status` enum `pending | accepted | replaced`, `created_at`, `accepted_at`, `accepted_by`).
`createPartnerInvite()` gera 32 bytes aleatórios (`crypto.randomBytes`) em base64url (o token do
link), grava `sha256(token)` e `expires_at = now + 7 dias`, e marca os convites `pending` anteriores
do mesmo usuário como `replaced` na mesma transação (FR-006). Expirado = `expires_at <= now()` com
`status = pending` (não precisa de job).

**Rationale**: quem lê o banco não consegue montar um link válido; o token tem entropia suficiente
para não ser adivinhado; uso único e validade conforme a clarificação.

---

## R3 — Link, tela de confirmação e aceite

**Decision** (revisada em 2026-11-14, clarificação da tela de confirmação): link
`https://<origem>/<locale>/invite/<token>`, montado no cliente com `window.location.origin` e o
idioma atual. A rota passa a ser uma **página** (Server Component)
`src/app/[lang]/invite/[token]/page.tsx`, **sem efeito colateral**: chama
`previewPartnerInvite(userId, token)` (só leitura) e mostra:

- convite válido → `InviteConfirmation`: iniciais e nome de quem convidou (R10), "Aceitar" e
  "Agora não";
- convite que não vale → `InviteRefusal`: só o aviso `couple.errors.<código>` e um link para a
  Home, sem botões e sem dados de quem convidou (FR-010).

"Aceitar" chama a Server Action `acceptInvite({ token, locale })` (POST), que roda
`acceptPartnerInvite` (R4, que refaz todas as checagens) e, no sucesso, `revalidatePath` +
`redirect("/<locale>?view=couple")`; na recusa, devolve o código e a tela troca a confirmação pelo
`InviteRefusal` (cenário 8 da US2). "Agora não" é um link para a Home: o convite não muda.

Sem sessão, o proxy já redireciona rotas protegidas para o login com `?next=/invite/<token>`
(inalterado). A tela de login, com `next` de convite, mostra o aviso de convite (FR-009); `signIn`
redireciona para o `next` validado por regex — agora a página de confirmação, não mais o aceite.

O parâmetro `?invite=<código>` da Home e o alerta de recusa na aba Casal deixam de existir: a
recusa fica na tela do convite.

**Rationale**: abrir um link (prévia de app de mensagens, link enviado a uma pessoa logada,
navegação forçada por outro site) nunca forma casal; só um POST com a sessão do usuário forma
(SC-002 revisado). Server Actions têm proteção de origem do Next contra envio a partir de outro
site. A página de leitura é segura para prefetch e prévias.

**Alternatives considered**: Route Handler `GET` que aceita direto (a decisão anterior) — um link
aberto sem intenção formava casal; recusa na aba Casal com `?invite=` — a pessoa sairia da tela do
convite só para ver a mensagem; Route Handler `POST` com formulário HTML — a Server Action já dá o
POST, a proteção de origem e o redirect.

---

## R4 — Aceite atômico

**Decision**: `acceptPartnerInvite(acceptorId, token)` em `src/features/couple/invites.ts`
(`server-only`), numa transação Prisma:
1. busca o convite por `token_hash`; inexistente → `invalid`; `status ≠ pending` → `invalid`;
   `expires_at <= now` → `expired`;
2. `inviter_id = acceptorId` → `own`;
3. `couple_members` já tem o aceitante → `already-paired`; já tem quem convidou → `inviter-paired`;
4. `updateMany({ where: { id, status: "pending" }, data: { status: "accepted", acceptedBy,
   acceptedAt } })` — `count = 0` (outro aceite venceu) → `invalid`;
5. cria `couples` e os dois `couple_members`; violação da PK de `couple_members` (corrida) →
   rollback → `already-paired`.

---

## R5 — Aba Casal de verdade e abertura direta

**Decision**: `HomeViewTabs` vira abas reais com painéis: **Individual** = conteúdo atual da Home
(`HomeView` sem as abas), **Casal** = `CouplePanel`. A página Home lê `searchParams.view`
(`couple` → aba Casal; qualquer outro → Individual, FR-003). (O `searchParams.invite` previsto antes
saiu com a revisão do R3.)
A troca de aba atualiza o endereço com `history.replaceState` (`?view=couple` / sem parâmetro) para
que recarregar mantenha a aba — consistente com a aba do Planejamento (`?tab=`).

---

## R6 — Dados do casal na tela

**Decision**: `getCouple(userId)` em `src/features/couple/queries.ts` devolve `null` ou
`{ me: CouplePerson, partner: CouplePerson }` com `displayName`, `initials` e `avatarUrl` (mesmas
regras de `getProfile`, feature 005). O email do parceiro (usado quando ele não tem nome) é lido de
`auth.users` com `prisma.$queryRaw` filtrado pelo id do parceiro do próprio casal — só leitura do
schema `auth`, que não é alterado (Princípio V). A foto do parceiro usa URL assinada gerada com a
sessão do usuário logado; para isso, uma política nova em `storage.objects` permite `SELECT` no
bucket `avatars` da pasta do **parceiro** (`couple_members` dos dois com o mesmo `couple_id`).

**Rationale**: sem `service_role` (como na feature 005); o parceiro só vê o que o casal precisa.

---

## R7 — Aviso rápido (toast)

**Decision**: componente próprio mínimo `src/components/toast.tsx` (`ToastProvider` no layout raiz +
hook `useToast()`): uma mensagem por vez, `role="status"` + `aria-live="polite"`, some em 4 s, botão
de fechar com 44 px, tokens do tema. Usado pelo "Link copiado".

**Alternatives considered**: `sonner` (padrão do shadcn) — dependência nova para um único aviso;
o componente próprio é pequeno e testável.

---

## R8 — Cópia do link

**Decision**: `navigator.clipboard.writeText(url)`; se falhar (permissão, contexto inseguro), mostra
um `<input readonly>` com o link já selecionado e o texto `couple.copyFallback` (FR-005).

---

## R9 — Avatares sobrepostos e ícones das abas

**Decision**: `CoupleHeader`: dois `UserAvatar` (feature 005) `size="md"`, o segundo com margem
negativa (`-ml-3`) e anel da cor de fundo para separar (efeito sobreposto), alinhados à esquerda no
topo da aba; texto `couple.names` = "{me} e {partner}" / "{me} and {partner}". Ícones `Heart` e
`User` do lucide, só traço, `aria-hidden`, antes do texto de cada aba (FR-014).

---

## R10 — Quem convidou na tela de confirmação

**Decision**: `previewPartnerInvite` devolve `inviter: { displayName, initials }` — nome do perfil
(Prisma) ou, sem nome, o email (`$queryRaw` em `auth.users`, só leitura, como em R6). **Sem foto**:
o bucket `avatars` é privado e as políticas só liberam a própria pasta e a do parceiro
(`avatars_select_partner`); quem abre o convite ainda não é parceiro, e a aplicação não usa
`service_role`. O `UserAvatar` recebe `avatarUrl = null` e mostra as iniciais. Os dados só são
lidos para convite válido; nas recusas nada de quem convidou é carregado.

**Rationale**: decisão do usuário (2026-11-14); evita tabela e política de Storage novas só para a
prévia. A foto aparece na aba Casal depois do casal formado.

**Alternatives considered**: registrar quem abriu o convite numa tabela e liberar a foto de quem
convidou a essas pessoas por uma política de Storage — mais migração e superfície de segurança;
`service_role` para assinar a URL — proibido pela constituição.
