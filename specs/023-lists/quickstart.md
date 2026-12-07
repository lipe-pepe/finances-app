# Quickstart: validar a feature 023-lists

## Pré-requisitos

- Branch `023-lists`, `npm install` feito.
- **Não há Supabase local.** O `.env.local` aponta para o banco remoto. A migração
  `20261207000000_lists` **não** é aplicada sem pedir ao usuário, e os testes de integração não
  rodam aqui.

## Verificação local (sem banco)

```bash
npx prisma validate
npx prisma generate
# Conferir que o SQL escrito à mão bate com o schema: o diff do schema anterior (git) para o novo
# deve listar as mesmas mudanças da migração (renomes aparecem como drop/create no diff do Prisma;
# a migração usa RENAME para preservar os dados)
OLD_SCHEMA="$(mktemp --suffix=.prisma)"
git show main:prisma/schema.prisma > "$OLD_SCHEMA"
npx prisma migrate diff --from-schema-datamodel "$OLD_SCHEMA" \
  --to-schema-datamodel prisma/schema.prisma --script
npx tsc --noEmit
npm run lint
npx vitest run tests/unit
```

Esperado: tudo verde. Os testes unitários novos incluem:

- `tests/unit/specs/023-lists.spec.test.tsx` (teste rastreável da spec)
- `tests/unit/schemas/lists.schemas.test.ts`: schema por tipo; meta sem URL e com categoria
  opcional; `refineListItemIds`; `listItemTotalCents`
- componentes `list-picker`, `list-item-form`, `list-item-list`, `planned-item-form` (prefill e
  chip), `planned-item-list` ("Total"), `goal-composer`, `app-header` ("Listas")

## Integração (quando houver banco de teste)

```bash
npx vitest run tests/integration/lists.* tests/integration/*planning.actions.test.ts tests/integration/goals*
```

Cobrem:

- as actions de lista, com e sem sessão, com item alheio, com item de outro tipo e sem casal
- `addListItemToPlanning`: pendência vira essencial, desejo vira livre, meta é recusada
- `createGoal` e `createCouplePlannedItem` com `listItemId`: grava o total, recusa repetição
- as etapas: o tipo por grupo e o total das metas copiadas
- o RLS das tabelas renomeadas
- a migração: desejos antigos com `kind = 'wish'`, CHECKs novos, `SET NULL` em metas

## Roteiro manual (`npm run dev`)

1. Cabeçalho mostra **Listas**. `/pt-BR/wishlist?view=couple` redireciona para
   `/pt-BR/lists?view=couple`.
2. Aba Individual: três seções na ordem Pendências, Desejos, Metas, com as descrições e os
   placeholders de [contracts/ui.md](contracts/ui.md). Desejos antigos estão na Lista de Desejos.
3. Cadastrar "Conserto do carro", R$ 800, Transporte, `mecanica.com` em Pendências e "Apartamento",
   R$ 300.000, sem categoria, em Metas. A meta não tem campo de link e o valor diz "Valor total".
4. `/planning` → Momento Presente → "Adicionar da lista de pendências" → escolher "Conserto do
   carro": aparece em Gastos essenciais com a categoria Transporte. A pendência ganha o selo na
   página Listas e fica desabilitada no seletor.
5. `/planning` → Momento Futuro → "Adicionar da lista de metas" → "Apartamento":
   - o formulário fica com o nome, o valor vazio e com foco, e o chip "Da Lista de Metas";
   - salvar sem valor mostra erro;
   - digitar 1.500 e salvar mostra "Total: R$ 300.000,00" abaixo do nome.
6. Editar o valor total da meta na lista para R$ 350.000: o "Total" da meta continua
   R$ 300.000,00. Excluir o item da lista: o "Total" continua.
7. Repetir 4 e 5 em `/planning/couple` e nas etapas `/personal-planning/expenses` e
   `/couple-planning/expenses`. Nas etapas, "Copiar dados anteriores" mantém o "Total" e o
   vínculo das metas.
8. Os três seletores têm o mesmo ícone de lista. Em 360 px, nos temas claro e escuro, não há
   rolagem horizontal.
