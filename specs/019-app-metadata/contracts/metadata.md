# Contract: metadados do app (019)

Sem Server Action nem endpoint novo ou alterado.

## `buildAppMetadata(t, locale)` — `src/lib/app-metadata.ts`

Entrada: o tradutor do servidor (`t`) e o idioma (`"pt-BR" | "en-US"`). Saída (`Metadata` do Next):

| Campo | pt-BR | en-US |
|-------|-------|-------|
| `title` | Duplan | Duplan |
| `description` | Planejamento financeiro em casal | Couple financial planning |
| `applicationName` | Duplan | Duplan |
| `openGraph.type` | website | website |
| `openGraph.siteName` | Duplan | Duplan |
| `openGraph.title` | Duplan | Duplan |
| `openGraph.description` | = `description` | = `description` |
| `openGraph.locale` | pt_BR | en_US |
| `openGraph.images` | ausente | ausente |

## HTML esperado no `<head>` (pt-BR)

```html
<title>Duplan</title>
<meta name="description" content="Planejamento financeiro em casal">
<meta name="application-name" content="Duplan">
<meta property="og:title" content="Duplan">
<meta property="og:description" content="Planejamento financeiro em casal">
<meta property="og:site_name" content="Duplan">
<meta property="og:locale" content="pt_BR">
<meta property="og:type" content="website">
```

Nenhum `og:image`.

## Páginas

- Título padrão: "Duplan" (layout raiz).
- Perfil: "Perfil · Duplan" / "Profile · Duplan" (sem mudança no código da página; vem de `APP_NAME`).
- Nome acessível do logo (cabeçalho, login, convite): "Duplan".

## Textos (pt-BR / en-US)

| Chave | pt-BR | en-US |
|-------|-------|-------|
| `metadata.description` | Planejamento financeiro em casal | Couple financial planning |
