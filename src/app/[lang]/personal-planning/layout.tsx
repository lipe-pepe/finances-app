import type { ReactNode } from "react";
import { AppHeader } from "@/features/planning/components/app-header";
import { ViewScope } from "@/features/view/components/view-scope";

// Layout do fluxo de planejamento individual (feature 015): cabeçalho e o mesmo contêiner da Home.
// Sem proteção aqui: layouts não re-renderizam na navegação entre etapas, então os redirecionamentos
// (casal formado, mês confirmado) ficam em cada page.tsx (research R4).
export default function PersonalPlanningLayout({ children }: { children: ReactNode }) {
  return (
    <ViewScope fixedView="individual">
      <AppHeader current="planning" />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-6 pb-28 tablet:px-6 tablet:py-8">
        {children}
      </main>
    </ViewScope>
  );
}
