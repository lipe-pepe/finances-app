# Quickstart: validar o Fechamento do mês (025)

## Pré-requisitos

- Banco de teste no ar e `.env.test` configurado (como nas features anteriores).
- `npx prisma migrate dev` aplica as migrações novas (`couple_settlements`, `closing_dismissals`).

## Testes automáticos

```bash
npx vitest run tests/unit/lib/couple-settlement.test.ts tests/unit/lib/month-closing.test.ts
npx vitest run tests/unit/components/month-closing*.test.tsx tests/unit/components/settlement-card.test.tsx
npx vitest run tests/integration/month-closing.actions.test.ts tests/integration/month-closing.rls.test.ts
npx vitest run tests/integration/control.actions.test.ts tests/integration/couple-home.actions.test.ts   # CLOSED_MONTH
npx vitest run   # suíte inteira antes de mesclar
```

Esperado: tudo verde. Os casos de `couple-settlement` cobrem só um passou, os dois passaram
(compensação), ninguém passou, valores que se anulam, parte 0% e arredondamento (SC-003).

## Validação manual (`npm run dev`)

Para simular a virada do mês, use dados de teste num mês anterior ao corrente (seed ou registros
criados com `spent_on` no mês passado).

1. **US1, Individual**: com o planejamento individual confirmado no mês passado e gastos abaixo do
   planejado, abra a Home e escolha o mês passado no select.
   - Esperado: "Fechamento de <mês>", o total, "Você economizou R$ X…", Planejado, Gasto e Usado, o
     gráfico e a lista sem editar nem apagar.
   - Escolha o mês corrente: a Home normal.
2. **Select (FR-001)**: o select começa no mês do cadastro.
3. **US2, Casal**: com um casal de 60/40 em que só uma pessoa passou da parte, abra a aba Casal do
   mês passado.
   - Esperado: "Cada um na sua parte" e "<devedor> deve R$ X a <credor>", com X = excesso × 60%.
4. **US3**: toque em "Marcar como acertado".
   - Esperado: o card fica discreto e mostra "<devedor> pagou R$ X a <credor>".
   - Entre com a outra conta: o mesmo estado. "Desfazer" volta.
5. **US4**: com o mês passado planejado e o corrente sem planejamento, abra a Home.
   - Esperado: o Fechamento do mês passado com a faixa. "Dispensar" leva ao mês corrente, e a faixa
     não volta após recarregar nem em outro navegador.
   - Confirme o planejamento do mês corrente numa aba: essa aba passa a abrir no mês corrente, e a
     outra aba não muda.
6. **US5**: troque categoria, parte e, no casal, "Quem gastou" ou "Tipo de gasto".
   - Esperado: gráfico, resumo, lista e "Total dos gastos exibidos" mudam juntos.
7. **US6 / FR-030**: num mês fechado sem planejamento, só a mensagem e o botão "Planejar <mês novo>".
   Com o mês corrente já planejado, sem o botão.
8. **FR-004**: tente editar um gasto do mês passado pela action. Esperado: `CLOSED_MONTH`.
9. Repita os passos 1, 3 e 5 no tema escuro e com 360 px de largura.
