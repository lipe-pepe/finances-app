# Quickstart: validar os ajustes de interface (017)

## Pré-requisitos

- `npm install`; `.env.local` aponta para o Supabase remoto (sem banco local; não rodar migrations).
- Dois usuários formando um casal, com rendas diferentes no mês atual (ex.: 60% / 40%), o
  planejamento do casal confirmado e gastos do casal registrados pelos dois, nas duas partes.

## Testes automáticos

```bash
npx vitest run tests/unit          # unitários (inclui tests/unit/specs/ui-adjustments.test.tsx)
npx vitest run tests/unit/design   # contraste do token --spending-total
npm run lint && npx tsc --noEmit
```

Os testes de integração não rodam neste ambiente (sem banco local) e esta feature não cria nenhum.
O `getCoupleControlData` e o `getCouplePlanPageData` mudam, então os testes de integração que já
existem para eles recebem as asserções novas (`limitCents`/`percent`, `split`).

## Roteiro manual (`npm run dev`)

1. **Planejamento do casal** (`/pt-BR/planning/couple`): o título é "Planejamento do casal" e o
   subtítulo é "Novembro de 2026". No fim do Momento Presente, aparecem as duas pessoas com valor e %
   (60/40), e o mesmo no Momento Futuro. Crie um item e confira se os valores mudam e as %
   continuam. Compare com o item "Gastos do Casal" do `/planning` de cada um.
2. **Controle do casal** (`/pt-BR/control/couple`): o gráfico abre em "Quem gastou" (pessoa 1,
   pessoa 2, Juntos), igual à aba Casal da Home. Troque para "Tipo de gasto" e veja Essenciais,
   Livre e Tudo (cinza), com o endereço mudando para `?chart=type`. Recarregue e troque de idioma: a
   visão continua. Ative uma parte e "Tudo" some. Filtre quem pagou e, em "Quem gastou", só a linha
   da pessoa fica.
3. **Controle individual** (`/pt-BR/control`): a linha "Tudo" aparece e some ao ativar uma parte. A
   Home individual continua sem "Tudo".
4. **Listas do Controle**: nenhuma linha tem o nome da categoria escrito. Passe o mouse, use o Tab ou
   toque (no celular, 360 px) no ícone: o tooltip mostra a categoria.
5. **Voltar**: aparece em Planejamento, Planejamento do casal, Controle, Controle do casal e Perfil,
   e leva à Home na aba certa. Não aparece na Home, no login, no convite nem nos fluxos
   `/personal-planning/*` e `/couple-planning/*`.
6. **Logo**: no cabeçalho, no login e no convite, troque o tema do sistema (claro/escuro). Só uma
   logo aparece por vez, sem o ícone da carteira. O título da aba continua em texto.
