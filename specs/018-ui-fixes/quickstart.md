# Quickstart: validar as correções de interface (018)

## Pré-requisitos

- `npm install`; `.env.local` aponta para o Supabase remoto (sem banco local; não rodar migrations).
- Dois usuários formando um casal, com o planejamento do casal confirmado no mês e gastos dos dois
  nas duas partes.

## Testes automáticos

```bash
npx vitest run tests/unit          # inclui tests/unit/specs/018-ui-fixes.spec.test.tsx
npm run lint && npx tsc --noEmit
```

Sem teste de integração novo: nenhuma action ou consulta muda.

## Roteiro manual (`npm run dev`)

1. **Controle do casal** (`/pt-BR/control/couple`): não há "Todos / Ana / Bruno" de quem pagou; o
   seletor "Quem gastou" / "Tipo de gasto" fica no topo, junto da categoria, e não acima do gráfico.
   - Em "Quem gastou": a barra tem Ana, Bruno e Juntos (igual à aba Casal da Home); toque em Bruno e
     veja resumo, gráfico e lista só dele; toque de novo e volte ao casal.
   - Troque para "Tipo de gasto": a barra tem Essenciais e Livre, o gráfico tem Tudo; toque em Livre
     e veja tudo filtrado; troque de visão e veja a escolha desfeita.
   - Escolha uma categoria e alterne as visões: ela continua aplicada.
   - Recarregue e troque de idioma em "Tipo de gasto": a visão continua.
2. **Login** (`/pt-BR/login`), com a aba de rede aberta:
   - Credenciais certas: nenhuma mensagem de erro aparece; o botão fica em "Entrando…" até a Home.
   - Senha errada: aparece a mensagem de credenciais inválidas.
   - Rede offline: aparece a mensagem de conexão.
   - Com um link de convite: entre e aceite o convite; nenhuma mensagem de erro aparece antes da Home.
3. **Ver a senha**: digite a senha, toque no olho (texto aparece, ícone riscado, "Ocultar senha"),
   toque de novo; use Tab até o olho e Enter. O formulário não é enviado pelo olho.
4. **Cor no perfil** (`/pt-BR/profile`): o campo de cor é um select; abra, veja as 11 cores com
   amostra e nome e a do parceiro desabilitada com "Cor de {nome}"; escolha outra e salve. Faça o
   mesmo com o teclado.
5. **Cor no convite**: com um convite em que as duas pessoas têm a mesma cor, o select aparece com o
   placeholder e a cor de quem convidou desabilitada.
6. 360 px e desktop, temas claro e escuro, em todas as telas acima.
