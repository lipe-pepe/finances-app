# Quickstart: Idiomas e moeda do usuário

**Feature**: `008-i18n-currency`

## Pré-requisitos

- Dependências instaladas (`npm install`) e Supabase local rodando, como nas features anteriores.
- Migração aplicada: `npm run db:migrate` (dev) e `npm run db:deploy:test` (banco de teste).
- Um usuário de teste com receitas, gastos planejados e gastos realizados no mês atual.

## Testes automatizados

```bash
npm run test:unit          # dicionários, locale-routing, money, calendar, componentes, spec 008
npm run test:integration   # updateCurrency, actions com locale, getProfile.currency
npx tsc --noEmit           # paridade de chaves pt-BR × en-US
npm run lint
npm run build              # gera as rotas /[lang] e os tipos de next/root-params
```

Esperado: tudo verde. O teste `tests/unit/specs/008-i18n-currency.spec.test.ts` é o rastreável à
spec.

## Validação manual (`npm run dev`)

1. **Detecção e redirecionamento** (FR-008/009): em uma janela anônima com o navegador em
   inglês, abra `http://localhost:3000/planning` → login em `/en-US/login`, textos em inglês.
   Com o navegador em francês → `/pt-BR/login`. Abra `/fr-FR/control` → idioma lembrado/padrão.
2. **Login no idioma** (FR-011): título "finances" com ícone de carteira rosa; textos no idioma
   do endereço. Entre → `/en-US/control`.
3. **Seletor de idioma** (US1): no Planejamento, aba Momento Presente, parte Educação
   (`?tab=present&part=education`), escolha "Português (Brasil)" → `/pt-BR/planning?tab=present
   &part=education`, mesma aba e parte, todos os textos em português, em < 1 s (SC-003).
   Navegue para Controle e Perfil: continuam em português. Feche e reabra o navegador em `/` →
   continua em português (FR-007). Repita só com o teclado.
4. **Moeda padrão** (FR-014): no Perfil, o seletor de moeda mostra "Real brasileiro (R$)" sem
   entrar em "Editar perfil".
5. **Troca cancelada** (FR-016/017): escolha "Dólar americano" → aviso imediato; cancele (botão,
   Esc e clique fora, um de cada vez) → seletor volta para Real, nada salvo (recarregue).
6. **Troca confirmada**: escolha "Euro" e confirme → mensagem de sucesso, sem botão Salvar.
   Recarregue: Euro. Em Planejamento e Controle todos os valores usam € com os mesmos números
   de antes (SC-005). Formulários mostram "Valor (€)".
7. **Combinações** (FR-020/021): inglês + Real → "R$1,500.00"; português + Dólar americano →
   "US$ 1.500,00"; inglês + Dólar canadense → "CA$1,500.00". Digite "1,234.56" em inglês e
   "1.234,56" em português num formulário de receita → ambos salvam 1234,56.
8. **Independência do formulário** (FR-015): abra "Editar perfil", altere o nome, troque a moeda
   e confirme → a moeda salva; o formulário de nome continua em edição com a alteração.
9. **Cursor** (FR-025): passe o mouse sobre botões, avatar, abas, seletor de idioma, opções de
   moeda e links → mão; sobre um botão desabilitado (ex.: Salvar durante envio) → não-mão.
10. **Responsividade e temas** (SC-007): repita 3 e 6 em 360 px de largura e no tema escuro, nos
    dois idiomas, sem rolagem horizontal.
