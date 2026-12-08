"use client";
// Client Component: o título acompanha a aba, que muda no navegador (feature 024).

import type { ReactNode } from "react";
import { useView } from "@/features/view/components/view-provider";

type ViewTitleProps = {
  couple: string;
  individual: string;
  /** Mês da página */
  subtitle?: ReactNode;
};

export function ViewTitle({ couple, individual, subtitle }: ViewTitleProps) {
  const { view } = useView();
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-3xl font-bold tracking-tight tablet:text-4xl">
        {view === "couple" ? couple : individual}
      </h2>
      {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
    </div>
  );
}
