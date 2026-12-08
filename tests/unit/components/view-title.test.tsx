import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { ViewProvider } from "@/features/view/components/view-provider";
import { ViewTitle } from "@/features/view/components/view-title";
import { setTestUrl } from "../../setup/search-params";

// Título conforme a aba (feature 024)

describe("ViewTitle", () => {
  beforeEach(() => setTestUrl("/pt-BR/planning?view=couple"));

  it("acompanha a troca de aba", () => {
    render(
      <ViewProvider hasCouple color="blue">
        <ViewTitle couple="Do casal" individual="Individual" subtitle="Dezembro" />
      </ViewProvider>,
    );
    expect(screen.getByRole("heading", { name: "Do casal" })).toBeInTheDocument();
    expect(screen.getByText("Dezembro")).toBeInTheDocument();
    act(() => setTestUrl("/pt-BR/planning?view=individual"));
    expect(screen.getByRole("heading", { name: "Individual" })).toBeInTheDocument();
  });
});
