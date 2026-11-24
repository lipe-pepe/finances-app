# UI Contracts: Correções de interface (018)

Sem Server Action nem endpoint novo ou alterado.

## Endereços

Sem mudança: `/[lang]/control/couple?chart=type` continua escolhendo "Tipo de gasto" (spec 017).

## Componentes novos

### `PasswordInput` — `src/components/password-input.tsx` (Client Component)

- Props: as mesmas do `Input` (menos `type`), inclusive `ref` (para o `register` do RHF).
- Renderiza: o `Input` (`type="password"` ou `"text"`, `pr-12`) e, dentro dele à direita, um
  `button type="button"` de 44 × 44 px com `Eye` (escondida) / `EyeOff` (visível), ícone
  `aria-hidden`, `aria-label` = `t("auth.showPassword")` ou `t("auth.hidePassword")`.
- Começa escondida. Tocar no botão não envia o formulário nem muda o valor.
- Usado em: `LoginForm`.

### `ColorSelect` — `src/features/profile/components/color-select.tsx`

- Props: `value: UserColor | undefined`, `onChange(color)`, `onBlur?()`,
  `unavailable?: { color: UserColor; label: string }`, `errorMessage?: string`.
- Renderiza: `Label` "Cor" + `Select` (trigger `w-full`, `aria-invalid` e `aria-describedby` com o
  erro) com as 11 cores na ordem do espectro; cada item: amostra `aria-hidden` + nome; a cor
  indisponível vem `disabled`, com o `label` ("Cor de {nome}") abaixo do nome. Trigger: amostra + nome
  da cor escolhida, ou o placeholder. `FormFieldError` abaixo.
- Usado em: `ProfileEditor` e `InviteConfirmation` (via `Controller`). Substitui o `ColorPicker`.

## Componentes e funções alterados

| Item | Mudança |
|------|---------|
| `runAction` | rejeição que é erro de navegação do Next → `{ ok: true, messageKey: null, navigating: true }`; as outras continuam → mensagem de conexão |
| `LoginForm` | `PasswordInput` no campo de senha; com `navigating`, o botão fica desabilitado em "Entrando…" e nenhuma mensagem aparece |
| `CoupleControlDashboard` | sem `PayerFilter`; `CoupleChartViewToggle` na linha de filtros (antes da categoria); `people` → `CoupleMonthOverview` + lista filtrada pela pessoa; `type` → `MonthOverview` com `showTotal`; trocar de visão zera pessoa e parte |
| `MonthOverview` | sai a prop `chart` |
| `ProfileEditor`, `InviteConfirmation` | `ColorSelect` via `Controller` no lugar do `ColorPicker` |

## Componentes removidos

- `PayerFilter` (`src/features/couple-control/components/payer-filter.tsx`) e o teste dele.
- `ColorPicker` (`src/features/profile/components/color-picker.tsx`) e o teste dele.

## Textos (pt-BR / en-US)

| Chave | pt-BR | en-US |
|-------|-------|-------|
| `auth.showPassword` | Mostrar senha | Show password |
| `auth.hidePassword` | Ocultar senha | Hide password |
| `profile.color.placeholder` | Escolha uma cor | Choose a color |

Saem: `coupleControl.payerLabel` e `coupleControl.allPayers` (se não tiverem outro uso).
