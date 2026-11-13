# Quickstart: Planejamento por mês

**Feature**: `010-monthly-planning`

## Pré-requisitos

- Supabase local rodando (Docker) e `.env.test` configurado, como nas features anteriores.
- Migração aplicada: `npm run db:migrate` (dev) e `npm run db:deploy:test` (teste).
- Antes de aplicar no banco remoto: backup e confirmação de que todos os dados são de novembro de
  2026 (`SELECT MIN(created_at), MAX(created_at)` em `incomes`, `expenses`, `goals`).

## Testes automatizados

```bash
npm run test:unit          # planning-month (puro), componentes, teste da spec 010
npm run test:integration   # actions e consultas por mês, virada do mês, RLS de mês fechado
npx tsc --noEmit && npm run lint && npm run build
```

O teste rastreável à spec é `tests/unit/specs/010-monthly-planning.spec.test.ts`.

## Validação manual (`npm run dev`)

1. **Dados preservados** (FR-012/013): com um usuário que já tinha planejamento, abrir Planejamento
   e Controle — mesmos ganhos, divisões, gastos planejados, metas e limites de antes; o Planejamento
   mostra "Novembro de 2026" abaixo do título.
2. **Planejar o mês atual** (US1): cadastrar e editar um ganho e mover os sliders — tudo continua
   funcionando como antes.
3. **Virada do mês** (US2): no banco de dev, simular dezembro (ou ajustar o relógio da máquina para
   2026-12-01 no fuso de São Paulo) e abrir o Planejamento — sem ganhos, gastos e metas, divisão
   50/0/0, mensagem "Faça o planejamento de dezembro" e nada mais; o Controle registra gastos com
   Limite R$ 0,00.
4. **Mês planejado** (FR-006): cadastrar um ganho em dezembro — a mensagem some e o Controle passa a
   ter limites.
5. **Mês fechado** (US3): ainda em dezembro, conferir no banco que as linhas de novembro não mudaram;
   tentar alterar uma linha de novembro pela API do Supabase com a sessão do usuário — recusada pelo
   RLS.
6. **Idioma**: repetir 1 e 3 em `/en-US` — "November 2026" e "Plan December".
