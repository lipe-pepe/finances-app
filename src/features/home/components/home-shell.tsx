"use client";
// Client Component: guarda o mês escolhido no select (sem ir para o endereço, FR-006) e os meses fechados já buscados, para o select valer para as duas abas (feature 014).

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
import { ClosingBanner } from "@/features/month-closing/components/closing-banner";
import { HomeViewTabs } from "@/features/home/components/home-view-tabs";
import type { HomeMonthBundle } from "@/features/home/queries";
import type { CategoryOption } from "@/features/planning/queries";
import { useView } from "@/features/view/components/view-provider";
import { useI18n } from "@/i18n/i18n-provider";
import { COUPLE_PLANNING_PATH } from "@/lib/app-routes";
import { runAction } from "@/lib/handle-action-result";
import type { HomeViewOption } from "@/lib/home-view";
import { pickInitialMonth, type HomeClosingFlags } from "@/lib/month-closing";
import { formatPlanningMonth } from "@/lib/planning-month";

type HomeShellProps = {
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
  /** Regra do Fechamento do começo do mês, por aba, calculada no servidor (feature 025) */
  closingFlags: HomeClosingFlags;
  /** Meses fechados já carregados no servidor, como o mês anterior do Fechamento automático */
  initialLoaded?: Record<string, HomeMonthBundle>;
  /** Mês fechado pedido em `?month=` (feature 026): abre nele nas duas abas, sem a faixa */
  initialMonth?: string | null;
};

/**
 * Topo da Home (features 009, 011 e 014): na mesma linha, o select de mês com o selo FECHADO e as
 * abas Casal e Individual. O mês vale para as duas abas; trocar de mês ou de aba recomeça o filtro
 * da legenda (parte ou pessoa), porque os painéis são remontados.
 */
export function HomeShell({
  today,
  currentMonth,
  months,
  current,
  couple,
  categories,
  individualPlanHref,
  individualShortcuts,
  coupleShortcuts,
  closingFlags,
  initialLoaded = {},
  initialMonth = null,
}: HomeShellProps) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const selectId = useId();
  const { view } = useView();
  // Mês fixado por aba (feature 025): null = automático, que é o mês anterior com o Fechamento do
  // começo do mês e o mês atual nos outros casos. Escolher no select fixa as duas abas; dispensar
  // a faixa fixa só a aba dela.
  // `?month=` (feature 026) começa com o mês pedido fixado nas duas abas, se ele veio carregado
  const requestedStart = initialMonth && initialLoaded[initialMonth] ? initialMonth : null;
  const [pinned, setPinned] = useState<Record<HomeViewOption, string | null>>({
    individual: requestedStart,
    couple: requestedStart,
  });
  // Meses fechados já buscados nesta visita (o mês atual vem sempre das props)
  const [loaded, setLoaded] = useState<Record<string, HomeMonthBundle>>(initialLoaded);
  const [loading, setLoading] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const autoClosing = closingFlags.autoClosing[view];
  const selectedMonth =
    pinned[view] ??
    pickInitialMonth({
      autoClosing: autoClosing && loaded[closingFlags.previousMonth] !== undefined,
      previousMonth: closingFlags.previousMonth,
      currentMonth,
    });
  const data = selectedMonth === currentMonth ? current : loaded[selectedMonth];
  // Um mês é fechado para as duas abas: só o mês atual fica aberto
  const closed = selectedMonth !== currentMonth;
  // A faixa só aparece no Fechamento automático, nunca num mês escolhido no select (FR-027)
  const showBanner = autoClosing && pinned[view] === null && closed;
  const currentPlanned = closingFlags.currentPlanned[view];

  function pinBoth(month: string) {
    setPinned({ individual: month, couple: month });
  }

  async function selectMonth(month: string) {
    setErrorKey(null);
    if (month === currentMonth || loaded[month]) {
      pinBoth(month);
      return;
    }
    setLoading(true);
    const outcome = await runAction(() => loadHomeMonth(month), {
      router,
      onSuccess: (bundle) => {
        setLoaded((previous) => ({ ...previous, [month]: bundle }));
        pinBoth(month);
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
    <HomeViewTabs leading={monthControls}>
      {showBanner && (
        <ClosingBanner
          view={view}
          previousMonth={closingFlags.previousMonth}
          newMonth={currentMonth}
          planHref={view === "couple" ? COUPLE_PLANNING_PATH : individualPlanHref}
          onDismissed={() => setPinned((previous) => ({ ...previous, [view]: currentMonth }))}
        />
      )}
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
                closing={data.coupleClosing}
                settled={data.settled}
                currentPlanned={currentPlanned}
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
                currentPlanned={currentPlanned}
              />
              {individualShortcuts}
            </>
          ))}
      </div>
    </HomeViewTabs>
  );
}
