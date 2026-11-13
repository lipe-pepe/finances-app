// Fonte única dos caminhos das páginas da área logada (Planejamento e Controle)

export const PLANNING_PATH = "/planning";
export const CONTROL_PATH = "/control";
/** Página de perfil (acessada pelo menu do avatar; não é uma seção da navegação). */
export const PROFILE_PATH = "/profile";

// Rotas com o segmento de idioma, para revalidatePath depois de gravar (feature 008, R11)
export const PLANNING_ROUTE = "/[lang]/planning";
export const CONTROL_ROUTE = "/[lang]/control";
/** Layout raiz por idioma: revalidá-lo atualiza todas as páginas (ex.: perfil e moeda). */
export const ROOT_LAYOUT_ROUTE = "/[lang]";

/** Parte da plataforma em que o usuário está, usada para destacar o botão no topo. */
export type AppSection = "planning" | "control";
