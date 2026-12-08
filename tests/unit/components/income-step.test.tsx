import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithI18n } from "../../setup/i18n";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));
const saveCoupleIncomes = vi.fn();
vi.mock("@/features/couple-planning/actions", () => ({
  saveCoupleIncomes: (...args: unknown[]) => saveCoupleIncomes(...args),
}));

import { IncomeStep } from "@/features/couple-planning/components/income-step";
import type { CouplePlanningPerson } from "@/features/couple-planning/queries";

// Etapa Receita do planejamento do casal (feature 012, US1)

const ANA: CouplePlanningPerson = {
  userId: "11111111-1111-4111-8111-111111111111",
  firstName: "Ana",
  initials: "A",
  avatarUrl: null,
  isMe: true,
  color: "orange",
  splitOrder: 1,
};
const BRUNO: CouplePlanningPerson = {
  userId: "22222222-2222-4222-8222-222222222222",
  firstName: "Bruno",
  initials: "B",
  avatarUrl: null,
  isMe: false,
  color: "cyan",
  splitOrder: 2,
};

function renderStep(options: {
  initial?: { ana?: { name: string; amountCents: number }[]; bruno?: { name: string; amountCents: number }[] };
  locale?: "pt-BR" | "en-US";
} = {}) {
  const initial = [
    { userId: ANA.userId, incomes: options.initial?.ana ?? [], previousIncomes: [] },
    { userId: BRUNO.userId, incomes: options.initial?.bruno ?? [], previousIncomes: [] },
  ];
  return renderWithI18n(
    <IncomeStep month="2026-11-01" previousMonth="2026-10-01" people={[ANA, BRUNO]} initial={initial} />,
    { locale: options.locale },
  );
}

function blockOf(name: string): HTMLElement {
  return screen.getByRole("region", { name });
}

async function addIncome(user: ReturnType<typeof userEvent.setup>, person: string, name: string, amount: string) {
  const block = blockOf(person);
  await user.type(within(block).getByLabelText("Nome do ganho"), name);
  await user.type(within(block).getByLabelText(/Valor/), amount);
  await user.click(within(block).getByRole("button", { name: "Adicionar" }));
}

