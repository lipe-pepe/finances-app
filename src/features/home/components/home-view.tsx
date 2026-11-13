"use client";
// Client Component: guarda o mês escolhido no select (sem ir para o endereço, FR-006), busca outros
// meses no servidor, a parte ativa do painel e os estados de cada mês.

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ActualExpenseForm } from "@/features/control/components/actual-expense-form";
import {
  ActualExpenseSheetProvider,
  RegisterExpenseButton,
} from "@/features/control/components/actual-expense-sheet";
import { MonthOverview } from "@/features/control/components/month-overview";
import { loadHomeMonth } from "@/features/home/actions";
import {
  ClosedMonthNotice,
  NotPlannedMonthCard,
  UnplannedMonthCard,
} from "@/features/home/components/home-month-states";
import { HomeViewTabs } from "@/features/home/components/home-view-tabs";
import type { HomeMonthData } from "@/features/home/queries";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { getMonthRange } from "@/lib/calendar";
import { runAction } from "@/lib/handle-action-result";
import { formatPlanningMonth } from "@/lib/planning-month";
import type { PresentPart } from "@/lib/present-parts";

type HomeViewProps = {
  today: string;
  currentMonth: string;
  /** Meses do select, do mais recente ao mais antigo (FR-007) */
  months: string[];
  /** Mês atual, sempre vindo do servidor (atualizado pela revalidação depois de registrar) */
  current: HomeMonthData;
  categories: CategoryOption[];
};

/**
 * Home (feature 009): abas, select de mês com o selo FECHADO e, conforme o estado do mês, o painel
 * do Controle com o formulário, o aviso de mês fechado ou os convites de planejamento.
 */
export function HomeView({ today, currentMonth, months, current, categories }: HomeViewProps) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const selectId = useId();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  // Meses fechados já buscados nesta visita (o mês atual vem sempre das props)
  const [loaded, setLoaded] = useState<Record<string, HomeMonthData>>({});
  const [loading, setLoading] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [activePart, setActivePart] = useState<PresentPart | null>(null);

  const data = selectedMonth === currentMonth ? current : loaded[selectedMonth];
  const closed = data ? data.status === "closed" || data.status === "closedUnplanned" : false;

  async function selectMonth(month: string) {
    setErrorKey(null);
    // A parte ativa vale só para o mês em que foi escolhida (FR-011)
    setActivePart(null);
    if (month === currentMonth || loaded[month]) {
      setSelectedMonth(month);
      return;
    }
    setLoading(true);
    const outcome = await runAction(() => loadHomeMonth(month), {
      router,
      onSuccess: (monthData) => {
        setLoaded((previous) => ({ ...previous, [month]: monthData }));
        setSelectedMonth(month);
      },
    });
    setLoading(false);
    // Em caso de falha o mês anterior continua selecionado
    if (!outcome.ok) setErrorKey(outcome.messageKey ?? "errors.generic");
  }

  function togglePart(part: PresentPart) {
    setActivePart((active) => (active === part ? null : part));
  }

  return (
    <ActualExpenseSheetProvider categories={categories}>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-4">
          <div className="flex justify-end">
            <HomeViewTabs />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Label htmlFor={selectId} className="sr-only">
              {t("home.monthLabel")}
            </Label>
            <Select value={selectedMonth} onValueChange={(month) => void selectMonth(month)} disabled={loading}>
              <SelectTrigger id={selectId} className="min-h-11 min-w-56 text-lg font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((month) => (
                  <SelectItem key={month} value={month} className="min-h-11">
                    {formatPlanningMonth(month, locale)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {closed && (
              <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-bold tracking-widest">
                {t("home.closedBadge")}
              </span>
            )}
          </div>
          {errorKey && (
            <p role="alert" className="text-sm text-destructive">
              {t(errorKey)}
            </p>
          )}
        </div>

        <div aria-busy={loading} aria-live="polite">
          {loading && <p className="sr-only">{t("home.loading")}</p>}
          {data && (
            <HomeMonthContent
              data={data}
              today={today}
              currentMonth={currentMonth}
              categories={categories}
              activePart={activePart}
              onTogglePart={togglePart}
              onGoToCurrent={() => void selectMonth(currentMonth)}
            />
          )}
        </div>
      </div>
      {data?.status === "open" && <RegisterExpenseButton />}
    </ActualExpenseSheetProvider>
  );
}

type HomeMonthContentProps = {
  data: HomeMonthData;
  today: string;
  currentMonth: string;
  categories: CategoryOption[];
  activePart: PresentPart | null;
  onTogglePart: (part: PresentPart) => void;
  onGoToCurrent: () => void;
};

/** Conteúdo do mês conforme o estado (data-model.md, HomeMonthStatus). */
function HomeMonthContent({
  data,
  today,
  currentMonth,
  categories,
  activePart,
  onTogglePart,
  onGoToCurrent,
}: HomeMonthContentProps) {
  const { t, locale } = useI18n();

  if (data.status === "unplanned") return <UnplannedMonthCard month={data.month} />;
  if (data.status === "closedUnplanned") return <NotPlannedMonthCard />;

  const isOpen = data.status === "open";
  // No mês fechado o gráfico vai até o último dia do mês
  const endDate = isOpen ? today : getMonthRange(data.month).last;

  return (
    <div className="flex flex-wrap items-start gap-10">
      <section
        aria-label={formatPlanningMonth(data.month, locale)}
        className="flex min-w-0 flex-[999_1_560px] flex-col gap-5"
      >
        <MonthOverview
          actualExpenses={data.actualExpenses}
          endDate={endDate}
          monthLabel={formatPlanningMonth(data.month, locale)}
          partPercentages={data.limits.partPercentages}
          presentLimitCents={data.limits.presentLimitCents}
          partLimitCents={data.limits.partLimitCents}
          activePart={activePart}
          onTogglePart={onTogglePart}
        />
      </section>
      <aside
        aria-labelledby="home-form-title"
        className={
          isOpen
            ? "hidden min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-xl border bg-card p-5 tablet:flex"
            : "flex min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-xl border bg-card p-5"
        }
      >
        <h2 id="home-form-title" className="font-semibold">
          {t("control.registerSheetTitle")}
        </h2>
        {isOpen ? (
          <ActualExpenseForm mode="create" categories={categories} />
        ) : (
          <ClosedMonthNotice currentMonth={currentMonth} onGoToCurrent={onGoToCurrent} />
        )}
      </aside>
    </div>
  );
}
