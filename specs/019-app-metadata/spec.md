# Feature Specification: Nome e descrição do app (Duplan)

**Feature Branch**: `019-app-metadata`

**Created**: 2026-11-23

**Status**: Draft

**Input**: User description: "O metadados do app deve ter título \"Duplan\" (app name). Se tiver mais
metadados tipo descrição, pode ser \"Planejamento financeiro em casal\""

## Clarifications

### Session 2026-11-23

- Q: Qual deve ser a descrição do app em inglês (en-US)? → A: "Couple financial planning"
- Q: Além do título e da descrição, o app deve declarar o nome e a descrição da prévia de link e o
  nome do app para quem o salva na tela inicial? → A: Sim, só os textos ("Duplan" + descrição do
  idioma), sem imagem de prévia

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver o nome Duplan na aba do navegador (Priority: P1)

Quem abre o app vê "Duplan" como título da aba do navegador, do favorito e do atalho salvo, no lugar
do nome provisório "finances". As páginas que já levam o nome do app no título (como o Perfil)
passam a mostrar "Duplan".

**Why this priority**: o nome do app é o que a pessoa reconhece ao alternar entre abas e ao salvar o
endereço; o nome provisório não corresponde à marca que já aparece no logo.

**Independent Test**: abrir qualquer página em pt-BR e em en-US e conferir o título da aba; abrir o
Perfil e conferir "Perfil · Duplan" / "Profile · Duplan".

**Acceptance Scenarios**:

1. **Given** qualquer página do app, em qualquer idioma, **When** ela abre, **Then** o título da aba
   é "Duplan".
2. **Given** a página de Perfil, **When** ela abre em pt-BR, **Then** o título é "Perfil · Duplan";
   em en-US, "Profile · Duplan".
3. **Given** o logo no cabeçalho, no login e no convite, **When** um leitor de tela o anuncia,
   **Then** o nome anunciado é "Duplan" (igual ao texto do logo).

---

### User Story 2 - Descrição do app ao compartilhar ou buscar (Priority: P2)

Quando o endereço do app é compartilhado ou aparece numa busca, a descrição mostrada é
"Planejamento financeiro em casal" (pt-BR) ou "Couple financial planning" (en-US), no lugar da
descrição antiga de planejamento pessoal.

**Why this priority**: a descrição só aparece fora do app (prévia de link, resultado de busca), então
importa menos que o título, mas hoje descreve o produto de forma errada (só pessoal).

**Independent Test**: inspecionar a descrição da página em pt-BR e em en-US.

**Acceptance Scenarios**:

1. **Given** qualquer página em pt-BR, **When** a descrição da página é lida, **Then** ela é
   "Planejamento financeiro em casal".
2. **Given** qualquer página em en-US, **When** a descrição da página é lida, **Then** ela é
   "Couple financial planning".
3. **Given** o endereço do app compartilhado num aplicativo de mensagens ou rede social, **When** a
   prévia do link é montada, **Then** ela traz o título "Duplan" e a descrição do idioma da página,
   sem imagem.

---

### Edge Cases

- O nome "Duplan" é o mesmo nos dois idiomas (nome próprio, não traduzido).
- O texto do logo (imagem) já é "duplan" em minúsculas; o nome anunciado e o título usam "Duplan",
  com inicial maiúscula, como pedido.
- Páginas sem título próprio herdam "Duplan"; nenhuma página mostra mais "finances".

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O nome do app MUST ser "Duplan" em todo lugar onde o app mostra ou anuncia o próprio
  nome: título da aba, títulos de página que incluem o nome do app e nome acessível do logo.
- **FR-002**: O título padrão de todas as páginas, nos dois idiomas, MUST ser "Duplan".
- **FR-003**: Títulos de página que combinam um nome de página com o nome do app MUST usar "Duplan"
  (ex.: "Perfil · Duplan" / "Profile · Duplan").
- **FR-004**: A descrição do app MUST ser "Planejamento financeiro em casal" em pt-BR e "Couple
  financial planning" em en-US.
- **FR-005**: O app MUST declarar, com os mesmos textos de FR-002 e FR-004, o nome do app (usado ao
  salvar na tela inicial), o nome do site e o título e a descrição da prévia de link; a descrição da
  prévia segue o idioma da página. Nenhuma imagem de prévia é declarada.
- **FR-006**: O texto "finances" MUST NOT aparecer mais como nome do app em nenhuma tela, título ou
  nome acessível.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% das páginas mostram "Duplan" no título da aba, nos dois idiomas.
- **SC-002**: 0 ocorrências de "finances" como nome do app em telas, títulos e nomes acessíveis.
- **SC-003**: A descrição da página é a do idioma ativo em 100% das páginas.
- **SC-004**: A prévia de um link do app mostra "Duplan" e a descrição do idioma em 100% das
  páginas.
- **SC-005**: O nome anunciado pelo leitor de tela para o logo é igual ao nome visível no logo.

## Assumptions

- Ícone do app (favicon), imagem de prévia de link e manifesto de app instalável ficam fora desta
  feature: só textos (nome e descrição) mudam ou são declarados. O logo (imagem) já mostra "duplan" e não muda.
- Títulos próprios para as demais páginas (além do Perfil, que já tem) ficam fora do escopo.
- Sem mudança de dados nem de comportamento: só textos.
