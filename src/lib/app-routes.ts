// Fonte única dos caminhos das páginas da área logada (Planejamento e Controle)

export const PLANNING_PATH = "/planning";
export const CONTROL_PATH = "/control";
/** Página de perfil (acessada pelo menu do avatar; não é uma seção da navegação). */
export const PROFILE_PATH = "/profile";

/** Home: o endereço inicial da plataforma no idioma atual (feature 009, FR-001). */
export const HOME_PATH = "/";

// Rotas com o segmento de idioma, para revalidatePath depois de gravar (feature 008, R11)
export const PLANNING_ROUTE = "/[lang]/planning";
export const CONTROL_ROUTE = "/[lang]/control";
/** Página Home (feature 009), para revalidar depois de gravar. */
export const HOME_ROUTE = "/[lang]";
/** Layout raiz por idioma: revalidá-lo atualiza todas as páginas (ex.: perfil e moeda). */
export const ROOT_LAYOUT_ROUTE = "/[lang]";

/** Parte da plataforma em que o usuário está, usada para destacar o botão no topo. */
export type AppSection = "planning" | "control";
