import { render, screen } from "@testing-library/react";
import { ToastProvider } from "@/components/toast";
import { describe, expect, it, vi } from "vitest";

// O painel importa o botão de convite, que importa a Server Action (precisa do banco)
vi.mock("@/features/couple/actions", () => ({ createPartnerInvite: vi.fn() }));

import { CouplePanel } from "@/features/couple/components/couple-panel";
import { renderWithI18n } from "../../setup/i18n";

// Bloco do planejamento do casal na aba Casal (feature 012, FR-002)

const couple = {
  me: { displayName: "Ana Lima", firstName: "Ana", color: "orange" as const, initials: "AL", avatarUrl: null },
  partner: { displayName: "Bruno Reis", firstName: "Bruno", color: "cyan" as const, initials: "BR", avatarUrl: null },
};

describe("CouplePlanningCard (dentro do CouplePanel)", () => {
  it("sem planejamento confirmado, convida a planejar o mês", () => {
    render(<CouplePanel couple={couple} planning={{ month: "2026-11-01", confirmed: false }} />);
    expect(screen.getByText("Faça o planejamento de novembro")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Planejar" })).toHaveAttribute(
      "href",
      "/pt-BR/couple-planning",
    );
    expect(screen.queryByRole("link", { name: "Acessar planejamento" })).not.toBeInTheDocument();
  });

  it("com planejamento confirmado, mostra só o atalho Acessar planejamento", () => {
    render(<CouplePanel couple={couple} planning={{ month: "2026-11-01", confirmed: true }} />);
    expect(screen.getByRole("link", { name: "Acessar planejamento" })).toHaveAttribute(
      "href",
      "/pt-BR/couple-planning",
    );
    expect(screen.queryByText(/Faça o planejamento/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Planejar" })).not.toBeInTheDocument();
  });

  it("em en-US usa o idioma e o caminho do idioma", () => {
    renderWithI18n(<CouplePanel couple={couple} planning={{ month: "2026-11-01", confirmed: false }} />, {
      locale: "en-US",
    });
    expect(screen.getByText("Plan November")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Plan" })).toHaveAttribute("href", "/en-US/couple-planning");
  });

  it("sem casal o bloco não aparece (continua o convite da feature 011)", () => {
    render(
      <ToastProvider>
        <CouplePanel couple={null} planning={{ month: "2026-11-01", confirmed: false }} />
      </ToastProvider>,
    );
    expect(screen.getByText("Você ainda não tem um parceiro")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Planejar" })).not.toBeInTheDocument();
  });

  it("sem o status do planejamento só mostra o cabeçalho do casal", () => {
    render(<CouplePanel couple={couple} />);
    expect(screen.getByText("Ana e Bruno")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Planejar" })).not.toBeInTheDocument();
  });
});
