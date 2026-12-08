# Implementation Plan: Identidade do casal e do individual, navegação e ajustes gerais

**Branch**: `024-view-identity` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/024-view-identity/spec.md`

## Summary

`/planning` e `/control` ganham as abas Casal e Individual e absorvem `/planning/couple` e
`/control/couple`, que deixam de existir. A aba passa a ter uma fonte única, o `?view=` do endereço, lida
por um `ViewProvider`. Dele saem o título, o "Voltar", os links do cabeçalho e a cor da tela.

A cor é aplicada por um marcador `data-accent` e regras `:root:has(...)` no tema, que trocam os tokens
`--primary*`. Assim, botões, foco, painéis e diálogos mudam juntos, sem editar cada tela: rosa da marca
no casal e cor do usuário no individual. Os botões de adicionar deixam de usar a cor da parte.

O cabeçalho ganha os links Planejamento e Controle e, abaixo de 720 px, um menu lateral. Completam o
pacote os novos tons de amarelo e rosa, os atalhos discretos da Home e três categorias.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js (Next.js 16 App Router, React 19)

**Primary Dependencies**: Tailwind CSS 4, shadcn/ui (`Sheet`, já instalado), lucide-react, Recharts, Prisma
Client. Nenhuma dependência nova.

**Storage**: Supabase PostgreSQL via Prisma. Uma migração só de dados (três categorias); nenhuma mudança
de schema.

**Testing**: Vitest (unitários, componentes e integração). A integração exige `.env.test`.

**Target Platform**: web, a partir de 360 px, temas claro e escuro, pt-BR e en-US

**Project Type**: aplicação web (Next.js full-stack)

**Performance Goals**: trocar de aba não vai ao servidor. `/planning` e `/control` passam a consultar os
dados das duas abas por visita, em paralelo, como a Home e as Listas.

**Constraints**:

- A página já abre na cor certa, sem piscar.
- Texto de botão ≥ 4,5:1 nas 11 cores, nos dois temas e no hover; cor ou contorno ≥ 3:1.
- A migração não é aplicada sem o usuário pedir.

**Scale/Scope**: cerca de 45 arquivos alterados, 8 novos, 2 páginas removidas e 1 migração.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Situação |
|---|---|
| I. Idioma | ✅ `ViewProvider`, `HeaderMenu`, `data-accent`, `pets`/`work`/`shopping`. Comentários e textos em português. |
| II. Testes | ✅ Teste rastreável `tests/unit/specs/024-view-identity.spec.test.tsx`. Unitários dos componentes e utilitários novos e do contraste das 11 cores. Nenhum endpoint novo; os testes de integração que conferem rotas revalidadas são atualizados, e há um para as categorias. |
| III. SSR | ✅ Páginas e painéis continuam no servidor. Clientes novos, pequenos e justificados: `ViewProvider`, `ViewPanels`, `ViewTitle`, `ViewBackLink` e `HeaderNav` (dependem da aba, que muda no navegador) e `HeaderMenu` (painel interativo). |
| IV. React Hook Form | ✅ Nenhum formulário novo; só a variante dos botões muda. |
| V. Supabase/Prisma | ✅ Migração pelo Prisma Migrate. Sem tabela nova. As consultas são as atuais, filtradas pelo usuário ou pelo casal dele. |
| VI. Design system | ⚠️ **Depende de emenda.** O texto atual exige o nome da pessoa junto de todo elemento na cor dela e 3:1 direto com o fundo. A emenda 1.5.0 (research R10) é a primeira tarefa e bloqueia as demais. O restante é atendido: só tokens, dois temas, 360 px e alvos de 44 px. |

**Divergências do design**: `docs/design/` não cobre as abas nessas páginas, o menu do celular nem a cor por
contexto. O contrato visual está em [contracts/ui.md](contracts/ui.md).

**Pós-design**: com a emenda, nenhuma violação. O contexto é sempre identificado também pela aba ou pelo
título (FR-014).

## Project Structure

### Documentation (this feature)

```text
specs/024-view-identity/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── routes.md
│   └── ui.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
.specify/memory/constitution.md                   # emenda 1.5.0 (primeira tarefa)
prisma/
├── seed.ts                                       # Pets, Trabalho, Compras
└── migrations/20261208000000_new_categories/     # novo: INSERT idempotente
src/
├── app/
│   ├── globals.css                               # --brand, --primary-*, --user-*-*, data-accent, categorias
│   └── [lang]/
│       ├── page.tsx                              # ViewScope
│       ├── planning/page.tsx                     # duas abas
│       ├── planning/couple/                      # removida
│       ├── control/page.tsx                      # duas abas
│       ├── control/couple/                       # removida
│       ├── lists/page.tsx                        # ViewScope e ViewPanels
│       └── {couple,personal}-planning/           # layout com fixedView; destinos com withView
├── lib/
│   ├── app-routes.ts                             # withView; saem as rotas e buscas do casal
│   ├── home-view.ts, planning-flow.ts            # destinos com aba; sai "couple-page"
│   ├── planning-tab.ts, couple-plan-tab.ts, couple-chart-view.ts   # saem os build*Url
│   ├── replace-search-param.ts                   # novo
│   ├── user-color.ts                             # classes com contorno; traço do contorno
│   └── category-style.ts                         # três categorias
├── components/
│   ├── category-icon.tsx                         # três categorias
│   └── ui/{button,radio-group}.tsx               # tokens do contexto; sai a variante section
├── i18n/dictionaries/{pt-BR,en-US}.ts
└── features/
    ├── view/components/                          # novo
    │   ├── view-scope.tsx                        # servidor: cor do perfil + ViewProvider
    │   ├── view-provider.tsx                     # aba atual e marcador data-accent
    │   ├── view-panels.tsx                       # substitui ListsShell
    │   ├── view-title.tsx
    │   └── view-back-link.tsx
    ├── planning/components/
    │   ├── app-header.tsx                        # três links; current explícito
    │   ├── header-nav.tsx, header-menu.tsx       # novos
    │   ├── planning-heading.tsx                  # removido: o título passa a ViewTitle
    │   └── planning-tabs.tsx                     # ?tab= do endereço
    ├── home/components/                          # home-view-tabs e home-shell com useView; atalhos em texto
    ├── lists/                                    # sai lists-shell; botão e hover no contexto; revalidação
    ├── control/components/                       # series-chart com contorno; coração em --brand
    ├── couple-control/components/                # ?chart= do endereço
    ├── couple-planning/                          # stepper, formulário, abas, guardas e revalidação
    ├── couple-home/, personal-planning/          # destinos com aba e revalidação
    ├── incomes/, goals/, expenses/               # botões no contexto; revalidação
    ├── profile/components/user-avatar.tsx        # contorno externo
    └── settings/components/settings-shell.tsx    # fixedView por seção
tests/
├── unit/specs/024-view-identity.spec.test.tsx    # novo, rastreável
├── unit/design/                                  # contraste das 11 cores, hover, contorno e categorias
├── unit/components/, unit/lib/                   # componentes novos e atualizados
├── unit/specs/                                   # 009, 013, 015, 016, 017, 021 e 022: regras substituídas
└── integration/                                  # rotas revalidadas e categorias novas
```

**Structure Decision**: a aba deixa de ser da Home e passa a valer para toda a área logada, por isso fica em
`src/features/view/`. `HomeViewTabs` e `home-view.ts` mantêm nome e lugar, para não misturar renomes com
mudança de comportamento.

**Ordem sugerida**: emenda → tokens e cores → `ViewProvider` e endereços → abas em `/planning` e `/control`
→ cor nas telas → cabeçalho → atalhos e categorias. A US2 depende do `ViewProvider`, e a US3, das abas.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Princípio VI: cor de pessoa sem o nome ao lado e abaixo de 3:1 com o fundo (até a emenda 1.5.0) | É o objetivo da feature (FR-009) e os tons foram escolhidos pelo responsável pelo produto | Pôr o nome em cada botão polui a tela; um amarelo com 3:1 continua com aspecto de mostarda, que é a queixa original |
