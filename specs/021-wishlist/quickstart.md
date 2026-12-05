# Quickstart: Lista de Desejos (021)

## Pré-requisitos

- `.env.local` aponta para o Supabase remoto. Não há Supabase local, então os testes de integração
  e de RLS e a migração não rodam nesta máquina.
- **Não** rodar `prisma migrate deploy` sem pedir. A migração `20261205000000_wishlist` é gerada
  com `prisma migrate dev --create-only` e revisada à mão.
- Categoria "Outros" presente (seed `prisma/seed.ts`).

## Testes automáticos

```bash
npx vitest run tests/unit/specs/021-wishlist.spec.test.tsx   # teste rastreável da spec
npx vitest run tests/unit                                    # unitários e componentes
npx tsc --noEmit && npm run lint
```

Os testes de integração (`tests/integration/wishlist.*.test.ts`) ficam para um ambiente com banco.

## Roteiro manual

Com dois usuários do mesmo casal (A e B) e um usuário sem parceiro (C):

1. **Cabeçalho**: em qualquer tela, os links "Planejamento" e "Lista de Desejos" levam a `/` e
   `/wishlist`, e o link atual fica marcado. Em 360 px, os links ficam numa segunda linha, sem
   rolagem horizontal.
2. **Individual (C)**:
   - Cadastrar "Camisa listrada", 120,00, sem link. Aparece no topo e o toast confirma.
   - Cadastrar outro desejo com `loja.exemplo/camisa`. Ao clicar no nome, abre
     `https://loja.exemplo/camisa` em nova aba.
   - Tentar `javascript:alert(1)`: aparece o erro no campo.
   - Editar e excluir um desejo, com confirmação.
3. **Casal sem parceiro (C)**: a aba Casal mostra o card "Você ainda não tem um parceiro" com o
   convite.
4. **Casal (A e B)**: A cadastra um desejo na aba Casal e B o vê, edita e exclui. Os desejos
   individuais de A não aparecem para B.
5. **Planejamento individual (`/planning`)**:
   - Na parte Gastos livres, abrir "Adicionar da lista de desejos" e escolher um desejo. Aparece um
     gasto livre com o nome, o valor e a categoria "Outros".
   - O desejo fica com o selo e desabilitado no seletor.
   - Excluir o gasto: o selo some.
6. **Novo planejamento individual (C, `/personal-planning/expenses`)**: escolher um desejo; ele
   entra no rascunho e fica desabilitado. Sair sem salvar mostra o aviso. Salvar faz o selo aparecer
   na `/wishlist`.
7. **Casal (`/couple-planning/expenses` e `/planning/couple`)**: o mesmo, com os desejos do casal.
   A e B tentam adicionar o mesmo desejo ao mesmo tempo: só um gasto é criado e a outra pessoa vê
   "Este desejo já está no planejamento deste mês.".
8. **Desfazer e refazer**: desfazer a parceria esconde os desejos do casal para os dois; refazer o
   casal com as mesmas pessoas faz os desejos voltarem.
9. Repetir 1, 2 e 5 no tema escuro e em en-US.
