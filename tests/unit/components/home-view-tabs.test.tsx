import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { HomeViewTabs } from "@/features/home/components/home-view-tabs";
import type { HomeViewOption } from "@/lib/home-view";
import { renderWithI18n } from "../../setup/i18n";

// Abas Casal e Individual com painéis (features 009 e 011)

// O estado da aba fica no HomeShell (feature 014); aqui um pai mínimo faz o mesmo papel
function Harness({ initialView = "individual" }: { initialView?: HomeViewOption }) {
  const [view, setView] = useState<HomeViewOption>(initialView);
  return (
    <HomeViewTabs view={view} onSelect={setView} leading={<span>controles do mês</span>}>
      {view === "couple" ? <p>conteúdo do casal</p> : <p>conteúdo individual</p>}
    </HomeViewTabs>
  );
}

function renderTabs(props: { initialView?: HomeViewOption } = {}, locale?: "pt-BR" | "en-US") {
  return renderWithI18n(<Harness {...props} />, locale ? { locale } : undefined);
}

describe("HomeViewTabs", () => {
  beforeEach(() => window.history.replaceState(null, "", "/pt-BR?part=present"));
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

    await userEvent.click(screen.getByRole("tab", { name: "Individual" }));
    expect(window.location.pathname + window.location.search).toBe("/pt-BR?part=present");
  });

  it("abre em Casal com initialView", () => {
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
    renderWithI18n(
      <HomeViewTabs view="individual" onSelect={() => {}} ariaLabel="Lista">
        <p>painel</p>
      </HomeViewTabs>,
    );
    expect(screen.getByRole("tablist", { name: "Lista" })).toBeInTheDocument();
  });

  it("sem ariaLabel, continua com o rótulo da Home", () => {
    renderTabs();
    expect(screen.getByRole("tablist", { name: "Visão" })).toBeInTheDocument();
  });
});
