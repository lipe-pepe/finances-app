# Research: Emails de fechamento do mês e logo oficial (026)

Decisões técnicas do plano. Cada item: Decisão, Motivo, Alternativas consideradas.

## R1. Como "usar o Supabase para enviar"

- **Decisão**: o **Supabase Cron** (`pg_cron` + `pg_net`) agenda o envio e chama, por HTTP, uma
  rota protegida do app (`POST /api/cron/closing-emails`). A rota decide quem recebe, calcula a
  prévia com o código do Fechamento (spec 025), monta o HTML e entrega pelo **Resend** (API HTTP).
  Escolha do usuário no `/speckit-plan` (2026-12-19).
- **Motivo**: o Supabase não tem API para emails próprios do app; o Supabase Auth só manda os emails
  de autenticação. O agendamento fica no Supabase (restrição do usuário) e o cálculo fica no código
  TypeScript que já existe e já tem testes Vitest, então a prévia nunca diverge do Fechamento (FR-004,
  SC-003).
- **Alternativas**: Edge Function (Deno) que calcula e envia: refaria em SQL/Deno a conta do
  Fechamento, fora dos testes Vitest (rejeitada pelo usuário). Templates do Supabase Auth: não têm
  dados dinâmicos nem agendamento.

## R2. Provedor de entrega

- **Decisão**: Resend pela API REST (`POST https://api.resend.com/emails`) com `fetch`, sem pacote
  novo. A chamada fica atrás de uma interface `EmailSender` (`send(message) → { id } | erro`), com a
  implementação Resend e uma falsa para os testes.
- **Motivo**: é o provedor que a documentação do Supabase recomenda; plano grátis de 3.000 emails por
  mês; o cabeçalho `Idempotency-Key` impede envio duplicado numa nova tentativa (FR-014).
- **Alternativas**: SMTP genérico (exigiria `nodemailer`); SDK `resend` (pacote a mais só para um
  `fetch`).
- **Constituição**: o Resend é um serviço externo de entrega, não um novo banco, auth, ORM ou
  framework de testes; não exige emenda (seção "Stack Tecnológica").

## R3. Agendamento, fuso e novas tentativas

- **Decisão**: um job do `pg_cron` roda **de hora em hora das 9h às 18h de Brasília**
  (`0 12-21 * * *` em UTC; o Brasil não tem horário de verão desde 2019). A rota calcula "hoje" com
  `getToday` (fuso `APP_TIME_ZONE = America/Sao_Paulo`, já usado no app):
  - hoje é o último dia do mês → envia "Último dia do mês" do mês corrente;
  - hoje é dia 1 → envia "Primeiro dia do mês" do mês anterior;
  - outro dia → responde `204` sem fazer nada.
  Cada execução envia a quem ainda não recebeu e tenta de novo quem falhou (até 5 tentativas no dia).
  A execução das 9h faz o envio principal; as seguintes são as novas tentativas (FR-015).
- **Motivo**: um job só, sem lógica de calendário em SQL (o último dia real do mês, FR-011, sai da
  função pura do app). O envio pela manhã evita a madrugada (Assumptions da spec).
- **URL e segredo**: o job lê a URL da rota e o `CRON_SECRET` do **Supabase Vault**
  (`vault.decrypted_secrets`, nomes `closing_emails_url` e `closing_emails_secret`). Sem os dois
  segredos (ex.: banco local de testes), a função do job não faz nada. Assim a migração é igual em
  todos os ambientes.
- **Alternativas**: dois jobs, um com `L` (último dia), que o `pg_cron` não aceita; agendador do host
  (Vercel Cron), que vai contra a restrição de usar o Supabase.

## R4. Quem recebe e qual prévia (regras puras)

- **Decisão**: funções puras em `src/lib/closing-emails.ts`:
  - `resolveClosingEmailJob(today)` → `{ kind: "last_day", month } | { kind: "first_day", month } | null`.
  - `pickClosingEmailView({ coupleConfirmed, personalConfirmed })` → `"couple" | "individual" | null`:
    o casal tem prioridade (Clarifications Q1 e Q4); `null` = não envia (FR-007, FR-008).
  - `buildClosingEmailContent(...)` → assunto, título, textos, botão e URLs no idioma de quem recebe.
