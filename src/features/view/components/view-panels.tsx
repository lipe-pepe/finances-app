"use client";
// Client Component: mostra o painel da aba atual; os dois chegam prontos do servidor como
// ReactNode (feature 024, research R4).

import type { ReactNode } from "react";
import { HomeViewTabs } from "@/features/home/components/home-view-tabs";
import { useView } from "@/features/view/components/view-provider";

type ViewPanelsProps = {
  couple: ReactNode;
  individual: ReactNode;
  /** Conteúdo à esquerda das abas (título da página) */
  leading?: ReactNode;
  ariaLabel?: string;
};

export function ViewPanels({ couple, individual, leading, ariaLabel }: ViewPanelsProps) {
  const { view } = useView();
  return (
    <HomeViewTabs leading={leading} ariaLabel={ariaLabel}>
      {view === "couple" ? couple : individual}
    </HomeViewTabs>
  );
}
