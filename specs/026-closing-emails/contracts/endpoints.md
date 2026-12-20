# Contratos de endpoints (026)

Todos os endpoints novos precisam de teste de integração (Princípio II), inclusive o caso sem
autorização.

## 1. `POST /api/cron/closing-emails` (Route Handler)

Chamado pelo job do Supabase Cron (`pg_net`), de hora em hora das 9h às 18h de Brasília (research R3).

**Requisição**

- Cabeçalho `Authorization: Bearer <CRON_SECRET>`, obrigatório.
- Corpo opcional (só para testes e reenvio manual): `{ "today": "YYYY-MM-DD" }`. Sem corpo, vale
  `getToday(new Date())`.

**Respostas**

| Código | Quando | Corpo |
|--------|--------|-------|
| 401 | Sem cabeçalho ou segredo errado | `{ "error": "unauthorized" }` |
| 500 | Falta variável de ambiente (`APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`) | `{ "error": "misconfigured" }` |
| 204 | Hoje não é último dia nem dia 1 | vazio |
| 200 | Rodou um job | `{ "kind": "last_day" \| "first_day", "month": "YYYY-MM-01", "sent": n, "failed": n, "skipped": n }` |

- `skipped` = já tinha `sent`, estava `pending` recente ou chegou a 5 tentativas.
- Uma falha de entrega para uma pessoa não derruba as outras; a resposta continua 200.
- Idempotente: chamar duas vezes no mesmo dia não manda nada em dobro (FR-014).

## 2. `POST /api/unsubscribe/[token]` (Route Handler)

Descadastro de um clique dos leitores de email (RFC 8058, research R9).

| Código | Quando |
|--------|--------|
| 200 | Token válido: `closing_emails_enabled = false` (idempotente) |
| 404 | Token inexistente ou fora do formato UUID; nada muda |

Sem sessão. O token é o único identificador; o corpo (`List-Unsubscribe=One-Click`) é ignorado.

## 3. Página `GET /<locale>/unsubscribe/[token]` (pública)

- Token válido → desliga a preferência e mostra "Você não vai mais receber os emails de fechamento do
  mês", com um link para Configurações (FR-018). No idioma guardado da pessoa (FR-025), ou no idioma
  do endereço quando não houver.
- Token inválido → "Este link de descadastro não é válido", com o caminho para Configurações › Perfil;
  nada muda (FR-019).
- Rota pública: entra na lista de caminhos públicos de `resolveAuthRedirect`.

## 4. Server Action `updateClosingEmailsPreference({ enabled })`

Configurações › Perfil, card "Emails" (FR-020).

- Validação Zod no servidor (`enabled: boolean`).
- Sem sessão → erro de autenticação no padrão `ActionResult` do projeto.
- Upsert em `email_preferences` filtrado pelo `userId` da sessão; revalida a rota de Configurações.

## 5. Gravação do idioma (sem endpoint)

O layout `[lang]`, com pessoa logada e idioma guardado diferente do da página, faz o upsert de
`email_preferences.locale` em `after()` (research R10). Coberto por teste de integração da função
`saveLastLocale(userId, locale)`.

## 6. Interface interna `EmailSender`

```ts
type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers: Record<string, string>; // List-Unsubscribe, List-Unsubscribe-Post
  idempotencyKey: string;          // closing/<kind>/<month>/<userId>
};
type SendResult = { ok: true; id: string } | { ok: false; error: string; retryable: boolean };
interface EmailSender { send(email: OutgoingEmail): Promise<SendResult>; }
```

A implementação Resend faz `POST https://api.resend.com/emails` com `Authorization: Bearer
<RESEND_API_KEY>`, `Idempotency-Key` e `from = EMAIL_FROM`. Os testes usam uma implementação falsa
que guarda as mensagens e pode simular falhas.
