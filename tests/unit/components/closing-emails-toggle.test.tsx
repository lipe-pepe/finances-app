import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const updateClosingEmailsPreference = vi.fn();
vi.mock("@/features/closing-emails/actions", () => ({
  updateClosingEmailsPreference: (...args: unknown[]) => updateClosingEmailsPreference(...args),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  unstable_rethrow: (error: unknown) => {
    throw error;
  },
}));

import { ToastProvider } from "@/components/toast";
import { ClosingEmailsToggle } from "@/features/closing-emails/components/closing-emails-toggle";
import { renderWithI18n } from "../../setup/i18n";

// Spec 026 (US3, FR-020): o interruptor das Configurações › Perfil

function renderToggle(enabled: boolean) {
  return renderWithI18n(
    <ToastProvider>
      <ClosingEmailsToggle enabled={enabled} />
    </ToastProvider>,
  );
}

beforeEach(() => {
  updateClosingEmailsPreference.mockReset();
});

describe("ClosingEmailsToggle", () => {
  it("tem rótulo acessível e o estado inicial", () => {
    renderToggle(true);
    const toggle = screen.getByRole("switch", { name: "Receber emails de fechamento do mês" });
    expect(toggle).toBeChecked();
    expect(toggle).toHaveAccessibleDescription(/Dois emails por mês/);
  });

  it("desligado de início", () => {
    renderToggle(false);
    expect(screen.getByRole("switch", { name: "Receber emails de fechamento do mês" })).not.toBeChecked();
  });

  it("ao trocar, chama a action e mostra o aviso de sucesso", async () => {
    updateClosingEmailsPreference.mockResolvedValue({ ok: true, data: undefined });
    renderToggle(true);
    await userEvent.click(screen.getByRole("switch", { name: "Receber emails de fechamento do mês" }));
    await waitFor(() => expect(updateClosingEmailsPreference).toHaveBeenCalledWith({ enabled: false }));
    expect(await screen.findByText("Preferência de emails atualizada.")).toBeInTheDocument();
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("falha ao salvar: avisa e o interruptor volta ao valor salvo", async () => {
    updateClosingEmailsPreference.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } });
    renderToggle(true);
    await userEvent.click(screen.getByRole("switch"));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("o alvo de toque tem 44 px (área estendida do interruptor)", () => {
    renderToggle(true);
    const toggle = screen.getByRole("switch");
    expect(toggle.className).toContain("after:-inset-3");
    expect(screen.getByText("Receber emails de fechamento do mês")).toHaveClass("min-h-11");
  });
});
