# Implementation Plan: Nome e descrição do app (Duplan)

**Branch**: `019-app-metadata` | **Date**: 2026-11-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/019-app-metadata/spec.md`

## Summary

O nome do app passa de "finances" para "Duplan" e a descrição passa a ser "Planejamento financeiro
em casal" / "Couple financial planning". O nome vive numa única constante (`APP_NAME`), usada no
título da aba, no título do Perfil e no nome acessível do logo (cabeçalho, login, convite); trocar
o valor cobre FR-001 a FR-003 e FR-006. A descrição muda nos dicionários (`metadata.description`).
Os metadados do layout raiz ganham `applicationName` e `openGraph` (título, descrição, nome do site,
idioma e tipo, sem imagem), montados por uma função pura `buildAppMetadata` para poderem ser
testados sem carregar o layout (research R1–R3). A regra da spec 008 de nome "sempre em minúsculas"
(FR-005/FR-023) é substituída por esta spec (R4).

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node.js 20+

**Primary Dependencies**: Next.js 16.4.5 (App Router, Metadata API: `generateMetadata`; ler
`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md` antes de
codar), React 19

**Storage**: N/A (nenhuma leitura ou escrita nova)

**Testing**: Vitest + Testing Library (unitários)

**Target Platform**: Web (navegadores; prévias de link de apps de mensagem e redes sociais)

**Project Type**: aplicação web Next.js única

**Performance Goals**: N/A (metadados estáticos por idioma, gerados no servidor)

**Constraints**: "Duplan" igual nos dois idiomas; descrição no idioma da página; nenhuma imagem de
prévia; sem `#hex`/estilo novo

**Scale/Scope**: 1 constante, 2 dicionários, 1 função nova, layout raiz, ~8 testes ajustados

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|-----------|-------------|--------|
| I. Idioma no código | Identificadores em inglês (`buildAppMetadata`, `APP_NAME`); comentários em português | ✅ |
| II. Testes | Unitário de `buildAppMetadata` (pt-BR e en-US: título, descrição, `applicationName`, `openGraph` sem imagem); testes que esperam "finances" passam a esperar "Duplan"; teste rastreável `tests/unit/specs/019-app-metadata.spec.test.ts`. Sem endpoint, sem integração | ✅ |
| III. SSR primeiro | Metadados gerados no servidor (`generateMetadata`); nenhum `"use client"` novo | ✅ |
| IV. React Hook Form | Não se aplica (sem formulário) | ✅ |
| V. Supabase/Prisma | Não se aplica (sem dados) | ✅ |
| VI. Design system | Nenhuma mudança visual; o logo já mostra "duplan"; o nome acessível passa a coincidir com o texto do logo | ✅ |

Re-check pós-design: sem violações; Complexity Tracking vazio.

## Project Structure

### Documentation (this feature)

```text
specs/019-app-metadata/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── metadata.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── lib/
│   ├── app-name.ts                 # APP_NAME = "Duplan" (comentário atualizado)
│   └── app-metadata.ts             # NOVO: buildAppMetadata(t, locale) → Metadata
├── app/[lang]/layout.tsx           # generateMetadata usa buildAppMetadata
└── i18n/dictionaries/{pt-BR,en-US}.ts  # metadata.description novo

tests/unit/
├── lib/app-metadata.test.ts        # NOVO
├── components/{app-logo,app-header,login-page,invite-page}.test.tsx  # "finances" → "Duplan"
└── specs/
    ├── 008-i18n-currency.spec.test.ts   # FR-005/FR-023 → nome vem da spec 019
    ├── 017-ui-adjustments.spec.test.tsx # alt do logo → "Duplan"
    └── 019-app-metadata.spec.test.ts    # NOVO, rastreável
```

**Structure Decision**: a montagem dos metadados sai do layout para `src/lib/app-metadata.ts`
porque o layout importa `next/font/google` e `globals.css`, que não carregam bem no Vitest; a
função pura recebe o tradutor e o idioma e é testada direto.

## Complexity Tracking

Sem violações.
