# Contract: Interface

**Feature**: `010-monthly-planning`

Tokens do tema, temas claro e escuro, 360 px, alvos ≥ 44 px, textos nos dois idiomas (Princípio VI,
feature 008).

## Página Planejamento (`src/app/[lang]/planning/page.tsx`)

- Título "Planejamento" e subtítulo como hoje; logo abaixo do título, o mês planejado:
  `planning.monthLabel` = "{month}" com `formatMonthLabel(mês atual)` → "Novembro de 2026" /
  "November 2026", texto secundário (`text-muted-foreground`), como o mês no Controle.
- **Mês sem planejamento** (nenhum ganho no mês atual): entre o título e as abas, um bloco
  informativo (`role="status"`), borda tracejada neutra, com o texto `planning.planMonth` →
  "Faça o planejamento de {month}" (pt-BR, mês em minúscula no meio da frase: "dezembro") /
  "Plan {month}" (en-US: "Plan December"). **Nada mais**: sem botão, sem cópia do mês anterior.
- Assim que o primeiro ganho é salvo (revalidação da página), o bloco some.
- Abas, formulários, listas, sliders e alertas: sem mudança de aparência; mostram só os dados do mês
  atual.

## Controle

Sem mudança visual. Num mês sem planejamento, Limite = R$ 0,00 e o Disponível fica negativo assim que
houver gasto (comportamento atual das regras com receita zero).

## Chaves de dicionário novas

| Chave | pt-BR | en-US |
|---|---|---|
| `planning.monthLabel` | `{month}` | `{month}` |
| `planning.planMonth` | `Faça o planejamento de {month}` | `Plan {month}` |

`planning.planMonth` é a mesma chave que a Home (feature 009) usará.
