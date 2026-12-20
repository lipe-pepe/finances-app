import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ComposedChart: ({ children }: { children: ReactNode }) => <div data-testid="chart">{children}</div>,
    Area: () => null,
    Line: () => null,
    ReferenceLine: () => null,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    CartesianGrid: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
  };
});

const loadHomeMonth = vi.fn();
vi.mock("@/features/home/actions", () => ({
  loadHomeMonth: (...args: unknown[]) => loadHomeMonth(...args),
}));
vi.mock("@/features/couple/actions", () => ({ createPartnerInvite: vi.fn() }));
vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { ToastProvider } from "@/components/toast";
import type { CoupleMonthControl } from "@/features/couple-control/queries";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import { HomeShell } from "@/features/home/components/home-shell";
import type { HomeMonthBundle, HomeMonthData, HomeMonthStatus } from "@/features/home/queries";
import { dismissMonthClosing } from "@/features/month-closing/actions";
import { ViewProvider } from "@/features/view/components/view-provider";
import type { HomeClosingFlags } from "@/lib/month-closing";
import { renderWithI18n } from "../../setup/i18n";
import { setTestUrl } from "../../setup/search-params";

// Topo da Home (feature 014): o mês e o selo FECHADO valem para as duas abas

const CATEGORIES = [{ id: "0b6f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59", name: "Moradia" }];
const COUPLE = {
  me: { displayName: "Ana Lima", firstName: "Ana", color: "pink" as const, initials: "AL", avatarUrl: null },
  partner: { displayName: "Bruno Reis", firstName: "Bruno", color: "green" as const, initials: "BR", avatarUrl: null },
};
const LIMITS = {
  revenueCents: 1000000,
  presentPercentage: 70,
  partPercentages: { essentials: 65, free: 5 },
  presentLimitCents: 700000,
  partLimitCents: { essentials: 650000, free: 50000 },
};

function individualData(month: string, status: HomeMonthStatus, spentCents = 100000): HomeMonthData {
  return {
    month,
    status,
    limits: { ...LIMITS, month, hasPlanning: status === "open" || status === "closed" },
    actualExpenses: [
      { id: `${month}-1`, name: "Mercado", amountCents: spentCents, categoryId: CATEGORIES[0].id, categoryName: "Moradia", spentOn: month.replace("-01", "-05"), part: "essentials", source: "personal" },
    ],
  };
}

function coupleData(month: string, status: HomeMonthStatus): CoupleHomeMonthData {
  const planned = status === "open" || status === "closed";
  return {
    month,
    status,
    people: [
      { userId: "a", firstName: "Ana", color: "pink", isMe: true, percent: 60, limitCents: planned ? 600_000 : 0 },
      { userId: "b", firstName: "Bruno", color: "green", isMe: false, percent: 40, limitCents: planned ? 400_000 : 0 },
    ],
    togetherLimitCents: planned ? 1_000_000 : 0,
    personalPlanningPending: false,
    expenses: planned ? [{ userId: "a", amountCents: 700_000, spentOn: month.replace("-01", "-05"), part: "essentials" }] : [],
  };
}

// Controle do casal do mês fechado, para o Fechamento da aba Casal (feature 025)
function coupleClosingData(month: string): CoupleMonthControl {
  const couple = coupleData(month, "closed");
  return {
    month,
    categories: CATEGORIES,
    people: couple.people,
    expenses: couple.expenses.map((expense, index) => ({
      id: `${month}-c${index}`,
      name: "Mercado",
      amountCents: expense.amountCents,
      categoryId: CATEGORIES[0].id,
      categoryName: "Moradia",
      spentOn: expense.spentOn,
      part: expense.part,
      source: "couple" as const,
      paidByUserId: expense.userId,
    })),
    presentLimitCents: couple.togetherLimitCents,
    partLimitCents: { essentials: 600_000, free: 400_000 },
    partPercentages: { essentials: 60, free: 40 },
  };
}

function bundle(month: string, status: HomeMonthStatus): HomeMonthBundle {
  return {
    individual: individualData(month, status),
    couple: coupleData(month, status),
    coupleClosing: status === "closed" ? coupleClosingData(month) : null,
    settled: false,
  };
}

