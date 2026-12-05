import type { Metadata } from "next";
import { NoPartnerCard } from "@/features/couple/components/no-partner-card";
import { getCouple } from "@/features/couple/queries";
import { AppHeader } from "@/features/planning/components/app-header";
import { WishPanel } from "@/features/wishlist/components/wish-panel";
import { WishlistShell } from "@/features/wishlist/components/wishlist-shell";
import { getCategoryOptions } from "@/features/planning/categories";
import { getWishes } from "@/features/wishlist/queries";
import { getI18n } from "@/i18n/dictionaries";
import { APP_NAME } from "@/lib/app-name";
import { requireUserId } from "@/lib/auth";
import { parseHomeView, VIEW_PARAM } from "@/lib/home-view";
import { getCurrentPlanningMonth } from "@/lib/planning-month";

type WishlistPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("wishlist.pageTitle", { app: APP_NAME }) };
}

// Lista de Desejos (feature 021): as abas Casal e Individual da Home, com `?view=`. Os painéis são
// renderizados aqui, no servidor; o shell só troca a aba. Sem parceiro, a aba Casal mostra o
// convite, sem formulário (FR-008).
export default async function WishlistPage({ searchParams }: WishlistPageProps) {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  const [{ t }, couple, individualWishes, coupleWishes, params, categories] = await Promise.all([
    getI18n(),
    getCouple(userId),
    getWishes(userId, "individual", month),
    getWishes(userId, "couple", month),
    searchParams,
    // Opções do campo de categoria dos desejos (feature 022, FR-022)
    getCategoryOptions(),
  ]);
  const hasCouple = couple !== null;

  return (
    <>
      <AppHeader current="wishlist" />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-6 pb-28 tablet:px-6 tablet:py-8">
        <h1 className="text-3xl font-bold tracking-tight">{t("wishlist.title")}</h1>
        <WishlistShell
          initialView={parseHomeView(params[VIEW_PARAM], hasCouple)}
          couple={
            hasCouple && coupleWishes ? (
              <WishPanel scope="couple" wishes={coupleWishes} categories={categories} />
            ) : (
              <NoPartnerCard />
            )
          }
          individual={<WishPanel scope="individual" wishes={individualWishes ?? []} categories={categories} />}
        />
      </main>
    </>
  );
}
