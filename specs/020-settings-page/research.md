# Research: Configurações (Perfil e Casal)

**Feature**: 020-settings-page | **Date**: 2026-12-04

Não havia "NEEDS CLARIFICATION" no contexto técnico. As decisões abaixo resolvem como encaixar a
spec no código que já existe.

## R1. Rotas da página de Configurações

**Decision**: uma rota por seção: `/[lang]/settings/profile` e `/[lang]/settings/couple`.
`/[lang]/settings` redireciona para `/settings/profile`. As duas páginas usam um Server Component
comum, `SettingsShell`, que recebe a seção ativa (`active: "profile" | "couple"`) e desenha o
cabeçalho, o título e o menu lateral. O item ativo leva `aria-current="page"` e um indicador
visual além da cor (barra lateral e peso da fonte).

**Rationale**: o link direto para cada seção (FR-004) vem de graça. Cada página só lê os dados da
própria seção (o Perfil não precisa do casal e vice-versa). Como a seção ativa chega por prop, o
menu continua sendo Server Component, sem `usePathname` e sem novo `"use client"` (Princípio III).

**Alternatives considered**: (a) uma página só com `?section=couple`: carregaria os dados das duas
seções ou exigiria condicionais na página. (b) um `layout.tsx` com menu cliente usando
`usePathname`: acrescenta um Client Component só para destacar o item ativo.

## R2. Endereço antigo `/profile`

**Decision**: redirecionar em `next.config.ts` (`redirects()`), de `/:lang/profile` para
`/:lang/settings/profile`, com `permanent: true` (308). A pasta `src/app/[lang]/profile` é
removida. `/profile` sem idioma passa antes pelo proxy, que acrescenta o idioma, e depois cai no
redirect.

**Rationale**: os redirects do `next.config` rodam antes do proxy e sem renderizar nada. Uma página
que só chama `redirect()` seria código a mais para o mesmo efeito. Quem não tem sessão segue para o
login pelo proxy, já no endereço novo.

**Alternatives considered**: manter `profile/page.tsx` chamando `permanentRedirect` (funciona, mas
deixa uma rota fantasma); tratar no `proxy.ts` (mistura uma regra de rota com sessão e idioma).

## R3. Como desfazer a parceria sem perder os dados (FR-013 a FR-015)

**Decision**: desfazer = apagar as duas linhas de `couple_members` do casal e gravar
`couples.dissolved_at`. A linha de `couples` e tudo o que pende dela (planejamentos, gastos, metas,
gastos realizados, divisão) continua no banco. `couples` ganha o par de membros em colunas próprias,
`member_low_id` e `member_high_id` (os dois ids em ordem crescente), com `UNIQUE` no par. A migração
preenche o par dos casais que já existem a partir de `couple_members`.

**Rationale**: o RLS de todas as tabelas do casal já usa `public.my_couple_id()`, que lê
`couple_members`. Sem as linhas de membro, ninguém lê mais nada, e nenhuma política muda. Como o
`user_id` é a chave de `couple_members`, as duas pessoas ficam livres para formar outro casal. O par
guardado em `couples` é o que permite achar o casal antigo na volta (R4). Com o `UNIQUE`, cada par
de pessoas tem no máximo um casal na vida toda.

**Alternatives considered**: (a) uma coluna `left_at` em `couple_members`: o `user_id` é a chave,
então uma pessoa não poderia ter um membro antigo e um novo ao mesmo tempo; trocar a chave mexeria
em todo o RLS. (b) apagar o casal: contraria a clarificação Q1 = C.

## R4. Refazer o casal com a mesma pessoa

**Decision**: em `acceptPartnerInvite`, na mesma transação de hoje, antes de criar o casal procurar
`couples` pelo par (`member_low_id`, `member_high_id`). Se existir e estiver desfeito, recriar as
duas linhas de `couple_members` nesse casal, limpar `dissolved_at` e apagar os snapshots de "Gastos
do Casal" desse casal (R6). Se não existir, criar o casal como hoje, já com o par preenchido. A
ordem convidou/aceitou continua vindo do convite aceito mais recente (`getCoupleContext`), então ela
pode se inverter na volta.

