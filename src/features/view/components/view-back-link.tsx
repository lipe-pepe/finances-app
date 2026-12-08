"use client";
// Client Component: o destino do "Voltar" acompanha a aba, que muda no navegador (feature 024).

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useView } from "@/features/view/components/view-provider";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { HOME_PATH, withView } from "@/lib/app-routes";

/** "Voltar" para a Home na aba atual, com o visual de BackLink. */
export function ViewBackLink() {
  const { t } = useI18n();
  const localizedPath = useLocalizedPath();
  const { view } = useView();
  return (
    <Link
      href={withView(localizedPath(HOME_PATH), view)}
      className="-ml-2 inline-flex min-h-11 w-fit items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {t("common.back")}
    </Link>
  );
}
