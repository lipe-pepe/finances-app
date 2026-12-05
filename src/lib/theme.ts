// Tema claro/escuro escolhido pela pessoa (feature 022, US3, research R1). A escolha fica só no
// navegador (localStorage); sem escolha, vale a preferência do sistema (FR-005).

/** Chave da escolha no localStorage. */
export const THEME_STORAGE_KEY = "theme";

export type Theme = "light" | "dark";

/** Duração da transição de cores ao trocar o tema (FR-004). */
export const THEME_TRANSITION_MS = 300;

/** Classe temporária no <html> que liga a transição de cores (navegador sem View Transitions). */
export const THEME_TRANSITION_CLASS = "theme-transition";

/** Valor válido de tema ou `null` (ausente ou inválido conta como "sem escolha"). */
export function parseTheme(value: unknown): Theme | null {
  return value === "light" || value === "dark" ? value : null;
}

/** Tema efetivo: a escolha salva ou, sem ela, o tema do sistema. */
export function resolveTheme(stored: Theme | null, systemPrefersDark: boolean): Theme {
  return stored ?? (systemPrefersDark ? "dark" : "light");
}

/**
 * Script inline do <head>, executado antes da primeira pintura (guia "Preventing Flash" do Next,
 * seção "Themes"): aplica o tema salvo ou o do sistema em `data-theme` e, enquanto não há escolha,
 * acompanha a mudança do sistema. Sem localStorage (bloqueado), segue o sistema.
 */
export const THEME_INIT_SCRIPT = `(function(){var d=document.documentElement,q=window.matchMedia("(prefers-color-scheme: dark)");function s(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");return t==="light"||t==="dark"?t:null}catch(e){return null}}function a(){d.setAttribute("data-theme",s()||(q.matches?"dark":"light"))}a();try{q.addEventListener("change",function(){if(!s())a()})}catch(e){}})()`;

/**
 * Aplica no <html> o tema salvo ou, sem ele, o do sistema (mesma regra do script do <head>). Usado
 * no cliente para reaplicar o tema quando o React limpa o atributo no remount do Strict Mode.
 */
export function applyStoredTheme(): void {
  let stored: Theme | null = null;
  try {
    stored = parseTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    // Sem localStorage: vale o sistema
  }
  const systemPrefersDark =
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", resolveTheme(stored, systemPrefersDark));
}
