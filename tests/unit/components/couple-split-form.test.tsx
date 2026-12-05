import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
const saveCoupleSplit = vi.fn();
vi.mock("@/features/couple-settings/actions", () => ({
  saveCoupleSplit: (input: unknown) => saveCoupleSplit(input),
  dissolveCouple: vi.fn(),
}));

import { ToastProvider } from "@/components/toast";
import { CoupleSplitForm } from "@/features/couple-settings/components/couple-split-form";
import type { CoupleSplitPerson } from "@/features/couple-settings/queries";
import { renderWithI18n } from "../../setup/i18n";

// Formulário "Divisão do casal" (feature 020, US1: FR-017, FR-020, FR-021)
const people: [CoupleSplitPerson, CoupleSplitPerson] = [
  { userId: "a", firstName: "Ana", color: "pink", isMe: true },
  { userId: "b", firstName: "Bruno", color: "blue", isMe: false },
];

function renderForm(props: Partial<Parameters<typeof CoupleSplitForm>[0]> = {}) {
  return renderWithI18n(
    <ToastProvider>
      <CoupleSplitForm people={people} initialMode="proportional" initialLeftPercent={60} {...props} />
    </ToastProvider>,
  );
}

describe("CoupleSplitForm", () => {
  beforeEach(() => {
    saveCoupleSplit.mockReset();
    saveCoupleSplit.mockResolvedValue({ ok: true, data: undefined });
  });

  it("mostra as três opções com as descrições e marca a inicial", () => {
    renderForm();
    expect(screen.getByRole("group", { name: "Divisão do casal" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Meio a meio/ })).toHaveAccessibleDescription(
      "Cada pessoa paga 50% dos gastos do casal.",
    );
    expect(screen.getByRole("radio", { name: /Proporcional/ })).toHaveAccessibleDescription(
      "Cada pessoa paga o proporcional a sua renda dos gastos do casal.",
    );
    expect(screen.getByRole("radio", { name: /Personalizado/ })).toHaveAccessibleDescription(
      "Divisão personalizada dos gastos.",
    );
    expect(screen.getByRole("radio", { name: /Proporcional/ })).toBeChecked();
  });

  it("o slider só aparece no personalizado, com nomes e porcentagens que somam 100", async () => {
    const user = userEvent.setup();
    renderForm();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /Personalizado/ }));
    const slider = screen.getByRole("slider", { name: "Divisão personalizada" });
    expect(slider).toHaveAttribute("aria-valuetext", "Ana 60%, Bruno 40%");
    expect(screen.getByText("Ana 60%")).toBeInTheDocument();
    expect(screen.getByText("Bruno 40%")).toBeInTheDocument();
  });

  it("as setas mudam 1%", async () => {
    const user = userEvent.setup();
    renderForm({ initialMode: "custom", initialLeftPercent: 70 });
    const slider = screen.getByRole("slider", { name: "Divisão personalizada" });
    slider.focus();
    await user.keyboard("{ArrowLeft}");
    expect(slider).toHaveAttribute("aria-valuetext", "Ana 69%, Bruno 31%");
  });

  it("Salvar fica desativado sem alteração", async () => {
    const user = userEvent.setup();
    renderForm();
    const save = screen.getByRole("button", { name: "Salvar" });
    expect(save).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: /Meio a meio/ }));
    expect(save).toBeEnabled();
  });

  it("salva o modo e a porcentagem da esquerda e mostra o aviso", async () => {
    const user = userEvent.setup();
    renderForm({ initialMode: "custom", initialLeftPercent: 70 });
    const slider = screen.getByRole("slider", { name: "Divisão personalizada" });
    slider.focus();
    await user.keyboard("{ArrowRight}");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(saveCoupleSplit).toHaveBeenCalledWith({ mode: "custom", leftPercent: 71 });
    expect(await screen.findByText("Divisão salva.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled());
  });

  it("em erro mostra o aviso e mantém os valores escolhidos", async () => {
    saveCoupleSplit.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } });
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole("radio", { name: /Meio a meio/ }));
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(saveCoupleSplit).toHaveBeenCalledWith({ mode: "equal" });
    expect(await screen.findByText("Não foi possível salvar a divisão. Tente de novo.")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Meio a meio/ })).toBeChecked();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
  });
});
