# finances

Plataforma de finanças pessoais. Ao entrar, o usuário cai na **Home** (`/pt-BR`, feature 009): o
resumo do mês escolhido num select (do primeiro mês planejado até o atual; meses passados aparecem
como FECHADO), o mesmo painel do Controle (barra por parte, Disponível, Gasto, Limite, Usado e
gráfico), o formulário de registrar gasto ao lado e atalhos para as duas partes abaixo. Num mês sem
planejamento, a Home convida a planejar. O cabeçalho tem só o nome **finances** (que leva à Home),
o seletor de idioma e o avatar. As duas partes:

- **Planejamento** (`/planning`): o usuário cadastra seus ganhos (receita total), divide a receita
  entre **Momento Presente** (gastos planejados) e **Momento Futuro** (metas) com um slider em
  duas cores (laranja e azul), com o valor de cada lado abaixo do rótulo, e acompanha alertas
  quando o planejamento é excedido. Três abas: Receita, Momento Presente e
  Momento Futuro (`?tab=present|future`).
- **Planejamento por mês** (feature 010): ganhos, divisão da receita, partes, gastos planejados e
  metas pertencem a um mês. O Planejamento edita sempre o **mês atual** (fuso `America/Sao_Paulo`)
  e mostra o nome dele abaixo do título. Um mês novo começa vazio, com a divisão padrão (50%), e
  mostra "Faça o planejamento de <mês>" até o primeiro ganho; nada é copiado do mês anterior. Meses
  fechados (anteriores ao atual) não podem ser alterados, nem pela API do Supabase (RLS). Os dados
  que existiam antes da feature foram atribuídos a novembro de 2026.
- **Partes do Momento Presente**: na aba Momento Presente, um slider com duas divisões reparte o
  Momento Presente em **Gastos Essenciais** e **Livre** (Educação saiu na feature 014; porcentagens inteiras da
  Receita que somam o Momento Presente), nas cores laranja e roxo. Um seletor mostra uma
  parte por vez (padrão Gastos Essenciais): o planejado contra o valor da parte, o alerta, a lista e
  o total; as partes excedidas aparecem como "— excedida" no seletor. O gasto planejado é criado
  na parte selecionada e não muda de parte depois. Cada gasto realizado (Controle) também tem uma
  parte. Mudar o Momento Presente na aba Receita reajusta as partes na mesma proporção.
- **Controle** (`/control`): o usuário registra os gastos que de fato fez (nome,
  valor, categoria, parte e data dentro do mês atual) e acompanha um dashboard do mês. A barra de
  uso tem um trecho por parte; ativar uma parte (na barra ou na legenda) filtra todo o dashboard.
  O resumo mostra o **Limite** (valor da parte ativa ou de todo o Momento Presente), o gasto, o
  disponível e o uso; o gráfico mostra o gasto acumulado de cada parte com a sua linha de limite.
  A seleção de categoria filtra os gastos, nunca os limites.
- **Perfil** (`/profile`): no canto direito do cabeçalho, o avatar do usuário (foto ou
  iniciais, com o contorno na cor da pessoa) abre um menu com **Perfil** e **Sair**. Na página de perfil o
  usuário vê e edita nome, sobrenome, **cor** (11 opções, padrão Azul; nunca igual à do parceiro,
  e quem aceita um convite com a mesma cor de quem convidou escolhe outra antes de aceitar) e foto (JPG, PNG ou WebP de até 2 MB); o email é exibido
  só para leitura. A **moeda** (Real brasileiro, Dólar americano, Dólar canadense, Libra esterlina
  ou Euro; padrão Real) fica num seletor próprio, sempre editável: escolher outra moeda abre um
  aviso de que nada será convertido e, ao confirmar, a troca é salva na hora.
- **Casal** (feature 011): a Home tem as abas **Casal** (coração) e **Individual** (pessoa), e
  `?view=couple` abre direto na aba Casal. Sem parceiro, a aba Casal mostra "Você ainda não tem um
  parceiro" e **Convidar parceiro**, que copia um link de convite (`/<idioma>/invite/<token>`)
  e mostra um aviso rápido. O convite vale por **7 dias** e é de **uso único**; gerar outro
  invalida o anterior. Abrir o link mostra uma tela de confirmação com as iniciais e o nome de
  quem convidou (a foto só aparece depois do casal formado): **Aceitar** forma o casal e leva à aba
  Casal; **Agora não** volta para a Home e o convite continua valendo. Abrir o link sozinho nunca
  forma casal. Deslogado, a pessoa vê o login com um aviso de convite e, depois de entrar, a tela
  de confirmação. Não dá para criar conta pelo convite (as contas são criadas pelo administrador).
  Convites inválidos, expirados ou usados, o próprio convite e quem já está em casal mostram, na
  tela do convite, só um aviso com o motivo. Com casal, a aba mostra
  os dois avatares sobrepostos e "Fulano e Ciclano" e o bloco do planejamento do casal (ver abaixo).
