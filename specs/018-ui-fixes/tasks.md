---

description: "Task list for feature 018-ui-fixes"
---

# Tasks: Correções de interface

**Input**: Design documents from `/specs/018-ui-fixes/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui.md, quickstart.md

**Tests**: obrigatórios pela constituição (Princípio II).
- Cada comportamento novo precisa de teste unitário.
- A spec precisa de um teste rastreável a ela (T021).
- Nenhuma Server Action, Route Handler ou consulta muda, então não há teste de integração novo nem
  alterado.
- Escreva os testes antes e veja-os falhar.
- **Nunca** rodar migrations (esta feature não tem nenhuma).

**Organization**: tarefas agrupadas por história de usuário (US1–US4 da spec). As histórias são
independentes entre si; a US2 e a US3 mexem no mesmo `login-form.tsx` (fazer uma depois da outra).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário da tarefa (US1–US4)

## Convenções obrigatórias para todas as tarefas

- **Branch**: antes do primeiro commit, `git branch --show-current` MUST mostrar `018-ui-fixes` (já é a
  branch atual).
- **Next.js 16.4.5**: antes de escrever código, ler os guias correspondentes em
  `node_modules/next/dist/docs/` (AGENTS.md). Em especial `01-app/03-api-reference/04-functions/redirect.md`
  e `04-functions/unstable_rethrow.md` (US2).
- **Idioma e cliente**: identificadores em inglês, comentários em português. Todo texto vem dos
  dicionários (`src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`, com a mesma chave nos dois e os valores
  da tabela "Textos" de `contracts/ui.md`). Todo `"use client"` novo leva um comentário justificando
  (Princípio III).
- **Visual**: só tokens do tema, sem `#hex` em componente, `bg-[...]`, `text-[..px]` ou paleta bruta.
  Alvos ≥ 44 px, layout em 360 px, temas claro e escuro. A cor de pessoa nunca aparece sem o
  primeiro nome.
- **Formulários**: React Hook Form (Princípio IV); componente controlado (Radix Select) entra por
  `Controller`, como o `CategorySelect`.
- **Commits**: formato `tipo(escopo): descrição [T###]`, com os escopos `couple-control`, `auth`,
  `profile`, `couple`, `control`, `ui`, `i18n`, `tests` e `docs`. Antes de cada commit, os testes
  unitários afetados, `npx tsc --noEmit` e `npm run lint` precisam passar.

---

## Phase 1: Setup

- [X] T001 Confirmar a branch `018-ui-fixes` e rodar `npx vitest run tests/unit` para ter a linha de base verde antes de mudar qualquer coisa

---

## Phase 2: Foundational

Nenhuma tarefa: as quatro histórias não dividem infraestrutura nova. Os dicionários
(`pt-BR.ts`/`en-US.ts`) são editados por mais de uma história; faça uma edição por vez.

---

## Phase 3: User Story 1 - Ver o Controle do casal por pessoa ou por tipo de gasto (Priority: P1) 🎯 MVP

**Goal**: sem o filtro de quem pagou; o seletor "Quem gastou" / "Tipo de gasto" no topo, junto da
categoria; a visão troca barra, resumo, gráfico e lista.

**Independent Test**: no `/control/couple`, conferir que não há "Todos / Ana / Bruno"; alternar as
visões e ver barra, resumo, gráfico e lista mudarem; escolher uma pessoa, depois trocar de visão e ver a
escolha desfeita; a categoria vale nas duas (quickstart, passo 1).

### Tests for User Story 1 ⚠️

- [X] T002 [US1] Reescrever `tests/unit/components/couple-control-dashboard.test.tsx` para o comportamento novo (data-model.md, "Estado do Controle do casal"):
  - não existe o grupo "Quem pagou" nem os botões "Todos" / "Ana" / "Bruno" dele;
  - o grupo "Ver gráfico por" vem antes do combobox "Categoria" na ordem do documento e fora da região do gráfico;
  - em "Quem gastou" (padrão), a barra tem o grupo "Pessoas do casal" com Ana, Bruno e Juntos, e o gráfico tem as duas pessoas + `chart-legend-together`;
  - tocar em "Bruno" na barra deixa o resumo com o limite e o gasto dele, o gráfico só com a linha dele e a lista só com os gastos que ele pagou; tocar de novo volta ao casal;
  - em "Tipo de gasto", a barra tem "Partes do Momento Presente" com "% do limite", o gráfico tem Essenciais, Livre e Tudo; tocar em "Livre" filtra resumo, gráfico (sem Tudo) e lista;
  - trocar de visão zera a pessoa e a parte; a categoria escolhida continua aplicada nas duas visões;
  - a troca de visão chama `history.replaceState` com `?chart=type` e sem parâmetro para "Quem gastou";
  - na troca de idioma, a pessoa escolhida continua (carry `coupleControl.person`) e um id inválido volta ao casal;
  - a lista continua com "Pago por {nome}" nas duas visões.
