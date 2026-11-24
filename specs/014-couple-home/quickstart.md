# Quickstart: Home do casal

Roteiro para validar a feature de ponta a ponta. Os contratos estão em
[contracts/](contracts/) e as regras em [data-model.md](data-model.md).

## Pré-requisitos

- Banco local com as migrações aplicadas: `npx prisma migrate dev` (inclui `20261118000000_couple_home`).
- Dois usuários (Ana e Bruno) em casal (spec 011), com cores diferentes (spec 013).
- Antes de migrar, para o passo 6: um usuário com divisão Essenciais 60%, Educação 5% e Livre 5% e
  gastos planejados e realizados em Educação.

## Testes automáticos

```bash
npx vitest run tests/unit/specs/014-couple-home.spec.test.ts
npx vitest run tests/unit/lib tests/unit/components tests/unit/design
npx vitest run tests/integration/couple-home tests/integration/home.actions.test.ts \
  tests/integration/allocation.actions.test.ts
npx vitest run   # suíte inteira antes do merge
```

## Validação manual (`npm run dev`)

1. **Painel do casal (US1)**: no fluxo do casal do mês atual, registre rendas de R$ 9.000,00 (Ana) e
   R$ 6.000,00 (Bruno) e R$ 10.000,00 em gastos essenciais e livres (mais uma meta qualquer, que não
   deve entrar no limite), e confirme. Na aba Casal: a legenda mostra "Ana 60%", "Bruno 40%" e
   "Juntos 100%", e o Limite é R$ 10.000,00. Filtrar Ana mostra R$ 6.000,00.
2. **Registrar e aviso (US2, US3)**: com Bruno, registre R$ 4.550,00 pelo formulário "Registrar
   gasto do casal". Aparece "Bruno gastou R$ 550,00 além do planejado.", e o aviso continua com a
   legenda filtrada em Ana. Com Ana, a aba mostra os mesmos totais. O gasto não aparece no Controle
   nem na aba Individual de Bruno.
3. **Celular**: em 390 px e em 360 px, o botão fixo "Registrar gasto do casal" abre o painel com o
   mesmo título, e não há rolagem horizontal.
4. **Mês e estados (US4)**: escolha um mês anterior na aba Individual e troque para Casal; o mês se
   mantém. Mês fechado planejado no casal: selo FECHADO, painel e "Ir para <mês atual>". Mês atual
   sem planejamento do casal: "Faça o planejamento de <mês>" e Planejar abre o fluxo do casal.
5. **Atalhos (US5)**: a aba Casal mostra só "Acessar planejamento"; a Individual mostra os dois.
6. **Saída de Educação (US6)**: depois da migração, o usuário do pré-requisito tem Essenciais 65% e
   Livre 5%. Os itens de Educação aparecem em Gastos Essenciais com o mesmo valor, e o slider tem um
   ponto. Nenhuma tela mostra a parte Educação; a categoria "Educação" continua nos seletores.
7. **Temas e idioma**: repita os passos 1 e 2 no tema escuro e em en-US.
8. **Acesso**: um terceiro usuário sem casal vê só o convite na aba Casal; chamar
   `createCoupleActualExpense` com ele devolve `NOT_FOUND`.
