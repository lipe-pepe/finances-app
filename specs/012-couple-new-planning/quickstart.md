# Quickstart: validar o novo planejamento do casal

**Feature**: `012-couple-new-planning` | Contratos: [server-actions.md](./contracts/server-actions.md),
[ui.md](./contracts/ui.md) | Dados: [data-model.md](./data-model.md)

## Pré-requisitos

- Banco de teste configurado (`.env.test`) e migrações aplicadas: `npm run db:deploy:test`.
- Dois usuários com casal formado (spec 011) — os testes de integração criam os seus; para testar à
  mão, use dois navegadores (ou uma janela anônima) com os dois usuários.

## Testes automatizados

```bash
npm run test:unit          # couple-split, couple-planning-step, schemas, etapas, stepper, guard, spec 012
npm run test:integration   # actions, consultas, RLS de incomes do parceiro e das tabelas novas
npm run lint
```

Esperado: tudo verde; o teste da spec é `tests/unit/specs/012-couple-new-planning.spec.test.ts`.

## Roteiro manual (`npm run dev`)

1. **Entrada** — Home, aba Casal: abaixo do casal aparece "Faça o planejamento de <mês atual>" e
   **Planejar**. Tocar leva a `/couple-planning/income`.
2. **Receita** — adicionar ganhos para as duas pessoas (ex.: R$ 9.000 e R$ 6.000): totais, barra e
   legenda "60% · R$ 9.000,00" / "40% · R$ 6.000,00" mudam na hora, sem requisição (aba Rede do
   navegador vazia). Editar só Nome e Valor; Apagar. Salvar com renda zero → mensagem, nada salvo.
3. **Não salvos** — com um item novo, clicar no logo do cabeçalho → alerta do app (cancelar fica;
   confirmar sai). Recarregar a aba → alerta nativo. Sem alterações → nenhum alerta.
4. **Salvar** — botão em carregamento, depois `/couple-planning/expenses`, etapa 1 com check. No
   Planejamento individual de cada pessoa, os ganhos do mês são os mesmos.
5. **Gastos planejados** — essenciais R$ 6.800, livres R$ 520, metas R$ 3.500 (uma meta sem
   categoria → alvo cinza). Não há botões Pendências / Lista de desejos / Metas do casal.
   Salvar → Revisão.
6. **Revisão** — Ana 60%, parte R$ 6.492,00, restante R$ 2.508,00; Bruno 40%, R$ 4.328,00,
   R$ 1.672,00. Subir uma meta até passar da renda → alerta "Planejado acima da renda" e restante
   negativo em vermelho com "−". **Confirmar planejamento** → Home na aba Casal com **Acessar
   planejamento**.
7. **Mês seguinte** (ajustar a data do sistema ou usar os testes) — "Copiar dados anteriores" troca
   cada lista pelos itens do mês anterior; sem dados → aviso.
8. **Os dois ao mesmo tempo** — com a etapa aberta nos dois navegadores, salvar em um e depois no
   outro: vale o último.
9. **Acesso** — um terceiro usuário sem casal que abre `/couple-planning/review` vai para a aba
   Casal da Home.
10. **Visual** — 360 px sem rolagem horizontal; temas claro e escuro; avatares e barra em cinza.