- [X] T003 [P] [US1] Em `tests/unit/components/month-overview.test.tsx`, remover o caso da prop `chart` (feature 017), que deixa de existir

### Implementation for User Story 1

- [X] T004 [US1] Em `src/features/couple-control/components/couple-control-dashboard.tsx` (research R1 e R2):
  - remover o `PayerFilter`, o estado `payer` e o `chart` passado ao `MonthOverview`;
  - estado `person: string | null` (carry `useLocaleSwitchCarry("coupleControl.person", …)` com `parsePayer`), `activePart` (carry `control.part`), `view` e a categoria;
  - `changeView(next)` zera `person` e `activePart` e faz `window.history.replaceState(null, "", localizedPath(buildCoupleChartViewUrl(next)))`;
  - linha de filtros: `CoupleChartViewToggle` no lugar onde estava o `PayerFilter`, antes do filtro de categoria;
  - `view === "people"`: `CoupleMonthOverview` com `data={{ people, togetherLimitCents: presentLimitCents, expenses: byCategory.map((item) => ({ userId: item.paidByUserId, amountCents: item.amountCents, spentOn: item.spentOn, part: item.part })) }}`, `endDate={today}`, `monthLabel`, `activeUserId={person}`, `onSelect={setPerson}`; lista = `filterByPayer(byCategory, person)`;
  - `view === "type"`: `MonthOverview` com `actualExpenses={byCategory}`, `percentBase="limit"`, `showTotal`, `activePart`, `onTogglePart`; lista = `byCategory` filtrado pela parte ativa;
  - atualizar o comentário do topo do arquivo (o `"use client"` continua justificado)
- [X] T005 [US1] Em `src/features/control/components/month-overview.tsx`, remover a prop `chart?: ReactNode` e o import de `ReactNode`; o `SpendingChart` volta a ser sempre desenhado
- [X] T006 [US1] Remover `src/features/couple-control/components/payer-filter.tsx` e `tests/unit/components/payer-filter.test.tsx`; remover `coupleControl.payerLabel` e `coupleControl.allPayers` de `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts` se `grep -rn "payerLabel\|allPayers" src tests` não achar outro uso
- [X] T007 [US1] Ajustar `tests/unit/specs/016-couple-pages.spec.test.tsx` e `tests/unit/specs/017-ui-adjustments.spec.test.tsx` onde dependam do filtro de quem pagou ou do seletor acima do gráfico, mantendo o que a spec 016/017 ainda exige

**Checkpoint**: US1 testável sozinha (quickstart, passo 1).

---

## Phase 4: User Story 2 - Entrar sem ver uma mensagem de erro falsa (Priority: P1)

**Goal**: login certo nunca mostra erro; o botão fica em "Entrando…" até a Home abrir.

**Independent Test**: entrar com credenciais certas, sem mensagem até a Home; senha errada e falha de
conexão continuam com as mensagens de hoje (quickstart, passo 2).

### Tests for User Story 2 ⚠️

- [ ] T008 [P] [US2] Em `tests/unit/lib/handle-action-result.test.ts`: uma action que rejeita com um erro de redirecionamento do Next (criado com `redirect()` de `next/navigation` dentro de um `try`, capturando o erro lançado) devolve `{ ok: true, messageKey: null, navigating: true }`; uma rejeição comum (`new Error("rede")`) continua devolvendo `errors.connection`; atualizar o caso "action que chamou redirect() não devolve valor" se ele afirmar o comportamento antigo
- [ ] T009 [P] [US2] Em `tests/unit/components/login-form.test.tsx`: com `signIn` rejeitando com o erro de redirecionamento, nenhum `role="alert"` aparece e o botão continua desabilitado com "Entrando…" depois que a promise termina; com `INVALID_CREDENTIALS`, a mensagem de credenciais aparece e o botão volta a "Entrar"; com `signIn` rejeitando com `new Error()`, aparece a mensagem de conexão

### Implementation for User Story 2

