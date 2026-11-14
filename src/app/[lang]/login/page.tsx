import { Wallet } from "lucide-react";
import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/dictionaries";
import { localizePath } from "@/i18n/locale-routing";
import { LoginForm } from "@/features/auth/components/login-form";
import { APP_NAME } from "@/lib/app-name";
import { getCurrentUserId } from "@/lib/auth";
import { HOME_PATH } from "@/lib/auth-redirect";
import { isInvitePath } from "@/lib/invite-path";

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [{ locale, t }, params] = await Promise.all([getI18n(), searchParams]);
  // Destino de convite (feature 011): só o link de convite é aceito como `next`
  const next = isInvitePath(params.next) ? params.next : undefined;
  // Usuário já logado não precisa ver o login (com convite, segue direto para ele)
  if (await getCurrentUserId()) {
    redirect(localizePath(locale, next ?? HOME_PATH));
  }

  return (
    <main className="flex min-h-svh flex-1 items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-7">
        <div className="flex flex-col items-center gap-3.5 text-center">
          <span
            aria-hidden="true"
            className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground"
          >
            <Wallet className="size-6" strokeWidth={2.2} />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold tracking-tight">{APP_NAME}</h1>
            <p className="text-muted-foreground">{t("auth.subtitle")}</p>
          </div>
        </div>
        {next && (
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
