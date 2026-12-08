import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { ViewPanels } from "@/features/view/components/view-panels";
import { ViewProvider } from "@/features/view/components/view-provider";
import { setTestUrl } from "../../setup/search-params";

// Painéis das abas Casal e Individual (feature 024)

describe("ViewPanels", () => {
  beforeEach(() => setTestUrl("/pt-BR/lists?view=individual"));

  it("mostra o painel da aba, o leading e o rótulo, e troca ao tocar", async () => {
    render(
      <ViewProvider hasCouple color="blue">
        <ViewPanels ariaLabel="Lista" leading={<h1>Título</h1>} couple={<p>do casal</p>} individual={<p>só meu</p>} />
      </ViewProvider>,
    );
    expect(screen.getByRole("tablist", { name: "Lista" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Título" })).toBeInTheDocument();
    expect(screen.getByText("só meu")).toBeInTheDocument();
    expect(screen.queryByText("do casal")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Casal" }));
    expect(screen.getByText("do casal")).toBeInTheDocument();
    expect(window.location.search).toBe("?view=couple");
  });
});