- [ ] T010 [US2] Em `src/lib/handle-action-result.ts` (research R3): função `isNavigationError(error: unknown): boolean` que chama `unstable_rethrow(error)` de `next/navigation` dentro de `try` e devolve `true` se ele relançar; no `catch` do `runAction`, `isNavigationError(error)` → `{ ok: true, messageKey: null, navigating: true }`; o tipo `RunActionOutcome` ganha `navigating?: boolean` (data-model.md: "`true` quando a action redirecionou e o Next já está navegando; nunca tem mensagem"); corrigir o comentário "Uma action que chamou redirect() não devolve valor" e o JSDoc da função
- [ ] T011 [US2] Em `src/features/auth/components/login-form.tsx`, estado `navigating` (começa `false`; vira `true` quando `outcome.navigating`); o botão fica `disabled` e mostra `t("auth.submitting")` enquanto `isSubmitting || navigating`; com `navigating`, não chamar `setFormMessage` com mensagem
- [ ] T012 [P] [US2] Em `tests/unit/components/invite-confirmation.test.tsx`, um caso em que o aceite rejeita com o erro de redirecionamento e nenhuma mensagem de erro aparece (o aceite usa o mesmo `runAction`; research R3, "Alcance")

**Checkpoint**: US2 testável (quickstart, passo 2).

---

## Phase 5: User Story 3 - Ver a senha enquanto digita (Priority: P2)

**Goal**: botão de olho dentro do campo de senha do login, que mostra e esconde a senha.

**Independent Test**: digitar, tocar no olho, ver o texto; tocar de novo, ver os pontos; o formulário não
é enviado; Tab chega ao olho (quickstart, passo 3).

- [ ] T013 [P] [US3] Teste de `PasswordInput` em `tests/unit/components/password-input.test.tsx`: começa com `type="password"` e botão "Mostrar senha"; o clique troca para `type="text"`, ícone riscado e "Ocultar senha", e de novo volta; o valor digitado não muda; o botão é `type="button"` (dentro de um `<form>` com `onSubmit` espião, clicar não envia); o botão tem `size-11` e vem depois do input na ordem de Tab; o `ref` repassado chega ao `<input>`; em en-US, "Show password" / "Hide password"
- [ ] T014 [P] [US3] Criar `src/components/password-input.tsx` (`"use client"` justificado: estado de visível/escondido) conforme `contracts/ui.md`: props do `Input` menos `type`, `ref` repassado ao `Input`; wrapper `relative`; `Input` com `pr-12`; `button type="button"` `absolute` à direita, `size-11`, com `Eye` / `EyeOff` (`aria-hidden`) e `aria-label` `t("auth.showPassword")` / `t("auth.hidePassword")`, sem `aria-pressed` (research R4); adicionar `auth.showPassword` ("Mostrar senha" / "Show password") e `auth.hidePassword` ("Ocultar senha" / "Hide password") em `src/i18n/dictionaries/pt-BR.ts` e `en-US.ts`
- [ ] T015 [US3] Em `src/features/auth/components/login-form.tsx`, trocar o `Input type="password"` por `PasswordInput` (mantendo `id`, `autoComplete="current-password"`, `aria-invalid`, `aria-describedby` e `{...register("password")}`); em `tests/unit/components/login-form.test.tsx`, um caso de que o login continua funcionando com a senha visível

**Checkpoint**: US3 testável (quickstart, passo 3).

---

## Phase 6: User Story 4 - Escolher a cor num select (Priority: P3)

**Goal**: a grade de cores vira um select com amostra e nome, no perfil e na confirmação do convite.

**Independent Test**: abrir o perfil, abrir o select, ver as 11 cores e a do parceiro desabilitada,
escolher outra e salvar; no convite, o select com placeholder (quickstart, passos 4 e 5).

