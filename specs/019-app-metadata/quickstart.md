# Quickstart: validar o nome e a descrição do app (019)

## Testes automáticos

```bash
npx vitest run tests/unit          # inclui tests/unit/specs/019-app-metadata.spec.test.ts
npm run lint && npx tsc --noEmit
grep -rn '"finances"' src tests    # não deve achar nada
```

## Roteiro manual (`npm run dev`)

1. Abrir `/pt-BR/login` e `/en-US/login`: a aba mostra "Duplan".
2. Ver o código-fonte da página (Ctrl+U) em cada idioma e conferir o `<head>` contra
   [contracts/metadata.md](contracts/metadata.md): descrição do idioma, `application-name`,
   `og:*` e nenhum `og:image`.
3. Entrar e abrir o Perfil: "Perfil · Duplan" / "Profile · Duplan".
4. Com leitor de tela (ou a árvore de acessibilidade do navegador), o logo do cabeçalho e do login
   é anunciado como "Duplan".
5. (Opcional, após o deploy) Colar o endereço público num app de mensagens e ver a prévia com
   "Duplan" e a descrição, sem imagem.
