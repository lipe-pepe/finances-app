# Contract: rotas, navegação e actions

Os caminhos abaixo vêm depois do idioma (`/pt-BR`, `/en-US`).

## Páginas

| Rota | `view` | Outros parâmetros | Link atual do cabeçalho | Contexto |
|---|---|---|---|---|
| `/` | sim | — | nenhum | aba |
| `/planning` | sim | `tab` = `income` \| `present` \| `future` (casal: só os dois últimos) | Planejamento | aba |
| `/control` | sim | `chart` = `people` \| `type` (só casal) | Controle | aba |
| `/lists` | sim | `#pending`, `#wish`, `#goal` | Listas | aba |
| `/couple-planning/*` | não | — | Planejamento | casal |
| `/personal-planning/*` | não | — | Planejamento | individual |
| `/settings/profile` | não | — | nenhum | individual |
| `/settings/couple` | não | — | nenhum | casal |
| `/login`, `/invite/*` | não | — | sem cabeçalho | marca |
| `/planning/couple`, `/control/couple` | — | — | — | **removidas** (404) |

Trocar a aba altera só `view`, sem recarregar e sem nova entrada no histórico.

## Destinos

| Origem | Destino |
|---|---|
| Links do cabeçalho e logo | a página, com a `view` do contexto atual |
| "Voltar" de `/planning` e `/control` | `/?view=<aba atual>` |
| "Voltar" das Configurações | `/?view=individual` (sem mudança) |
| Atalhos da Home | `/planning` e `/control` com a aba da Home |
| "Planejar" da Home, aba Individual | sem casal → `/personal-planning`; casal não confirmado → `/couple-planning`; confirmado → `/planning?view=individual` |
| Aviso de planejamento individual pendente | `/planning?view=individual` |
| Fluxo do casal já confirmado (guarda ou `ALREADY_CONFIRMED`) | `/planning?view=couple` |
| Fluxo individual já confirmado (guarda ou `ALREADY_CONFIRMED`) | `/planning?view=individual` |
| Fim dos fluxos | Home na aba do fluxo (sem mudança) |

## Server Actions

Entradas, saídas, validação e autorização não mudam. Só muda a revalidação:

| Antes | Depois |
|---|---|
| `/[lang]/planning/couple` | `/[lang]/planning` |
| `/[lang]/control/couple` | `/[lang]/control` |

Toda action que revalidava uma rota do casal MUST revalidar a rota correspondente da coluna "Depois".