**Rationale**: reaproveita o único caminho que forma casais (FR-008 da spec 011). A inversão da
ordem não muda a porcentagem personalizada, porque ela é guardada por pessoa (R5, FR-023a). Só muda
quem recebe o centavo que sobra, que a spec atribui a quem aceitou.

**Alternatives considered**: um botão "reativar casal" separado: exigiria outro fluxo de aceite e
outra tela.

## R5. Onde e como guardar a divisão do casal (FR-017 a FR-027)

**Decision**: tabela nova `couple_split_settings`, com uma linha por casal e por mês em que a divisão
foi salva: `couple_id`, `month` (dia 1), `mode` (enum `couple_split_mode`: `equal`, `proportional`,
`custom`), `custom_user_id` e `custom_percent` (a porcentagem dessa pessoa; a da outra é
`100 - custom_percent`). A divisão de um mês M é a linha com o maior `month <= M`. Sem linha, vale
`proportional`. Salvar faz upsert na linha do mês atual (`currentPlanningMonthDate`), e a última
gravação do mês vale para o mês inteiro. `custom_user_id` e `custom_percent` são copiados para a
nova linha mesmo quando o modo salvo não é `custom`, para lembrar a última porcentagem (FR-023).

**Rationale**: atende a Q2 = B (meses passados mantêm a divisão que valia neles) com uma leitura
indexada por `(couple_id, month)`. Os meses de antes da feature não têm linha e continuam
proporcionais (FR-019). Guardar a porcentagem ligada ao `user_id`, e não a "quem convidou", atende
a FR-023a.

**Alternatives considered**: (a) colunas em `couples` (só a divisão atual): perderia o histórico
exigido por Q2. (b) colunas em `couple_plannings`: um mês sem planejamento do casal não teria
divisão, e o casal pode trocar a divisão antes de planejar o mês.

## R6. "Gastos do Casal" congelados depois de desfeita a parceria (FR-015a)

**Decision**: tabela nova `couple_share_snapshots`, com chave `(user_id, month)`, e `couple_id`,
`essentials`, `free` e `goals` em `Decimal(12,2)`. Ao desfazer, na mesma transação, calcular a parte
de cada uma das duas pessoas em cada mês anterior ao mês atual que tenha a etapa Gastos salva, usando
a divisão daquele mês (R5), e gravar os snapshots. `getCoupleShareOfMonth` passa a seguir esta ordem:
(1) casal ativo com a etapa Gastos salva no mês → cálculo ao vivo, como hoje; (2) senão, snapshot de
`(user_id, month)`; (3) senão, null. Ao refazer o mesmo casal (R4), os snapshots dele são apagados e
o cálculo ao vivo volta.

**Rationale**: "congelado" fica literal: nada que mude depois (renda do ex-parceiro, divisão) altera
o valor. A leitura do planejamento individual não precisa ler dados de um casal desfeito, o que
manteria a regra "sem acesso" (FR-015) só no servidor. O mês atual não ganha snapshot, então a linha
some dele em diante (FR-015a).

**Alternatives considered**: calcular na leitura a partir do casal desfeito: reabriria o acesso aos
dados do casal antigo pelo servidor e o valor poderia mudar se uma renda passada fosse editada.

## R7. Uma regra de divisão para todas as telas (FR-024 a FR-026)

**Decision**: nova função pura `lib/couple-split-rule.ts`:
`getSplitWeights(rule, { firstId, secondId, firstIncomeCents, secondIncomeCents })` devolve os pesos
de cada pessoa: `proportional` → as rendas; `equal` → 1 e 1; `custom` → `p` e `100 - p` de acordo
com `custom_user_id`. `splitCouplePlanning`, `getCoupleLimits` e `getCoupleShare` passam a dividir
pelos pesos (`SplitPerson` ganha `weight`, que vale a renda quando omitido). A renda continua sendo
usada para "sobra" e "excesso". Com soma de pesos zero, a divisão é 50/50, como hoje. Os pontos que
calculam a divisão leem a regra do mês com `getCoupleSplitRule(coupleId, month)`:

