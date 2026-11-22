import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const saveAllocation = vi.fn();
const push = vi.fn();
vi.mock("@/features/allocation/actions", () => ({
  saveAllocation: (...args: unknown[]) => saveAllocation(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));

import { AllocationProvider } from "@/features/allocation/components/allocation-provider";
import { AllocationSlider } from "@/features/allocation/components/allocation-slider";
import { PlannedAmount } from "@/features/allocation/components/planned-amount";
import { useAllocation } from "@/features/allocation/components/allocation-provider";

/** Mostra as partes do provider para conferir o reajuste (feature 006). */
function PartsProbe() {
  const { parts } = useAllocation();
  return <output data-testid="parts">{`${parts.essentials}/${parts.free}`}</output>;
}

function renderSlider(initial = 70, revenueCents = 600000) {
  return render(
    <AllocationProvider initialEssentialPercentage={initial}>
      <AllocationSlider revenueCents={revenueCents} />
    </AllocationProvider>,
  );
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

describe("AllocationSlider + PlannedAmount", () => {
  beforeEach(() => {
    saveAllocation.mockReset();
    push.mockReset();
  });

  it("exibe as porcentagens e os valores abaixo dos rótulos (feature 007, FR-002)", () => {
    renderSlider(70, 600000);
    expect(screen.getByText("Momento Presente 70%")).toBeInTheDocument();
    expect(screen.getByText("Momento Futuro 30%")).toBeInTheDocument();
    expect(screen.getByTestId("slider-value-expenses")).toHaveTextContent("R$ 4.200,00");
    expect(screen.getByTestId("slider-value-goals")).toHaveTextContent("R$ 1.800,00");
  });

  it("pinta o próprio slider nas duas cores, sem barra separada (feature 007, FR-001)", () => {
    const { container } = renderSlider(70);
    expect(container.querySelector('[data-slot="slider"]')).toHaveClass(
      "[&_[data-slot=slider-range]]:bg-present",
      "[&_[data-slot=slider-track]]:bg-future",
    );
    expect(container.querySelector('[aria-hidden="true"].h-3')).toBeNull();
  });

  it("marca os rótulos com a cor de cada momento", () => {
    renderSlider(70);
    expect(screen.getByText("Momento Presente 70%").querySelector(".bg-present")).not.toBeNull();
    expect(screen.getByText("Momento Futuro 30%").querySelector(".bg-future")).not.toBeNull();
  });

  it("identifica o slider pelo nome dos dois momentos", () => {
    renderSlider(70);
    expect(
      screen.getByRole("slider", { name: "Divisão entre Momento Presente e Momento Futuro" }),
    ).toBeInTheDocument();
  });

  it("PlannedAmount mostra o planejado da seção (cabeçalhos das abas)", () => {
    render(
      <AllocationProvider initialEssentialPercentage={70}>
        <PlannedAmount section="expenses" revenueCents={600000} />
      </AllocationProvider>,
    );
    expect(screen.getByTestId("planned-expenses")).toHaveTextContent("Planejado (70% da receita): R$ 4.200,00");
  });

  it("atualiza em tempo real e salva uma vez ao soltar (teclado = mover + soltar)", async () => {
    saveAllocation.mockResolvedValue({ ok: true, data: { essentialPercentage: 71 } });
    renderSlider(70);
    const slider = screen.getByRole("slider");
    await act(async () => {
      fireEvent.keyDown(slider, { key: "ArrowRight" });
    });
    expect(screen.getByText("Momento Presente 71%")).toBeInTheDocument();
    expect(screen.getByTestId("slider-value-expenses")).toHaveTextContent("R$ 4.260,00");
    expect(screen.getByTestId("slider-value-goals")).toHaveTextContent("R$ 1.740,00");
    expect(saveAllocation).toHaveBeenCalledTimes(1);
    expect(saveAllocation).toHaveBeenCalledWith({ essentialPercentage: 71 });
    expect(await screen.findByText("Salvo")).toBeInTheDocument();
  });

  it("só o último commit define o estado de salvo", async () => {
    const first = deferred<unknown>();
    const second = deferred<unknown>();
    saveAllocation.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    renderSlider(50);
    const slider = screen.getByRole("slider");
    await act(async () => {
      fireEvent.keyDown(slider, { key: "ArrowRight" });
      fireEvent.keyDown(slider, { key: "ArrowRight" });
    });
    // A resposta mais recente chega primeiro; a antiga, com erro, deve ser ignorada
    await act(async () => {
      second.resolve({ ok: true, data: { essentialPercentage: 52 } });
    });
    await act(async () => {
      first.resolve({ ok: false, error: { code: "UNKNOWN" } });
    });
    expect(screen.getByText("Salvo")).toBeInTheDocument();
    expect(screen.queryByText(/Divisão não salva/)).not.toBeInTheDocument();
  });

  it("mostra aviso e permite tentar novamente quando o salvamento falha", async () => {
    saveAllocation
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce({ ok: true, data: { essentialPercentage: 71 } });
    renderSlider(70);
    await act(async () => {
      fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
    });
    expect(await screen.findByText("Divisão não salva")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(saveAllocation).toHaveBeenLastCalledWith({ essentialPercentage: 71 });
    expect(await screen.findByText("Salvo")).toBeInTheDocument();
  });

  it("redireciona para /login quando a sessão expirou", async () => {
    saveAllocation.mockResolvedValue({ ok: false, error: { code: "UNAUTHENTICATED" } });
    renderSlider(70);
    await act(async () => {
      fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowLeft" });
    });
    expect(push).toHaveBeenCalledWith("/login");
  });

  it("reajusta as partes do Momento Presente ao mover o slider (feature 006, FR-008)", async () => {
    saveAllocation.mockResolvedValue({
      ok: true,
      data: { essentialPercentage: 69, parts: { essentials: 64, free: 5 } },
    });
    render(
      <AllocationProvider initialEssentialPercentage={70} initialFreePercentage={5}>
        <AllocationSlider revenueCents={600000} />
        <PartsProbe />
      </AllocationProvider>,
    );
    expect(screen.getByTestId("parts")).toHaveTextContent("65/5");
    await act(async () => {
      fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowLeft" });
    });
    expect(saveAllocation).toHaveBeenCalledWith({ essentialPercentage: 69 });
    expect(await screen.findByText("Salvo")).toBeInTheDocument();
    expect(screen.getByTestId("parts")).toHaveTextContent("64/5");
  });

  it("aplica as partes devolvidas pelo servidor", async () => {
    saveAllocation.mockResolvedValue({
      ok: true,
      data: { essentialPercentage: 69, parts: { essentials: 61, free: 4 } },
    });
    render(
      <AllocationProvider initialEssentialPercentage={70} initialFreePercentage={5}>
        <AllocationSlider revenueCents={600000} />
        <PartsProbe />
      </AllocationProvider>,
    );
    await act(async () => {
      fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowLeft" });
    });
    await screen.findByText("Salvo");
    expect(screen.getByTestId("parts")).toHaveTextContent("61/4");
  });

  describe("modo controlado, sem salvar (feature 015, FR-006)", () => {
    it("avisa onChange com a divisão e não chama a action nem mostra o estado de salvo", async () => {
      const onChange = vi.fn();
      render(
        <AllocationProvider initialEssentialPercentage={70} initialFreePercentage={10} autoSave={false} onChange={onChange}>
          <AllocationSlider revenueCents={600000} />
        </AllocationProvider>,
      );
      await act(async () => {
        fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
      });
      expect(screen.getByText("Momento Presente 71%")).toBeInTheDocument();
      expect(onChange).toHaveBeenCalledWith({ presentPercentage: 71, freePercentage: 10 });
      expect(saveAllocation).not.toHaveBeenCalled();
      expect(screen.queryByText("Salvo")).not.toBeInTheDocument();
      expect(screen.queryByText("Salvando…")).not.toBeInTheDocument();
    });
  });
});
