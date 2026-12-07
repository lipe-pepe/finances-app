import { BackLink } from "@/components/back-link";
import { redirect } from "next/navigation";
import { guardCouplePlanPage } from "@/features/couple-planning/guards";
import { getCouplePlanPageData } from "@/features/couple-planning/queries";
import { CouplePlanTabs } from "@/features/couple-planning/components/couple-plan-page/couple-plan-tabs";
import { AppHeader } from "@/features/planning/components/app-header";
import { EMPTY_LIST_ITEMS, getListItems } from "@/features/lists/queries";
import { getI18n } from "@/i18n/dictionaries";
import { HOME_COUPLE_SEARCH, HOME_PATH } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { parseCouplePlanTab } from "@/lib/couple-plan-tab";
import { formatPlanningMonth, getCurrentPlanningMonth } from "@/lib/planning-month";
import { PLANNING_TAB_PARAM } from "@/lib/planning-tab";

type CouplePlanPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Página livre do casal (feature 015, FR-015c): gastos e metas do casal depois da confirmação, com
// as abas Momento Presente e Momento Futuro e salvamento por item. Sem casal volta à Home; com o
// planejamento ainda não confirmado, leva ao fluxo do casal.
export default async function CouplePlanPage({ searchParams }: CouplePlanPageProps) {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  await guardCouplePlanPage(userId, month);
  const [data, params, { t, locale, localizePath }, listItems] = await Promise.all([
    getCouplePlanPageData(userId, month),
    searchParams,
    getI18n(),
    // Listas do casal para os seletores (features 021 e 023)
    getListItems(userId, "couple", month),
  ]);
  if (!data) redirect(`${localizePath(HOME_PATH)}${HOME_COUPLE_SEARCH}`);

  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 tablet:px-6 tablet:py-10">
        <BackLink href={`${localizePath(HOME_PATH)}${HOME_COUPLE_SEARCH}`} />
        <div className="flex flex-col gap-1">
          <h2 className="text-3xl font-bold tracking-tight tablet:text-4xl">{t("couplePlanPage.title")}</h2>
          <p className="text-muted-foreground">{formatPlanningMonth(month, locale)}</p>
        </div>
        <CouplePlanTabs
          initialTab={parseCouplePlanTab(params[PLANNING_TAB_PARAM])}
          data={data}
          listItems={listItems ?? EMPTY_LIST_ITEMS}
        />
      </main>
    </>
  );
}
