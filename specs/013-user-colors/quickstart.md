# Quickstart: Cores dos usuários (013)

## Pré-requisitos

- Banco local com as migrações aplicadas: `npx prisma migrate dev` (aplica
  `20261117000000_user_colors`).
- Três contas de teste: A e B formando um casal; C sem casal.

## Testes automatizados

```bash
npx vitest run tests/unit/specs/013-user-colors.spec.test.ts
npx vitest run tests/unit/design            # contraste dos 11 tokens nos dois temas
npx vitest run tests/integration/profile.actions.test.ts tests/integration/couple.invites.test.ts
npx vitest run                               # suíte inteira
```

## Validação manual

1. **Migração**: no casal A (convidou) e B (aceitou) já existente, A está com Azul e B com Amarelo.
   C está com Azul.
2. **Escolher a cor (US1)**: como A, abrir Perfil → Editar perfil. As 11 cores aparecem de Vermelho a
   Rosa, Azul marcada. Tocar em Verde: o contorno do avatar fica verde. Cancelar: volta Azul. Repetir
   e Salvar: recarregar mostra Verde; o avatar do menu da conta também.
3. **Cor do parceiro (US2)**: como B (Amarelo), abrir a edição do perfil: Verde (de A) aparece indisponível com "Cor de <A>".
   Em duas abas, A e B escolhem Roxo; o primeiro a salvar vence e o segundo vê o aviso.
4. **Planejamento do casal (US3)**: abrir as três etapas; barra de proporção, legenda, faixas da
   divisão e avatares usam as cores de A e B, junto dos nomes.
5. **Convite com cores iguais (US4)**: C (Azul) convida uma conta D (Azul, sem casal). D abre o link:
   vê o campo Cor sem opção marcada, Azul indisponível e "Aceitar" desabilitado. Escolhe Ciano e
   aceita: casal formado, D com Ciano. Com cores diferentes, o campo não aparece.
6. **Ajustes (US5)**: com nomes "Michael Kyle"/"Jay Kyle", a aba Casal mostra "Michael e Jay". Na
   etapa Receita, o bloco Renda total tem a borda comum. O indicador de etapas, em 360 px e nos dois
   temas, tem círculos menores e opacos e a linha nunca aparece sobre eles.