- **Planejamento do casal** (feature 012): na aba Casal, **Planejar** abre um fluxo de 3 etapas para
  o mês atual: **Receita** (a renda de cada pessoa, com a proporção ao vivo), **Gastos planejados**
  (essenciais e livres do Momento Presente e metas do Momento Futuro, sem Educação) e **Revisão**
  (totais, divisão proporcional à renda, alerta de "Planejado acima da renda" e **Confirmar**, que
  volta à aba Casal com **Acessar planejamento**). Nada vai ao servidor até o botão **Salvar** da
  etapa (uma ida por salvamento): adicionar, editar, apagar e **Copiar dados anteriores** (que
  substitui a lista pelo mês anterior, sem somar) só mudam a tela, e um alerta avisa sobre dados
  não salvos ao sair por um link ou fechar a aba (o botão Voltar do navegador não é interceptado).
  A renda é a mesma do Planejamento individual das duas pessoas: qualquer um dos dois edita a renda
  do outro, e vale o último que salvar. Os gastos e metas do casal não aparecem no Planejamento
  individual nem no Controle. Cada pessoa aparece na cor que escolheu no perfil (feature 013).
- **Home do casal** (feature 014): a aba Casal mostra o painel **Gastos do casal no mês**, igual ao da
  Individual, mas com as duas pessoas e **Juntos**: barra de uso, legenda que filtra (cada pessoa
  sempre com o primeiro nome), Disponível, Gasto, Limite, Usado e o gráfico acumulado com o limite
  tracejado de cada um. O limite de cada pessoa é a fatia proporcional à renda dela sobre os gastos
  essenciais e livres do planejamento confirmado do casal (as metas não entram); rendas somando zero
  dividem 50/50. Quem passa do próprio limite aparece num aviso acima do painel. O formulário
  **Registrar gasto do casal** grava o gasto para quem registrou, separado do Controle individual.
  O select de mês e o selo FECHADO ficam na linha das abas e valem para as duas. Na aba Casal só
  há o atalho "Acessar planejamento".
- **Idiomas** (feature 008): toda a interface existe em **Português (Brasil)** e **English (US)**,
  escolhidos no seletor do cabeçalho. O idioma faz parte do endereço (`/pt-BR/planning`,
  `/en-US/control`); endereços sem idioma (ex.: `/planning`) são redirecionados para o último
  idioma usado no navegador (cookie `NEXT_LOCALE`), depois o idioma do navegador e, por fim,
  pt-BR. O idioma não é salvo na conta. Idioma e moeda são independentes: os separadores seguem o
  idioma e o símbolo segue a moeda (ex.: inglês com real → `R$1,500.00`). O único texto sem
  tradução é o nome da plataforma, **finances**.

O "hoje" e o "mês atual" usam o fuso `America/Sao_Paulo`, igual no navegador e no servidor.

## Visual

- Referência aprovada: [`docs/design/redesign/`](docs/design/redesign/) (README com cores, fonte,
  ícones e layout; telas do protótipo).
- Todos os valores visuais são **tokens** em [`src/app/globals.css`](src/app/globals.css); os
  componentes usam só utilitários de token (`bg-primary`, `text-muted-foreground`,
  `bg-present`…), nunca cores escritas à mão.
- Tema claro ou escuro conforme a preferência de aparência do dispositivo.
- Cores fixas: rosa = marca e Controle; verde = Receita; laranja = Momento Presente; azul =
  Momento Futuro; vermelho = alertas.
- Fonte DM Sans (via `next/font`); telas a partir de 360 px, com alvos de toque de 44 px. No
  Controle, abaixo de 720 px, o registro de gasto abre por um botão fixo no rodapé.
- Testes de design em `tests/unit/design/`: contraste AA de todos os pares de tokens nos dois
  temas e varredura contra cores escritas à mão.

Stack: Next.js 16 (App Router) · Supabase (PostgreSQL + Auth) · Prisma 7 · React Hook Form + Zod ·
Tailwind CSS 4 + shadcn/ui · Recharts (gráfico) · Vitest.