const NO_CLOSING: HomeClosingFlags = {
  previousMonth: "2026-10-01",
  autoClosing: { individual: false, couple: false },
  currentPlanned: { individual: true, couple: true },
};

function renderShell(
  options: {
    initialView?: "couple" | "individual";
    current?: HomeMonthBundle;
    couple?: typeof COUPLE | null;
    individualPlanHref?: string;
    closingFlags?: HomeClosingFlags;
    initialLoaded?: Record<string, HomeMonthBundle>;
    initialMonth?: string | null;
  } = {},
) {
  const { initialView = "individual", current = bundle("2026-11-01", "open"), couple = COUPLE } = options;
  setTestUrl(`/pt-BR?view=${initialView}`);
  return renderWithI18n(
    <ToastProvider>
    <ViewProvider hasCouple={couple !== null} color="blue">
    <HomeShell
      today="2026-11-13"
      currentMonth="2026-11-01"
      months={["2026-11-01", "2026-10-01", "2026-09-01"]}
      current={current}
      couple={couple}
      categories={CATEGORIES}
      individualPlanHref={options.individualPlanHref ?? "/planning"}
      individualShortcuts={<nav aria-label="atalhos individuais" />}
      coupleShortcuts={<nav aria-label="atalhos do casal" />}
      closingFlags={options.closingFlags ?? NO_CLOSING}
      initialLoaded={options.initialLoaded}
      initialMonth={options.initialMonth}
    />
    </ViewProvider>
    </ToastProvider>,
  );
}

async function chooseMonth(name: string) {
  await userEvent.click(screen.getByRole("combobox", { name: "Mês" }));
  await userEvent.click(await screen.findByRole("option", { name }));
}

beforeEach(() => {
  loadHomeMonth.mockReset();
  setTestUrl("/pt-BR");
});

