# Contract: Interface

**Feature**: `008-i18n-currency`

Todos os componentes seguem os tokens do tema, funcionam nos temas claro e escuro, a partir de
360 px, com alvos ≥ 44 × 44 px e operáveis por teclado (Princípio VI, FR-026).

## Cabeçalho (`AppHeader`, alterado)

- Esquerda: ícone `Wallet` em quadrado `bg-primary` (rosa) + título `finances` (constante
  `APP_NAME`, minúsculas, sem tradução). Mesmo par na tela de login.
- Direita, nesta ordem: navegação Planejamento/Controle → `LanguageSwitcher` → avatar.
- Todos os `href` internos com prefixo do idioma atual.

## `LanguageSwitcher` (novo, `src/i18n/components/language-switcher.tsx`)

- Gatilho: botão `variant="ghost"`, ícone `Languages` + código curto (`PT` / `EN`), `aria-label`
  = `t("languageSwitcher.label", { language })` (ex.: "Idioma: Português (Brasil)" /
  "Language: English (US)").
- Menu (`DropdownMenu` + `DropdownMenuRadioGroup`): itens "Português (Brasil)" (`lang="pt-BR"`) e
  "English (US)" (`lang="en-US"`); o atual vem marcado (`aria-checked`).
- Escolher o idioma atual: fecha o menu, nada mais. Escolher o outro:
  `router.push(switchLocalePath(pathname, searchParams, target))` — mesmo caminho e query.
- Teclado: Enter/Espaço abre, setas percorrem, Esc fecha, foco volta ao gatilho.

## Página de perfil (`ProfileEditor`, alterado) + `CurrencySelect` (novo)

- `CurrencySelect` (`src/features/profile/components/currency-select.tsx`) fica num bloco
  próprio "Moeda" / "Currency" na página de perfil, **fora** do formulário de nome/sobrenome e
  visível nos modos de leitura e de edição (FR-015).
- `Select` do shadcn com as cinco opções na ordem de `CURRENCIES`, cada uma
  "`<nome no idioma>` (`<símbolo>`)", ex.: "Dólar americano (US$)" / "US dollar ($)".
- Texto de ajuda abaixo: `profile.currency.help` ("Usada para exibir todos os valores.").
- Escolher outra moeda abre `AlertDialog` imediatamente:
  - título `profile.currency.confirmTitle` ("Trocar a moeda para {currency}?")
  - descrição `profile.currency.confirmDescription` ("Os valores já registrados não serão
    convertidos: os números continuam os mesmos e passam a ser exibidos em {currency}.")
  - ações `common.cancel` e `profile.currency.confirm` ("Trocar moeda").
- Confirmar → `runAction(() => updateCurrency(next))`; durante o salvamento o seletor fica
  desabilitado; sucesso → mensagem `profile.currency.saved` em `<p role="status">` (mesmo padrão do perfil); erro → seletor volta à moeda anterior
  e mensagem `errors.*` traduzida.
- Cancelar / Esc / clique fora → seletor volta à moeda anterior, nada é enviado.
- Escolher a moeda já atual → nada acontece.
- Formulário de nome/sobrenome em edição não é afetado (não salva, não descarta).

## Formulários com valor (receitas, gastos, metas, gastos realizados)

- Rótulo do valor: `t("common.amountLabel", { symbol })` → "Valor (US$)" / "Amount ($)".
- Placeholder/exemplo do campo segue o idioma ("1.234,56" / "1,234.56").
- O `FormData` enviado inclui `locale`.
- Valores carregados para edição usam `centsToInputString(cents, locale)`.

## Parte selecionada na troca de idioma

- A parte selecionada (Planejamento, aba Momento Presente) e a parte ativa (Controle) **não** vão
  para o endereço (features 006 FR-031 e 007).
- Na troca de idioma, o `LanguageSwitcher` guarda essas escolhas uma única vez no
  `sessionStorage` (`locale-switch-carry`); a página no novo idioma as aplica ao montar e apaga o
  registro. Recarregar a página volta aos padrões (Planejamento: `essentials`; Controle: nenhuma).

## Cursor

Todo elemento clicável habilitado (botões, links, itens de menu, abas, opções de select,
gatilhos, avatar, slider) → `cursor: pointer`; desabilitado → `cursor: not-allowed` (regra
global em `globals.css`, research R12).
