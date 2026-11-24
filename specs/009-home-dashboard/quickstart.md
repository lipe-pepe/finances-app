# Quickstart: Tela Home com o resumo do mês

**Feature**: `009-home-dashboard`

## Pré-requisitos

- Feature 010 mesclada (planejamento por mês) e migrações aplicadas no banco usado.
- Usuário com planejamento e gastos realizados no mês atual; opcionalmente dados de um mês anterior
  (inserir no banco de dev com `month` do mês anterior) para testar meses fechados.

## Testes automatizados

```bash
npm run test:unit          # HomeView, MonthOverview, PartSelect, AppHeader, auth-redirect, spec 009
npm run test:integration   # getHomeMonths, getHomeMonthData, loadHomeMonth, revalidações
npx tsc --noEmit && npm run lint && npm run build
```

Teste rastreável: `tests/unit/specs/009-home-dashboard.spec.test.ts`.

## Validação manual (`npm run dev`)

1. **Entrada** (FR-001): fazer login → cai em `/pt-BR` (Home), mês atual no select, sem FECHADO.
2. **Cabeçalho** (FR-002/003): em Planejamento, Controle e Perfil, só "finances", idioma e avatar;
   "finances" volta para a Home.
3. **Painel** (FR-009–FR-013): conferir que Disponível, Gasto, Limite e Usado batem com o Controle em
   "Todos"; ativar uma parte filtra tudo; não há lista nem filtro de categoria.
4. **Registrar** (FR-014–FR-017): registrar pela Home (desktop e 360 px) com Parte no select →
   painel atualiza e o gasto aparece no Controle; no Controle, Parte também é select.
5. **Mês fechado** (FR-008/018): escolher o mês anterior → FECHADO, aviso no lugar do formulário,
   "Ir para <mês atual>" volta; recarregar abre no mês atual.
6. **Mês sem planejamento** (FR-019): com um usuário sem ganho no mês atual → "Faça o planejamento
   de <mês>" + Planejar leva ao Planejamento; mês pulado fechado → "Este mês não foi planejado.".
7. **Atalhos e abas**: atalhos lado a lado / empilhados; Casal muda só o destaque.
8. **Idioma e tema**: repetir 1, 5 e 6 em `/en-US` e no tema escuro.
