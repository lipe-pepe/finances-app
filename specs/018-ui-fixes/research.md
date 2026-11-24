# Research: Correções de interface (018)

## R1. Painel do Controle do casal por visão

- **Decision**: o `CoupleControlDashboard` monta um painel diferente por visão, logo abaixo da linha
  de filtros (seletor de visão + categoria):
  - `people` ("Quem gastou"): `CoupleMonthOverview` (o painel da aba Casal da Home, spec 014) com
    `people` (que já têm `percent` e `limitCents` desde a spec 017), `togetherLimitCents =
    presentLimitCents` e `expenses` = gastos filtrados pela categoria, mapeados para
    `{ userId: paidByUserId, amountCents, spentOn, part }`. `activeUserId` = pessoa escolhida;
    `onSelect` muda o estado. A lista usa `filterByPayer(byCategory, person)`.
  - `type` ("Tipo de gasto"): `MonthOverview` com `percentBase="limit"`, `showTotal`, os gastos
    filtrados pela categoria e a parte ativa; a lista usa a categoria + a parte (como hoje).
- **Rationale**: FR-003/FR-004 pedem que a barra, o resumo e o gráfico mudem com a visão e que "Quem
  gastou" seja igual à Home. O `CoupleMonthOverview` já é exatamente isso (barra por pessoa + Juntos,
  resumo com o limite da pessoa, `CouplePeopleChart`).
- **Alternatives considered**: manter o `MonthOverview` e trocar só a barra: exigiria generalizar o
  `MonthOverview` para pessoas, duplicando o que o `CoupleMonthOverview` já faz.
- **Consequência**: a prop `chart?: ReactNode` do `MonthOverview` (criada na 017 só para o Controle
  do casal) fica sem uso e sai, com o caso de teste correspondente. O `CouplePeopleChart` continua
  (é usado pelo `CoupleMonthOverview`).

## R2. Estado da pessoa e da parte; troca de visão

- **Decision**: o dashboard guarda `view`, `person` (id ou null) e `activePart` (ou null). Trocar de
  visão zera `person` e `activePart` (FR-007) e atualiza o endereço com `replaceState`, como na 017.
  A categoria não muda. A pessoa continua passando para a troca de idioma pelo
  `useLocaleSwitchCarry` (a chave `coupleControl.payer` é renomeada para `coupleControl.person`), e a
  parte pela chave `control.part`, como hoje.
- **Rationale**: as duas seleções não fazem sentido juntas (uma pessoa na visão por parte não tem
  onde aparecer na barra), e zerar evita um filtro escondido.
- **Edge case**: no carregamento, só uma das duas pode vir do carry; se a visão é `type`, a pessoa
  carregada é ignorada, e vice-versa.

## R3. Erro falso depois do login

- **Causa** (verificada no código do Next 16.4.5,
  `client/components/router-reducer/reducers/server-action-reducer.js`): quando a Server Action
  chama `redirect()`, o cliente inicia a navegação e **rejeita** a promise da action com um erro de
  redirecionamento ("the action promise will be rejected with a redirect"). O `runAction`
  (`src/lib/handle-action-result.ts`) tem `try { await action() } catch { return connection }`, então
  mostra "Não foi possível salvar…" e só depois a navegação termina. O comentário "Uma action que
  chamou redirect() não devolve valor" descreve um comportamento antigo.
- **Decision**: no `catch`, reconhecer o erro de navegação do Next com `unstable_rethrow` de
  `next/navigation` (API pública, `04-functions/unstable_rethrow.md`): uma função `isNavigationError`
  chama `unstable_rethrow(error)` dentro de um `try` e devolve `true` se ele relançar. Nesse caso,
  `runAction` devolve `{ ok: true, messageKey: null, navigating: true }`. Os outros erros continuam
  virando a mensagem de conexão.
- **Botão segurado**: o `handleSubmit` do RHF termina logo depois do `runAction`, e o `isSubmitting`
  volta a `false` antes de a Home abrir. O `LoginForm` guarda `navigating` em estado e mantém o botão
  desabilitado em "Entrando…" enquanto ele for `true` (FR-010).
- **Alcance**: a correção está no `runAction`, então vale também para o aceite do convite
  (`acceptPartnerInvite` chama `redirect()`) e para qualquer outra action que redirecione.
- **Alternatives considered**: a action devolver `{ ok: true, data: { redirectTo } }` e o cliente
  fazer `router.push`: muda o contrato de todas as actions que redirecionam e perde o redirecionamento
  feito pelo servidor. Importar `isRedirectError` de `next/dist/...`: é caminho interno, pode mudar
  sem aviso.

## R4. Botão de ver a senha

- **Decision**: `PasswordInput` (`src/components/password-input.tsx`, `"use client"` justificado:
  estado de visível/escondido): um `Input` com `type` `password` ou `text` e `pr-12`, e um
  `button type="button"` `size-11` posicionado à direita dentro do campo, com `Eye` / `EyeOff`
  (`aria-hidden`) e `aria-label` `t("auth.showPassword")` / `t("auth.hidePassword")`. O componente
  repassa as props ao `Input` (inclusive o `ref` do `register`, que no React 19 é uma prop comum).
- **Rationale**: o nome acessível muda com a ação, como pede FR-012; com o nome mudando, não se usa
  `aria-pressed` ao mesmo tempo (seria redundante e confuso para o leitor de tela).
  `type="button"` garante que não envia o formulário (FR-013). O estado começa escondido e não é
  guardado (FR-014).
- **Alternatives considered**: `aria-pressed` com nome fixo "Mostrar senha": também é um padrão
  aceito, mas a spec pede o nome alternando.

## R5. Cor num select

- **Decision**: `ColorSelect` (`src/features/profile/components/color-select.tsx`, sem diretiva: só
  é usado dentro de Client Components) com `Select` do `components/ui/select`. Recebe `value`,
  `onChange`, `onBlur`, `unavailable`, `errorMessage` e é ligado ao formulário por `Controller` no
  `ProfileEditor` e no `InviteConfirmation`. Cada `SelectItem` tem a amostra (`aria-hidden`) + o nome;
  o da cor indisponível vem `disabled`, com "Cor de {nome}" abaixo do nome. O trigger mostra a
  amostra e o nome da cor escolhida; sem cor escolhida (convite), mostra o placeholder
  `t("profile.color.placeholder")`. Rótulo visível com `Label htmlFor`.
- **Rationale**: o Radix Select permite a amostra de cor nas opções (o `<select>` nativo não), já é o
  padrão do projeto (`CategorySelect`) e já tem teclado, foco e alvo de 44 px (`h-11`). O
  `register` não funciona com um componente controlado, por isso `Controller` (Princípio IV).
- **Edge case**: valor salvo igual à cor do parceiro (dado antigo): o Radix mostra o item escolhido
  mesmo desabilitado; a validação do servidor (`takenByPartner`) continua mostrando o erro ao salvar.
- **Removido**: `ColorPicker` e o teste dele.
