import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { AppHeader } from "@/features/planning/components/app-header";
import { getI18n } from "@/i18n/dictionaries";
import { HOME_COUPLE_SEARCH, HOME_PATH } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";

// Layout do fluxo de planejamento do casal (feature 012): cabeçalho e o mesmo contêiner da Home.
// Sem casal não há o que planejar: volta para a aba Casal da Home (FR-031).
export default async function CouplePlanningLayout({ children }: { children: ReactNode }) {
  const userId = await requireUserId();
  const [couple, { localizePath }] = await Promise.all([getCoupleContext(userId), getI18n()]);
  if (!couple) {
    redirect(`${localizePath(HOME_PATH)}${HOME_COUPLE_SEARCH}`);
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-6 pb-28 tablet:px-6 tablet:py-8">
        {children}
      </main>
    </>
  );
}
