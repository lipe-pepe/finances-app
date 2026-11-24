# Research: Cores dos usuários (013)

Não há NEEDS CLARIFICATION no contexto técnico: a stack é a mesma das features anteriores. As decisões
abaixo resolvem os pontos de projeto que a spec deixou para o plano.

## R1 — Como guardar a cor

- **Decision**: enum Prisma `UserColor` (`red`, `orange`, `yellow`, `lime`, `green`, `cyan`,
  `light_blue`, `blue`, `violet`, `purple`, `pink`), declarado nessa ordem (espectro, FR-002), e a
  coluna `profiles.color` `NOT NULL DEFAULT 'blue'`. Sem linha em `profiles`, a leitura devolve
  `blue` (mesmo padrão da `currency`, feature 008).
- **Rationale**: lista fechada e pequena; o enum valida no banco e a ordem de declaração vira a ordem
  de exibição, como em `Currency`.
- **Alternatives considered**: texto livre com CHECK (perde a tipagem do Prisma); tabela de cores
  (dados fixos não precisam de tabela).

## R2 — Cor diferente da do parceiro (FR-005, FR-006, FR-009)

- **Decision**: a regra é garantida no servidor, dentro de uma transação Prisma que trava com
  `SELECT … FOR UPDATE` as linhas de `profiles` das duas pessoas (em ordem de `user_id`, para não
  haver deadlock) antes de comparar e gravar. Vale para `updateProfile` (usuário e parceiro atual) e
  para `acceptInvite` (quem convidou e quem aceita). As linhas que não existem são criadas antes
  (`INSERT … ON CONFLICT DO NOTHING`) para que o travamento funcione.
- **Rationale**: dois parceiros salvando a mesma cor ao mesmo tempo, ou quem convidou trocando de cor
  durante o aceite, ficam serializados; o segundo vê a cor do primeiro e é recusado (US2 cenário 2).
- **Alternatives considered**: trigger no banco comparando com o parceiro (regra espalhada entre SQL e
  TypeScript, mensagem de erro pior); checagem sem trava (corrida possível).

## R3 — Usuários e casais existentes (FR-010)

- **Decision**: a migração adiciona a coluna com padrão `blue` e depois, para cada casal, dá
  `yellow` a quem aceitou o convite (convite `accepted` entre os dois; sem convite, o membro que
  entrou depois, e depois o maior `user_id`, igual a `getCoupleContext`). Quem aceitou e não tem
  linha em `profiles` ganha uma linha só com a cor.
- **Rationale**: a mesma ordem convidou/aceitou que o planejamento do casal já usa (spec 012).
- **Alternatives considered**: corrigir na primeira leitura (deixa dados inválidos no banco).

## R4 — Tons de cada cor (FR-011, SC-004)

- **Decision**: 11 tokens `--user-<cor>` em `src/app/globals.css`, com valor nos dois temas,
  expostos como `--color-user-<cor>` no `@theme`. Valores (contraste mínimo contra `--background` e
  `--card`):

  | Cor | Claro | Contraste | Escuro | Contraste |
  |---|---|---|---|---|
  | Vermelho | `#dc2626` | 4,62 | `#f87171` | 6,21 |
  | Laranja | `#ea580c` | 3,41 | `#fb923c` | 7,59 |
  | Amarelo | `#a16207` | 4,71 | `#facc15` | 11,21 |
  | Verde limão | `#4d7c0f` | 4,78 | `#a3e635` | 11,39 |
  | Verde | `#15803d` | 4,80 | `#4ade80` | 9,85 |
  | Ciano | `#0e7490` | 5,13 | `#22d3ee` | 9,50 |
  | Azul claro | `#0284c7` | 3,92 | `#7dd3fc` | 10,30 |
  | Azul | `#1d4ed8` | 6,41 | `#60a5fa` | 6,75 |
  | Violeta | `#6d28d9` | 6,80 | `#a78bfa` | 6,31 |
  | Roxo | `#9333ea` | 5,15 | `#c084fc` | 6,50 |
  | Rosa | `#db2777` | 4,40 | `#f472b6` | 6,48 |

  No tema claro, Amarelo e Verde limão ficam mais fechados (ocre e oliva) porque os tons vivos não
  chegam a 3:1 contra o fundo claro; registrado como divergência visual intencional.
- **Rationale**: o Princípio VI exige tokens, dois temas e 3:1 para elementos gráficos; o teste de
  contraste existente (`tests/unit/design/`) passa a cobrir esses 11 tokens.
