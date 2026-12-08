import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { redirect } from "next/navigation";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/control/actions", () => ({
  createActualExpense: vi.fn(),
  updateActualExpense: vi.fn(),
  deleteActualExpense: vi.fn(),
}));
vi.mock("@/features/couple-home/actions", () => ({
  createCoupleActualExpense: vi.fn(),
  updateCoupleActualExpense: vi.fn(),
  deleteCoupleActualExpense: vi.fn(),
}));
vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();
  const { navigationMock } = await import("../../setup/search-params");
  return { ...actual, ...navigationMock({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }) };
});

import { PasswordInput } from "@/components/password-input";
import { CoupleControlDashboard } from "@/features/couple-control/components/couple-control-dashboard";
import { ColorSelect } from "@/features/profile/components/color-select";
import type { CoupleControlExpense, CoupleControlPerson } from "@/lib/couple-control";
import { runAction } from "@/lib/handle-action-result";
import type { UserColor } from "@/lib/user-color";
import { renderWithI18n } from "../../setup/i18n";

// Teste unitário rastreável à spec specs/018-ui-fixes/spec.md (Princípio II): um cenário de cada
// história de usuário.

const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BRUNO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const FOOD = "1c7f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59";
const PEOPLE: [CoupleControlPerson, CoupleControlPerson] = [
  { userId: ANA, firstName: "Ana", color: "pink", isMe: true, percent: 60, limitCents: 600000 },
  { userId: BRUNO, firstName: "Bruno", color: "green", isMe: false, percent: 40, limitCents: 400000 },
];
const EXPENSES: CoupleControlExpense[] = [
  { id: "a1", name: "Mercado", amountCents: 120000, categoryId: FOOD, categoryName: "Alimentação", spentOn: "2026-11-08", part: "essentials", source: "couple", paidByUserId: ANA },
  { id: "a2", name: "Cinema", amountCents: 5000, categoryId: FOOD, categoryName: "Alimentação", spentOn: "2026-11-03", part: "free", source: "couple", paidByUserId: BRUNO },
];

describe("Spec 018 — Correções de interface", () => {
  it("US1: sem filtro de quem pagou; a visão troca barra e lista", async () => {
    renderWithI18n(
      <CoupleControlDashboard
        today="2026-11-09"
        categories={[{ id: FOOD, name: "Alimentação" }]}
        people={PEOPLE}
        expenses={EXPENSES}
        partPercentages={{ essentials: 60, free: 40 }}
        presentLimitCents={1000000}
        partLimitCents={{ essentials: 600000, free: 400000 }}
      />,
    );
    expect(screen.queryByRole("group", { name: "Quem pagou" })).not.toBeInTheDocument();
    const people = screen.getByRole("group", { name: "Pessoas do casal" });
    await userEvent.click(within(people).getByRole("button", { name: /^Bruno,/ }));
    expect(screen.queryByText("Mercado")).not.toBeInTheDocument();
    expect(screen.getByText("Cinema")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Tipo de gasto" }));
    expect(screen.queryByRole("group", { name: "Pessoas do casal" })).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Partes do Momento Presente" })).toBeInTheDocument();
    expect(screen.getByText("Mercado")).toBeInTheDocument();
  });

  it("US2: redirect() da action não vira mensagem de erro", async () => {
    let redirectError: unknown;
    try {
      redirect("/pt-BR");
    } catch (error) {
      redirectError = error;
    }
    const outcome = await runAction(
      async () => {
        throw redirectError;
      },
      { router: { push: vi.fn() } },
    );
    expect(outcome).toEqual({ ok: true, messageKey: null, navigating: true });
  });

  it("US3: o olho mostra e esconde a senha", async () => {
    render(<PasswordInput aria-label="Senha" />);
    const input = screen.getByLabelText("Senha");
    expect(input).toHaveAttribute("type", "password");
    await userEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(input).toHaveAttribute("type", "text");
    await userEvent.click(screen.getByRole("button", { name: "Ocultar senha" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("US4: o select de cor deixa a cor do parceiro desabilitada", async () => {
    function Harness() {
      const [color, setColor] = useState<UserColor | undefined>("blue");
      return <ColorSelect value={color} onChange={setColor} unavailable={{ color: "green", label: "Cor de Bia" }} />;
    }
    renderWithI18n(<Harness />);
    await userEvent.click(screen.getByRole("combobox", { name: "Cor" }));
    expect(await screen.findByRole("option", { name: /^Verde\s*Cor de Bia$/ })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getAllByRole("option")).toHaveLength(11);
  });
});
