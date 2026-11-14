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

## Tela do convite (`/[lang]/invite/[token]`)

Centralizada, no estilo da tela de login: ícone de carteira e o nome **finances** no topo, conteúdo
num cartão `bg-card` com largura máxima `max-w-sm`, 360 px e alvos de 44 px, nos dois temas.

- **Convite válido** (`InviteConfirmation`): `UserAvatar` `size="lg"` com as **iniciais** de quem
  convidou (sem foto, research R10); título `couple.confirm.title` ("{name} te convidou para formar
  um casal" / "{name} invited you to be a couple"); texto `couple.confirm.description` ("Ao aceitar,
  vocês dois passam a ver o casal na aba Casal." / "Once you accept, you'll both see the couple in
  the Couple tab."); botões:
  - **Aceitar** (`couple.confirm.accept` / "Accept"): primário, largura total, desabilitado com
    `couple.confirm.accepting` ("Aceitando…" / "Accepting…") durante o envio; chama `acceptInvite`.
  - **Agora não** (`couple.confirm.later` / "Not now"): secundário, link para a Home.
  - Se `acceptInvite` recusar, a tela troca para o estado de recusa abaixo; erro inesperado mostra
    `errors.generic` em `role="alert"` e mantém os botões.
- **Convite que não vale** (`InviteRefusal`): ícone decorativo, aviso `couple.errors.<código>` em
  `role="alert"` (mesmos 5 textos de antes) e o link `couple.confirm.goHome` ("Ir para a Home" /
  "Go to Home"). Sem botões de aceite e sem nome ou avatar de quem convidou.

O alerta de recusa na aba Casal (`?invite=<código>`) foi removido com essa tela.

## Login com convite

Com `next=/invite/...`, acima do formulário: `auth.inviteNotice` ("Você foi convidado para formar um
casal. Entre com a sua conta para aceitar. Se ainda não tem conta, peça ao administrador.").

## Toast (`src/components/toast.tsx`)

Canto inferior, acima do botão fixo do celular; `role="status"`, some em 4 s, botão de fechar com
`aria-label` `common.close`.
