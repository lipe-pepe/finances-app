# Quickstart: validar Configurações (Perfil e Casal)

**Feature**: 020-settings-page

## Pré-requisitos

- `npm install`; testes unitários: `npm run test:unit`.
- Integração (`npm run test:integration`) e a migração `20261204000000_couple_settings` exigem um
  banco de teste. Não há Supabase local neste ambiente, e o `.env.local` aponta para o banco remoto:
  **não** rodar `prisma migrate` sem pedido explícito.
- Para o teste manual: duas contas (A e B) já formando um casal, com renda e a etapa Gastos do
  casal salvas no mês atual e no mês anterior; uma terceira conta C sem casal.

## Testes automatizados

| Comando | O que prova |
|---|---|
| `npx vitest run tests/unit/specs/020-settings-page.spec.test.ts` | teste rastreável da spec |
| `npx vitest run tests/unit/lib/couple-split-rule.test.ts tests/unit/lib/couple-split.test.ts tests/unit/lib/couple-share.test.ts` | pesos por modo; partes somam o total; regra por mês |
| `npx vitest run tests/unit/components/couple-split-form.test.tsx tests/unit/components/dissolve-couple-button.test.tsx tests/unit/components/settings-shell.test.tsx tests/unit/components/account-menu.test.tsx` | interface |
| `npm run test:integration -- couple-settings` | actions, consultas, RLS, migração e aceite que restaura o casal |

## Roteiro manual

1. **Menu**: logado como A, abrir o menu do avatar → aparece "Configurações" com engrenagem → clicar
   → abre `/pt-BR/settings/profile` com Perfil destacado e o conteúdo igual ao antigo Perfil.
2. **Endereço antigo**: abrir `/pt-BR/profile` → cai em `/pt-BR/settings/profile`.
3. **Seção Casal (com parceiro)**: clicar em Casal → aparecem o parceiro B, "Desfazer parceria" em
   vermelho e a Divisão do casal com "Proporcional" marcado.
4. **Meio a meio**: marcar Meio a meio → Salvar → toast. Conferir 50% / 50% na Home › Casal, no
   Controle do casal, na página do casal e em "Gastos do Casal" do planejamento individual de A e
   de B. O mês anterior continua proporcional.
5. **Personalizado**: marcar Personalizado → o slider mostra os primeiros nomes e as porcentagens
   nas cores das pessoas → levar a 70% / 30% com o teclado → Salvar → conferir as telas do passo 4.
   Trocar para Proporcional, salvar, voltar a Personalizado → o slider volta em 70% / 30%.
6. **Conta B**: abrir Configurações › Casal → mesma opção e porcentagens.
7. **Desfazer**: como A, clicar em "Desfazer parceria" → alerta → Cancelar (nada muda) → de novo →
   confirmar → toast "Parceria desfeita" e estado sem parceiro com o botão de convite. Como B, a
   Home › Casal também mostra o estado sem parceiro. No planejamento individual, o mês anterior
   mostra "Gastos do Casal" com o mesmo valor de antes; o mês atual não mostra a linha.
8. **Refazer com papéis trocados**: B convida A, A aceita → o planejamento e os gastos do casal
   voltam; a divisão continua Personalizado com A em 70%.
9. **Sem parceiro**: como C, Configurações › Casal → "Você ainda não tem um parceiro" + convidar →
   link copiado e toast, como na Home do casal.
10. **Visual**: repetir 3–5 e 7 a 360 px e no tema escuro: sem rolagem horizontal, contraste AA e
    alvos de 44 px.
