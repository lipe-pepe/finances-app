# Implementation Plan: Correções de interface

**Branch**: `018-ui-fixes` | **Date**: 2026-11-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/018-ui-fixes/spec.md`

## Summary

Quatro correções, sem mudança de schema:

1. **Controle do casal**: o filtro de quem pagou (`PayerFilter`) sai. O seletor "Quem gastou" /
   "Tipo de gasto" (`CoupleChartViewToggle`, spec 017) vai para o topo do painel, no lugar dele. A
   visão troca o painel inteiro: em "Quem gastou", o painel é o `CoupleMonthOverview` da Home (barra
   por pessoa + Juntos, resumo e gráfico por pessoa), e tocar numa pessoa filtra também a lista; em
   "Tipo de gasto", é o `MonthOverview` com a linha "Tudo". A prop `chart` do `MonthOverview` (spec
   017) deixa de ter uso e sai (research R1, R2).
2. **Login, mensagem de erro falsa**: no Next 16, a Server Action que chama `redirect()` rejeita a
   promise no cliente com um erro de redirecionamento. O `runAction` trata qualquer rejeição como
   falha de conexão. A correção é reconhecer o erro de navegação do Next e devolver um resultado
   "navegando", sem mensagem. O formulário de login segura o botão em "Entrando…" até a página
   trocar. A correção vale para todas as telas que usam `runAction` com `redirect()` (o aceite do
   convite também) (R3).
3. **Login, ver a senha**: componente `PasswordInput` com o botão do olho dentro do campo (R4).
4. **Cor num select**: o `ColorPicker` (grade de rádios) vira `ColorSelect` (Radix Select via
   `Controller` do React Hook Form), no perfil e na confirmação do convite (R5).

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node.js 20+

**Primary Dependencies**: Next.js 16.4.5 (App Router; ler `node_modules/next/dist/docs/` antes de
codar, em especial `04-functions/redirect.md` e `04-functions/unstable_rethrow.md`), React 19,
React Hook Form + Zod, Tailwind CSS + shadcn/ui, Radix UI (Select, Tooltip), Recharts, lucide-react

**Storage**: Supabase PostgreSQL via Prisma. Nada muda: nenhuma leitura ou escrita nova.

**Testing**: Vitest + Testing Library (unitários); integração com banco não roda neste ambiente
(memória do projeto: sem Supabase local)

**Target Platform**: Web, a partir de 360 px, temas claro e escuro (`prefers-color-scheme`)

**Project Type**: aplicação web Next.js única (`src/app`, `src/features`, `src/lib`, `src/components`)

**Performance Goals**: troca de visão, escolha de pessoa/parte e o olho da senha acontecem no
navegador, sem ida ao servidor

**Constraints**: a cor de pessoa nunca aparece sem o primeiro nome (barra, resumo, gráfico, select);
alvos ≥ 44 px (botão do olho, opções do select, seletor de visão); a regra de não revelar se o email
existe continua (mensagem genérica de credenciais)

**Scale/Scope**: 2 componentes novos (`PasswordInput`, `ColorSelect`), 1 removido (`PayerFilter`),
~6 alterados (`CoupleControlDashboard`, `MonthOverview`, `runAction`, `LoginForm`, `ProfileEditor`,
`InviteConfirmation`), textos pt-BR e en-US

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|-----------|-------------|--------|
| I. Idioma no código | Identificadores em inglês (`PasswordInput`, `ColorSelect`, `isNavigationError`, `navigating`); comentários em português | ✅ |
| II. Testes | Unitários: `runAction` com o erro de redirecionamento (sem mensagem, `navigating`), `LoginForm` (sem erro no sucesso, botão segurado, credenciais inválidas e conexão continuam), `PasswordInput` (mostrar/ocultar, nome acessível, não envia, mantém o texto), `ColorSelect` (opções, cor do parceiro desabilitada, erro, teclado), `ProfileEditor` e `InviteConfirmation` com o select, `CoupleControlDashboard` (sem filtro de quem pagou, seletor no topo, as duas visões mudando barra/resumo/gráfico/lista, troca de visão desfaz a escolha, categoria nas duas visões); teste rastreável `tests/unit/specs/018-ui-fixes.spec.test.tsx`. Sem endpoint novo nem alterado, então sem teste de integração novo | ✅ |
| III. SSR primeiro | Nenhuma página vira cliente; os componentes novos são interativos e ficam dentro de Client Components que já existem (`LoginForm`, `ProfileEditor`, `InviteConfirmation`); o `"use client"` novo (`PasswordInput`) vem justificado | ✅ |
| IV. React Hook Form | O login continua com RHF (`register` no `PasswordInput`); a cor passa a ser controlada por `Controller`, como o `CategorySelect` | ✅ |
| V. Supabase/Prisma | Nada de acesso a dados muda; `signIn` continua igual (só o cliente muda) | ✅ |
| VI. Design system | Só tokens; o select usa o `components/ui/select` existente; amostra de cor sempre com nome; botão do olho com nome acessível; alvos de 44 px; 360 px | ✅ |

Re-check pós-design: sem violações; Complexity Tracking vazio.

## Project Structure

### Documentation (this feature)

```text
specs/018-ui-fixes/
├── plan.md              # Este arquivo
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
├── components/
│   └── password-input.tsx                        # NOVO (client): campo de senha com o olho
├── lib/
│   └── handle-action-result.ts                   # runAction reconhece o erro de navegação
├── features/
│   ├── auth/components/login-form.tsx            # PasswordInput; segura o botão ao navegar
│   ├── control/components/month-overview.tsx     # sai a prop `chart` (spec 017)
│   ├── couple-control/components/
│   │   ├── couple-control-dashboard.tsx          # seletor no topo; visão troca o painel inteiro
│   │   └── payer-filter.tsx                      # REMOVIDO
│   ├── couple-home/components/
│   │   └── couple-month-overview.tsx             # reusado pelo Controle do casal (sem mudança de comportamento)
│   ├── profile/components/
│   │   ├── color-picker.tsx                      # REMOVIDO (vira color-select.tsx)
│   │   ├── color-select.tsx                      # NOVO: Radix Select com amostra + nome
│   │   └── profile-editor.tsx                    # ColorSelect via Controller
│   └── couple/components/invite-confirmation.tsx # ColorSelect via Controller
└── i18n/dictionaries/{pt-BR,en-US}.ts            # textos de contracts/ui.md; saem payerLabel e allPayers

tests/unit/
├── lib/handle-action-result.test.ts              # + erro de redirecionamento
├── components/password-input, color-select (novos) + ajustes em login-form, profile-editor,
│   invite-confirmation, couple-control-dashboard, month-overview; sai payer-filter e color-picker
└── specs/018-ui-fixes.spec.test.tsx              # rastreável à spec 018
```

**Structure Decision**: aplicação Next.js única. O `PasswordInput` fica em `src/components/` porque é
um campo genérico; o `ColorSelect` continua em `features/profile`, onde estava o `ColorPicker`. O
Controle do casal reusa o painel da aba Casal da Home (`CoupleMonthOverview`) em vez de montar um
novo, para "Quem gastou" ser igual à Home (FR-004).

## Complexity Tracking

Sem violações.
