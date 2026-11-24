# Implementation Plan: Planejamento de casal — convite e vínculo

**Branch**: `011-couple-planning` | **Date**: 2026-11-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/011-couple-planning/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Dar comportamento à aba Casal da Home. Sem parceiro, ela mostra "Você ainda não tem um parceiro" e
"Convidar parceiro", que gera um convite (token aleatório, só o hash no banco, 7 dias, uso único, o
novo substitui o anterior), copia o link e mostra um toast. O link abre uma tela de confirmação
(pedindo login antes, se preciso) com as iniciais e o nome de quem convidou, "Aceitar" e "Agora
não"; só "Aceitar" (Server Action) forma o casal e leva à Home na aba Casal. As recusas (link
inválido/expirado/usado, próprio convite, alguém já em casal) aparecem na própria tela do convite. Com casal,
a aba mostra os dois avatares sobrepostos e "Fulano e Ciclano". As abas ganham ícones (coração e
pessoa) e passam a controlar painéis reais. Novas tabelas `couples`, `couple_members` (PK por
usuário: no máximo um casal) e `partner_invites`, com RLS e uma política de Storage para o parceiro
ver a foto. Detalhes em [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.x (strict), Node.js 24 (inalterado)

**Primary Dependencies**: Next.js 16.4.5 (página de confirmação + Server Action para o aceite), React 19.3, Prisma 7,
`@supabase/ssr`, React Hook Form + Zod, shadcn/ui, lucide-react (`Heart`, `User`). Nenhuma
dependência nova (toast próprio, R7).

**Storage**: 1 migração (`20261115000000_couples`): 3 tabelas, 1 enum, FKs para `auth.users`, índice
parcial, RLS e políticas novas em `profiles` e `storage.objects` (bucket `avatars`).

**Testing**: Vitest — unitários (abas, `CouplePanel`, `CoupleHeader`, toast, regra do `next`, login com
aviso, tela do convite, spec 011) e integração (`createPartnerInvite`, `previewPartnerInvite`,
`acceptPartnerInvite`, `acceptInvite`, `getCouple`, RLS e Storage do parceiro).

**Target Platform**: navegadores modernos, desktop e celular, temas claro e escuro

**Project Type**: aplicação web Next.js (mesmo projeto)

**Performance Goals**: aceite em 2 toques para quem está logado: abrir o link e "Aceitar" (SC-002)

**Constraints**: abrir o link nunca forma casal (só o POST da Server Action); token nunca gravado em claro; `next` do login restrito a `/invite/<token>`; sem
`service_role`; o schema `auth` só é lido; nenhum dado financeiro na aba Casal

**Scale/Scope**: 3 tabelas, 2 Server Actions, 1 página de convite, 2 consultas (`getCouple`,
`previewPartnerInvite`), ~7 componentes (abas, `CouplePanel`, `CoupleHeader`, `InviteButton`, toast,
`InviteConfirmation`, `InviteRefusal`), proxy/login com `next`, ~22 chaves de dicionário

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|---|---|---|
| I. Idioma no código | `couples`, `couple_members`, `partner_invites`, `createPartnerInvite`, `acceptPartnerInvite`, `getCouple`, `CouplePanel`; comentários em português | ✅ Pass |
| II. Testes (não negociável) | Unitários: abas com ícones e painéis, `CouplePanel` (sem/com casal, cópia e fallback, erros), `CoupleHeader`, toast, regex do `next`, aviso de convite no login, spec 011. Tela do convite (confirmação × recusa). Integração: `createPartnerInvite` (substitui o anterior, já em casal, sem sessão), `previewPartnerInvite` (cada caso, sem escrita), `acceptPartnerInvite` (sucesso e cada erro, corrida), `acceptInvite` (redirect, recusas, sem sessão), `signIn` com `next`, `getCouple`, RLS das tabelas novas e Storage do parceiro | ✅ Pass |
| III. SSR primeiro | Páginas e consultas no servidor; a tela do convite é um Server Component; o aceite é uma Server Action. Client Components justificados: abas (aba ativa), `InviteButton` (clipboard e toast), `ToastProvider` (estado do aviso), `InviteConfirmation` (estado de envio do aceite e troca para a recusa) | ✅ Pass |
| IV. React Hook Form | Sem formulário com campos novos (os botões de convite e de aceite não têm campos); login continua em RHF com `next` | ✅ Pass |
| V. Supabase, Prisma e Auth | Migração via Prisma Migrate com SQL manual (FKs para `auth.users`, RLS, Storage); schema `auth` só lido (`$queryRaw` do email do parceiro); sem `service_role`; consultas filtram pelo usuário autenticado | ✅ Pass |
| VI. Design system e acessibilidade | Tokens; abas com `tabpanel`; toast `role="status"`; avatares com nome acessível; 360 px; claro/escuro | ✅ Pass |
| Commits | Branch `011-couple-planning` (conferida), escopo `couple` | ✅ Pass |

**Re-check pós-design (Phase 1)**: ✅ Pass. Revisado em 2026-11-14 (tela de confirmação): o GET do
link deixou de ter efeito; o aceite é um POST (Server Action) com a sessão do usuário, e a tela de
confirmação não expõe a foto de quem convidou (R10), mantendo o bucket restrito ao próprio usuário
e ao parceiro, sem `service_role`.

## Project Structure

### Documentation (this feature)

```text
specs/011-couple-planning/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── server-actions.md
│   └── ui.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma                                   # Couple, CoupleMember, PartnerInvite, enum
└── migrations/20261115000000_couples/migration.sql # novo

src/
├── app/
│   ├── [lang]/page.tsx                              # lê ?view; passa o casal
│   ├── [lang]/layout.tsx                            # ToastProvider
│   ├── [lang]/login/page.tsx                        # aviso de convite com next
│   └── [lang]/invite/[token]/page.tsx               # novo: confirmação ou recusa (sem efeito)
├── components/toast.tsx                             # novo
├── features/
│   ├── couple/                                      # novo
│   │   ├── actions.ts                               # createPartnerInvite, acceptInvite
│   │   ├── invites.ts                               # previewPartnerInvite, acceptPartnerInvite, hash
│   │   ├── queries.ts                               # getCouple
│   │   └── components/{couple-panel,couple-header,invite-button,invite-confirmation,invite-refusal}.tsx
│   ├── home/components/{home-view-tabs,home-view}.tsx   # abas reais com ícones e painéis
│   └── auth/{actions.ts,components/login-form.tsx}  # next
├── lib/{auth-redirect.ts,invite-path.ts}            # regra do next
├── proxy.ts                                         # login?next=/invite/...
└── i18n/dictionaries/{pt-BR,en-US}.ts               # couple.*, auth.inviteNotice

tests/
├── unit/components/{couple-panel,couple-header,home-view-tabs,toast,invite-confirmation,invite-page}.test.tsx
├── unit/lib/invite-path.test.ts
├── unit/specs/011-couple-planning.spec.test.ts
└── integration/couple.{actions,invites,queries,rls}.test.ts
```

**Structure Decision**: novo domínio `src/features/couple/`; a Home ganha os painéis das abas; o
login e o proxy ganham o destino `next` restrito a convites.

## Complexity Tracking

Nenhuma violação da constituição a justificar.
