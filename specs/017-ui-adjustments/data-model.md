# Data Model: Ajustes de interface (017)

Sem tabela, coluna nem migration nova. Tudo é calculado na leitura ou é estado de tela.

## CouplePlanSplit (novo, em `CouplePlanPageData`)

Divisão do total de cada aba da página de Planejamento do casal entre as duas pessoas (FR-002 a
FR-005, research R1).

| Campo | Tipo | Regra |
|-------|------|-------|
| `people` | `[CouplePlanSplitPerson, CouplePlanSplitPerson]` | Usuário logado primeiro |
| `CouplePlanSplitPerson.userId` | `string` | Membro do casal |
| `CouplePlanSplitPerson.firstName` | `string` | Primeiro nome, ou o email sem nome (como hoje) |
| `CouplePlanSplitPerson.color` | `UserColor` | Cor da pessoa; nunca aparece sem o nome |
| `CouplePlanSplitPerson.isMe` | `boolean` | |
| `CouplePlanSplitPerson.percent` | `number` | Inteiro 0–100; as duas somam 100; renda zero → 50/50 |
| `CouplePlanSplitPerson.presentCents` | `number` | Parte em essenciais + parte em livres (`getCoupleShare`) |
| `CouplePlanSplitPerson.futureCents` | `number` | Parte nas metas (`getCoupleShare`) |

Invariantes: `people[0].presentCents + people[1].presentCents = essentialsCents + freeCents` e
`people[0].futureCents + people[1].futureCents = goalsCents` (o centavo que sobra fica com quem
aceitou o convite, como em `getCoupleLimits`).

## CoupleControlPerson (alterado)

Campos novos, para o gráfico "Quem gastou" (FR-008, research R4):

| Campo | Tipo | Regra |
|-------|------|-------|
| `percent` | `number` | Mesma porcentagem da aba Casal da Home |
| `limitCents` | `number` | `getCoupleLimits` sobre `presentLimitCents`; os dois somam `presentLimitCents` |

## CoupleChartView (novo, estado de tela)

- Valores: `"people"` (Quem gastou, o padrão) e `"type"` (Tipo de gasto).
- No endereço: `?chart=type`. Sem o parâmetro, ou com qualquer outro valor, vale `people`.
- Não é gravado no banco.

## Série "Tudo" (nova, derivada)

- `total` em cada ponto do gráfico por parte = `essentials + free` do dia (acumulado); `null` quando
  as duas partes são `null`.
- Limite = `partLimitCents.essentials + partLimitCents.free` (o limite do Momento Presente).
- Só aparece sem parte ativa e quando o painel pede (`showTotal`): no Controle individual e no
  Controle do casal na visão "Tipo de gasto".