- [ ] T016 [P] [US4] Teste de `ColorSelect` em `tests/unit/components/color-select.test.tsx` (no lugar de `color-picker.test.tsx`, que é removido): combobox com o rótulo "Cor"; fechado, mostra o nome da cor do `value`; sem `value`, mostra "Escolha uma cor"; aberto, 11 opções na ordem de `USER_COLORS`, cada uma com o nome e a amostra `aria-hidden` com a classe de `USER_COLOR_BG_CLASSES`; a cor de `unavailable` vem com `aria-disabled` / `data-disabled` e o texto "Cor de {nome}", e clicar nela não chama `onChange`; escolher outra chama `onChange` com o valor; `errorMessage` aparece e o trigger fica com `aria-invalid` e `aria-describedby`; com o teclado (foco + Enter/setas) dá para escolher
- [ ] T017 [P] [US4] Criar `src/features/profile/components/color-select.tsx` (sem diretiva: só é usado dentro de Client Components) conforme `contracts/ui.md` e research R5: `Label` + `Select`/`SelectTrigger` (`w-full`)/`SelectValue`/`SelectContent`/`SelectItem` de `src/components/ui/select.tsx`; props `value`, `onChange`, `onBlur`, `unavailable`, `errorMessage`; `FormFieldError` abaixo; adicionar `profile.color.placeholder` ("Escolha uma cor" / "Choose a color") nos dicionários
- [ ] T018 [US4] Em `src/features/profile/components/profile-editor.tsx`, trocar `<ColorPicker register={register("color")} …>` por um `Controller` (`name="color"`, `control`) que renderiza o `ColorSelect` com `value`, `onChange`, `onBlur`, `unavailable={partnerColor}` e `errorMessage`; atualizar `tests/unit/components/profile-editor.test.tsx` (a cor é escolhida pelo combobox, a do parceiro está desabilitada, salvar envia a cor nova)
- [ ] T019 [US4] Em `src/features/couple/components/invite-confirmation.tsx`, o mesmo troca por `Controller` + `ColorSelect` (com a cor de quem convidou em `unavailable`); atualizar `tests/unit/components/invite-confirmation.test.tsx` (o select aparece só quando as cores coincidem, com o placeholder, e a cor de quem convidou desabilitada)
- [ ] T020 [US4] Remover `src/features/profile/components/color-picker.tsx` e `tests/unit/components/color-picker.test.tsx`; ajustar `tests/unit/specs/013-user-colors.spec.test.ts` (e outros testes que `grep -rln "ColorPicker\|color-picker" tests` achar) para o `ColorSelect`, mantendo as regras da spec 013 (ordem do espectro, nome junto da cor, cor do parceiro indisponível)

**Checkpoint**: US4 testável (quickstart, passos 4 e 5).

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T021 Teste rastreável à spec em `tests/unit/specs/018-ui-fixes.spec.test.tsx`, com um cenário de cada história: Controle do casal sem quem pagou e com as duas visões mudando barra e lista (US1), `runAction` sem mensagem no redirecionamento (US2), olho mostrando e escondendo a senha (US3), `ColorSelect` com a cor do parceiro desabilitada (US4)
- [ ] T022 [P] Procurar o que sobrou: `grep -rn "PayerFilter\|ColorPicker\|payerLabel\|allPayers\|coupleControl.payer\"" src tests` (remover só o que ficou sem uso) e conferir que pt-BR e en-US têm as mesmas chaves
- [ ] T023 Rodar `npx vitest run tests/unit`, `npx tsc --noEmit` e `npm run lint`; seguir o roteiro manual de `specs/018-ui-fixes/quickstart.md` em 360 px e desktop, nos dois temas
- [ ] T024 [P] Marcar as tarefas concluídas neste arquivo

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências.
- **US1 (Phase 3)**, **US2 (Phase 4)**, **US3 (Phase 5)** e **US4 (Phase 6)**: dependem só do Setup.
- **Polish (Phase 7)**: depende de todas as histórias.

### Conflitos de arquivo (mesmo arquivo, não paralelizar)

- Dicionários `pt-BR.ts`/`en-US.ts`: T006, T014, T017 (uma tarefa por vez).
- `src/features/auth/components/login-form.tsx` e `tests/unit/components/login-form.test.tsx`: T009/T011 (US2) antes de T015 (US3).
- `tests/unit/components/invite-confirmation.test.tsx`: T012 (US2) antes de T019 (US4).
- `couple-control-dashboard.tsx` e `month-overview.tsx`: T004 e T005 em sequência.

### Within Each User Story

- Testes primeiro (devem falhar), depois componentes, depois quem os usa, depois a remoção do que
  sobrou.

### Parallel Opportunities

- US1: T002 e T003 juntos.
- US2: T008, T009 e T012 juntos.
- US3: T013 e T014 juntos.
- US4: T016 e T017 juntos.
- As quatro histórias podem andar em paralelo, respeitando os conflitos acima.

---

## Parallel Example: User Story 4

```text
# Juntos:
T016 tests/unit/components/color-select.test.tsx
T017 src/features/profile/components/color-select.tsx

# Depois, em sequência:
T018 profile-editor.tsx
T019 invite-confirmation.tsx
T020 remover color-picker
```

---

## Implementation Strategy

### MVP First

1. Phase 1 → Phase 3 (US1): Controle do casal com uma visão que troca a página inteira.
2. Validar pelo quickstart, passo 1.

### Incremental Delivery

1. US2 (bug do login) → US3 (olho da senha).
2. US4 (cor no select).
3. Phase 7.

Cada história entra num commit próprio, com o formato `tipo(escopo): descrição [T###-T###]`.

## Notes

- Sem migration, sem Server Action nova ou alterada.
- O `signIn` não muda: a correção do bug está só no cliente (`runAction` e `LoginForm`).
- O painel da aba Casal da Home não muda (o Controle do casal passa a reusar o `CoupleMonthOverview`).
