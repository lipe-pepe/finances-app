# Quickstart: validar os ajustes gerais

## Pré-requisitos

- Dependências instaladas (`npm install`) e Prisma Client gerado.
- A migração `<timestamp>_wish_categories` aplicada no banco de desenvolvimento **com autorização**
  (o `.env.local` aponta para o banco remoto). Depois, rodar `npm run db:seed`.
- Uma conta com parceiro e planejamento do mês confirmado, e uma conta sem parceiro.

## Testes automáticos

```bash
npm run test:unit
npm run lint
```

Os testes de integração (`npm run test:integration`) rodam só no ambiente com `.env.test`. Os que
importam aqui são `wishlist.actions` e `wishlist.migration`.

## Roteiro manual (`npm run dev`)

| # | Passos | Esperado | Spec |
|---|---|---|---|
| 1 | Abrir qualquer página logada | Links do cabeçalho sem ícone e sem linha rosa. O atual fica em negrito e com o texto em destaque | US7, FR-001/002 |
| 2 | Clicar no controle de tema ao lado do idioma | Cross-fade suave para o outro tema. Recarregar mantém o tema sem piscar | US3, FR-003–005 |
| 3 | Apagar `localStorage.theme` e trocar o tema do sistema | O app segue o sistema | FR-005 |
| 4 | Ativar "reduzir movimento" no sistema e trocar o tema | A troca é imediata | FR-004 |
| 5 | Em pt-BR, abrir "Registrar gasto" na Home, em `/control` e em `/control/couple` | A data aparece como `05/12/2026`. Digitar `03122026` vira `03/12/2026`. Salvar grava o dia 3 | US5, FR-008/009 |
| 6 | Digitar `31/02/2026` | Erro no campo e nada é salvo | FR-009 |
| 7 | Mudar para en-US e repetir o passo 5 | A data aparece como `12/05/2026` | FR-008 |
| 8 | Abrir a Home do casal e `/control/couple` | Não há botão "Juntos". Clicar numa pessoa filtra o gráfico, e clicar de novo volta ao conjunto | US6, FR-010/011 |
| 9 | Abrir `/planning`, aba Momento Presente | Não há seletor de parte. Aparecem essenciais e depois livres, cada um com o orçamento da parte | US1, FR-013 |
| 10 | Comparar formulários e itens de `/planning` com os de `/planning/couple` | São iguais. Os itens não mostram categoria nem tipo embaixo do nome | FR-014/015 |
| 11 | Em tela larga, olhar o botão "Adicionar" de cada formulário | As bordas de cima e de baixo batem com as dos campos | FR-016 |
| 12 | Olhar o título "Gastos livres" nas duas páginas e nas etapas de novo planejamento | "Adicionar da lista de desejos" fica à direita, pequeno, sem cara de botão, e claro no hover | US4, FR-017/018 |
| 13 | Em `/wishlist`, criar um desejo com a categoria "Vestuário" | Ícone de camisa com tooltip na lista. O formulário não mostra a mensagem do link | US2, FR-022/023/027/029 |
| 14 | Tentar salvar um desejo sem categoria | Erro no campo e nada é salvo | FR-022 |
| 15 | Adicionar esse desejo pelo menu em `/planning` e numa etapa | O gasto livre aparece com o ícone de Vestuário | FR-024 |
| 16 | Ver um desejo criado antes da migração | Ícone de "Outros" | FR-025 |
| 17 | Ver um desejo com link | Sem sublinhado e com o ícone de link | FR-026 |
| 18 | Em `/control`, ver um gasto do casal | Coração pequeno e diferente, em rosa. O texto tem a cor da linha | FR-021 |
| 19 | Em `/control/couple`, ver "Pago por" | Mesma cor e tamanho dos textos ao lado | FR-020 |
| 20 | Passar o mouse sobre qualquer ícone de categoria | Aparece o tooltip e o cursor não vira mãozinha | FR-028 |
| 21 | Repetir 1, 9, 12 e 13 a 360 px e nos dois temas | Sem rolagem horizontal, com contraste legível | FR-031 |
