import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { ViewBackLink } from "@/features/view/components/view-back-link";
import { ViewProvider } from "@/features/view/components/view-provider";
import { setTestUrl } from "../../setup/search-params";

// "Voltar" para a Home na aba atual (feature 024, FR-005)

describe("ViewBackLink", () => {
  beforeEach(() => setTestUrl("/pt-BR/control?view=couple"));

  it("o destino acompanha a troca de aba", () => {
    render(
      <ViewProvider hasCouple color="blue">
        <ViewBackLink />
      </ViewProvider>,
    );
    const link = () => screen.getByRole("link", { name: "Voltar" });
    expect(link()).toHaveAttribute("href", "/pt-BR?view=couple");
    act(() => setTestUrl("/pt-BR/control?view=individual"));
    expect(link()).toHaveAttribute("href", "/pt-BR?view=individual");
  });
});
