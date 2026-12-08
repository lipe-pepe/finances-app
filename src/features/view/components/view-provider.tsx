"use client";
// Client Component: a aba atual muda no navegador. A fonte única é o `?view=` do endereço (feature
// 024, research R2), e o marcador `data-accent` troca a cor da tela junto (research R1).

import { useSearchParams } from "next/navigation";
import { createContext, useContext, type ReactNode } from "react";
import { parseHomeView, VIEW_PARAM, type HomeViewOption } from "@/lib/home-view";
import { replaceSearchParam } from "@/lib/replace-search-param";
import type { UserColor } from "@/lib/user-color";

type ViewContextValue = {
  view: HomeViewOption;
  setView: (view: HomeViewOption) => void;
};

const ViewContext = createContext<ViewContextValue | null>(null);

export type ViewProviderProps = {
  /** Define a aba quando o endereço não traz um `view` válido */
  hasCouple?: boolean;
  /** Páginas sem abas: o contexto é fixo e o endereço é ignorado */
  fixedView?: HomeViewOption;
  /** Cor do usuário logado, usada no contexto individual */
  color: UserColor;
  children: ReactNode;
};

const setView = (view: HomeViewOption) => replaceSearchParam(VIEW_PARAM, view);

export function ViewProvider({ hasCouple = false, fixedView, color, children }: ViewProviderProps) {
  const searchParams = useSearchParams();
  const view = fixedView ?? parseHomeView(searchParams.get(VIEW_PARAM), hasCouple);
  const accent = view === "couple" ? "brand" : color.replace("_", "-");

  return (
    <ViewContext value={{ view, setView }}>
      <div data-accent={accent} className="contents">
        {children}
      </div>
    </ViewContext>
  );
}

/** Aba (contexto) atual da tela. */
export function useView(): ViewContextValue {
  const context = useContext(ViewContext);
  if (!context) throw new Error("useView precisa de um ViewProvider");
  return context;
}
