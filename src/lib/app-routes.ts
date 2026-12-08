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
/** Query que abre a Home na aba Casal (feature 011); vem depois do caminho da Home no idioma. */
export const HOME_COUPLE_SEARCH = "?view=couple";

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
/** Página livre do casal (feature 015): gastos e metas do casal depois da confirmação. */
export const COUPLE_PLAN_PAGE_PATH = "/planning/couple";
export const COUPLE_PLAN_PAGE_ROUTE = "/[lang]/planning/couple";
/** Controle do casal (feature 016): gastos do casal no mês, com quem pagou cada um. */
export const COUPLE_CONTROL_PATH = "/control/couple";
export const COUPLE_CONTROL_ROUTE = "/[lang]/control/couple";
/** Query que abre a Home na aba Individual (feature 015). */
export const HOME_INDIVIDUAL_SEARCH = "?view=individual";

/** Caminho de cada etapa de um fluxo de planejamento (casal ou individual). */
export type PlanningStepPaths = Record<"income" | "expenses" | "review", string>;
