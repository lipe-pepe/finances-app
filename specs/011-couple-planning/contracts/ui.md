# Contract: Interface

**Feature**: `011-couple-planning`

Tokens do tema, claro e escuro, 360 px, alvos ≥ 44 px, textos nos dois idiomas.

## Abas da Home (`HomeViewTabs` → abas reais)

- `Casal` com ícone `Heart` e `Individual` com ícone `User` (lucide, só traço, `aria-hidden`).
- Cada aba controla um painel (`role="tabpanel"`, `aria-labelledby`). Individual = conteúdo atual da
  Home; Casal = `CouplePanel`.
- Abre em Casal com `?view=couple`; trocar de aba atualiza o endereço sem recarregar.

## `CouplePanel`

- **Sem casal**: bloco central com `couple.noPartner` ("Você ainda não tem um parceiro" / "You don't
  have a partner yet") e botão `couple.invite` ("Convidar parceiro" / "Invite partner").
  - Tocar → `createPartnerInvite` → copia `<origem>/<locale>/invite/<token>` → toast
    `couple.linkCopied` ("Link copiado. Envie para o seu parceiro." / "Link copied. Send it to your
    partner.").
  - Falha na cópia → campo de texto só leitura com o link selecionado + `couple.copyFallback`
    ("Copie o link e envie para o seu parceiro.").
  - Durante a geração: botão desabilitado.
- **Com casal**: no topo, avatares sobrepostos (o do usuário logado primeiro, o do parceiro com
  margem negativa e anel da cor de fundo) e `couple.names` ("{me} e {partner}" / "{me} and
  {partner}"); `aria-label` do grupo de avatares = o mesmo texto. Nada mais.
- **Erro de convite** (`?invite=<código>`): alerta (`role="alert"`) acima do conteúdo com
  `couple.errors.<código>`:
  - `invalid`: "Este convite não vale mais. Peça um novo ao seu parceiro."
  - `expired`: "Este convite expirou. Peça um novo ao seu parceiro."
  - `own`: "Este é o seu próprio convite. Envie o link para o seu parceiro."
  - `already-paired`: "Você já faz parte de um casal."
  - `inviter-paired`: "Quem te convidou já faz parte de um casal."

## Login com convite

Com `next=/invite/...`, acima do formulário: `auth.inviteNotice` ("Você foi convidado para formar um
casal. Entre com a sua conta para aceitar. Se ainda não tem conta, peça ao administrador.").

## Toast (`src/components/toast.tsx`)

Canto inferior, acima do botão fixo do celular; `role="status"`, some em 4 s, botão de fechar com
`aria-label` `common.close`.
