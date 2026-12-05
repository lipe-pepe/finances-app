# Implementation Plan: Configurações (Perfil e Casal)

**Branch**: `020-settings-page` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/020-settings-page/spec.md`

## Summary

A página de Perfil vira a página de Configurações, com uma rota por seção (`/settings/profile` e
`/settings/couple`) e um menu lateral comum, desenhado no servidor. O menu do avatar passa a ter
"Configurações", com engrenagem, e o endereço `/profile` redireciona pelo `next.config`. A seção
Perfil reaproveita os componentes atuais sem mudança.

A seção Casal tem três estados. Sem parceiro, mostra o mesmo card de convite da Home. Com parceiro,
mostra o card do parceiro, com "Desfazer parceria" e o alerta de confirmação, e o formulário
"Divisão do casal": Meio a meio, Proporcional ou Personalizado, este com slider nas cores das
pessoas.

No banco, a divisão fica numa tabela por casal e mês, `couple_split_settings`. A divisão de um mês
é a última salva até ele, e sem nenhuma linha vale Proporcional. Uma função pura,
`getSplitWeights`, transforma a regra em pesos. As três funções de divisão que já existem
(`splitCouplePlanning`, `getCoupleLimits` e `getCoupleShare`) passam a dividir por esses pesos.
Assim a Revisão do casal, a página do casal, a Home do casal, o Controle do casal e "Gastos do
Casal" seguem a divisão escolhida.

Desfazer a parceria apaga os membros do casal e grava `dissolved_at`, mas guarda todos os dados.
O RLS atual, que depende dos membros, esconde os dados sozinho. `couples` ganha o par de pessoas
(`member_low_id`, `member_high_id`, únicos), e é por ele que o aceite de convite entre as mesmas
duas pessoas reativa o casal antigo. Antes de desfazer, a parte de cada pessoa nos meses passados é
congelada em `couple_share_snapshots`, para que "Gastos do Casal" continue aparecendo nesses meses.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js (Next.js 16 App Router, React 19)

**Primary Dependencies**: Next.js, React Hook Form + Zod, Tailwind CSS + shadcn/ui (Radix: Slider,
AlertDialog e RadioGroup, este novo), lucide-react, Prisma Client. Nenhuma dependência nova.

**Storage**: Supabase PostgreSQL via Prisma. `couples` ganha `member_low_id`, `member_high_id` e
`dissolved_at`. Tabelas novas: `couple_split_settings` e `couple_share_snapshots`. Enum novo:
`couple_split_mode`.

**Testing**: Vitest (unitários, componentes e integração)

**Target Platform**: web, celular a partir de 360 px, temas claro e escuro, pt-BR e en-US

**Project Type**: aplicação web (Next.js full-stack)

**Performance Goals**: cada tela que divide os gastos faz uma leitura indexada a mais (a regra do
mês, por `(couple_id, month)`). Desfazer é uma transação única, com no máximo 2 × N snapshots, sendo
N o número de meses planejados pelo casal.

**Constraints**: casais que nunca salvam uma divisão veem os mesmos números de hoje (SC-004); as
partes somam o total ao centavo (SC-003); nenhum dado do casal é apagado ao desfazer; cor de pessoa
sempre com o nome.

**Scale/Scope**: cerca de 20 arquivos alterados e 15 novos, mais 1 migração; o volume é o de um
casal.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Situação |
|---|---|
| I. Idioma | ✅ Rotas (`settings`), tabelas (`couple_split_settings`, `couple_share_snapshots`), tipos e componentes (`SettingsShell`, `CoupleSplitForm`, `getSplitWeights`) em inglês; comentários e textos em português. |
| II. Testes | ✅ Teste rastreável `tests/unit/specs/020-settings-page.spec.test.ts`. Unitários de `couple-split-rule`, de `couple-split`/`couple-limits`/`couple-share` com pesos e dos componentes novos e alterados. Integração de `saveCoupleSplit` e `dissolveCouple` (com e sem sessão, sem casal), do aceite que restaura o casal, das consultas (regra por mês, snapshot), do RLS das tabelas novas e da migração (backfill do par). |
| III. SSR | ✅ As páginas e o `SettingsShell` são Server Components; a seção ativa chega por prop (sem `usePathname`). `"use client"` novos, todos justificados: `CoupleSplitForm` (formulário e slider), `DissolveCoupleButton` (diálogo, toast e refresh) e o primitivo `ui/radio-group.tsx`. |
| IV. React Hook Form | ✅ `CoupleSplitForm` usa RHF + `coupleSplitSchema`; `saveCoupleSplit` valida de novo com o mesmo schema. Desfazer é uma ação de botão, não um formulário. |
| V. Supabase/Prisma | ✅ Uma migração do Prisma Migrate com SQL manual (backfill, CHECK, RLS). As duas tabelas novas têm RLS (divisão: leitura pelos membros via `my_couple_id()`; snapshot: leitura só do dono). As actions partem do casal do usuário autenticado. O schema `auth` não é tocado. |
| VI. Design system | ✅ "Desfazer parceria" usa o vermelho de alerta (`destructive`), com texto e ícone. O slider usa os tokens `--user-*` com o nome e a porcentagem ao lado. O item ativo do menu tem indicador além da cor. Layout a partir de 360 px, alvos ≥ 44 px, temas claro e escuro. |

**Divergências do design**: não há referência em `docs/design/` para Configurações. O layout segue
o padrão de cards do Perfil atual e está descrito em [contracts/ui.md](contracts/ui.md).

**Pós-design**: nenhuma violação. A regra da divisão fica numa função pura testável, e o RLS
existente cobre o "sem acesso" de um casal desfeito sem nenhuma política nova nas tabelas antigas.

## Project Structure

### Documentation (this feature)

```text
specs/020-settings-page/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── server-actions.md
│   └── ui.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
next.config.ts                                    # redirect /:lang/profile → /:lang/settings/profile
prisma/
├── schema.prisma                                 # Couple (+par, dissolvedAt); CoupleSplitSetting;
│                                                 # CoupleShareSnapshot; enum CoupleSplitMode
└── migrations/20261204000000_couple_settings/    # colunas, backfill do par, tabelas, CHECK, RLS
src/
├── app/[lang]/
│   ├── profile/                                  # removida (redirect no next.config)
│   └── settings/
│       ├── page.tsx                              # redirect → /settings/profile
│       ├── profile/page.tsx                      # conteúdo do antigo Perfil dentro do SettingsShell
│       └── couple/page.tsx                       # seção Casal
├── components/ui/radio-group.tsx                 # novo (shadcn sobre radix-ui)
├── lib/
│   ├── app-routes.ts                             # SETTINGS_*; sai PROFILE_PATH
│   ├── couple-split-rule.ts                      # novo: CoupleSplitRule, getSplitWeights, regra padrão
│   ├── couple-split.ts                           # divide por peso (renda continua para sobra/excesso)
│   ├── couple-limits.ts                          # idem
│   └── couple-share.ts                           # idem
├── i18n/dictionaries/{pt-BR,en-US}.ts            # settings.*, coupleSettings.*, couple.errors.notPaired
└── features/
    ├── settings/components/settings-shell.tsx    # novo: cabeçalho, título, menu lateral
    ├── couple-settings/                          # novo
    │   ├── schemas.ts                            # coupleSplitSchema
    │   ├── queries.ts                            # getCoupleSplitRule, getCoupleSettings
    │   ├── actions.ts                            # saveCoupleSplit, dissolveCouple
    │   ├── share-snapshots.ts                    # cálculo e gravação dos snapshots ao desfazer
    │   └── components/
    │       ├── couple-settings.tsx               # estados da seção (sem parceiro / com parceiro)
    │       ├── partner-card.tsx                  # parceiro + DissolveCoupleButton
    │       ├── dissolve-couple-button.tsx        # botão destrutivo + AlertDialog + toast
    │       └── couple-split-form.tsx             # opções + slider + salvar
    ├── couple/
    │   ├── invites.ts                            # acceptPartnerInvite: par + reativação do casal
    │   └── components/
    │       ├── couple-panel.tsx                  # usa NoPartnerCard extraído
    │       └── no-partner-card.tsx               # novo (extraído)
    ├── couple-planning/queries.ts                # regra do mês na Revisão e na página do casal;
    │                                             # getCoupleShareOfMonth com snapshot
    ├── couple-home/queries.ts                    # regra do mês nos limites
    ├── couple-control/queries.ts                 # regra do mês nos limites
    └── profile/components/account-menu.tsx       # "Configurações" + engrenagem
tests/
├── unit/specs/020-settings-page.spec.test.ts
├── unit/lib/                                     # couple-split-rule; couple-split, couple-limits e
│                                                 # couple-share com pesos
├── unit/schemas/couple-split.schemas.test.ts
├── unit/components/                              # settings-shell, couple-settings, couple-split-form,
│                                                 # dissolve-couple-button, account-menu, no-partner-card
└── integration/                                  # couple-settings.actions, couple-settings.queries,
                                                  # couple-settings.rls, couple-settings.migration,
                                                  # couple.accept (reativação), testes de perfil e
                                                  # rotas que citam /profile
```

**Structure Decision**: o que é só da seção Casal fica em `features/couple-settings`, no padrão de
`features/couple-home`. O `SettingsShell` fica em `features/settings`, porque é comum às duas
seções. A regra da divisão é uma função pura em `lib/`, ao lado das três funções de divisão que ela
alimenta.

## Complexity Tracking

Sem violações a justificar. As duas tabelas novas saem das clarificações: o histórico da divisão
(Q2 = B) e os "Gastos do Casal" congelados (Q3 = B). O par em `couples` sai da restauração do casal
(Q1 = C).