describe("HomeShell — linha do topo", () => {
  it("o select do mês fica na mesma linha das abas, antes delas", () => {
    renderShell();
    const select = screen.getByRole("combobox", { name: "Mês" });
    const tablist = screen.getByRole("tablist");
    expect(select.closest("div.flex.flex-wrap.justify-between")).toBe(tablist.parentElement);
    expect(select.compareDocumentPosition(tablist) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(select).toHaveTextContent("Novembro de 2026");
    expect(screen.queryByText("FECHADO")).not.toBeInTheDocument();
  });

  it("o tabpanel é nomeado pela aba e o conteúdo muda ao trocar de aba", async () => {
    renderShell();
    expect(screen.getByRole("tabpanel", { name: "Individual" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "atalhos individuais" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Casal" }));
    expect(screen.getByRole("tabpanel", { name: "Casal" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Gastos do casal no mês" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "atalhos do casal" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "atalhos individuais" })).not.toBeInTheDocument();
  });

  it("sem casal, a aba Casal mostra o convite e nenhum atalho do casal", async () => {
    renderShell({ initialView: "couple", couple: null, current: { individual: individualData("2026-11-01", "open"), couple: null, coupleClosing: null, settled: false } });
    expect(screen.getByText("Você ainda não tem um parceiro")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "atalhos do casal" })).not.toBeInTheDocument();
  });
});

describe("HomeShell — destino do Planejar e aba inicial (feature 015)", () => {
  it("o Planejar da aba Individual usa o individualPlanHref recebido", () => {
    renderShell({
      current: bundle("2026-11-01", "unplanned"),
      individualPlanHref: "/personal-planning",
    });
    expect(screen.getByRole("link", { name: "Planejar" })).toHaveAttribute("href", "/pt-BR/personal-planning");
  });

  it("o Planejar da aba Casal continua indo ao fluxo do casal", () => {
    renderShell({
      initialView: "couple",
      current: bundle("2026-11-01", "unplanned"),
      individualPlanHref: "/personal-planning",
    });
    expect(screen.getByRole("link", { name: "Planejar" })).toHaveAttribute("href", "/pt-BR/couple-planning");
  });

  it("a aba inicial vem do endereço", () => {
    renderShell({ initialView: "couple" });
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Individual" })).toHaveAttribute("aria-selected", "false");
  });
});

describe("HomeShell — troca de mês nas duas abas", () => {
  it("busca o mês fechado uma vez só, mostra FECHADO e mantém o mês ao trocar de aba", async () => {
    loadHomeMonth.mockResolvedValue({ ok: true, data: bundle("2026-10-01", "closed") });
    renderShell();
    await chooseMonth("Outubro de 2026");
    expect(loadHomeMonth).toHaveBeenCalledWith("2026-10-01");
    expect(await screen.findByText("FECHADO")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Fechamento de Outubro de 2026" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: "Casal" }));
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Outubro de 2026");
    expect(screen.getByText("FECHADO")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Fechamento de Outubro de 2026" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Cada um na sua parte" })).toBeInTheDocument();
    expect(loadHomeMonth).toHaveBeenCalledTimes(1);
  });

  it("volta ao mês atual pelo select, sem nova busca", async () => {
    loadHomeMonth.mockResolvedValue({ ok: true, data: bundle("2026-10-01", "closed") });
    renderShell();
    await chooseMonth("Outubro de 2026");
    await screen.findByText("FECHADO");
    await chooseMonth("Novembro de 2026");
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Novembro de 2026");
    expect(screen.queryByText("FECHADO")).not.toBeInTheDocument();
    expect(loadHomeMonth).toHaveBeenCalledTimes(1);
  });

  it("trocar de mês limpa o filtro da parte", async () => {
    loadHomeMonth.mockResolvedValue({ ok: true, data: bundle("2026-10-01", "closed") });
    renderShell();
    const group = screen.getByRole("group", { name: "Partes do Momento Presente" });
    await userEvent.click(within(group).getByRole("button", { name: /^Livre,/ }));
    await chooseMonth("Outubro de 2026");
    await screen.findByText("FECHADO");
    for (const button of within(
      screen.getByRole("group", { name: "Partes do Momento Presente" }),
    ).getAllByRole("button")) {
      expect(button).toHaveAttribute("aria-pressed", "false");
    }
  });

  it("trocar de mês ou de aba limpa o filtro de pessoa do casal", async () => {
    loadHomeMonth.mockResolvedValue({ ok: true, data: bundle("2026-10-01", "closed") });
    renderShell({ initialView: "couple" });
    await userEvent.click(screen.getByRole("button", { name: /^Bruno,/ }));
    expect(screen.getByRole("button", { name: /^Bruno,/ })).toHaveAttribute("aria-pressed", "true");
    await chooseMonth("Outubro de 2026");
    await screen.findByText("FECHADO");
    // Sem filtro, nenhuma pessoa fica pressionada (o botão Juntos saiu na feature 022, FR-010)
    expect(screen.getByRole("button", { name: /^Bruno,/ })).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(screen.getByRole("button", { name: /^Bruno,/ }));
    await userEvent.click(screen.getByRole("tab", { name: "Individual" }));
    await userEvent.click(screen.getByRole("tab", { name: "Casal" }));
    expect(screen.getByRole("button", { name: /^Bruno,/ })).toHaveAttribute("aria-pressed", "false");
  });

  it("falha ao buscar: avisa com role=alert e mantém o mês anterior", async () => {
    loadHomeMonth.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } });
    renderShell();
    await chooseMonth("Outubro de 2026");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível concluir a operação. Tente novamente.",
    );
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Novembro de 2026"),
    );
  });
});

describe("HomeShell — setas do teclado", () => {
  it("as setas trocam de aba e mantêm o mês", async () => {
    renderShell();
    screen.getByRole("tab", { name: "Individual" }).focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Novembro de 2026");
  });
});

