import { BackLink } from "@/components/back-link";
import { ActualExpenseForm } from "@/features/control/components/actual-expense-form";
import {
  ActualExpenseSheetProvider,
  RegisterExpenseButton,
} from "@/features/control/components/actual-expense-sheet";
import { ControlDashboard } from "@/features/control/components/control-dashboard";
import { getControlData } from "@/features/control/queries";
import { AppHeader } from "@/features/planning/components/app-header";
import { HOME_INDIVIDUAL_SEARCH, HOME_PATH } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { getToday } from "@/lib/calendar";
import { getI18n } from "@/i18n/dictionaries";

// Página Controle: gastos realizados do mês atual, renderizada no servidor a cada requisição.
// Desktop: dashboard à esquerda e formulário de registro num card à direita (FR-012).
// Abaixo de 720 px: botão fixo no rodapé que abre o formulário num painel (FR-013).
export default async function ControlPage() {
  const userId = await requireUserId();
  const today = getToday(new Date());
  const [data, { t, localizePath }] = await Promise.all([getControlData(userId, today), getI18n()]);

  return (
    <>
      <AppHeader />
      <ActualExpenseSheetProvider categories={data.categories}>
        <main className="mx-auto flex w-full max-w-6xl flex-wrap items-start gap-10 px-4 pt-8 pb-28 tablet:px-6 tablet:py-10">
          <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
            <BackLink href={`${localizePath(HOME_PATH)}${HOME_INDIVIDUAL_SEARCH}`} />
            <ControlDashboard
              today={data.today}
              categories={data.categories}
              actualExpenses={data.actualExpenses}
              partPercentages={data.partPercentages}
              presentLimitCents={data.presentLimitCents}
              partLimitCents={data.partLimitCents}
            />
          </div>
          <aside
            aria-labelledby="register-expense-title"
            className="hidden min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-xl border bg-card p-5 tablet:flex"
          >
            <h2 id="register-expense-title" className="font-semibold">
              {t("control.registerSheetTitle")}
            </h2>
            <ActualExpenseForm mode="create" categories={data.categories} />
          </aside>
        </main>
        <RegisterExpenseButton />
      </ActualExpenseSheetProvider>
    </>
  );
}
