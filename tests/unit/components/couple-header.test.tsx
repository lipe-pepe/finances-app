import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CoupleHeader } from "@/features/couple/components/couple-header";
import type { CoupleView } from "@/features/couple/queries";
import { renderWithI18n } from "../../setup/i18n";

// Cabeçalho do casal: avatares sobrepostos e "Fulano e Ciclano" (feature 011, US3)

const COUPLE: CoupleView = {
  me: { displayName: "Ana", firstName: "Ana", color: "orange", initials: "A", avatarUrl: null },
  partner: { displayName: "Bruno", firstName: "Bruno", color: "cyan", initials: "B", avatarUrl: "https://example.com/b.png" },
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

  it("mostra só o primeiro nome e o aria-label também (feature 013, FR-012)", () => {
    const couple: CoupleView = {
      me: { displayName: "Michael Kyle", firstName: "Michael", color: "orange", initials: "MK", avatarUrl: null },
      partner: { displayName: "Jay Kyle", firstName: "Jay", color: "cyan", initials: "JK", avatarUrl: null },
    };
    renderWithI18n(<CoupleHeader couple={couple} />);
    expect(screen.getByText("Michael e Jay")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Michael e Jay" })).toBeInTheDocument();
  });

  it("sem nome, usa o email como nome", () => {
    const couple: CoupleView = {
      me: { displayName: "a@x.com", firstName: "a@x.com", color: "orange", initials: "A", avatarUrl: null },
      partner: { displayName: "Jay Kyle", firstName: "Jay", color: "cyan", initials: "JK", avatarUrl: null },
    };
    renderWithI18n(<CoupleHeader couple={couple} />);
    expect(screen.getByText("a@x.com e Jay")).toBeInTheDocument();
  });

  it("cada avatar usa a cor da pessoa", () => {
    renderWithI18n(<CoupleHeader couple={COUPLE} />);
    const avatars = screen.getAllByTestId("user-avatar");
    expect(avatars[0]).toHaveClass("ring-user-orange");
    expect(avatars[1]).toHaveClass("ring-user-cyan");
  });

  it("em inglês", () => {
    renderWithI18n(<CoupleHeader couple={COUPLE} />, { locale: "en-US" });
    expect(screen.getByText("Ana and Bruno")).toBeInTheDocument();
  });
});
