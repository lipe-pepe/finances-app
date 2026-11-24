---

description: "Task list for feature 019-app-metadata"
---

# Tasks: Nome e descrição do app (Duplan)

**Input**: Design documents from `/specs/019-app-metadata/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/metadata.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II).
- Todo comportamento novo tem teste unitário.
- A spec tem um teste rastreável a ela (T009).
- Sem endpoint nem consulta nova, então sem teste de integração.
- Escreva ou ajuste os testes antes e veja-os falhar.
- **Nunca** rodar migrations (esta feature não tem nenhuma).

**Organization**: tarefas agrupadas por história de usuário (US1 e US2 da spec). As duas são
independentes. Só o `src/app/[lang]/layout.tsx` é tocado pela US2; a US1 só muda `APP_NAME` e testes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1, US2)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar `019-app-metadata`.
- **Next.js 16.4.5**: antes de mexer nos metadados, ler
  `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md` (seções
  `applicationName`, `openGraph` e "Merging") (AGENTS.md).
- **Idioma**: identificadores em inglês, comentários em português. Textos traduzíveis vêm dos
  dicionários (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, mesma chave nos dois). O nome "Duplan"
  não é traduzido e fica só em `APP_NAME`.
- **Commits**: formato `tipo(escopo): descrição [T###]`, escopos `ui`, `i18n`, `tests` e `docs`. Antes
  de cada commit, os testes unitários afetados, `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Phase 1: Setup

- [ ] T001 Confirmar a branch `019-app-metadata` e rodar `npx vitest run tests/unit` para ter a linha de base verde

---

## Phase 2: Foundational

Nenhuma tarefa: as duas histórias não dividem infraestrutura nova.

---

## Phase 3: User Story 1 - Ver o nome Duplan na aba do navegador (Priority: P1) 🎯 MVP

**Goal**: "Duplan" no título da aba, no título do Perfil e no nome acessível do logo; "finances" some.

**Independent Test**: abrir o login em pt-BR e en-US e ver "Duplan" na aba; o Perfil mostra
"Perfil · Duplan" / "Profile · Duplan"; o logo é anunciado como "Duplan" (quickstart, passos 1, 3 e 4).

### Tests for User Story 1 ⚠️

- [ ] T002 [P] [US1] Trocar a expectativa "finances" por "Duplan" nos testes de componente:
  - `tests/unit/components/app-logo.test.tsx` (alts `["Duplan", ""]`);
  - `tests/unit/components/login-page.test.tsx` (heading "Duplan"; ajustar também o título do caso "mostra a logo 'finances'…" para "Duplan");
  - `tests/unit/components/invite-page.test.tsx` (heading "Duplan");
  - `tests/unit/components/app-header.test.tsx` (link e heading "Duplan", inclusive o caso em en-US).
- [ ] T003 [P] [US1] Ajustar os testes rastreáveis das specs anteriores (research R4):
  - `tests/unit/specs/017-ui-adjustments.spec.test.tsx`: alt do logo `["Duplan", ""]`;
  - `tests/unit/specs/008-i18n-currency.spec.test.ts`: o caso "FR-005/FR-023" deixa de fixar "finances"; passa a conferir que `APP_NAME` não está em nenhum dos dois dicionários (`JSON.stringify` de pt-BR e en-US não contém o valor) e mantém a checagem de "Finanças Pessoais"; o título do caso cita que o valor do nome vem da spec 019.

### Implementation for User Story 1

- [ ] T004 [US1] Em `src/lib/app-name.ts`, `APP_NAME = "Duplan"` e reescrever o comentário: nome da plataforma (features 008 e 019), igual nos dois idiomas, fora dos dicionários por não ser traduzido; a spec 019 substitui a regra de minúsculas da 008 (o logo em minúsculas é só a imagem)

**Checkpoint**: US1 testável sozinha; `grep -rn '"finances"' src tests` não acha nada.

---

## Phase 4: User Story 2 - Descrição do app ao compartilhar ou buscar (Priority: P2)

**Goal**: descrição "Planejamento financeiro em casal" / "Couple financial planning" e metadados de
prévia de link e de nome do app, sem imagem.

**Independent Test**: ver o `<head>` em pt-BR e en-US e conferir contra `contracts/metadata.md`
(quickstart, passo 2).

### Tests for User Story 2 ⚠️

- [ ] T005 [P] [US2] Criar `tests/unit/lib/app-metadata.test.ts` para `buildAppMetadata(t, locale)` com o tradutor de teste (`getTestTranslator` de `tests/setup/i18n`), conforme a tabela de `contracts/metadata.md`:
  - pt-BR: `title` "Duplan", `description` "Planejamento financeiro em casal", `applicationName` "Duplan", `openGraph` igual a `{ type: "website", siteName: "Duplan", title: "Duplan", description: "Planejamento financeiro em casal", locale: "pt_BR" }`;
  - en-US: `description` "Couple financial planning" (também no `openGraph`) e `openGraph.locale` "en_US";
  - `openGraph` sem a chave `images` e sem `url` nos dois idiomas.

### Implementation for User Story 2

- [ ] T006 [US2] Em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, `metadata.description` = "Planejamento financeiro em casal" / "Couple financial planning"
- [ ] T007 [US2] Criar `src/lib/app-metadata.ts` (sem diretiva; roda no servidor): `buildAppMetadata(t, locale): Metadata` (tipos `Metadata` de `next`, `Locale` de `@/i18n/locales` e o tipo do `t` do tradutor de `@/i18n/translator`), devolvendo `title: APP_NAME`, `description: t("metadata.description")`, `applicationName: APP_NAME` e `openGraph: { type: "website", siteName: APP_NAME, title: APP_NAME, description, locale }` com `locale` `pt_BR` / `en_US` (troca `-` por `_`); comentário explicando que não há imagem de prévia (spec 019, clarificação) e por isso não há `metadataBase`
- [ ] T008 [US2] Em `src/app/[lang]/layout.tsx`, `generateMetadata` passa a ser `const { t, locale } = await getI18n(); return buildAppMetadata(t, locale);`; remover o import de `APP_NAME` se ficar sem uso

**Checkpoint**: US2 testável (quickstart, passo 2).

---

## Phase 5: Polish & Cross-Cutting Concerns

- [ ] T009 Teste rastreável à spec em `tests/unit/specs/019-app-metadata.spec.test.ts`, um cenário por história: `APP_NAME` é "Duplan" e o título do Perfil (`profile.pageTitle` com `{app}`) vira "Perfil · Duplan" / "Profile · Duplan" (US1); `buildAppMetadata` em pt-BR e en-US com a descrição do idioma e `openGraph` sem imagem (US2)
- [ ] T010 [P] `grep -rn '"finances"\|finances' src tests` (só deve sobrar o que não for o nome do app) e conferir que pt-BR e en-US têm as mesmas chaves
- [ ] T011 Rodar `npx vitest run tests/unit`, `npx tsc --noEmit` e `npm run lint`; seguir o roteiro manual de `specs/019-app-metadata/quickstart.md`
- [ ] T012 [P] Marcar as tarefas concluídas neste arquivo

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências.
- **US1 (Phase 3)** e **US2 (Phase 4)**: dependem só do Setup; independentes entre si.
- **Polish (Phase 5)**: depende das duas histórias (T009 usa `APP_NAME` novo e `buildAppMetadata`).

### Within Each User Story

- Testes primeiro (devem falhar), depois a implementação.
- US2: T006 antes de T007 só para o teste T005 passar; T007 antes de T008.

### Parallel Opportunities

- T002 e T003 juntos (arquivos diferentes).
- T005 em paralelo com a US1 inteira.
- T010 e T012 juntos no fim.

---

## Parallel Example: User Story 1

```text
# Juntos:
T002 testes de componente (app-logo, login-page, invite-page, app-header)
T003 testes rastreáveis 008 e 017

# Depois:
T004 src/lib/app-name.ts
```

---

## Implementation Strategy

### MVP First

1. Phase 1 → Phase 3 (US1): o nome Duplan em todo lugar.
2. Validar pelo quickstart, passos 1, 3 e 4.

### Incremental Delivery

1. US2 (descrição e prévia de link).
2. Phase 5.

Cada história entra num commit próprio: `feat(ui): nome do app Duplan [T001-T004]` e
`feat(i18n): descrição e metadados de prévia do app [T005-T008]`.

## Notes

- Sem migration, sem Server Action, sem mudança visual.
- O logo (imagem) já mostra "duplan" e não muda.
