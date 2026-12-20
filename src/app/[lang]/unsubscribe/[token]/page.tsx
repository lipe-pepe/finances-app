import { CircleCheck, CircleX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppLogo } from "@/components/app-logo";
import { Button } from "@/components/ui/button";
import { unsubscribeByToken } from "@/features/closing-emails/preferences";
import { getI18n } from "@/i18n/dictionaries";
import { localizePath } from "@/i18n/locale-routing";
import { APP_NAME } from "@/lib/app-name";
import { SETTINGS_SECTION_PATHS, UNSUBSCRIBE_PATH } from "@/lib/app-routes";

type UnsubscribePageProps = {
  params: Promise<{ lang: string; token: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  // Página de um link pessoal: fora dos buscadores
  return { title: t("unsubscribe.pageTitle", { app: APP_NAME }), robots: { index: false } };
}

/**
 * Descadastro pelo link do rodapé dos emails de fechamento (feature 026, FR-018 e FR-019): pública,
 * sem login, um toque. Abrir o link já desliga a preferência de quem é dono do token (idempotente);
 * token inválido não muda nada e mostra o caminho para Configurações › Perfil. A página aparece no
 * idioma guardado da pessoa (FR-025); se o endereço está em outro, leva ao mesmo link nesse idioma.
 */
export default async function UnsubscribePage({ params }: UnsubscribePageProps) {
  const [{ token }, { locale, t }] = await Promise.all([params, getI18n()]);
  const result = await unsubscribeByToken(token);

  if (result.ok && result.locale && result.locale !== locale) {
    redirect(localizePath(result.locale, `${UNSUBSCRIBE_PATH}/${token}`));
  }

  const Icon = result.ok ? CircleCheck : CircleX;
  return (
    <main className="flex min-h-svh flex-1 items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-7">
        <div className="flex flex-col items-center gap-3.5 text-center">
          <AppLogo className="h-12 w-auto" />
        </div>
        <section className="flex flex-col items-center gap-5 rounded-xl border bg-card p-6 text-center">
          <span
            aria-hidden="true"
            className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"
          >
            <Icon className="size-7" />
          </span>
          <div className="flex flex-col gap-2">
            <h1 className="text-lg font-semibold">
              {t(result.ok ? "unsubscribe.title" : "unsubscribe.invalidTitle")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t(result.ok ? "unsubscribe.description" : "unsubscribe.invalidDescription")}
            </p>
          </div>
          <Button asChild variant="outline" className="min-h-11 w-full">
            <Link href={localizePath(locale, SETTINGS_SECTION_PATHS.profile)}>
              {t("unsubscribe.settingsLink")}
            </Link>
          </Button>
        </section>
      </div>
    </main>
  );
}
