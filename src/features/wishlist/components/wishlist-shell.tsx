"use client";
// Client Component: guarda a aba selecionada (Casal ou Individual); os dois painéis chegam prontos
// do servidor como ReactNode (research R11).

import { useState, type ReactNode } from "react";
import { HomeViewTabs } from "@/features/home/components/home-view-tabs";
import { useI18n } from "@/i18n/i18n-provider";
import type { HomeViewOption } from "@/lib/home-view";

type WishlistShellProps = {
  initialView: HomeViewOption;
  couple: ReactNode;
  individual: ReactNode;
};

/** Abas da Lista de Desejos, as mesmas da Home (visual, teclado e `?view=`, FR-005). */
export function WishlistShell({ initialView, couple, individual }: WishlistShellProps) {
  const { t } = useI18n();
  const [view, setView] = useState<HomeViewOption>(initialView);
  return (
    <HomeViewTabs view={view} onSelect={setView} ariaLabel={t("wishlist.tabsLabel")}>
      {view === "couple" ? couple : individual}
    </HomeViewTabs>
  );
}
