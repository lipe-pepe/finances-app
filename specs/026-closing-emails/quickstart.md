# Quickstart: validar os emails de fechamento (026)

## Pré-requisitos

- Banco local de testes com as migrações (`npm run db:deploy:test`) e `.env.test` preenchido.
- Para o envio real: conta no Resend com domínio verificado; em `.env.local`, `APP_URL`,
  `RESEND_API_KEY`, `EMAIL_FROM` e `CRON_SECRET`.
- No Supabase de produção: extensões `pg_cron` e `pg_net` (a migração as liga) e os segredos do
  Vault `closing_emails_url` (`${APP_URL}/api/cron/closing-emails`) e `closing_emails_secret`
  (= `CRON_SECRET`).

## 1. Testes automatizados

```bash
npm test -- closing-emails       # regras puras, conteúdo, contraste dos tokens do email
npm test -- tests/integration/closing-emails   # rota do cron, descadastro, preferência, idioma
```

Esperado: tudo verde. Cobre: 401 sem segredo; 204 fora do último dia e do dia 1; elegibilidade
(FR-001, FR-007, FR-008); prévia do casal com prioridade; valores iguais aos do Fechamento; nenhum
envio duplicado em duas chamadas; nova tentativa depois de falha; descadastro por token válido e
inválido; Server Action sem sessão.

## 2. Envio manual (ambiente local, com Resend de teste)

```bash
# Último dia de dezembro
curl -X POST "$APP_URL/api/cron/closing-emails" \
  -H "Authorization: Bearer $CRON_SECRET" -H "Content-Type: application/json" \
  -d '{"today":"2026-12-31"}'

# Dia 1 de janeiro (Fechamento de dezembro)
curl -X POST "$APP_URL/api/cron/closing-emails" \
  -H "Authorization: Bearer $CRON_SECRET" -H "Content-Type: application/json" \
  -d '{"today":"2027-01-01"}'
```

Esperado: `200` com `sent` = número de pessoas elegíveis; repetir a mesma chamada → `sent: 0`,
`skipped` = o mesmo número.

## 3. Conferência visual

- Abrir os emails no Gmail (web e celular) e no Outlook: logo clara, textos do contrato
  ([contracts/emails.md](./contracts/emails.md)), botão funcionando, rodapé com "Descadastrar".
- Bloquear imagens: aparece o nome do app no lugar da logo e o botão continua clicável.
- Leitor em modo escuro: conteúdo legível.
- Comparar com as telas EmailLastDay e EmailFirstDay do board.

## 4. Fluxos no app

- "Ver fechamento" sem sessão → login → Home no Fechamento do mês anterior, na aba da prévia.
- "Registrar ganhos" → Planejamento, aba certa, parte Receita.
- "Descadastrar" → página de confirmação sem login; Configurações › Perfil mostra o interruptor
  desligado; religar e repetir o envio manual → volta a receber.
- Usar o app em inglês, rodar o envio → email em inglês.
- Logo: login, convite e cabeçalho nos temas claro e escuro mostram a versão certa.

## 5. Agendamento no Supabase

```sql
select jobname, schedule, active from cron.job where jobname = 'closing-emails';
select status, return_message from cron.job_run_details order by start_time desc limit 5;
```

Esperado: job ativo com `0 12-21 * * *`; execuções recentes com sucesso.
