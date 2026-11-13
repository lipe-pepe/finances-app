import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { localizePath, resolvePreferredLocale, splitLocale } from "@/i18n/locale-routing";
import { LOCALE_COOKIE } from "@/i18n/locales";
import { resolveAuthRedirect } from "@/lib/auth-redirect";
import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * Proxy (antigo middleware): renova a sessão do Supabase em toda requisição, gravando os cookies
 * atualizados na resposta, e aplica os redirecionamentos de idioma e de autenticação.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, publishableKey } = getSupabaseEnv();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // getUser() valida o token e dispara a renovação da sessão quando necessário
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Idioma no endereço (feature 008, research R2): sem idioma suportado → mesma página no idioma
  // lembrado ou detectado; com idioma → regras de autenticação sobre o caminho sem o prefixo.
  const { locale, rest } = splitLocale(request.nextUrl.pathname);
  if (!locale) {
    const preferred = resolvePreferredLocale(
      request.cookies.get(LOCALE_COOKIE)?.value,
      request.headers.get("accept-language"),
    );
    return redirectTo(request, response, localizePath(preferred, rest), true);
  }

  const target = resolveAuthRedirect(rest, Boolean(user));
  const finalResponse = target
    ? redirectTo(request, response, localizePath(locale, target), false)
    : response;
  // Lembra o idioma em uso neste navegador (FR-007); o banco nunca guarda o idioma
  finalResponse.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
  });
  return finalResponse;
}

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Redireciona preservando os cookies de sessão renovados (e a query, quando pedido). */
function redirectTo(
  request: NextRequest,
  response: NextResponse,
  pathname: string,
  keepSearch: boolean,
): NextResponse {
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = pathname;
  if (!keepSearch) {
    redirectUrl.search = "";
  }
  const redirectResponse = NextResponse.redirect(redirectUrl);
  response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
  return redirectResponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
