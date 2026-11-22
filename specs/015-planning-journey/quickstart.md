# Quickstart: validar a jornada de planejamento

**Feature**: `015-planning-journey`

## Pré-requisitos

- Banco de desenvolvimento com as migrações aplicadas: `npx prisma migrate dev`. Isso aplica
  `20261122000000_personal_plannings`.
- Três contas: **Solo** (sem casal), **Ana** e **Bruno** (casal formado, com Ana como quem
  convidou).
- `npm run dev` e o app aberto em `/pt-BR`.

## Testes automáticos

```bash
npm run test:unit          # couple-share, personal-review, planning-flow, home-view, spec 015
npm run test:integration   # actions novas, consultas alteradas, migração e RLS de personal_plannings
```

O teste da spec fica em `tests/unit/specs/015-planning-journey.spec.test.ts`.

## Cenários manuais

1. **Migração (FR-004)**: antes de migrar, uma conta tem ganhos no mês atual. Depois de migrar, a
   Home dela continua com o painel (o mês conta como confirmado).
2. **Aba inicial (US1)**: Solo abre `/` e cai na Individual. Ana abre `/` e cai na Casal. Com
   `/?view=individual`, Ana cai na Individual.
3. **Fluxo individual (US2)**: com Solo num mês sem planejamento, tocar em **Planejar** e ir a
   `/personal-planning/income`. Registrar R$ 5.000,00, pôr os sliders em Presente 70% / Livre 20% e
   **Salvar**. Registrar um essencial de R$ 2.000,00, um livre de R$ 500,00 e uma meta de
   R$ 1.000,00, e **Salvar**.
   - Esperado na Revisão: Presente reservado R$ 3.500,00; Essenciais R$ 2.500,00 (planejado
     R$ 2.000,00, sobra R$ 500,00); Livre R$ 1.000,00 (planejado R$ 500,00); Futuro R$ 1.500,00
     (planejado R$ 1.000,00).
   - **Confirmar** leva à Home Individual com o painel. A página `/planning` mostra os mesmos dados.
4. **Fluxo fechado (US6)**: com o mês de Solo confirmado, abrir `/personal-planning/expenses` leva a
   `/planning`. Com o casal confirmado, abrir `/couple-planning/income` leva a `/planning/couple`.
5. **Parte do casal (US4)**: Ana e Bruno com rendas de R$ 9.000,00 e R$ 6.000,00 e, no casal,
   essenciais R$ 6.800,00, livres R$ 520,00 e metas R$ 3.500,00, só com a etapa salva (sem
   confirmar). Em `/planning` de Ana: "Gastos do Casal" de R$ 4.080,00 (Essenciais), R$ 312,00
   (Livre) e R$ 2.100,00 (Metas), bloqueados. Em `/planning` de Bruno: R$ 2.720,00, R$ 208,00 e
   R$ 1.400,00.
6. **Aviso individual (US3)**: com o casal confirmado e Ana sem confirmação individual, a aba Casal
   de Ana mostra o aviso e a de Bruno não (supondo Bruno confirmado). O aviso leva a `/planning`. Em
   **Confirmar planejamento individual**, o aviso some.
7. **Página do casal (US6)**: em `/planning/couple`, adicionar um livre de R$ 100,00. A aba Casal da
   Home e o "Gastos do Casal" (Livre) de Ana passam a refletir o total novo.
8. **Controle (US5)**: Ana registra um gasto do casal de R$ 200,00 em Essenciais na aba Casal. Em
   `/control` de Ana, o gasto aparece com coração e "Gasto do casal", sem editar nem apagar, e soma
   nas métricas. Em `/control` de Bruno, o gasto não aparece.
9. **Visual**: repetir 3, 5 e 8 em 360 px, nos temas claro e escuro e em en-US.
