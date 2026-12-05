# Contract: UI

**Feature**: 020-settings-page

## Rotas

| Endereço | Comportamento |
|---|---|
| `/[lang]/settings` | redireciona para `/[lang]/settings/profile` |
| `/[lang]/settings/profile` | seção Perfil (conteúdo atual da página de Perfil) |
| `/[lang]/settings/couple` | seção Casal |
| `/[lang]/profile` | redirect 308 (`next.config.ts`) para `/[lang]/settings/profile` |

Títulos: "Configurações · Duplan" / "Settings · Duplan" (as duas seções). Sem sessão, o proxy leva
ao login como hoje. Constantes novas em `lib/app-routes.ts`: `SETTINGS_PATH`,
`SETTINGS_SECTION_PATHS = { profile, couple }`, `SETTINGS_ROUTE`; `PROFILE_PATH` é removida.

## Menu do avatar (`AccountMenu`)

- Item "Configurações" / "Settings" com o ícone `Settings` (engrenagem, lucide), link para
  `SETTINGS_SECTION_PATHS.profile`. Substitui "Perfil".

## `SettingsShell` (Server Component)

Props: `{ active: "profile" | "couple"; children }`.

- Cabeçalho do app, voltar para a Home, `h1` "Configurações".
- Desktop (≥ tablet): duas colunas; à esquerda, `nav` com `aria-label` "Seções das configurações" e
  links "Perfil" (ícone de pessoa) e "Casal" (ícone de duas pessoas); à direita, o conteúdo.
- Celular (360 px): os mesmos links em uma linha acima do conteúdo, sem rolagem horizontal da
  página; alvos ≥ 44 × 44 px.
- Item ativo: `aria-current="page"`, fundo de superfície, indicador lateral (ou inferior, no
  celular) e fonte em negrito, não só cor.

## Seção Perfil

Exatamente os componentes atuais: `ProfileEditor` (foto, nome, sobrenome, cor) e o card de
`CurrencySelect`. Sem mudança de texto ou comportamento.

## Seção Casal

**Sem parceiro**: `NoPartnerCard` (extraído de `couple-panel.tsx`): "Você ainda não tem um
parceiro" + `InviteButton`. Nada mais.

**Com parceiro**, de cima para baixo:

1. Card "Parceiro(a)": avatar (foto ou iniciais na cor da pessoa), nome e primeiro nome junto da
   cor. No rodapé do card, `DissolveCoupleButton`.
2. Card "Divisão do casal": `CoupleSplitForm`.

### `DissolveCoupleButton` (Client Component)

- Botão `variant="destructive"`, texto "Desfazer parceria" + ícone (ex.: `UserX`), alvo ≥ 44 px.
- `AlertDialog`:
  - Título: "Desfazer parceria?"
  - Texto: "Você e <primeiro nome> deixarão de ver o planejamento, os gastos e a divisão do casal.
    Se vocês formarem o casal de novo, tudo volta a aparecer."
  - Ações: "Cancelar" (foco inicial; Esc também cancela) e "Desfazer parceria" (destrutivo, com
    estado de carregamento).
- Sucesso: fecha o diálogo, toast "Parceria desfeita", `router.refresh()` (a seção passa ao estado
  sem parceiro).
- Erro: fecha o diálogo, toast de erro ("Não foi possível desfazer a parceria. Tente de novo.").

### `CoupleSplitForm` (Client Component, React Hook Form + Zod)

- `fieldset` com a `legend` "Divisão do casal"; `RadioGroup` com três cards-opção (título +
  descrição):
  - Meio a meio: "Cada pessoa paga 50% dos gastos do casal."
  - Proporcional: "Cada pessoa paga o proporcional a sua renda dos gastos do casal."
  - Personalizado: "Divisão personalizada dos gastos."
- Com Personalizado marcado aparece, abaixo das opções:
  - Uma linha com "<primeiro nome> <p>%" à esquerda e "<primeiro nome> <100-p>%" à direita, cada um
    com a bolinha da cor da pessoa.
  - Um `Slider` de um thumb, de 0 a 100, passo 1; o trilho à esquerda do thumb na cor da pessoa da
    esquerda e à direita na cor da outra; `aria-label` "Divisão personalizada" e `aria-valuetext`
    "<nome> <p>%, <nome> <100-p>%". Setas mudam 1%; PageUp/PageDown, 10%.
- Botão "Salvar" (desativado sem alterações e durante o envio).
- Sucesso: toast "Divisão salva"; o formulário passa a considerar o valor salvo como inicial.
- Erro: toast de erro; os valores escolhidos continuam no formulário e a divisão anterior continua
  valendo.

## Textos novos (pt-BR / en-US)

`settings.*`: `title`, `pageTitle`, `navLabel`, `sections.profile`, `sections.couple`,
`menuSettings`; `coupleSettings.*`: `partnerTitle`, `dissolve.button`, `dissolve.title`,
`dissolve.description`, `dissolve.confirm`, `dissolve.cancel`, `dissolve.success`,
`dissolve.failed`, `split.title`, `split.modes.{equal,proportional,custom}.{label,description}`,
`split.sliderLabel`, `split.save`, `split.saved`, `split.failed`; `couple.errors.notPaired`.
`profile.menuProfile` e `profile.pageTitle` deixam de ser usados e são removidos.
