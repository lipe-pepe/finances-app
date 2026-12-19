// Fonte única dos caminhos das páginas da área logada (Planejamento e Controle)

export const PLANNING_PATH = "/planning";
export const CONTROL_PATH = "/control";
/**
 * Página de Configurações (feature 020), acessada pelo menu do avatar; não é uma seção da
 * navegação. Cada seção tem a própria rota; `/settings` redireciona para a seção Perfil.
 */
export const SETTINGS_PATH = "/settings";
export const SETTINGS_SECTION_PATHS = {
  profile: "/settings/profile",
  couple: "/settings/couple",
} as const;
export type SettingsSection = keyof typeof SETTINGS_SECTION_PATHS;
/** Rota das Configurações com o segmento de idioma, para revalidatePath. */
export const SETTINGS_ROUTE = "/[lang]/settings";

/**
 * Listas de Pendências, Desejos e Metas (features 021 e 023): página com as abas Casal e Individual, aberta pelo cabeçalho.
 * A rota com o segmento de idioma é revalidada quando um item ou a origem de um gasto ou meta muda.
 */
export const LISTS_PATH = "/lists";
export const LISTS_ROUTE = "/[lang]/lists";

/**
 * Descadastro dos emails de fechamento (feature 026): página pública por idioma e rota de um clique
 * (RFC 8058), que fica fora do segmento de idioma.
 */
export const UNSUBSCRIBE_PATH = "/unsubscribe";
export const UNSUBSCRIBE_API_PATH = "/api/unsubscribe";

/** Parâmetro da Home que abre o Fechamento de um mês fechado, como "YYYY-MM" (feature 026). */
export const HOME_MONTH_PARAM = "month";

/** Home: o endereço inicial da plataforma no idioma atual (feature 009, FR-001). */
export const HOME_PATH = "/";

/**
 * Endereço de uma página com a aba (feature 024): `?view=couple` ou `?view=individual`. Recebe o
 * caminho com ou sem o idioma.
 */
export function withView(path: string, view: "couple" | "individual"): string {
  return `${path}?view=${view}`;
}

// Rotas com o segmento de idioma, para revalidatePath depois de gravar (feature 008, R11)
export const PLANNING_ROUTE = "/[lang]/planning";
export const CONTROL_ROUTE = "/[lang]/control";

/** Fluxo de planejamento do casal (feature 012): entrada e uma rota por etapa. */
export const COUPLE_PLANNING_PATH = "/couple-planning";
export const COUPLE_PLANNING_STEP_PATHS = {
  income: "/couple-planning/income",
  expenses: "/couple-planning/expenses",
  review: "/couple-planning/review",
} as const;
/** Rota do fluxo com o segmento de idioma: revalidada com "layout" para atualizar as 3 etapas. */
export const COUPLE_PLANNING_ROUTE = "/[lang]/couple-planning";
/** Página Home (feature 009), para revalidar depois de gravar. */
export const HOME_ROUTE = "/[lang]";
/** Layout raiz por idioma: revalidá-lo atualiza todas as páginas (ex.: perfil e moeda). */
export const ROOT_LAYOUT_ROUTE = "/[lang]";


/** Fluxo de planejamento individual (feature 015): entrada e uma rota por etapa. */
export const PERSONAL_PLANNING_PATH = "/personal-planning";
export const PERSONAL_PLANNING_STEP_PATHS = {
  income: "/personal-planning/income",
  expenses: "/personal-planning/expenses",
  review: "/personal-planning/review",
} as const;
/** Rota do fluxo individual com o segmento de idioma: revalidada com "layout" nas 3 etapas. */
export const PERSONAL_PLANNING_ROUTE = "/[lang]/personal-planning";

/** Caminho de cada etapa de um fluxo de planejamento (casal ou individual). */
export type PlanningStepPaths = Record<"income" | "expenses" | "review", string>;
