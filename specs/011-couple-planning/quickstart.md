# Quickstart: Planejamento de casal — convite e vínculo

**Feature**: `011-couple-planning`

## Pré-requisitos

- Features 009 e 010 nesta branch; migração `20261115000000_couples` aplicada (`npm run db:migrate`
  local, `npm run db:deploy:test`).
- Dois usuários criados pelo administrador (A e B), sem casal.

## Testes automatizados

```bash
npm run test:unit          # abas, CouplePanel, toast, regex do next, spec 011
npm run test:integration   # createPartnerInvite, acceptPartnerInvite, rota /invite, getCouple, RLS
npx tsc --noEmit && npm run lint && npm run build
```

Teste rastreável: `tests/unit/specs/011-couple-planning.spec.test.ts`.

## Validação manual (`npm run dev`)

1. **Sem parceiro** (US1): A abre a Home → aba Casal (ícone de coração) → aviso e botão; tocar →
   toast "Link copiado"; colar o link num bloco de notas.
2. **Aceite logado** (US2): B logado em outro navegador abre o link → cai em `/pt-BR?view=couple`
   com o casal; A recarrega a aba Casal → vê o casal (SC-005).
3. **Aceite deslogado**: repetir com um link novo e B deslogado → login com o aviso de convite →
   entrar → aba Casal com o casal.
4. **Recusas** (FR-010): abrir o próprio link (A); abrir um link já usado; abrir o link antigo
   depois de gerar outro; com A já em casal, abrir convite de C — cada um mostra a mensagem certa e
   não cria casal.
5. **Casal** (US3): avatares sobrepostos e "Ana e Bruno"; sem nome no perfil → email; leitor de tela
   lê os dois nomes.
6. **Ícones e temas** (US4): coração e pessoa só em traço; tema escuro e 360 px; `/en-US`.
