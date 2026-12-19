import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { localizePath, resolvePreferredLocale, splitLocale } from "@/i18n/locale-routing";
import { LOCALE_COOKIE, type Locale } from "@/i18n/locales";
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
    return redirectTo(request, response, { pathname: localizePath(preferred, rest) });
  }

  const target = resolveAuthRedirect(rest, Boolean(user), request.nextUrl.search);
  const finalResponse = target ? redirectTo(request, response, localizeTarget(locale, target)) : response;
  // Lembra o idioma em uso neste navegador (FR-007). O banco guarda só o último idioma de quem está
  // logado, gravado pelo layout [lang] em after(), para os emails (feature 026, R10)
  finalResponse.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
  });
  return finalResponse;
}

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Destino de autenticação com o idioma; a query do destino (ex.: `?next=` do convite) é mantida. */
function localizeTarget(locale: Locale, target: string): { pathname: string; search: string } {
  const [path, query] = target.split("?", 2);
  return { pathname: localizePath(locale, path), search: query ? `?${query}` : "" };
}

/**
 * Redireciona preservando os cookies de sessão renovados. Sem `search`, mantém a query original
 * (troca de idioma); com `search`, usa a do destino.
 */
function redirectTo(
  request: NextRequest,
  response: NextResponse,
  target: { pathname: string; search?: string },
): NextResponse {
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = target.pathname;
  if (target.search !== undefined) {
    redirectUrl.search = target.search;
  }
  const redirectResponse = NextResponse.redirect(redirectUrl);
  response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
  return redirectResponse;
}

export const config = {
  // `api/` fica de fora: as rotas de API (cron e descadastro de um clique) não têm idioma nem sessão (R11)
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
