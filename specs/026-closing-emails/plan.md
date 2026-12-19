# Implementation Plan: Emails de fechamento do mês e logo oficial

**Branch**: `026-closing-emails` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/026-closing-emails/spec.md`

## Summary

Dois emails mensais: "Último dia do mês" (lembrete de registrar os ganhos) e "Primeiro dia do mês"
(prévia do Fechamento). O **Supabase Cron** (`pg_cron` + `pg_net`) chama de hora em hora, das 9h às
18h de Brasília, uma rota protegida do app. A rota decide pelo dia de hoje qual email sai, escolhe
quem recebe (planejamento confirmado; casal com prioridade), calcula a prévia com o mesmo código do
Fechamento (spec 025), monta o HTML no tema claro e entrega pelo **Resend**. Uma tabela de envios
garante no máximo um email por pessoa, tipo e mês, e permite novas tentativas. O descadastro vale
para os dois emails: link no rodapé (página pública e um clique RFC 8058) e interruptor em
Configurações › Perfil. O app passa a guardar o último idioma usado, para os emails saírem nele. A
logo oficial clara vai para os emails; no app, confere-se que só existe a logo oficial.

## Technical Context

**Language/Version**: TypeScript 5, Node.js (runtime Node do Next.js)

**Primary Dependencies**: Next.js 16.4 (App Router, Route Handlers, `after`), React 19.3
(`react-dom/server` para o HTML dos emails), Prisma 7, Supabase (Auth, Cron, `pg_net`, Vault),
Zod 4, React Hook Form, API REST do Resend via `fetch` (sem pacote novo)

**Storage**: PostgreSQL (Supabase); tabelas novas `email_preferences` e `closing_email_deliveries`

**Testing**: Vitest (unitários em `tests/unit`, integração em `tests/integration` com o banco local)

**Target Platform**: app web Next.js em servidor Node, com endereço público alcançável pelo `pg_net`;
emails para leitores web e de celular (Gmail, Outlook, Apple Mail)

**Project Type**: aplicação web (Next.js full-stack, projeto único)

**Performance Goals**: um envio mensal de cada tipo para toda a base em menos de 1 minuto por
execução na escala atual; nenhuma página do app fica mais lenta (gravação do idioma em `after()`)

**Constraints**: agendamento obrigatoriamente no Supabase (restrição do usuário); limite do Resend
(plano grátis: 3.000 emails por mês, 2 requisições por segundo, por isso o envio é sequencial com
pausa); emails com estilos inline e sem variáveis CSS

**Scale/Scope**: centenas de usuários; 2 emails por pessoa por mês; 2 rotas de API, 1 página
pública, 1 card em Configurações, 1 parâmetro novo na Home, 1 migração

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Situação | Como |
|-----------|----------|------|
| I. Idioma no código | ✅ | Identificadores em inglês (`closing-emails`, `email_preferences`, `ClosingEmailKind`); comentários em português |
| II. Testes obrigatórios | ✅ | Unitários: `resolveClosingEmailJob`, `pickClosingEmailView`, conteúdo por idioma e tipo, `isEmailLinkPath`, tokens do email (iguais ao tema e com contraste AA), `AppLogo`. Integração: rota do cron (401, 204, envio, sem duplicata, nova tentativa), `POST /api/unsubscribe/[token]`, página de descadastro, Server Action da preferência (sem sessão), `saveLastLocale`, migração e RLS. Teste rastreável à spec listado no `tasks.md` |
| III. SSR primeiro | ✅ | Página de descadastro e card de Configurações renderizados no servidor; o único Client Component novo é o interruptor (formulário RHF), com `"use client"` justificado |
| IV. React Hook Form | ✅ | Interruptor "Receber emails de fechamento do mês" com RHF; validação Zod repetida na Server Action |
| V. Supabase, Prisma, Auth | ✅ | Migração pelo Prisma Migrate, com SQL manual para RLS, extensões e o job do `pg_cron`; RLS nas duas tabelas novas; `auth.users` só lido, nunca alterado; consultas filtradas pelo `userId` da sessão, ou pelo token no descadastro; chaves (`RESEND_API_KEY`, `CRON_SECRET`) só no servidor |
| VI. Design system e acessibilidade | ⚠️ justificado | No app, só tokens. **Emails**: os leitores não leem variáveis CSS, então os valores do tema claro ficam repetidos num módulo único de tokens do email, com teste que confere a igualdade com `globals.css` e o contraste AA (ver Complexity Tracking). Emails só no tema claro por pedido da spec; telas novas do app (descadastro, card) nos dois temas, a partir de 360 px, alvos de 44 px |

**Divergências registradas**:
- A spec 008 dizia que o banco nunca guarda o idioma; a Clarification Q3 desta spec muda isso
  (research R10).
- Casal desfeito: a prévia do casal só sai no casal ativo (research R4; Edge Cases da spec
  ajustados).

**Gate pós-design**: reavaliado depois da Fase 1, sem violações novas.

## Project Structure

### Documentation (this feature)

```text
specs/026-closing-emails/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── endpoints.md
│   └── emails.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma                                  # enums e modelos novos
└── migrations/2026122xxxxxxx_closing_emails/      # tabelas, RLS, pg_cron/pg_net, job

public/email/logo-bright.png                       # cópia reduzida da logo clara (R7)

src/
├── app/
│   ├── api/
│   │   ├── cron/closing-emails/route.ts           # POST do Supabase Cron
│   │   └── unsubscribe/[token]/route.ts           # POST um clique (RFC 8058)
│   └── [lang]/
│       ├── page.tsx                               # Home aceita ?month=
│       ├── layout.tsx                             # grava o último idioma em after()
│       ├── unsubscribe/[token]/page.tsx           # página pública de descadastro
│       └── settings/profile/page.tsx              # card "Emails"
├── features/closing-emails/
│   ├── email-theme.ts                             # tokens do tema claro para email
│   ├── components/                                # ClosingEmailLayout, LastDayEmail, FirstDayEmail
│   ├── render.ts                                  # HTML + texto puro
│   ├── sender.ts                                  # EmailSender + implementação Resend
│   ├── recipients.ts                              # consultas de elegibilidade (server-only)
│   ├── deliveries.ts                              # reserva e registro de envios
│   ├── run-job.ts                                 # orquestra um job (usado pela rota)
│   ├── preferences.ts                             # leitura/gravação de email_preferences
│   ├── actions.ts                                 # updateClosingEmailsPreference
│   └── components/closing-emails-toggle.tsx       # interruptor (client, RHF)
├── lib/
│   ├── closing-emails.ts                          # regras puras (job do dia, aba, conteúdo)
│   ├── auth-redirect.ts                           # caminho público + isEmailLinkPath
│   └── app-routes.ts                              # UNSUBSCRIBE_PATH, helpers de link
├── i18n/dictionaries/{pt-BR,en-US}.ts             # textos dos emails, da página e do card
└── proxy.ts                                       # matcher exclui api/; next com query

tests/
├── unit/closing-emails*.test.ts
└── integration/closing-emails*.test.ts
```

**Structure Decision**: projeto único Next.js, seguindo o padrão `src/features/<feature>` +
`src/lib` para regras puras, como as specs anteriores. As rotas de API ficam fora do `[lang]` e do
proxy.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Valores de cor e fonte escritos à mão em `email-theme.ts` (Princípio VI) | Leitores de email não leem variáveis CSS nem o `globals.css` | Usar os tokens do app não funciona no Gmail/Outlook. O módulo é único, só para emails, e um teste garante que os valores são iguais aos do tema claro |