Especificações, planos e tarefas: [`specs/`](specs/) (001: planejamento financeiro; 002: abas e
novos nomes; 003: Planejamento e Controle de gastos; 004: redesign visual).
Regras do projeto: [`.specify/memory/constitution.md`](.specify/memory/constitution.md).

## Pré-requisitos

- Node.js 22+ e npm
- Um projeto no [Supabase](https://supabase.com) para desenvolvimento
- Para os testes de integração: Docker e o Supabase CLI (`npx supabase`)

## Configuração

1. Instale as dependências (o `postinstall` gera o Prisma Client):

   ```bash
   npm install
   ```

2. Copie `.env.example` para `.env.local` e preencha:

   | Variável | Onde encontrar |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project Settings → API Keys (publishable/anon) |
   | `DATABASE_URL` | Connect → Transaction pooler (porta 6543), com `?pgbouncer=true` |
   | `DIRECT_URL` | Connect → Session pooler (porta 5432) |

   > A conexão direta (`db.<ref>.supabase.co`) só funciona com IPv6. Em redes ou no WSL sem
   > IPv6 ela falha com `P1001: Can't reach database server`; use o Session pooler.

3. Aplique o schema (tabelas, constraints e RLS) e as categorias iniciais. Rode `db:deploy` de
   novo sempre que atualizar o projeto, para aplicar migrations novas (ex.: `actual_expenses`, `profiles`, `present_parts`):

   ```bash
   npm run db:deploy
   npm run db:seed
   ```

4. **Configure o Supabase Auth no painel** (Authentication → Sign In / Providers e Sessions):
   - Desligue **"Allow new users to sign up"**: o cadastro está fora de escopo e os usuários
     são criados pelo administrador. Sem isso, qualquer pessoa poderia se cadastrar pela API.
   - Mantenha desligados **"Time-box user sessions"** e **"Inactivity timeout"**, para que o
     usuário permaneça logado até clicar em "Sair".

5. Crie os usuários em Authentication → Users → **Add user** (email e senha, com "Auto Confirm").

6. Rode o app:

   ```bash
   npm run dev   # http://localhost:3000
   ```

## Banco de dados e migrations

- O schema fica em [`prisma/schema.prisma`](prisma/schema.prisma). **Toda migração é feita com o
  Prisma Migrate** (`npm run db:migrate -- --name <nome>`); nada de SQL manual no painel nem
  migrations do Supabase CLI.
- O que o Prisma não expressa (FK para `auth.users`, `CHECK`s e políticas RLS) é escrito à mão
  dentro do arquivo `migration.sql` gerado (use `--create-only` para editar antes de aplicar).
- O Prisma ignora o RLS; por isso toda consulta a dados de usuário filtra por `userId`. O RLS
  fica habilitado como defesa extra para acessos pela API do Supabase.
- As fotos de perfil ficam no bucket **privado** `avatars` do Supabase Storage, criado com as
  políticas de acesso (cada usuário só lê e grava a própria pasta) na migração `profiles`. A
  aplicação acessa o Storage com a sessão do usuário e exibe as fotos por URL assinada de 1 hora.
- O casal (feature 011) usa as tabelas `couples`, `couple_members` (um casal por usuário) e
  `partner_invites` (só o hash SHA-256 do token é guardado). Elas só são lidas pela API do
  Supabase (RLS), e o parceiro pode ler o perfil e a foto do outro (políticas
  `profiles_select_partner` e `avatars_select_partner`). Toda escrita passa pela aplicação.
- O planejamento do casal (feature 012) usa `couple_plannings` (um por casal e mês, com os carimbos
  das etapas), `couple_expenses` e `couple_goals`, lidos só pelos membros (RLS) e gravados só pelo
  servidor. A migração também dá ao parceiro acesso à tabela `incomes` do outro (4 políticas
  `incomes_*_partner`, escrita só no mês atual); `allocations`, `expenses`, `goals` e
  `actual_expenses` continuam privadas. Salvar a Receita apaga e recria as `incomes` do mês das
  duas pessoas, então os ids mudam (um Planejamento individual aberto em outra aba pode devolver
  "não encontrado" ao editar; basta recarregar).
- Os gastos realizados do casal (feature 014) ficam em `couple_actual_expenses` (com o membro que
  registrou), lidos só pelos membros (RLS) e gravados só pelo servidor. A migração também tirou a
  parte Educação: os gastos dela e a porcentagem na divisão passaram para Gastos Essenciais, e o
  enum `present_part` ficou só com `essentials` e `free`.
- O limite do corpo das Server Actions é de 3 MB (`next.config.ts`), para caber a foto de 2 MB.

## Emails de fechamento do mês

Dois emails por mês (feature 026): **"Último dia do mês"** (lembrete de registrar os ganhos) e
**"Primeiro dia do mês"** (prévia do Fechamento). O **Supabase Cron** (`pg_cron` + `pg_net`) chama,
de hora em hora das 9h às 18h de Brasília, a rota `POST /api/cron/closing-emails` do app. A rota
decide pelo dia qual email sai, calcula a prévia com o mesmo código do Fechamento e entrega pelo
[Resend](https://resend.com). Uma tabela de envios garante no máximo um email por pessoa, tipo e mês.

1. **Resend**: crie a conta, verifique o domínio de envio e gere uma chave de API.
2. **Variáveis de ambiente** (só no servidor, veja `.env.example`):

   | Variável | O que é |
   |---|---|
   | `APP_URL` | Endereço público do app, sem barra no fim (links e logo dos emails) |
   | `RESEND_API_KEY` | Chave da API do Resend |
   | `EMAIL_FROM` | Remetente, ex.: `Duplan <fechamento@seu-dominio>` |
   | `CRON_SECRET` | Segredo da rota do cron (texto longo e aleatório) |

   Sem alguma delas, a rota responde `500 misconfigured`.
3. **Migração**: `npm run db:deploy` cria as tabelas, liga `pg_cron` e `pg_net` e agenda o job
   `closing-emails` (`0 12-21 * * *` em UTC). Aplique no banco remoto só com a decisão de quem
   administra o projeto.
4. **Segredos no Vault do Supabase** (SQL Editor). O job só chama a rota se os dois existirem:

   ```sql
   select vault.create_secret('https://<seu-dominio>/api/cron/closing-emails', 'closing_emails_url');
   select vault.create_secret('<o mesmo valor de CRON_SECRET>', 'closing_emails_secret');
   ```

5. **Conferir o job**:

   ```sql
   select jobname, schedule, active from cron.job where jobname = 'closing-emails';
   select status, return_message from cron.job_run_details order by start_time desc limit 5;
   ```

6. **Envio manual** (teste ou reenvio; `today` é opcional e só vale com o segredo):

   ```bash
   curl -X POST "$APP_URL/api/cron/closing-emails" \
     -H "Authorization: Bearer $CRON_SECRET" -H "Content-Type: application/json" \
     -d '{"today":"2026-12-31"}'   # último dia; use "2027-01-01" para o primeiro dia
   ```

   Responde `200` com `{ kind, month, sent, failed, skipped }`, ou `204` se o dia não tem email.
   Repetir a chamada não manda nada em dobro.

O descadastro vale para os dois emails: link no rodapé (página pública, sem login), botão do próprio
leitor (RFC 8058) e interruptor em Configurações › Perfil. Mais detalhes em
[`specs/026-closing-emails/quickstart.md`](specs/026-closing-emails/quickstart.md).

## Testes

```bash
npm run test:unit          # libs, schemas, componentes e o teste da spec
npm run test:integration   # Server Actions contra um banco Supabase local
npm test                   # todos
```

Os testes de integração precisam de um Supabase local:

```bash
npx supabase start                 # requer Docker; mostra URL e chaves
cp .env.test.example .env.test     # preencha as chaves exibidas pelo comando acima
npm run db:deploy:test             # aplica as migrations do Prisma no banco local
npm run db:seed:test               # categorias
npm run test:integration
```

O [`supabase/config.toml`](supabase/config.toml) já desativa o cadastro público e as migrations
do Supabase CLI no ambiente local.

## Estrutura

```text
prisma/                 schema, migrations (Prisma Migrate) e seed das categorias
src/app/[lang]/         rotas por idioma (pt-BR, en-US): / (redireciona), /control, /planning,
                        /profile e /login
src/features/<domínio>/ actions (Server Actions), schemas (Zod), consultas e componentes
                        (incomes, allocation, expenses, goals, planning, control, profile, auth)
src/lib/                dinheiro em centavos, datas (fuso da aplicação), regras de planejamento
                        e do Controle, rotas, auth, Prisma, Supabase
src/i18n/               idiomas: dicionários pt-BR/en-US, rotas com idioma, getI18n (servidor),
                        I18nProvider/useI18n (cliente) e seletor de idioma
src/proxy.ts            renovação da sessão, idioma no endereço (cookie NEXT_LOCALE) e
                        redirecionamentos de autenticação
tests/unit/             testes unitários (Vitest + Testing Library)
tests/integration/      testes de integração das Server Actions
```
