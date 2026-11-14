import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { acceptPartnerInvite } from "@/features/couple/invites";
import { localizePath } from "@/i18n/locale-routing";
import { resolveLocale } from "@/i18n/locales";
import { HOME_PATH, HOME_ROUTE } from "@/lib/app-routes";
import { getCurrentUserId } from "@/lib/auth";
import { VIEW_PARAM } from "@/lib/home-view";
import { LOGIN_PATH } from "@/lib/auth-redirect";
import { INVITE_ERROR_PARAM, invitePath } from "@/lib/invite-path";

type InviteRouteContext = { params: Promise<{ lang: string; token: string }> };

/**
 * Aceite do convite de parceiro pelo link (feature 011, research R3): GET com efeito de propósito,
 * para o aceite acontecer em 1 clique; protegido pelo token de uso único. Sempre redireciona para a
 * aba Casal da Home, com `?invite=<código>` quando o convite é recusado.
 */
export async function GET(request: Request, { params }: InviteRouteContext): Promise<NextResponse> {
  const { lang, token } = await params;
  const locale = resolveLocale(lang);
  const redirectTo = (path: string, search: Record<string, string>) => {
    const url = new URL(localizePath(locale, path), request.url);
    url.search = new URLSearchParams(search).toString();
    return NextResponse.redirect(url, 307);
  };

  const userId = await getCurrentUserId();
  if (!userId) {
    // O proxy já faz isso; aqui é só a garantia caso a rota seja alcançada sem sessão
    return redirectTo(LOGIN_PATH, { next: invitePath(token) });
  }

  const result = await acceptPartnerInvite(userId, token);
  if (!result.ok) {
    return redirectTo(HOME_PATH, { [VIEW_PARAM]: "couple", [INVITE_ERROR_PARAM]: result.error });
  }
  revalidatePath(HOME_ROUTE, "page");
  return redirectTo(HOME_PATH, { [VIEW_PARAM]: "couple" });
}
