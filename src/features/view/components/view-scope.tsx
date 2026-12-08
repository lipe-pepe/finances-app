import type { ReactNode } from "react";
import { getProfile } from "@/features/profile/queries";
import { ViewProvider } from "@/features/view/components/view-provider";
import { requireUserId } from "@/lib/auth";
import type { HomeViewOption } from "@/lib/home-view";

type ViewScopeProps = { children: ReactNode } & (
  | { hasCouple: boolean; fixedView?: never }
  | { fixedView: HomeViewOption; hasCouple?: never }
);

/** Envolve cabeçalho e conteúdo com a aba atual e a cor do contexto (feature 024). */
export async function ViewScope({ hasCouple, fixedView, children }: ViewScopeProps) {
  const { color } = await getProfile(await requireUserId());
  return (
    <ViewProvider hasCouple={hasCouple} fixedView={fixedView} color={color}>
      {children}
    </ViewProvider>
  );
}
