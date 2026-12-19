# Data Model: Emails de fechamento do mês (026)

Tudo via Prisma Migrate, numa migração `2026122xxxxxxx_closing_emails` (Princípio V). SQL que o
Prisma não expressa (RLS, extensões, job do cron) vai no mesmo arquivo, editado à mão.

## Enums novos

```prisma
// Tipo de email de fechamento (feature 026)
enum ClosingEmailKind {
  last_day   // "Último dia do mês"
  first_day  // "<mês anterior> fechou!"
  @@map("closing_email_kind")
}

// Situação de um envio (feature 026, research R5)
enum ClosingEmailStatus {
  pending
  sent
  failed
  @@map("closing_email_status")
}

// Idiomas do app guardados no banco (feature 026, FR-025)
enum AppLocale {
  pt_BR @map("pt-BR")
  en_US @map("en-US")
  @@map("app_locale")
}
```

## EmailPreference (`email_preferences`)

Uma linha por pessoa, criada sob demanda (upsert): na primeira visita depois desta feature (gravação
do idioma), ao mudar a preferência ou no primeiro envio. **Sem linha = emails ligados e idioma
vazio.** Fica fora de `profiles` porque nem toda pessoa tem linha em `profiles`.

| Campo | Tipo | Regra |
|-------|------|-------|
| `user_id` | uuid, PK, FK `auth.users` `ON DELETE CASCADE` | dono |
| `closing_emails_enabled` | boolean, padrão `true` | FR-020; desligado pelo descadastro (FR-018) |
| `unsubscribe_token` | uuid, único, padrão `gen_random_uuid()` | link do rodapé (FR-019) |
| `locale` | `app_locale`, opcional | último idioma usado (FR-025) |
| `updated_at` | timestamptz | `@updatedAt` |

- **RLS**: ligado; política `SELECT` só da própria linha (`user_id = auth.uid()`). Toda escrita é
  feita no servidor pelo Prisma, filtrada pelo usuário da sessão, ou, no descadastro, pelo token.
- **Transições**: `enabled = true` ⇄ `false` (link do email → `false`; Configurações → qualquer um).
  A mudança vale a partir do próximo envio (FR-022).

## ClosingEmailDelivery (`closing_email_deliveries`)

Um registro por pessoa, tipo e mês de referência. Garante o "no máximo um" (FR-014) e guarda as
falhas (FR-015).

| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | uuid, PK | |
| `user_id` | uuid, FK `auth.users` `ON DELETE CASCADE` | quem recebe |
| `kind` | `closing_email_kind` | |
| `month` | date (dia 1) | `last_day`: o mês que está acabando; `first_day`: o mês que fechou |
| `view` | `closing_view` (enum da spec 025: `individual`, `couple`) | aba da prévia e dos botões (R4) |
| `status` | `closing_email_status` | ver transições |
| `attempts` | int, padrão 0 | no máximo 5 |
| `last_error` | text, opcional | mensagem do provedor, sem dados pessoais |
| `provider_message_id` | text, opcional | id do Resend |
| `sent_at` | timestamptz, opcional | |
| `created_at`, `updated_at` | timestamptz | |

- **Únicos**: `(user_id, kind, month)`.
- **Índice**: `(kind, month, status)` para as novas tentativas.
- **RLS**: ligado, sem política para `authenticated` (só o servidor lê e grava). O registro não é
  mostrado à pessoa.
- **Transições**:

```text
(nenhuma) --reserva--> pending --ok--> sent            (fim)
                           \--erro--> failed --reserva (attempts < 5)--> pending
pending parado há mais de 30 min --> tratado como failed na execução seguinte
```

## Dados lidos (já existem)

- `auth.users`: `id`, `email`, `email_confirmed_at` (só leitura, por SQL no Prisma; o schema `auth`
  não muda).
- `profiles`: `first_name` (saudação), `currency` (formatação dos valores).
- `personal_plannings.confirmed_at` e `couple_plannings.confirmed_at` no mês (elegibilidade, R4).
- `couple_members` (só guarda o casal atual de cada pessoa; ter a linha = casal ativo): a prévia do casal só sai no casal ativo.
- Valores da prévia: `getHomeMonthData` e `getCoupleMonthControl` (R4).

## Tipos de domínio (sem tabela)

```ts
type ClosingEmailJob = { kind: "last_day" | "first_day"; month: string /* YYYY-MM-01 */ };

type ClosingEmailRecipient = {
  userId: string;
  email: string;
  firstName: string | null;
  locale: "pt-BR" | "en-US";      // locale guardado ou pt-BR (FR-013)
  currency: Currency;
  view: "couple" | "individual";  // pickClosingEmailView (R4)
  unsubscribeToken: string;
};

type ClosingEmailPreview = ClosingResult & { view: "couple" | "individual" }; // só first_day
```
