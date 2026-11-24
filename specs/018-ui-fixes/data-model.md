# Data Model: Correções de interface (018)

Sem tabela, coluna nem migration nova. Tudo é estado de tela.

## Estado do Controle do casal (alterado)

| Campo | Tipo | Regra |
|-------|------|-------|
| `view` | `"people" \| "type"` | Do endereço (`?chart=type`, spec 017); "people" é o padrão |
| `person` | `string \| null` | Id de um dos membros; só vale em `people`; null = casal (Juntos) |
| `activePart` | `"essentials" \| "free" \| null` | Só vale em `type` |
| `category` | id ou "Todos" | Vale nas duas visões |

Transições: trocar `view` zera `person` e `activePart`; `category` continua. Tocar na pessoa ativa ou
em Juntos zera `person`; tocar na parte ativa zera `activePart`.

Sai: o estado `payer` (filtro de quem pagou), que vira `person`.

## Resultado do `runAction` (alterado)

| Campo | Tipo | Regra |
|-------|------|-------|
| `ok` | `boolean` | |
| `messageKey` | `string \| null` | Null quando não há o que mostrar |
| `navigating` | `boolean` (novo, opcional) | `true` quando a action redirecionou e o Next já está navegando; nunca tem mensagem |

## Estado do login (alterado)

- `navigating: boolean`: começa `false`; vira `true` quando o `runAction` devolve `navigating`; o
  botão fica desabilitado em "Entrando…" enquanto `isSubmitting || navigating`.
- `passwordVisible: boolean` (no `PasswordInput`): começa `false`; não é guardado.