describe("IncomeStep", () => {
  beforeEach(() => {
    push.mockClear();
    saveCoupleIncomes.mockReset();
  });

  it("mostra o subtítulo do mês anterior e um bloco por pessoa com o primeiro nome", () => {
    renderStep();
    expect(screen.getByText("Registre a renda que cada um recebeu em outubro")).toBeInTheDocument();
    expect(blockOf("Ana")).toBeInTheDocument();
    expect(blockOf("Bruno")).toBeInTheDocument();
    expect(screen.getAllByText("Nenhuma fonte de renda registrada.")).toHaveLength(2);
    // Avatar com o contorno na cor de cada pessoa (o mesmo componente do perfil, feature 013)
    const avatars = screen.getAllByTestId("user-avatar");
    expect(avatars).toHaveLength(2);
    expect(avatars[0]).toHaveClass("ring-user-orange");
    expect(avatars[1]).toHaveClass("ring-user-cyan");
  });

  it("adicionar ganhos atualiza os totais e a legenda sem chamar a action", async () => {
    const user = userEvent.setup();
    renderStep();
    await addIncome(user, "Ana", "Salário", "9000");
    await addIncome(user, "Bruno", "Freela", "6000");

    expect(await within(blockOf("Ana")).findByText("Salário")).toBeInTheDocument();
    expect(within(blockOf("Ana")).getByText("Receita total").nextSibling).toHaveTextContent("R$ 9.000,00");
    expect(within(blockOf("Bruno")).getByText("Receita total").nextSibling).toHaveTextContent("R$ 6.000,00");
    const total = screen.getByRole("region", { name: "Renda total do casal" });
    expect(within(total).getByText("R$ 15.000,00")).toBeInTheDocument();
    expect(within(total).getByText("Ana 60% · R$ 9.000,00")).toBeInTheDocument();
    expect(within(total).getByText("Bruno 40% · R$ 6.000,00")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Ana 60%.*Bruno 40%/ })).toBeInTheDocument();
    expect(saveCoupleIncomes).not.toHaveBeenCalled();
  });

  it("barra e legenda usam a cor de cada pessoa, sempre com o nome (feature 013, FR-008)", async () => {
    const user = userEvent.setup();
    renderStep();
    await addIncome(user, "Ana", "Salário", "9000");
    await addIncome(user, "Bruno", "Freela", "6000");
    expect(await screen.findByTestId(`proportion-segment-${ANA.userId}`)).toHaveClass("bg-user-orange");
    expect(screen.getByTestId(`proportion-segment-${BRUNO.userId}`)).toHaveClass("bg-user-cyan");
    const total = screen.getByRole("region", { name: "Renda total do casal" });
    const marks = total.querySelectorAll("li > span[aria-hidden='true']");
    expect(marks[0]).toHaveClass("bg-user-orange");
    expect(marks[1]).toHaveClass("bg-user-cyan");
    expect(within(total).getByText("Ana 60% · R$ 9.000,00")).toBeInTheDocument();
    // Borda comum, igual à dos outros blocos (FR-013)
    expect(total).toHaveClass("border");
    expect(total).not.toHaveClass("border-2", "border-income");
  });

  it("edita só nome e valor e apaga um ganho", async () => {
    const user = userEvent.setup();
    renderStep({ initial: { ana: [{ name: "Salário", amountCents: 900_000 }] } });
    await user.click(screen.getByRole("button", { name: "Editar Salário" }));
    const group = screen.getByRole("group", { name: "Editar Salário" });
    const amount = within(group).getByLabelText(/Valor/);
    await user.clear(amount);
    await user.type(amount, "1000");
    await user.click(within(group).getByRole("button", { name: "Salvar" }));
    expect(await within(blockOf("Ana")).findByText("R$ 1.000,00", { selector: "span.font-semibold" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Apagar Salário" }));
    expect(screen.queryByText("Salário")).not.toBeInTheDocument();
  });

  it("Salvar chama a action uma vez com as duas listas em centavos e abre a etapa 2", async () => {
    const user = userEvent.setup();
    let resolveSave: (value: unknown) => void = () => {};
    saveCoupleIncomes.mockImplementation(() => new Promise((resolve) => (resolveSave = resolve)));
    renderStep();
    await addIncome(user, "Ana", "Salário", "9000");
    await addIncome(user, "Bruno", "Freela", "6000,50");

    await user.click(screen.getByRole("button", { name: "Salvar" }));
    // Em carregamento: botão desativado e ocupado
    const busy = await screen.findByRole("button", { name: "Salvando…" });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute("aria-busy", "true");

    expect(saveCoupleIncomes).toHaveBeenCalledTimes(1);
    expect(saveCoupleIncomes).toHaveBeenCalledWith({
      month: "2026-11-01",
      people: [
        { userId: ANA.userId, incomes: [{ name: "Salário", amountCents: 900_000 }] },
        { userId: BRUNO.userId, incomes: [{ name: "Freela", amountCents: 600_050 }] },
      ],
    });

    resolveSave({ ok: true, data: { month: "2026-11-01" } });
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR/couple-planning/expenses"));
  });

  it("falha no servidor mantém os dados e mostra o erro", async () => {
    const user = userEvent.setup();
    saveCoupleIncomes.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } });
    renderStep();
    await addIncome(user, "Ana", "Salário", "9000");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir a operação.");
    expect(screen.getByText("Salário")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
  });

  it("mês que mudou mostra o aviso específico", async () => {
    const user = userEvent.setup();
    saveCoupleIncomes.mockResolvedValue({ ok: false, error: { code: "MONTH_CHANGED" } });
    renderStep({ initial: { ana: [{ name: "Salário", amountCents: 100 }] } });
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("O mês mudou.");
  });

  it("renda total zero mostra a mensagem e não chama a action", async () => {
    const user = userEvent.setup();
    renderStep();
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Registre ao menos uma fonte de renda");
    expect(saveCoupleIncomes).not.toHaveBeenCalled();
  });

  it("funciona em en-US", async () => {
    renderStep({ locale: "en-US" });
    expect(screen.getByText("Record the income each of you received in October")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Couple's total income" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("ALREADY_CONFIRMED leva à página livre do casal (feature 015)", async () => {
    saveCoupleIncomes.mockResolvedValue({ ok: false, error: { code: "ALREADY_CONFIRMED" } });
    const user = userEvent.setup();
    renderStep();
    await addIncome(user, "Ana", "Salário", "100");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR/planning?view=couple"));
  });
});
