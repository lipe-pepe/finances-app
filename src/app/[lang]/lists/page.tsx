import type { Metadata } from "next";
import { NoPartnerCard } from "@/features/couple/components/no-partner-card";
import { getCouple } from "@/features/couple/queries";
import { AppHeader } from "@/features/planning/components/app-header";
import { ListsPanel } from "@/features/lists/components/lists-panel";
import { ListsShell } from "@/features/lists/components/lists-shell";
import { getCategoryOptions } from "@/features/planning/categories";
import { EMPTY_LIST_ITEMS, getListItems } from "@/features/lists/queries";
import { getI18n } from "@/i18n/dictionaries";
import { APP_NAME } from "@/lib/app-name";
import { requireUserId } from "@/lib/auth";
import { parseHomeView, VIEW_PARAM } from "@/lib/home-view";
import { getCurrentPlanningMonth } from "@/lib/planning-month";

type ListsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("lists.pageTitle", { app: APP_NAME }) };
}

// Listas (features 021 e 023): as abas Casal e Individual da Home, com `?view=`. Os painéis são
// renderizados aqui, no servidor; o shell só troca a aba. Sem parceiro, a aba Casal mostra só o
// convite, sem nenhuma lista.
export default async function ListsPage({ searchParams }: ListsPageProps) {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  const [{ t }, couple, individualItems, coupleItems, params, categories] = await Promise.all([
    getI18n(),
    getCouple(userId),
    getListItems(userId, "individual", month),
    getListItems(userId, "couple", month),
    searchParams,
    // Opções do campo de categoria dos itens
    getCategoryOptions(),
  ]);
  const hasCouple = couple !== null;

  return (
    <>
      <AppHeader current="lists" />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-6 pb-28 tablet:px-6 tablet:py-8">
        <h1 className="text-3xl font-bold tracking-tight">{t("lists.title")}</h1>
        <ListsShell
          initialView={parseHomeView(params[VIEW_PARAM], hasCouple)}
          couple={
            hasCouple && coupleItems ? (
              <ListsPanel scope="couple" items={coupleItems} categories={categories} />
            ) : (
              <NoPartnerCard />
            )
          }
          individual={<ListsPanel scope="individual" items={individualItems ?? EMPTY_LIST_ITEMS} categories={categories} />}
        />
      </main>
    </>
  );
}
