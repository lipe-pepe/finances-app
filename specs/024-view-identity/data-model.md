# Data Model: Identidade do casal e do individual

Nenhuma tabela, coluna, enum ou política muda. A única alteração no banco são três linhas novas.

## Category (existente)

| Campo | Regra |
|---|---|
| `id` | UUID gerado pelo banco |
| `name` | Único, até 60 caracteres; é a chave que liga a categoria a ícone, cor e tradução |

Linhas novas, pela migração `20261208000000_new_categories` e pelo seed, ambos idempotentes:

| `name` | Chave no código | pt-BR | en-US | Ícone |
|---|---|---|---|---|
| Pets | `pets` | Pets | Pets | `PawPrint` |
| Trabalho | `work` | Trabalho | Work | `Briefcase` |
| Compras | `shopping` | Compras | Shopping | `ShoppingBag` |

Registros existentes não são reclassificados (FR-024).

## UserColor (existente)

O enum continua com as 11 opções. `yellow` e `pink` mudam só de tom, no tema; nenhum perfil é alterado
(FR-018).

## Contexto da tela (não gravado)

| Campo | Valores | Origem |
|---|---|---|
| `view` | `couple`, `individual` | `?view=` nas páginas com abas; `fixedView` nas demais |
| `accent` | `brand` ou uma `UserColor` | `couple` → `brand`; `individual` → cor do perfil logado |

Regra sem `?view=` válido: `couple` para quem tem casal, `individual` para quem não tem.

## Estados da aba "Casal" em `/planning` e `/control`

| Casal | Planejamento do mês | Conteúdo |
|---|---|---|
| Não | — | Convite para formar casal |
| Sim | Ausente ou não confirmado | Convite para planejar, com botão para `/couple-planning` |
| Sim | Confirmado | Planejamento ou controle do casal |
