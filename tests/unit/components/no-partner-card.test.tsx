import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/couple/actions", () => ({ createPartnerInvite: vi.fn() }));

import { ToastProvider } from "@/components/toast";
import { NoPartnerCard } from "@/features/couple/components/no-partner-card";
import { renderWithI18n } from "../../setup/i18n";

// Card "sem parceiro" compartilhado pela Home do casal e pelas Configurações (feature 020, FR-008)
describe("NoPartnerCard", () => {
  it("mostra o título e o botão de convite", () => {
    renderWithI18n(
      <ToastProvider>
        <NoPartnerCard />
      </ToastProvider>,
    );
    expect(screen.getByRole("heading", { name: "Você ainda não tem um parceiro" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Convidar parceiro" })).toBeEnabled();
  });
});
