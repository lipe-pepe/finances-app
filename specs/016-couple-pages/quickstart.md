# Quickstart: validar as páginas do casal

## Pré-requisitos

- `npm install`; `.env.local` aponta para o Supabase remoto — **não rodar migrations** (esta feature
  não tem nenhuma).
- Dois usuários formando um casal (A convidou, B aceitou), com o planejamento do casal do mês atual
  confirmado e ao menos um gasto essencial e um livre planejados.
- Um terceiro usuário C sem casal.

## Testes automatizados

```bash
npx vitest run tests/unit                 # unitários (inclui tests/unit/specs/couple-pages.test.tsx)
npx vitest run tests/integration/couple-home.actions.test.ts tests/integration/couple-control.queries.test.ts
```

Os de integração precisam de banco de teste; neste ambiente não rodam (informar no commit).

## Cenários manuais (`npm run dev`)

1. **Planejamento do casal abre** (US1, SC-001): como A, abrir `/pt-BR/planning/couple`,
   `?tab=future`, `?tab=present`, `?tab=xyz` e `?tab=future&tab=present`. Esperado: sem erro; só
   `?tab=future` abre Momento Futuro. Trocar de aba muda o endereço sem recarregar.
2. **Item do casal**: criar, editar e apagar um item em Essenciais, Livres e Metas; os totais mudam;
   como B, recarregar e ver os mesmos itens; no Planejamento individual de A, "Gastos do Casal"
   reflete a nova parte.
3. **Controle do casal** (US2, SC-002, SC-003): A registra um gasto pela aba Casal e B registra outro.
   Como A, abrir `/pt-BR/control/couple`: os dois gastos, cada um com "Pago por {nome}" e o ponto de
   cor; limite = essenciais + livres planejados; usado = soma dos dois = total da aba Casal.
4. **Filtros**: escolher B no filtro de quem pagou → só o gasto de B na lista, no resumo, nas barras
   e no gráfico, limites iguais; somar uma parte e uma categoria; trocar o idioma para en-US → parte
   e pessoa continuam; voltar a "Todos".
5. **Registrar/editar/apagar** (US3, SC-004): A registra pelo card (desktop) e pelo botão fixo
   (largura 360 px); A edita o gasto de B (valor e parte) → "Pago por B" continua; o gasto muda no
   Controle individual de B (com coração, sem lápis) e na aba Casal; A apaga o gasto → some dos três
   lugares. Valor zerado / sem categoria / data fora do mês → mesmos erros do Controle individual.
6. **Concorrência**: com a página aberta em A, B apaga um gasto; A tenta editá-lo → mensagem de erro e
   a lista atualiza.
7. **Acesso** (FR-005, FR-006): C abre `/pt-BR/control/couple` → Home na aba Individual. Num casal sem
   planejamento confirmado → convite para planejar o casal, que leva a `/pt-BR/couple-planning`.
8. **Atalhos** (US4, SC-006): na aba Casal da Home, "Acessar planejamento" → `/planning/couple` e "Ver
   controle completo" → `/control/couple`; na aba Individual, os destinos individuais.
9. **Tema e largura**: repetir 3 e 5 nos temas claro e escuro e a 360 px, sem rolagem horizontal.