- **Elegibilidade no banco** (para o mês `M`): pessoas com `personal_plannings.confirmed_at` em `M`
  **ou** membros **ativos** de um casal com `couple_plannings.confirmed_at` em `M`, menos quem
  desligou a preferência e quem não tem email confirmado (`auth.users.email_confirmed_at`).
- **Casal desfeito**: a prévia do casal só sai para membros do casal **ainda ativo**. Depois de
  desfeita a parceria, os dados do casal ficam sem acesso (spec 020), e o botão abriria uma aba que a
  pessoa não vê; ela recebe então a prévia individual, se tiver, ou nenhum email. A spec foi ajustada
  (Edge Cases).
- **Valores**: individual = `computeClosingResult({ plannedCents: limits.presentLimitCents,
  spentCents: sumActualCents(actualExpenses) })` com `getHomeMonthData(userId, M, today)`; casal = o
  mesmo com `getCoupleMonthControl(userId, M)`. São as mesmas chamadas das telas
  `MonthClosingView` e `CoupleMonthClosingView`, que recebem o `userId` como parâmetro e não dependem
  da sessão.

## R5. No máximo um email por pessoa, tipo e mês

- **Decisão**: tabela `closing_email_deliveries` com chave única `(user_id, kind, month)`. Antes de
  enviar, a rota "reserva" a linha (`INSERT ... ON CONFLICT DO NOTHING` com `status = pending`, ou
  `UPDATE` de uma linha `failed` com `attempts < 5`). Só quem conseguiu a reserva envia. Sucesso →
  `sent`, `provider_message_id`, `sent_at`; erro → `failed`, `attempts + 1`, `last_error`. O Resend
  recebe `Idempotency-Key: closing/<kind>/<month>/<userId>`.
- **Linha `pending` presa** (rota caiu no meio): uma execução seguinte a trata como `failed` depois
  de 30 minutos.
- **Motivo**: duas execuções ao mesmo tempo nunca mandam em dobro (FR-014, SC-002); falhas ficam
  consultáveis (FR-015).

## R6. Montagem do HTML do email

- **Decisão**: componentes React próprios renderizados com `renderToStaticMarkup` (`react-dom/server`,
  já instalado), com estilos inline e layout em tabela, largura máxima de 600 px e fluido abaixo
  disso (SC-006). Um único layout (`ClosingEmailLayout`: logo, conteúdo, rodapé) e dois conteúdos
  (`LastDayEmail`, `FirstDayEmail`). Também sai uma versão em texto puro.
- **Cores e fontes**: os leitores de email não leem as variáveis CSS do tema. Os valores do **tema
  claro** de `globals.css` são repetidos num módulo de tokens próprio
  (`src/features/closing-emails/email-theme.ts`), o único lugar com valores escritos à mão. Um teste
  confere que esses valores são iguais aos de `globals.css` e que os pares texto/fundo passam no
  contraste AA (`src/lib/contrast.ts`). Ver "Complexity Tracking" no plano.
- **Modo escuro do leitor**: `<meta name="color-scheme" content="light">` e
  `supported-color-schemes`, mais fundos explícitos em cada bloco.
- **Alternativas**: `react-email` (dependência nova sem ganho real para dois emails); HTML em string
  (difícil de manter e de testar).
- **Ajuste na implementação**: o Next 16 recusa `react-dom/server` na camada de servidor (inclusive em
  Route Handler). Os componentes continuam em JSX, mas o HTML sai de um renderizador próprio
  (`render-markup.ts`), testado contra o `react-dom/server`. Ver as Notas da implementação do `tasks.md`.

## R7. Logo nos emails e no app

- **Decisão**: os emails usam a logo clara por URL absoluta (`${APP_URL}/email/logo-bright.png`), uma
  cópia reduzida da `public/logoBright.png` (288 × 96 px, exibida a 144 × 48 px), com
  `alt = APP_NAME`. A original tem cerca de 600 KB, pesada demais para email.
