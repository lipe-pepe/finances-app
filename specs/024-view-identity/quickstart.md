# Quickstart: validar a feature 024

## Pré-requisitos

- `npm install` e Prisma Client gerado.
- Migração `20261208000000_new_categories` aplicada **com autorização** (o `.env.local` aponta para o banco
  remoto), com `npm run db:deploy`. O `npm run db:seed` também cria as categorias.
- Conta A com casal e planejamento do mês confirmado; conta B com casal sem confirmar; conta C sem casal.

## Testes automáticos

```bash
npm run test:unit
npm run lint
npm run build
```

`npm run test:integration` exige `.env.test`, migrado e com seed.

## Roteiro manual (`npm run dev`)

| # | Passos | Esperado | Spec |
|---|---|---|---|
| 1 | A: abrir `/planning?view=couple` e trocar para "Individual" | Título, conteúdo e cor mudam juntos; o endereço fica com `view=individual` | US1, US2 |
| 2 | A: recarregar em "Individual", nas quatro páginas com abas | Continua em "Individual" | FR-006 |
| 3 | A: em "Individual", abrir Momento Futuro e trocar para "Casal" | Continua no Momento Futuro, com `view` e `tab` no endereço | R3 |
| 4 | A: em cada aba, usar "Voltar", a logo e os três links | A aba é mantida | FR-005, FR-028 |
| 5 | B: abrir `/planning` e `/control` | Convite com "Planejar"; "Individual" continua acessível | FR-008 |
| 6 | C: abrir a aba "Casal" | Convite para formar casal | FR-008 |
| 7 | Abrir `/pt-BR/planning/couple` e `/pt-BR/control/couple` | 404 | FR-003 |
| 8 | A: adicionar ganho, gasto, meta e item de lista nas duas abas | Botão rosa no casal e na cor do usuário no individual | FR-011 |
| 9 | Celular, "Individual": abrir "Registrar gasto" e um diálogo de exclusão | O painel segue a cor do usuário; excluir segue vermelho | FR-010, FR-012 |
| 10 | Percorrer os dois fluxos de novo planejamento | Casal em rosa, individual na cor do usuário | FR-009 |
| 11 | `/control?view=individual` com gasto do casal | O coração continua rosa | FR-012 |
| 12 | Trocar a cor para cada uma das 11, nos dois temas | Texto dos botões legível, também no hover | FR-015 |
| 13 | Amarelo e Rosa no tema claro: avatar, botões, barras e gráfico | Tons novos com contorno fino | FR-016, FR-017, FR-027 |
| 14 | Rosa no tema escuro, alternando as abas | Dois tons de rosa distintos | FR-013 |
| 15 | 360 px: abrir o menu, navegar, trocar idioma e tema, fechar com Esc e tocando fora | Cabeçalho em uma linha; foco volta ao botão | US3 |
| 16 | Alargar a janela com o menu aberto | O menu fecha | Edge Cases |
| 17 | Home: usar os atalhos do fim em cada aba | Texto simples; abrem na mesma aba | US6 |
| 18 | Registrar gastos em Pets, Trabalho e Compras, em pt-BR e en-US | Ícone, cor e nome próprios | US5 |

Detalhes de rotas e tokens: [contracts/routes.md](contracts/routes.md) e [contracts/ui.md](contracts/ui.md).
