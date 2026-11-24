# Research: Nome e descrição do app (019)

## R1. Onde o nome do app aparece

- **Decision**: trocar só o valor de `APP_NAME` (`src/lib/app-name.ts`) para `"Duplan"`.
- **Rationale**: a constante já é a fonte única do nome: título da aba (`generateMetadata` do layout
  raiz), título do Perfil (`profile.pageTitle` com `{app}`), `alt` do logo (`AppLogo`), que é o nome
  acessível do cabeçalho, do login e do convite. Nenhum dicionário contém o nome.
- **Alternatives considered**: mover o nome para os dicionários: desnecessário, o nome é igual nos
  dois idiomas.

## R2. Metadados extras (FR-005)

- **Decision**: o layout raiz declara, além de `title` e `description`:
  - `applicationName: APP_NAME` (nome ao salvar na tela inicial; gera `<meta name="application-name">`);
  - `openGraph: { type: "website", siteName: APP_NAME, title: APP_NAME, description, locale }`, com
    `locale` `pt_BR` ou `en_US`, sem `images` e sem `url`.
- **Rationale**: apps de mensagem (WhatsApp) e redes sociais montam a prévia a partir do Open Graph;
  `description` sozinho nem sempre é lido. Sem imagem (clarificação), não é preciso `metadataBase`
  (o Next só exige URL absoluta para imagens).
- **Herança**: os metadados de segmentos são mesclados de forma rasa (doc `generate-metadata.md`,
  "Merging"). O Perfil define só `title`, então herda `openGraph` do layout; o título da prévia fica
  "Duplan" em todas as páginas, como pede FR-005.
- **Alternatives considered**: `twitter` card: o X usa o Open Graph como reserva, e sem imagem o card
  não acrescenta nada. Manifesto (`manifest.ts`): fora do escopo (spec, Assumptions).

## R3. Testabilidade

- **Decision**: função pura `buildAppMetadata(t, locale): Metadata` em `src/lib/app-metadata.ts`;
  o `generateMetadata` do layout chama `getI18n()` e repassa.
- **Rationale**: o layout importa `next/font/google` e CSS; testar a função direto evita mocks.

## R4. Spec 008 (nome "sempre em minúsculas")

- **Decision**: a spec 019 substitui a regra de FR-005/FR-023 da spec 008 quanto ao valor e à
  caixa do nome ("Duplan", com inicial maiúscula). Continua valendo que o nome não é traduzido. O
  teste rastreável da 008 passa a conferir que o nome é igual nos dois idiomas e não está nos
  dicionários, sem fixar "finances".
- **Rationale**: o pedido define o nome "Duplan"; o logo (imagem) em minúsculas é só estilo visual.
