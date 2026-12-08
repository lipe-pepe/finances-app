import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { HomeViewTabs } from "@/features/home/components/home-view-tabs";
import type { HomeViewOption } from "@/lib/home-view";
import { useView, ViewProvider } from "@/features/view/components/view-provider";
import { renderWithI18n } from "../../setup/i18n";
import { setTestUrl } from "../../setup/search-params";

// Abas Casal e Individual com painéis (features 009 e 011)

// A aba vem do endereço, pelo ViewProvider (feature 024)
function Panel() {
  const { view } = useView();
  return view === "couple" ? <p>conteúdo do casal</p> : <p>conteúdo individual</p>;
}

function renderTabs(
  { initialView = "individual", ariaLabel }: { initialView?: HomeViewOption; ariaLabel?: string } = {},
  locale?: "pt-BR" | "en-US",
) {
  setTestUrl(`/pt-BR?part=present&view=${initialView}`);
  // No navegador o estado do histórico vem marcado pelo Next
  History.prototype.replaceState.call(window.history, { __NA: true }, "");
  return renderWithI18n(
    <ViewProvider hasCouple color="blue">
      <HomeViewTabs leading={<span>controles do mês</span>} ariaLabel={ariaLabel}>
        <Panel />
      </HomeViewTabs>
    </ViewProvider>,
    locale ? { locale } : undefined,
  );
}

describe("HomeViewTabs", () => {
  afterEach(() => vi.restoreAllMocks());

  it("mostra as duas abas com Individual selecionada e o painel dela", () => {
    renderTabs();
    expect(screen.getByRole("tablist", { name: "Visão" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Individual" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveAttribute("aria-selected", "false");
    const panel = screen.getByRole("tabpanel", { name: "Individual" });
    expect(panel).toHaveTextContent("conteúdo individual");
    expect(screen.queryByText("conteúdo do casal")).not.toBeInTheDocument();
  });

  it("os controles do mês ficam na mesma linha das abas, antes delas (feature 014)", () => {
    renderTabs();
    const controls = screen.getByText("controles do mês");
    const tablist = screen.getByRole("tablist");
    expect(controls.parentElement?.parentElement).toBe(tablist.parentElement);
    expect(controls.compareDocumentPosition(tablist) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("tocar em Casal mostra o painel do casal e atualiza o endereço", async () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    renderTabs();
    await userEvent.click(screen.getByRole("tab", { name: "Casal" }));
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Casal" })).toHaveTextContent("conteúdo do casal");
    expect(replaceState).toHaveBeenCalled();
    expect(window.location.pathname + window.location.search).toBe("/pt-BR?part=present&view=couple");

    // Feature 024: "Individual" também fica no endereço
    await userEvent.click(screen.getByRole("tab", { name: "Individual" }));
    expect(window.location.pathname + window.location.search).toBe("/pt-BR?part=present&view=individual");
  });

  it("abre em Casal com view=couple", () => {
    renderTabs({ initialView: "couple" });
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("conteúdo do casal");
  });

  it("as setas trocam a aba e o foco", async () => {
    renderTabs();
    screen.getByRole("tab", { name: "Individual" }).focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveAttribute("aria-selected", "true");
  });

  it("Casal tem ícone de coração e Individual de pessoa, só decorativos (US4)", () => {
    renderTabs();
    const couple = screen.getByRole("tab", { name: "Casal" });
    const individual = screen.getByRole("tab", { name: "Individual" });
    expect(couple.querySelector("svg.lucide-heart")).toHaveAttribute("aria-hidden", "true");
    expect(individual.querySelector("svg.lucide-user")).toHaveAttribute("aria-hidden", "true");
    expect(couple).toHaveAccessibleName("Casal");
  });

  it("em inglês", () => {
    renderTabs({}, "en-US");
    expect(screen.getByRole("tab", { name: "Couple" })).toBeInTheDocument();
  });

  it("com ariaLabel, a lista de abas usa esse rótulo (feature 021)", () => {
    renderTabs({ ariaLabel: "Lista" });
    expect(screen.getByRole("tablist", { name: "Lista" })).toBeInTheDocument();
  });

  it("sem ariaLabel, continua com o rótulo da Home", () => {
    renderTabs();
    expect(screen.getByRole("tablist", { name: "Visão" })).toBeInTheDocument();
  });
});
