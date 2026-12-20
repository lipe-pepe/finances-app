# Contrato de conteúdo dos emails (026)

Referência visual: board "Finanças Pessoais — Redesign", Rodada 9, telas **EmailLastDay** e
**EmailFirstDay**. Sempre o tema claro (FR-012). Textos em `pt-BR` abaixo; `en-US` tem as mesmas
chaves no dicionário (FR-013). `<mês>` = nome do mês no idioma de quem recebe, com inicial maiúscula
no começo da frase.

## Estrutura comum (`ClosingEmailLayout`)

1. Logo clara (`${APP_URL}/email/logo-bright.png`, 144 × 48, `alt = APP_NAME`), à esquerda.
2. Conteúdo do email (abaixo).
3. Rodapé: "Você recebe este email porque usa o <APP_NAME> para planejar o seu mês." +
   link "Descadastrar" (`${APP_URL}/<locale>/unsubscribe/<token>`) + link "Configurações".
4. Cabeçalhos: `List-Unsubscribe: <${APP_URL}/api/unsubscribe/<token>>`,
   `List-Unsubscribe-Post: List-Unsubscribe=One-Click`.

Largura máxima de 600 px, fluida abaixo disso; legível com imagens bloqueadas (FR-016). Versão em
texto puro com o mesmo conteúdo e as URLs por extenso.

## Email "Último dia do mês" (`last_day`)

| Parte | pt-BR |
|-------|-------|
| Assunto e título | `Último dia de <mês>! Hora de fechar o mês` |
| Saudação | `Oi, <primeiro nome>!` (sem nome: `Oi!`) |
| Texto | `Antes de <mês> acabar, confira se todos os seus ganhos do mês estão registrados. Assim o seu Fechamento sai completo.` (aba Casal: `os ganhos de vocês` / `o Fechamento de vocês`) |
| Botão | `Registrar ganhos` → `${APP_URL}/<locale>/planning?view=<view>&tab=income` |

## Email "Primeiro dia do mês" (`first_day`)

| Parte | pt-BR |
|-------|-------|
| Assunto e título | `<Mês anterior> fechou! Seu Fechamento está pronto` |
| Saudação | igual ao anterior |
| Prévia, economizou | individual `Você economizou R$ X`; casal `Vocês economizaram R$ X` (estilo positivo, ícone ✓ em texto) |
| Prévia, passou | `R$ X além do planejado` (estilo de alerta, com o texto "Atenção:" antes) |
| Prévia, exato | `Você gastou exatamente o planejado` / `Vocês gastaram exatamente o planejado` |
| Linha de apoio | `Planejado R$ P · Gasto R$ G` |
| Botão | `Ver fechamento` → `${APP_URL}/<locale>/?view=<view>&month=<YYYY-MM>` |

- `R$ X` = `amountCents` de `computeClosingResult`, formatado na moeda do perfil de quem recebe
  (FR-004).
- A cor nunca é a única pista: positivo e alerta têm texto próprio (FR-005).

## Dados que o email pode conter (FR-017)

Só: primeiro nome, mês, valores da prévia (resultado, planejado, gasto) e os links. Nenhum nome de
gasto, categoria, parceiro ou valor de outra pessoa.
