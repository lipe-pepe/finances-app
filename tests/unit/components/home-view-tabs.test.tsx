import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HomeViewTabs } from "@/features/home/components/home-view-tabs";
import { renderWithI18n } from "../../setup/i18n";

// Abas Casal e Individual, só visuais (feature 009, US6)

describe("HomeViewTabs", () => {
  it("mostra as duas abas com Individual selecionada", () => {
    renderWithI18n(<HomeViewTabs />);
    expect(screen.getByRole("tablist", { name: "Visão" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Individual" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveAttribute("aria-selected", "false");
  });

  it("tocar em Casal muda só o destaque", async () => {
    renderWithI18n(<HomeViewTabs />);
    await userEvent.click(screen.getByRole("tab", { name: "Casal" }));
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Individual" })).toHaveAttribute("aria-selected", "false");
  });

  it("as setas trocam a aba e o foco", async () => {
    renderWithI18n(<HomeViewTabs />);
    screen.getByRole("tab", { name: "Individual" }).focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Casal" })).toHaveAttribute("aria-selected", "true");
  });

  it("em inglês", () => {
    renderWithI18n(<HomeViewTabs />, { locale: "en-US" });
    expect(screen.getByRole("tab", { name: "Couple" })).toBeInTheDocument();
  });
});
