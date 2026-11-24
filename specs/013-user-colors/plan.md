# Implementation Plan: Cores dos usuários

**Branch**: `013-user-colors` | **Date**: 2026-11-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/013-user-colors/spec.md`

## Summary

Cada usuário ganha uma cor (11 opções, ordem do espectro), guardada no perfil (enum `UserColor`,
padrão Azul). A cor aparece no contorno do avatar em todo o app e substitui os cinzas provisórios
das telas do planejamento do casal. O servidor garante, com trava nas duas linhas de perfil, que um
casal nunca tenha cores iguais, tanto ao salvar o perfil quanto ao aceitar um convite. Nesse último
caso, quem aceita escolhe outra cor na tela de confirmação. A migração dá Amarelo a quem aceitou nos
casais existentes. A feature também traz três ajustes visuais: primeiro nome na aba Casal, borda
comum no bloco Renda total do casal e indicador de etapas menor e opaco. Inclui ainda a emenda ao
Princípio VI da constituição.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js (Next.js App Router, React 19)

**Primary Dependencies**: Next.js, React Hook Form + Zod, Tailwind CSS + shadcn/ui, Prisma Client

**Storage**: Supabase PostgreSQL via Prisma; nova coluna `profiles.color` (enum `user_color`)

**Testing**: Vitest (unit, componentes e integração)

**Target Platform**: web, celular a partir de 360 px, temas claro e escuro

**Project Type**: aplicação web (Next.js full-stack)

**Performance Goals**: nenhuma consulta extra perceptível; a cor vem nas consultas de perfil e do
casal que já existem

**Constraints**: contraste ≥ 3:1 de cada cor contra fundo e card nos dois temas; nenhuma cor
escolhida é gravada sem o Salvar

**Scale/Scope**: ~15 arquivos alterados, 2 novos (`user-color.ts`, `color-picker.tsx`), 1 migração

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Situação |
|---|---|
| I. Idioma | ✅ Identificadores em inglês (`UserColor`, `color`, `ColorPicker`); comentários em português. |
| II. Testes | ✅ Teste unitário da spec (`tests/unit/specs/013-user-colors.spec.test.ts`), testes de componentes e de integração para `updateProfile` e `acceptInvite`, incluindo sem sessão. |
| III. SSR | ✅ A cor é lida no servidor. `ColorPicker` vive dentro dos Client Components que já existem (`ProfileEditor`, `InviteConfirmation`); nenhum `"use client"` novo sem justificativa. |
| IV. React Hook Form | ✅ `color` é um campo do formulário de perfil (RHF) e do aceite; o Zod (`userColorSchema`) valida de novo no servidor. |
| V. Supabase/Prisma | ✅ Migração pelo Prisma Migrate; dados do parceiro lidos pelo Prisma filtrando pelo casal do usuário autenticado; RLS de `profiles` mantido. |
| VI. Design system | ⚠️ → ✅ 11 tokens `--user-*` com valor nos dois temas e contraste ≥ 3:1 (research R4). Usar matizes reservados para pessoas exige a emenda do FR-015 (research R10), feita como primeira tarefa. Cor nunca sozinha: nome sempre junto e opção marcada com check. |

**Pós-design**: sem violações restantes depois da emenda. Divergências visuais registradas: Amarelo e
Verde limão mais fechados no tema claro (R4); indicador de etapas menor (R9).

## Project Structure

### Documentation (this feature)

```text
specs/013-user-colors/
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
.specify/memory/constitution.md                 # emenda do Princípio VI (FR-015)
prisma/
├── schema.prisma                               # enum UserColor, Profile.color
└── migrations/20261117000000_user_colors/      # coluna + Amarelo para quem aceitou
src/
├── app/globals.css                             # tokens --user-*; remove --avatar-ring
├── app/[lang]/invite/[token]/page.tsx          # passa cores da prévia
├── lib/
│   ├── user-color.ts                           # novo: lista, schema, mapas de classes
│   └── initials.ts                             # getFirstNameOrEmail
├── i18n/dictionaries/{pt-BR,en-US}.ts          # textos novos
└── features/
    ├── profile/
    │   ├── schemas.ts, actions.ts, queries.ts  # color + trava com o parceiro
    │   └── components/
    │       ├── color-picker.tsx                # novo
    │       ├── profile-editor.tsx, user-avatar.tsx, account-menu.tsx
    ├── couple/
    │   ├── invites.ts, actions.ts, queries.ts  # cor no aceite e na prévia; firstName
    │   └── components/{invite-confirmation,couple-header}.tsx
    └── couple-planning/
        ├── person-tone.ts                      # removido (substituído por lib/user-color.ts)
        ├── queries.ts                          # color em CouplePlanningPerson
        └── components/{proportion-bar,couple-income-total,couple-split-card,
                         person-income-block,income-step,planning-stepper}.tsx
tests/
├── unit/specs/013-user-colors.spec.test.ts
├── unit/design/                                # contraste dos tokens --user-*
├── unit/components/                            # color-picker, profile-editor, invite-confirmation,
│                                               # couple-header, planning-stepper, couple-income-total
├── unit/lib/                                   # user-color, initials
└── integration/{profile.actions,couple.invites}.test.ts
```

**Structure Decision**: mesma estrutura por feature das specs anteriores. A cor fica em `src/lib`
porque é usada pelo perfil, pelo casal e pelo planejamento do casal.

## Complexity Tracking

Sem violações a justificar. A emenda à constituição faz parte do escopo pedido (FR-015).
