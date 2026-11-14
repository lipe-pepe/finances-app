import { HOME_PATH } from "@/lib/app-routes";
import { isInvitePath } from "@/lib/invite-path";

// Regra de redirecionamento por autenticação (função pura, usada pelo proxy). Opera sobre o
// caminho sem o prefixo de idioma; o proxy acrescenta o idioma ao destino (feature 008).

export const LOGIN_PATH = "/login";
/** Destino do usuário logado após o login: a Home, no endereço inicial (feature 009, FR-001). */
export { HOME_PATH };

const PUBLIC_PATHS = new Set([LOGIN_PATH]);

/**
 * Retorna o caminho para onde o usuário deve ser redirecionado, ou null se puder seguir.
 * - Sem usuário em rota protegida → /login (FR-005); num link de convite, /login?next=<link>
 *   (feature 011), para voltar ao convite depois de entrar
 * - Com usuário no login → a Home (feature 009); na Home, fica
 */
export function resolveAuthRedirect(pathname: string, hasUser: boolean): string | null {
  const isPublic = PUBLIC_PATHS.has(pathname);
  if (!hasUser && !isPublic) {
    return isInvitePath(pathname) ? loginPathWithNext(pathname) : LOGIN_PATH;
  }
  if (hasUser && pathname === LOGIN_PATH) {
    return HOME_PATH;
  }
  return null;
}

/** Login com destino de volta (`next`); só usado para links de convite. */
export function loginPathWithNext(next: string): string {
  return `${LOGIN_PATH}?${new URLSearchParams({ next }).toString()}`;
}
