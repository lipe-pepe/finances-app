import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Link from "next/link";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithI18n } from "../../setup/i18n";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));
const savePersonalIncome = vi.fn();
vi.mock("@/features/personal-planning/actions", () => ({
  savePersonalIncome: (...args: unknown[]) => savePersonalIncome(...args),
}));
const saveAllocation = vi.fn();
const savePresentSplit = vi.fn();
vi.mock("@/features/allocation/actions", () => ({
  saveAllocation: (...args: unknown[]) => saveAllocation(...args),
  savePresentSplit: (...args: unknown[]) => savePresentSplit(...args),
}));

import { PersonalIncomeStep } from "@/features/personal-planning/components/personal-income-step";
import type { PersonalIncomeStepData } from "@/features/personal-planning/queries";

// Etapa Receita do fluxo individual (feature 015, US2)

const BASE: PersonalIncomeStepData = {
  incomes: [],
  previousIncomes: [],
  presentPercentage: 70,
  freePercentage: 20,
};

function renderStep(initial: Partial<PersonalIncomeStepData> = {}) {
  return renderWithI18n(
    <>
      <Link href="/pt-BR">Início</Link>
      <PersonalIncomeStep month="2026-11-01" previousMonth="2026-10-01" initial={{ ...BASE, ...initial }} />
    </>,
  );
}

async function addIncome(user: ReturnType<typeof userEvent.setup>, name: string, amount: string) {
  await user.type(screen.getByLabelText("Nome do ganho"), name);
  await user.type(screen.getByLabelText(/Valor/), amount);
  await user.click(screen.getByRole("button", { name: "Adicionar" }));
}

describe("PersonalIncomeStep", () => {
  beforeEach(() => {
    push.mockClear();
    savePersonalIncome.mockReset();
    saveAllocation.mockReset();
    savePresentSplit.mockReset();
  });

  it("mostra o subtítulo, um bloco de renda e os dois sliders, sem proporção do casal", () => {
    renderStep();
    expect(screen.getByText("Registre a renda que você recebeu em outubro")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Receita" })).toBeInTheDocument();
    expect(screen.getByText("Nenhuma fonte de renda registrada.")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Divisão entre Momento Presente e Momento Futuro" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Divisão entre Gastos Essenciais e Livre" })).toBeInTheDocument();
    expect(screen.queryByText("Renda total do casal")).not.toBeInTheDocument();
    expect(screen.queryByTestId("user-avatar")).not.toBeInTheDocument();
  });

  it("os sliders só mudam a tela: nenhuma action de divisão é chamada", async () => {
    renderStep({ incomes: [{ name: "Salário", amountCents: 500_000 }] });
    await act(async () => {
      fireEvent.keyDown(screen.getByRole("slider", { name: "Divisão entre Momento Presente e Momento Futuro" }), {
        key: "ArrowRight",
      });
    });
    expect(screen.getByText("Momento Presente 71%")).toBeInTheDocument();
    expect(saveAllocation).not.toHaveBeenCalled();
    expect(savePresentSplit).not.toHaveBeenCalled();
    expect(savePersonalIncome).not.toHaveBeenCalled();
  });

  it("Salvar envia ganhos, Momento Presente e Livre e vai à etapa Gastos", async () => {
    savePersonalIncome.mockResolvedValue({ ok: true, data: { month: "2026-11-01" } });
    const user = userEvent.setup();
    renderStep();
    await addIncome(user, "Salário", "5000");
    await act(async () => {
      fireEvent.keyDown(screen.getByRole("slider", { name: "Divisão entre Momento Presente e Momento Futuro" }), {
        key: "ArrowRight",
      });
    });
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR/personal-planning/expenses"));
    expect(savePersonalIncome).toHaveBeenCalledWith({
      month: "2026-11-01",
      incomes: [{ name: "Salário", amountCents: 500_000 }],
      presentPercentage: 71,
      freePercentage: 20,
    });
  });

  it("o botão fica em carregamento e desativado enquanto salva", async () => {
    let resolve: (value: unknown) => void = () => {};
    savePersonalIncome.mockReturnValue(new Promise((r) => (resolve = r)));
    const user = userEvent.setup();
    renderStep({ incomes: [{ name: "Salário", amountCents: 100_000 }] });
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    const busy = await screen.findByRole("button", { name: "Salvando…" });
    expect(busy).toBeDisabled();
    resolve({ ok: true, data: { month: "2026-11-01" } });
  });

  it("renda zero mostra o erro e não chama a action", async () => {
    const user = userEvent.setup();
    renderStep();
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Registre ao menos uma fonte de renda para continuar.",
    );
    expect(savePersonalIncome).not.toHaveBeenCalled();
  });

  it("HAS_COUPLE leva ao fluxo do casal", async () => {
    savePersonalIncome.mockResolvedValue({ ok: false, error: { code: "HAS_COUPLE" } });
    const user = userEvent.setup();
    renderStep({ incomes: [{ name: "Salário", amountCents: 100_000 }] });
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR/couple-planning"));
  });

  it("ALREADY_CONFIRMED leva à página Planejamento", async () => {
    savePersonalIncome.mockResolvedValue({ ok: false, error: { code: "ALREADY_CONFIRMED" } });
    const user = userEvent.setup();
    renderStep({ incomes: [{ name: "Salário", amountCents: 100_000 }] });
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR/planning?view=individual"));
  });

  it("um erro de conexão mantém os dados e mostra o aviso", async () => {
    savePersonalIncome.mockRejectedValue(new TypeError("Failed to fetch"));
    const user = userEvent.setup();
    renderStep({ incomes: [{ name: "Salário", amountCents: 100_000 }] });
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível salvar");
    expect(screen.getByText("Salário")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("alteração não salva dispara o aviso ao sair; sem alteração, sai direto", async () => {
    const user = userEvent.setup();
    renderStep({ incomes: [{ name: "Salário", amountCents: 100_000 }] });
    await user.click(screen.getByRole("link", { name: "Início" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    await addIncome(user, "Extra", "50");
    await user.click(screen.getByRole("link", { name: "Início" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Sair sem salvar?")).toBeInTheDocument();
  });

  it("mexer só nos sliders também conta como alteração não salva", async () => {
    const user = userEvent.setup();
    renderStep({ incomes: [{ name: "Salário", amountCents: 100_000 }] });
    await act(async () => {
      fireEvent.keyDown(screen.getByRole("slider", { name: "Divisão entre Momento Presente e Momento Futuro" }), {
        key: "ArrowRight",
      });
    });
    await user.click(screen.getByRole("link", { name: "Início" }));
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
  });
});
