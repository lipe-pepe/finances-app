import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { useView, ViewProvider, type ViewProviderProps } from "@/features/view/components/view-provider";
import { setTestUrl } from "../../setup/search-params";

// Aba atual com fonte única no endereço (feature 024, research R1 e R2)

function Probe() {
  const { view, setView } = useView();
  return (
    <>
      <p data-testid="view">{view}</p>
      <button onClick={() => setView("individual")}>individual</button>
      <button onClick={() => setView("couple")}>couple</button>
    </>
  );
}

function renderProvider(props: Partial<ViewProviderProps> = {}) {
  const { container } = render(
    <ViewProvider color="green" {...props}>
      <Probe />
    </ViewProvider>,
  );
  return () => container.querySelector("[data-accent]")?.getAttribute("data-accent");
}

const view = () => screen.getByTestId("view").textContent;

describe("ViewProvider", () => {
  beforeEach(() => setTestUrl("/pt-BR"));

  it("sem view válido, abre Casal com casal", () => {
    setTestUrl("/pt-BR?view=x");
    renderProvider({ hasCouple: true });
    expect(view()).toBe("couple");
  });

  it("sem view válido, abre Individual sem casal", () => {
    renderProvider({ hasCouple: false });
    expect(view()).toBe("individual");
  });

  it("setView grava sempre o valor, inclusive individual", async () => {
    renderProvider({ hasCouple: true });
    await userEvent.click(screen.getByRole("button", { name: "individual" }));
    expect(window.location.search).toBe("?view=individual");
    expect(view()).toBe("individual");
  });

  it("o endereço alterado por fora troca a aba", () => {
    renderProvider({ hasCouple: true });
    act(() => setTestUrl("/pt-BR?view=individual"));
    expect(view()).toBe("individual");
  });

  it("fixedView ignora o endereço", () => {
    setTestUrl("/pt-BR?view=individual");
    renderProvider({ fixedView: "couple" });
    expect(view()).toBe("couple");
  });

  it("data-accent é a marca no casal e a cor do perfil no individual", async () => {
    const accent = renderProvider({ hasCouple: true, color: "light_blue" });
    expect(accent()).toBe("brand");
    await userEvent.click(screen.getByRole("button", { name: "individual" }));
    expect(accent()).toBe("light-blue");
  });
});