- **App**: login, convite e cabeçalho já usam `AppLogo` (spec 017), que troca `logoBright.png` e
  `logoDark.png` pelo tema. A tarefa de logo é uma conferência (busca por outras logos) mais um teste
  que garante as duas imagens em `AppLogo` (FR-023, SC-007).

## R8. Links dos botões e login

- **Decisão**:
  - "Ver fechamento" → `/<locale>/?view=<couple|individual>&month=<YYYY-MM>`. A Home passa a aceitar
    `?month=`: um mês da lista do select que já terminou abre o Fechamento dele, com os dados
    carregados no servidor (como o `previousBundle` de hoje). Um valor inválido é ignorado.
  - "Registrar ganhos" → `/<locale>/planning?view=<couple|individual>&tab=income` (só quem tem o mês
    confirmado recebe o email, e a página Planejamento é onde o mês confirmado edita a Receita).
  - Sem sessão, o proxy leva a `/login?next=<caminho com a query>`. Hoje só o link de convite vira
    `next`; a regra passa a aceitar também os dois destinos dos emails, por uma lista fechada
    (`isEmailLinkPath`: `/` e `/planning`, com query). Qualquer outro `next` continua ignorado, para
    não abrir redirecionamento para fora do app.
- **Alternativas**: aceitar qualquer caminho interno em `next` (muda a regra da spec 011 sem
  necessidade).

## R9. Descadastro

- **Decisão**:
  - Cada pessoa tem um `unsubscribe_token` (UUID aleatório, único) em `email_preferences`.
  - Página pública `/<locale>/unsubscribe/<token>`: ao abrir, desliga a preferência e mostra a
    confirmação (um toque, sem login, FR-018). Token inexistente → mensagem de link inválido com o
    caminho para Configurações, sem mudar nada (FR-019).
  - Cabeçalhos `List-Unsubscribe: <https://.../api/unsubscribe/<token>>` e
    `List-Unsubscribe-Post: List-Unsubscribe=One-Click` (RFC 8058), com a rota
    `POST /api/unsubscribe/[token]`, para o botão de descadastro do próprio Gmail/Outlook.
  - Configurações › Perfil ganha o card "Emails" com o interruptor "Receber emails de fechamento do
    mês", feito com React Hook Form e uma Server Action (Princípio IV).
- **Risco aceito**: robôs de segurança de alguns provedores abrem links e podem descadastrar sem a
  pessoa querer. É reversível em Configurações, e um botão de confirmação dobraria os toques (SC-005).
- **Alternativas**: token assinado com HMAC (sem tabela, mas sem como revogar e com mais um segredo).

## R10. Último idioma usado

- **Decisão**: `email_preferences.locale` (`pt-BR` | `en-US`, vazio até a primeira visita). O layout
  `[lang]` grava o idioma da página quando a pessoa está logada e o valor guardado é outro. A
  gravação roda em `after()`, depois da resposta, para não atrasar a página. O `userId` e o idioma
  são lidos durante a renderização (Server Components não podem ler cookies dentro de `after`).
  A página de descadastro usa esse idioma (FR-025).
- **Muda uma decisão anterior**: a spec 008 dizia que "o banco nunca guarda o idioma" (comentário em
  `src/proxy.ts`). A Clarification Q3 desta spec muda isso; o comentário será atualizado.
- **Alternativas**: gravar no proxy (escrita no banco a cada requisição).

## R11. Rotas `/api` e o proxy

- **Decisão**: as rotas novas ficam em `src/app/api/...`, fora do segmento `[lang]`. O `matcher` do
  proxy passa a excluir `api/`, para essas rotas não serem redirecionadas para um idioma nem exigirem
  sessão. A rota do cron se protege com `Authorization: Bearer <CRON_SECRET>` (comparação em tempo
  constante); a de descadastro, pelo token.

## R12. Variáveis de ambiente

- `APP_URL`: endereço público do app, para os links e a logo.
- `RESEND_API_KEY` e `EMAIL_FROM` (ex.: `Duplan <fechamento@dominio>`): entrega.
- `CRON_SECRET`: o mesmo valor guardado no Vault como `closing_emails_secret`.
- Todas só no servidor. A rota do cron responde `500` com log claro se faltar alguma.
