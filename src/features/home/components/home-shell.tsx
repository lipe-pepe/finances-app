"use client";
// Client Component: guarda o mês escolhido no select (sem ir para o endereço, FR-006), a aba
// selecionada e os meses fechados já buscados, para o select valer para as duas abas (feature 014).

import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CouplePanel } from "@/features/couple/components/couple-panel";
import type { CoupleView } from "@/features/couple/queries";
import { loadHomeMonth } from "@/features/home/actions";
import { HomeView } from "@/features/home/components/home-view";
import { HomeViewTabs } from "@/features/home/components/home-view-tabs";
import type { HomeMonthBundle } from "@/features/home/queries";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { runAction } from "@/lib/handle-action-result";
import type { HomeViewOption } from "@/lib/home-view";
import { formatPlanningMonth } from "@/lib/planning-month";

type HomeShellProps = {
  initialView: HomeViewOption;
  today: string;
  currentMonth: string;
  /** Meses do select, do mais recente ao mais antigo (FR-007) */
  months: string[];
  /** Mês atual das duas abas, sempre vindo do servidor (atualizado pela revalidação) */
  current: HomeMonthBundle;
  /** Casal do usuário; null sem parceiro */
  couple: CoupleView | null;
  categories: CategoryOption[];
  /** Destino do Planejar da aba Individual, calculado no servidor (feature 015, FR-003) */
  individualPlanHref: string;
  /** Atalhos do fim de cada aba (Server Components vindos da página) */
  individualShortcuts: ReactNode;
  coupleShortcuts: ReactNode;
};

/**
 * Topo da Home (features 009, 011 e 014): na mesma linha, o select de mês com o selo FECHADO e as
 * abas Casal e Individual. O mês vale para as duas abas; trocar de mês ou de aba recomeça o filtro
 * da legenda (parte ou pessoa), porque os painéis são remontados.
 */
export function HomeShell({
  initialView,
  today,
  currentMonth,
  months,
  current,
  couple,
  categories,
  individualPlanHref,
  individualShortcuts,
  coupleShortcuts,
}: HomeShellProps) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const selectId = useId();
  const [view, setView] = useState<HomeViewOption>(initialView);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  // Meses fechados já buscados nesta visita (o mês atual vem sempre das props)
  const [loaded, setLoaded] = useState<Record<string, HomeMonthBundle>>({});
  const [loading, setLoading] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const data = selectedMonth === currentMonth ? current : loaded[selectedMonth];
  // Um mês é fechado para as duas abas: só o mês atual fica aberto
  const closed = selectedMonth !== currentMonth;

  async function selectMonth(month: string) {
    setErrorKey(null);
    if (month === currentMonth || loaded[month]) {
      setSelectedMonth(month);
      return;
    }
    setLoading(true);
    const outcome = await runAction(() => loadHomeMonth(month), {
      router,
      onSuccess: (bundle) => {
        setLoaded((previous) => ({ ...previous, [month]: bundle }));
        setSelectedMonth(month);
      },
    });
    setLoading(false);
    // Em caso de falha o mês anterior continua selecionado
    if (!outcome.ok) setErrorKey(outcome.messageKey ?? "errors.generic");
  }

  const monthControls = (
    <>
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
    </>
  );

  return (
    <HomeViewTabs view={view} onSelect={setView} leading={monthControls}>
      {errorKey && (
        <p role="alert" className="text-sm text-destructive">
          {t(errorKey)}
        </p>
      )}
      <div aria-busy={loading} aria-live="polite" className="flex flex-col gap-10">
        {loading && <p className="sr-only">{t("home.loading")}</p>}
        {data &&
          (view === "couple" ? (
            <>
              <CouplePanel
                key={selectedMonth}
                couple={couple}
                home={data.couple}
                today={today}
                currentMonth={currentMonth}
                categories={categories}
                onGoToCurrent={() => void selectMonth(currentMonth)}
              />
              {couple && coupleShortcuts}
            </>
          ) : (
            <>
              <HomeView
                key={selectedMonth}
                today={today}
                currentMonth={currentMonth}
                data={data.individual}
                categories={categories}
                planHref={individualPlanHref}
                onGoToCurrent={() => void selectMonth(currentMonth)}
              />
              {individualShortcuts}
            </>
          ))}
      </div>
    </HomeViewTabs>
  );
}