// Fechamento automático do começo do mês (feature 025, US4)
describe("HomeShell — Fechamento do começo do mês (feature 025)", () => {
  const PREVIOUS = "2026-10-01";
  const flags = (individual: boolean, couple: boolean): HomeClosingFlags => ({
    previousMonth: PREVIOUS,
    autoClosing: { individual, couple },
    currentPlanned: { individual: false, couple: false },
  });
  const loadedPrevious = { [PREVIOUS]: bundle(PREVIOUS, "closed") };

  beforeEach(() => {
    vi.mocked(dismissMonthClosing).mockReset();
  });

  it("a aba com o Fechamento automático abre no mês anterior, com a faixa", () => {
    renderShell({ closingFlags: flags(true, true), initialLoaded: loadedPrevious });
    expect(screen.getByRole("heading", { name: "Fechamento de Outubro de 2026" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Outubro de 2026");
    expect(screen.getByText("outubro acabou. Hora de planejar novembro.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dispensar" })).toBeInTheDocument();
  });

  it("sem o automático, a aba abre no mês corrente e sem faixa", () => {
    renderShell({ closingFlags: flags(false, false), initialLoaded: loadedPrevious });
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Novembro de 2026");
    expect(screen.queryByText(/acabou\. Hora de planejar/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Dispensar" })).not.toBeInTheDocument();
  });

  it("cada aba decide sozinha: Individual no mês corrente e Casal no Fechamento", async () => {
    renderShell({ closingFlags: flags(false, true), initialLoaded: loadedPrevious });
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Novembro de 2026");
    await userEvent.click(screen.getByRole("tab", { name: "Casal" }));
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Outubro de 2026");
    expect(screen.getByRole("heading", { name: "Cada um na sua parte" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dispensar" })).toBeInTheDocument();
  });

  it("escolher um mês pelo select fixa a escolha e não mostra a faixa (FR-027)", async () => {
    renderShell({ closingFlags: flags(true, true), initialLoaded: loadedPrevious });
    await chooseMonth("Novembro de 2026");
    await chooseMonth("Outubro de 2026");
    expect(screen.getByRole("heading", { name: "Fechamento de Outubro de 2026" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Dispensar" })).not.toBeInTheDocument();
  });

  it("'Dispensar' leva ao mês corrente só da aba em que foi usado", async () => {
    vi.mocked(dismissMonthClosing).mockResolvedValue({ ok: true, data: undefined });
    renderShell({ closingFlags: flags(true, true), initialLoaded: loadedPrevious });
    await userEvent.click(screen.getByRole("button", { name: "Dispensar" }));
    expect(dismissMonthClosing).toHaveBeenCalledWith({ month: PREVIOUS, view: "individual" });
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Novembro de 2026"),
    );
    expect(screen.queryByRole("button", { name: "Dispensar" })).not.toBeInTheDocument();
    // A aba Casal continua no Fechamento com a faixa
    await userEvent.click(screen.getByRole("tab", { name: "Casal" }));
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Outubro de 2026");
    expect(screen.getByRole("button", { name: "Dispensar" })).toBeInTheDocument();
  });

  it("sem o mês anterior carregado, abre no mês corrente em vez de ficar vazio", () => {
    renderShell({ closingFlags: flags(true, true) });
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Novembro de 2026");
  });
});

describe("HomeShell — ?month= dos emails de fechamento (feature 026)", () => {
  const REQUESTED = "2026-09-01";
  const loaded = { [REQUESTED]: bundle(REQUESTED, "closed") };

  it("abre no mês fechado pedido, sem a faixa do começo do mês", () => {
    renderShell({
      initialMonth: REQUESTED,
      initialLoaded: loaded,
      closingFlags: {
        previousMonth: "2026-10-01",
        autoClosing: { individual: true, couple: true },
        currentPlanned: { individual: false, couple: false },
      },
    });
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Setembro de 2026");
    expect(screen.getByRole("heading", { name: "Fechamento de Setembro de 2026" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Dispensar" })).not.toBeInTheDocument();
  });

  it("vale para as duas abas", async () => {
    renderShell({ initialMonth: REQUESTED, initialLoaded: loaded });
    await userEvent.click(screen.getByRole("tab", { name: "Casal" }));
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Setembro de 2026");
    expect(screen.getByRole("heading", { name: "Cada um na sua parte" })).toBeInTheDocument();
  });

  it("sem pedido, ou com o mês pedido sem dados carregados, abre como sempre", () => {
    renderShell({ initialMonth: null, initialLoaded: loaded });
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Novembro de 2026");
    renderShell({ initialMonth: REQUESTED });
    expect(screen.getAllByRole("combobox", { name: "Mês" }).at(-1)).toHaveTextContent("Novembro de 2026");
  });
});
