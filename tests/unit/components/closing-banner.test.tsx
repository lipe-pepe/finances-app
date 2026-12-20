import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const dismissMonthClosing = vi.fn();
vi.mock("@/features/month-closing/actions", () => ({
  markCoupleSettlement: vi.fn(),
  undoCoupleSettlement: vi.fn(),
  dismissMonthClosing: (...args: unknown[]) => dismissMonthClosing(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { ClosingBanner } from "@/features/month-closing/components/closing-banner";
import { renderWithI18n } from "../../setup/i18n";

// Faixa do começo do mês (spec 025, US4, FR-024 e FR-025)

const onDismissed = vi.fn();

function renderBanner(view: "individual" | "couple" = "individual", locale?: "en-US") {
  return renderWithI18n(
    <ClosingBanner
      view={view}
      previousMonth="2026-10-01"
      newMonth="2026-11-01"
      planHref={view === "couple" ? "/couple-planning" : "/planning?view=individual"}
      onDismissed={onDismissed}
    />,
    { locale },
  );
}

beforeEach(() => {
  dismissMonthClosing.mockReset();
  onDismissed.mockReset();
});

describe("ClosingBanner", () => {
  it("mostra '<mês anterior> acabou. Hora de planejar <mês novo>.'", () => {
    renderBanner();
    expect(screen.getByText("outubro acabou. Hora de planejar novembro.")).toBeInTheDocument();
  });

  it("em inglês", () => {
    renderBanner("individual", "en-US");
    expect(screen.getByText("October is over. Time to plan November.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
  });

  it("o botão 'Planejar <mês novo>' leva ao fluxo da aba", () => {
    renderBanner();
    expect(screen.getByRole("link", { name: "Planejar novembro" })).toHaveAttribute(
      "href",
      "/pt-BR/planning?view=individual",
    );
  });

  it("no casal o botão leva ao planejamento do casal", () => {
    renderBanner("couple");
    expect(screen.getByRole("link", { name: "Planejar novembro" })).toHaveAttribute("href", "/pt-BR/couple-planning");
  });

  it("'Dispensar' chama a action com o mês anterior e a aba, e avisa o pai", async () => {
    dismissMonthClosing.mockResolvedValue({ ok: true, data: undefined });
    renderBanner("couple");
    await userEvent.click(screen.getByRole("button", { name: "Dispensar" }));
    expect(dismissMonthClosing).toHaveBeenCalledWith({ month: "2026-10-01", view: "couple" });
    expect(onDismissed).toHaveBeenCalledTimes(1);
  });

  it("em erro, não avisa o pai e mostra a mensagem", async () => {
    dismissMonthClosing.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } });
    renderBanner();
    await userEvent.click(screen.getByRole("button", { name: "Dispensar" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(onDismissed).not.toHaveBeenCalled();
  });
});
