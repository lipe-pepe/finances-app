import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CoupleHeader } from "@/features/couple/components/couple-header";
import type { CoupleView } from "@/features/couple/queries";
import { renderWithI18n } from "../../setup/i18n";

// Cabeçalho do casal: avatares sobrepostos e "Fulano e Ciclano" (feature 011, US3)

const COUPLE: CoupleView = {
  me: { displayName: "Ana", initials: "A", avatarUrl: null },
  partner: { displayName: "Bruno", initials: "B", avatarUrl: "https://example.com/b.png" },
};

describe("CoupleHeader", () => {
  it("mostra os dois avatares, o do parceiro sobreposto", () => {
    renderWithI18n(<CoupleHeader couple={COUPLE} />);
    const avatars = screen.getAllByTestId("user-avatar");
    expect(avatars).toHaveLength(2);
    expect(avatars[0]).toHaveTextContent("A");
    expect(avatars[0]).not.toHaveClass("-ml-3");
    expect(avatars[1]).toHaveClass("-ml-3");
  });

  it("mostra 'Ana e Bruno' e o grupo de avatares tem o mesmo nome acessível", () => {
    renderWithI18n(<CoupleHeader couple={COUPLE} />);
    expect(screen.getByText("Ana e Bruno")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Ana e Bruno" })).toBeInTheDocument();
  });

  it("em inglês", () => {
    renderWithI18n(<CoupleHeader couple={COUPLE} />, { locale: "en-US" });
    expect(screen.getByText("Ana and Bruno")).toBeInTheDocument();
  });
});