| Tela | Função hoje |
|---|---|
| Planejamento do casal › Revisão | `getCoupleReview` → `splitCouplePlanning` |
| Página do casal (planejamento livre) | `getCouplePlanPageData` → `getCoupleLimits` + `getCoupleShare` |
| Home › aba Casal | `getCoupleHomeMonthData` → `getCoupleLimits` |
| Controle do casal | `getCoupleControlData` → `getCoupleLimits` |
| Planejamento individual › "Gastos do Casal" (e o fluxo individual) | `getCoupleShareOfMonth` → `getCoupleShare` |

**Rationale**: um único ponto decide os pesos, e as invariantes atuais (partes somam o total, sobra
do centavo em `second`) continuam valendo, porque o arredondamento não muda.

**Alternatives considered**: uma função por modo em cada tela: repetiria a regra em cinco lugares.

**Fora da regra**: a barra da etapa Renda do planejamento do casal mostra a composição da renda
(quanto cada um ganha), não a divisão dos gastos, e continua proporcional à renda.

## R8. Formulário "Divisão do casal"

**Decision**: Client Component `CoupleSplitForm` com React Hook Form + Zod (`coupleSplitSchema`:
`mode` e `customPercent` inteiro de 0 a 100 do usuário logado). Opções em `RadioGroup` (componente
shadcn novo em `components/ui/radio-group.tsx`, sobre o `radix-ui` que já é dependência). O slider
usa o `Slider` existente com um thumb: o valor é a porcentagem da pessoa da esquerda (quem convidou,
`splitOrder` 1). O trilho tem as duas metades com os tokens `--user-*` de cada pessoa. Acima do
slider, o primeiro nome e a porcentagem de cada pessoa. O thumb anuncia "<nome> <p>%, <nome> <100-p>%"
via `aria-valuetext`. O botão "Salvar" fica desativado sem alteração (`isDirty`). A action converte
a porcentagem da esquerda para a do usuário que salvou. O valor inicial do slider é o
`custom_percent` lembrado ou, sem ele, a divisão efetiva do mês atual (proporcional arredondada ou
50).

**Rationale**: Princípio IV. Reusa o slider e os tokens de pessoa (Princípio VI: a cor sempre vem
com o nome).

## R9. Desfazer parceria na interface

**Decision**: Client Component `DissolveCoupleButton`: botão `variant="destructive"` com o texto
"Desfazer parceria" e ícone; `AlertDialog` existente com título, texto das consequências (R3/R4),
"Cancelar" (foco inicial, fecha com Esc) e "Desfazer parceria" (destrutivo). Ao confirmar, chama
`dissolveCouple()`; no sucesso mostra o toast "Parceria desfeita" e `router.refresh()`; no erro,
toast de erro e o diálogo fecha.

**Rationale**: padrões de diálogo e toast que o app já usa; o foco inicial em Cancelar evita
confirmação acidental (SC-005).

## R10. Seção Casal sem parceiro

**Decision**: reaproveitar o `NoPartnerCard` de `couple-panel.tsx`, extraído para um componente
exportado (`NoPartnerCard`) usado pela Home do casal e pela seção Casal. O `InviteButton` já cuida
de gerar, copiar, mostrar o toast e o campo para copiar à mão.

**Rationale**: FR-008 pede o mesmo comportamento da Home; um componente só garante isso.

## R11. Revalidação depois de gravar

**Decision**: `saveCoupleSplit` e `dissolveCouple` chamam `revalidatePath(ROOT_LAYOUT_ROUTE,
"layout")`. A divisão muda números na Home, nos planejamentos e no Controle, e desfazer muda o
estado do casal em todas as telas.

**Rationale**: é o mesmo padrão da troca de moeda e de cor no perfil.

## R12. Testes sem Supabase local

**Decision**: escrever os testes de integração (actions, consultas, RLS e migração) no padrão de
`tests/integration/couple-*.test.ts`. Neste ambiente só os unitários rodam. A migração não é
aplicada sem pedido explícito do usuário (`.env.local` aponta para o banco remoto).