- **Alternatives considered**: reaproveitar `--income`, `--future` etc. (amarra a cor da pessoa ao
  significado da parte, o que a emenda quer separar).

## R5 — Classes por cor

- **Decision**: `src/lib/user-color.ts` com a lista ordenada, o schema Zod e mapas com classes
  escritas por extenso (`ring-user-red`, `bg-user-red`…), para o Tailwind encontrá-las. Substitui
  `src/features/couple-planning/person-tone.ts`: os componentes do casal passam a receber a cor da
  pessoa (`UserColor`) em vez do tom 1/2.
- **Rationale**: o comentário de `person-tone.ts` já previa que só essa origem mudaria.
- **Alternatives considered**: `style={{ "--ring": … }}` (fere a regra de não ter valor visual nos
  componentes e esconde as classes do Tailwind).

## R6 — Campo Cor no formulário (FR-002 a FR-005)

- **Decision**: grupo de rádios nativos (`<fieldset>` + `<input type="radio">` visualmente
  escondido + rótulo com amostra e nome), registrado no React Hook Form como `color`. A cor do
  parceiro fica `disabled`, com o texto "Cor de <primeiro nome>". O mesmo componente
  (`ColorPicker`) serve ao perfil e à confirmação do convite. Ao mudar o valor (`watch("color")`), o
  `UserAvatar` da tela usa a cor escolhida (prévia, FR-003); só o Salvar grava (FR-004) e o
  `isDirty` já liga o aviso de dados não salvos existente.
- **Rationale**: rádio nativo dá teclado (setas), leitor de tela e `disabled` sem código extra; cada
  opção tem alvo de 44 px e nome escrito (não só cor).
- **Alternatives considered**: `Select` do shadcn (esconde as cores, pior para comparar).

## R7 — Confirmação do convite com cores iguais (FR-009)

- **Decision**: `previewPartnerInvite` passa a devolver a cor de quem convidou e a de quem abre o
  link. Se forem iguais, a confirmação mostra o `ColorPicker` com a cor de quem convidou indisponível
  e nenhuma cor marcada; "Aceitar" fica desabilitado até escolher. `acceptInvite` recebe `color`
  opcional e, dentro da transação do aceite (R2), recusa com erro no campo `color` se as cores
  ficariam iguais; com uma cor válida e diferente, grava a cor de quem aceita na mesma transação.
  O avatar de quem convidou passa a ter o contorno na cor dele.
- **Rationale**: a cor não é dado privado (diferente da foto, research R10 da spec 011) e é
  necessária para a pessoa saber qual cor evitar.

## R8 — Primeiro nome na aba Casal (FR-012)

- **Decision**: nova função pura `getFirstNameOrEmail(names)` em `src/lib/initials.ts` (o primeiro
  nome sem espaços; sem nome, o email), usada por `getCouple` (`CouplePerson.firstName`) e por
  `getCouplePlanningPeople`, que hoje repete a mesma regra inline. `CoupleHeader` passa a montar
  "Michael e Jay" com ela, inclusive no `aria-label`.

## R9 — Indicador de etapas (FR-014)

- **Decision**: círculos de `size-10` para `size-8`, número `text-xs`, check `size-4`; rótulo
  `text-xs` em todas as larguras (hoje `text-sm` a partir do tablet; no celular já é `text-xs`, o
  menor token de tamanho, e fica igual). Todos os círculos com fundo opaco: atual `bg-brand-soft`
  com borda e número da marca, concluída `bg-primary`, futura `bg-muted`. A linha fica numa camada
  abaixo (`z-0`) e o conteúdo da etapa acima (`relative z-10`), ligando os centros dos círculos
  (`top-4`). Estados seguem distinguíveis sem cor: check, número e `aria-current`.
- **Rationale**: o círculo atual hoje usa `bg-background`, que difere do fundo do card e deixa a
  borda "vazada"; com fundo opaco e camadas explícitas, a linha nunca aparece sobre ou através dos
  círculos.

## R10 — Emenda à constituição (FR-015)

- **Decision**: emenda MINOR (nova permissão) no Princípio VI de `.specify/memory/constitution.md`:
  "Cores de pessoa (feature 013) MAY usar qualquer matiz, inclusive os reservados, desde que todo
  elemento colorido por pessoa tenha o nome dela junto; os tokens de pessoa são separados dos
  tokens de parte." Feita como primeira tarefa da implementação, com o Sync Impact Report.
