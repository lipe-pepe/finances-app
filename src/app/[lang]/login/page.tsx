import { AppLogo } from "@/components/app-logo";
import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/dictionaries";
import { localizePath } from "@/i18n/locale-routing";
import { LoginForm } from "@/features/auth/components/login-form";
import { getCurrentUserId } from "@/lib/auth";
import { HOME_PATH, isLoginNextPath } from "@/lib/auth-redirect";
import { isInvitePath } from "@/lib/invite-path";

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [{ locale, t }, params] = await Promise.all([getI18n(), searchParams]);
  // Destino depois do login: só o convite (feature 011) e os botões dos emails (feature 026)
  const next = isLoginNextPath(params.next) ? params.next : undefined;
  // Usuário já logado não precisa ver o login (com convite, segue direto para ele)
  if (await getCurrentUserId()) {
    redirect(localizePath(locale, next ?? HOME_PATH));
  }

  return (
    <main className="flex min-h-svh flex-1 items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-7">
        <div className="flex flex-col items-center gap-3.5 text-center">
          <div className="flex flex-col items-center gap-3.5">
            <h1>
              <AppLogo className="h-12 w-auto" />
            </h1>
            <p className="text-muted-foreground">{t("auth.subtitle")}</p>
          </div>
        </div>
        {next && isInvitePath(next) && (
          <p role="note" className="rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-ink">
            {t("auth.inviteNotice")}
          </p>
        )}
        <div className="rounded-xl border bg-card p-6">
          <LoginForm next={next} />
        </div>
        <p className="text-center text-sm text-muted-foreground">{t("auth.accessNote")}</p>
      </div>
    </main>
  );
}
