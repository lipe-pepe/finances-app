import { HOME_PATH, UNSUBSCRIBE_PATH } from "@/lib/app-routes";
import { isInvitePath } from "@/lib/invite-path";

// Regra de redirecionamento por autenticação (função pura, usada pelo proxy). Opera sobre o
// caminho sem o prefixo de idioma; o proxy acrescenta o idioma ao destino (feature 008).

export const LOGIN_PATH = "/login";
/** Destino do usuário logado após o login: a Home, no endereço inicial (feature 009, FR-001). */
export { HOME_PATH };

const PUBLIC_PATHS = new Set([LOGIN_PATH]);

// Destinos dos botões dos emails de fechamento (feature 026, research R8): lista fechada, para o
// `next` do login nunca abrir redirecionamento para fora do app.
const EMAIL_LINK_PATHS = new Set(["/", "/planning"]);
const EMAIL_LINK_QUERY_PATTERN = /^[A-Za-z0-9_=&%.-]*$/;

/**
 * Indica se o valor é um destino de botão de email: `/` ou `/planning`, com ou sem query. Recusa
 * domínio, `//`, outros caminhos e caracteres estranhos na query.
 */
export function isEmailLinkPath(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const [path, query, ...extra] = value.split("?");
  if (extra.length > 0 || !EMAIL_LINK_PATHS.has(path)) return false;
  return query === undefined || EMAIL_LINK_QUERY_PATTERN.test(query);
}

/** Destino aceito no `next` do login: convite (feature 011) ou botão de email (feature 026). */
export function isLoginNextPath(value: unknown): value is string {
  return isInvitePath(value) || isEmailLinkPath(value);
}

/** A página pública de descadastro (feature 026): o link do email abre sem login. */
function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname) || pathname.startsWith(`${UNSUBSCRIBE_PATH}/`);
}

/**
 * Retorna o caminho para onde o usuário deve ser redirecionado, ou null se puder seguir.
 * - Sem usuário em rota protegida → /login (FR-005); num link de convite, /login?next=<link>
 *   (feature 011), para voltar ao convite depois de entrar
 * - Sem usuário num botão de email com query (`/?view=…`, `/planning?…`), também volta ao destino
 *   depois do login (feature 026)
 * - Com usuário no login → a Home (feature 009); na Home, fica
 * `search` é a query da requisição, com "?" (ou vazia).
 */
export function resolveAuthRedirect(
  pathname: string,
  hasUser: boolean,
  search: string = "",
): string | null {
  if (!hasUser && !isPublicPath(pathname)) {
    if (isInvitePath(pathname)) return loginPathWithNext(pathname);
    const withQuery = `${pathname}${search}`;
    return search.length > 1 && isEmailLinkPath(withQuery)
      ? loginPathWithNext(withQuery)
      : LOGIN_PATH;
  }
  if (hasUser && pathname === LOGIN_PATH) {
    return HOME_PATH;
  }
  return null;
}

/** Login com destino de volta (`next`); links de convite e botões dos emails. */
export function loginPathWithNext(next: string): string {
  return `${LOGIN_PATH}?${new URLSearchParams({ next }).toString()}`;
}
