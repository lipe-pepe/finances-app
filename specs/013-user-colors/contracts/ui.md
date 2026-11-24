# Contracts: UI (013)

## `ColorPicker` (novo, `src/features/profile/components/color-picker.tsx`)

- `<fieldset>` com `<legend>` "Cor"; 11 opções na ordem de `USER_COLORS`, cada uma um rádio nativo
  (escondido visualmente) + rótulo com amostra redonda (`bg-user-<cor>`) e o nome escrito.
- Props: `register` do campo `color` (React Hook Form), `unavailable?: { color, label }` (cor do
  parceiro ou de quem convidou, `disabled`, com o texto "Cor de <nome>"), `errorMessage?`.
- Opção marcada: borda/anel visível e ícone de check (não só cor). Alvo ≥ 44 × 44 px; em 360 px as
  opções quebram linha sem rolagem horizontal.

## `UserAvatar` (alterado)

- Nova prop `color: UserColor`; o anel usa `USER_COLOR_RING_CLASSES[color]` no lugar de
  `ring-avatar-ring`. Todos os usos passam a cor: menu da conta, perfil, aba Casal, blocos de renda
  do casal, confirmação do convite. O token `--avatar-ring` deixa de ser usado e é removido.

## `ProfileEditor` (alterado)

- Modo edição: `ColorPicker` depois do sobrenome; o avatar grande usa `watch("color")` (prévia).
- Modo leitura: linha "Cor" no `<dl>` com amostra e nome.
- Erro `profile.color.takenByPartner` aparece no campo e mantém a edição aberta.

## `InviteConfirmation` (alterado)

- Avatar de quem convidou com o anel da cor dele.
- Com `viewerColor === inviter.color`: texto explicando que é preciso escolher outra cor,
  `ColorPicker` sem opção marcada e com a cor de quem convidou indisponível; "Aceitar" desabilitado
  até escolher. Erro `color` do servidor aparece no campo.

## Planejamento do casal (alterados)

- `ProportionBar`, `CoupleIncomeTotal` (marcas da legenda), `CoupleSplitCard` (faixa) e
  `PersonIncomeBlock` (avatar) usam `USER_COLOR_BG_CLASSES[person.color]` / `color` do avatar, sempre
  ao lado do nome. `ProportionSegment` troca `tone` por `color` (a chave do React passa a ser o
  `userId`).
- `CoupleIncomeTotal`: `border-2 border-income` → a borda padrão dos outros blocos
  (`rounded-xl border bg-card`) (FR-013).
- `PlanningStepper`: ver research R9 (FR-014).

## `CoupleHeader` (alterado)

- Texto e `aria-label`: `t("couple.names", { me: me.firstName, partner: partner.firstName })`
  (FR-012); avatares com a cor de cada um.

## Textos novos (pt-BR / en-US)

`profile.color.label` (Cor / Color), `profile.color.names.<valor>`, `profile.color.partnerLabel`
("Cor de {name}" / "{name}'s color"), `profile.color.takenByPartner`, `validation.colorInvalid`,
`couple.confirm.chooseColor`, `couple.confirm.colorTaken`.
