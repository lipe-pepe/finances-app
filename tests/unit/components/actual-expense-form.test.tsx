import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const createActualExpense = vi.fn();
const updateActualExpense = vi.fn();
const createCoupleActualExpense = vi.fn();
const updateCoupleActualExpense = vi.fn();
const push = vi.fn();
const refresh = vi.fn();
vi.mock("@/features/couple-home/actions", () => ({
  createCoupleActualExpense: (...args: unknown[]) => createCoupleActualExpense(...args),
  updateCoupleActualExpense: (...args: unknown[]) => updateCoupleActualExpense(...args),
}));
vi.mock("@/features/control/actions", () => ({
  createActualExpense: (...args: unknown[]) => createActualExpense(...args),
  updateActualExpense: (...args: unknown[]) => updateActualExpense(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));

import { ActualExpenseForm } from "@/features/control/components/actual-expense-form";
import { renderWithI18n } from "../../setup/i18n";

const CATEGORIES = [
  { id: "0b6f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59", name: "Alimentação" },
  { id: "1c7f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59", name: "Moradia" },
];

async function chooseCategory(name: string) {
  await userEvent.click(screen.getByRole("combobox", { name: "Categoria" }));
  await userEvent.click(await screen.findByRole("option", { name }));
}

describe("ActualExpenseForm", () => {
  beforeAll(() => {
    // "Hoje" fixo: 09/11/2026 em Brasília; só o Date é simulado
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-09T15:00:00Z"));
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    createActualExpense.mockReset();
    updateActualExpense.mockReset();
    createCoupleActualExpense.mockReset();
    updateCoupleActualExpense.mockReset();
    push.mockReset();
    refresh.mockReset();
  });

  it("com target couple, envia para a action do casal e não para a do Controle (feature 014)", async () => {
    createCoupleActualExpense.mockResolvedValue({ ok: true, data: { id: "c1" } });
    render(<ActualExpenseForm mode="create" categories={CATEGORIES} target="couple" />);
    await userEvent.type(screen.getByLabelText("Nome do gasto"), "Mercado");
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "50");
    await chooseCategory("Moradia");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar gasto" }));
    expect(createCoupleActualExpense).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Mercado", amount: "50", part: "essentials", locale: "pt-BR" }),
    );
    expect(createActualExpense).not.toHaveBeenCalled();
  });

  it("sem target, continua gravando no Controle individual", async () => {
    createActualExpense.mockResolvedValue({ ok: true, data: { id: "a1" } });
    render(<ActualExpenseForm mode="create" categories={CATEGORIES} />);
    await userEvent.type(screen.getByLabelText("Nome do gasto"), "Mercado");
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "50");
    await chooseCategory("Moradia");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar gasto" }));
    expect(createActualExpense).toHaveBeenCalledTimes(1);
    expect(createCoupleActualExpense).not.toHaveBeenCalled();
  });

  it("começa com a data de hoje e limita a data ao mês atual", () => {
    render(<ActualExpenseForm mode="create" categories={CATEGORIES} />);
    const date = screen.getByLabelText("Data");
    // Texto no formato do idioma (feature 022, FR-008); o calendário nativo fica limitado ao mês
    expect(date).toHaveAttribute("type", "text");
    expect(date).toHaveValue("09/11/2026");
    const native = document.querySelector('input[type="date"]');
    expect(native).toHaveAttribute("min", "2026-11-01");
    expect(native).toHaveAttribute("max", "2026-11-30");
  });

  it("explica que só dias do mês atual são aceitos", () => {
    render(<ActualExpenseForm mode="create" categories={CATEGORIES} />);
    expect(screen.getByLabelText("Data")).toHaveAccessibleDescription(
      "Somente dias de novembro de 2026.",
    );
  });

  it("mostra os erros por campo sem chamar a action", async () => {
    render(<ActualExpenseForm mode="create" categories={CATEGORIES} />);
    await userEvent.click(screen.getByRole("button", { name: "Adicionar gasto" }));
    expect(await screen.findByText("Informe o nome.")).toBeInTheDocument();
    expect(screen.getByText("Informe o valor.")).toBeInTheDocument();
    expect(screen.getByText("Selecione uma categoria.")).toBeInTheDocument();
    expect(createActualExpense).not.toHaveBeenCalled();
  });

  it("recusa data fora do mês atual", async () => {
    render(<ActualExpenseForm mode="create" categories={CATEGORIES} />);
    await userEvent.type(screen.getByLabelText("Nome do gasto"), "Mercado");
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "10");
    await chooseCategory("Alimentação");
    fireEvent.change(screen.getByLabelText("Data"), { target: { value: "31/10/2026" } });
    await userEvent.click(screen.getByRole("button", { name: "Adicionar gasto" }));
    expect(await screen.findByText("A data deve estar dentro do mês atual.")).toBeInTheDocument();
    expect(createActualExpense).not.toHaveBeenCalled();
  });

  it("recusa uma data que não existe, sem chamar a action (feature 022, FR-009)", async () => {
    render(<ActualExpenseForm mode="create" categories={CATEGORIES} />);
    await userEvent.type(screen.getByLabelText("Nome do gasto"), "Mercado");
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "230,50");
    await chooseCategory("Alimentação");
    fireEvent.change(screen.getByLabelText("Data"), { target: { value: "31/02/2026" } });
    await userEvent.click(screen.getByRole("button", { name: "Adicionar gasto" }));
    expect(await screen.findByText("Data inválida.")).toBeInTheDocument();
    expect(createActualExpense).not.toHaveBeenCalled();
  });

  it("em inglês, a data aparece com o mês primeiro (feature 022, FR-008)", () => {
    renderWithI18n(<ActualExpenseForm mode="create" categories={CATEGORIES} />, { locale: "en-US" });
    expect(screen.getByLabelText("Date")).toHaveValue("11/09/2026");
  });

  it("registra o gasto e volta ao estado inicial com a data de hoje", async () => {
    createActualExpense.mockResolvedValue({ ok: true, data: { id: "a1" } });
    render(<ActualExpenseForm mode="create" categories={CATEGORIES} />);
    await userEvent.type(screen.getByLabelText("Nome do gasto"), "Mercado");
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "230,50");
    await chooseCategory("Alimentação");
    fireEvent.change(screen.getByLabelText("Data"), { target: { value: "05/11/2026" } });
    await userEvent.click(screen.getByRole("button", { name: "Adicionar gasto" }));

    expect(createActualExpense).toHaveBeenCalledWith({
      locale: "pt-BR",
      name: "Mercado",
      amount: "230,50",
      categoryId: CATEGORIES[0].id,
      spentOn: "2026-11-05",
      part: "essentials",
    });
    await waitFor(() => expect(screen.getByLabelText("Nome do gasto")).toHaveValue(""));
    expect(screen.getByLabelText("Data")).toHaveValue("09/11/2026");
  });

  it("mostra no campo de data o erro devolvido pelo servidor", async () => {
    createActualExpense.mockResolvedValue({
      ok: false,
      error: {
        code: "VALIDATION",
        fieldErrors: { spentOn: ["A data deve estar dentro do mês atual."] },
      },
    });
    render(<ActualExpenseForm mode="create" categories={CATEGORIES} />);
    await userEvent.type(screen.getByLabelText("Nome do gasto"), "Mercado");
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "10");
    await chooseCategory("Alimentação");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar gasto" }));
    expect(await screen.findByText("A data deve estar dentro do mês atual.")).toBeInTheDocument();
  });

  it("edita um gasto existente", async () => {
    updateActualExpense.mockResolvedValue({ ok: true, data: { id: "a1" } });
    render(
      <ActualExpenseForm
        mode="edit"
        categories={CATEGORIES}
        actualExpense={{
          id: "a1",
          name: "Mercado",
          amountCents: 23050,
          categoryId: CATEGORIES[0].id,
          categoryName: "Alimentação",
          spentOn: "2026-11-05",
          part: "essentials",
          source: "personal",
        }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Editar Mercado" }));
    expect(screen.getByLabelText("Valor (R$)")).toHaveValue("230,50");
    expect(screen.getByLabelText("Data")).toHaveValue("05/11/2026");
    await chooseCategory("Moradia");
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(updateActualExpense).toHaveBeenCalledWith("a1", {
      locale: "pt-BR",
      name: "Mercado",
      amount: "230,50",
      categoryId: CATEGORIES[1].id,
      spentOn: "2026-11-05",
      part: "essentials",
    });
  });

  describe("edição no alvo casal (feature 016, FR-012)", () => {
    const COUPLE_EXPENSE = {
      id: "c1",
      name: "Cinema",
      amountCents: 3000,
      categoryId: CATEGORIES[0].id,
      categoryName: "Alimentação",
      spentOn: "2026-11-05",
      part: "free" as const,
      source: "couple" as const,
    };

    async function openEdit() {
      render(<ActualExpenseForm mode="edit" target="couple" categories={CATEGORIES} actualExpense={COUPLE_EXPENSE} />);
      await userEvent.click(screen.getByRole("button", { name: "Editar Cinema" }));
    }

    it("salvar chama updateCoupleActualExpense e não updateActualExpense", async () => {
      updateCoupleActualExpense.mockResolvedValue({ ok: true, data: { id: "c1" } });
      await openEdit();
      await chooseCategory("Moradia");
      await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
      expect(updateCoupleActualExpense).toHaveBeenCalledWith("c1", {
        locale: "pt-BR",
        name: "Cinema",
        amount: "30,00",
        categoryId: CATEGORIES[1].id,
        spentOn: "2026-11-05",
        part: "free",
      });
      expect(updateActualExpense).not.toHaveBeenCalled();
    });

    it("valida como o individual: valor zerado, sem categoria e data fora do mês", async () => {
      await openEdit();
      await userEvent.clear(screen.getByLabelText("Valor (R$)"));
      await userEvent.type(screen.getByLabelText("Valor (R$)"), "0");
      fireEvent.change(screen.getByLabelText("Data"), { target: { value: "31/10/2026" } });
      await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
      expect(await screen.findByText("A data deve estar dentro do mês atual.")).toBeInTheDocument();
      expect(updateCoupleActualExpense).not.toHaveBeenCalled();
    });

    it("NOT_FOUND mostra a mensagem genérica e atualiza a lista", async () => {
      updateCoupleActualExpense.mockResolvedValue({ ok: false, error: { code: "NOT_FOUND" } });
      await openEdit();
      await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir a operação.");
      expect(refresh).toHaveBeenCalled();
    });
  });

  it("avisa quem usa o formulário depois de salvar com sucesso", async () => {
    createActualExpense.mockResolvedValue({ ok: true, data: { id: "a1" } });
    const onSuccess = vi.fn();
    render(<ActualExpenseForm mode="create" categories={CATEGORIES} onSuccess={onSuccess} />);
    await userEvent.type(screen.getByLabelText("Nome do gasto"), "Mercado");
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "10");
    await chooseCategory("Alimentação");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar gasto" }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });

  it("mostra a edição direto, sem o botão de lápis, quando controlada de fora", () => {
    render(
      <ActualExpenseForm
        mode="edit"
        showTrigger={false}
        categories={CATEGORIES}
        actualExpense={{
          id: "a1",
          name: "Mercado",
          amountCents: 23050,
          categoryId: CATEGORIES[0].id,
          categoryName: "Alimentação",
          spentOn: "2026-11-05",
          part: "essentials",
          source: "personal",
        }}
      />,
    );
    expect(screen.queryByRole("button", { name: "Editar Mercado" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Nome do gasto")).toHaveValue("Mercado");
  });

  it("escolhe a Parte num select, com Gastos Essenciais padrão, e envia a escolhida (FR-015 da 009)", async () => {
    createActualExpense.mockResolvedValue({ ok: true, data: { id: "a2" } });
    render(<ActualExpenseForm mode="create" categories={CATEGORIES} />);
    const partSelect = screen.getByRole("combobox", { name: "Parte" });
    expect(partSelect).toHaveTextContent("Gastos Essenciais");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Nome do gasto"), "Livro");
    await userEvent.type(screen.getByLabelText("Valor (R$)"), "80");
    await chooseCategory("Alimentação");
    fireEvent.change(screen.getByLabelText("Data"), { target: { value: "05/11/2026" } });
    await userEvent.click(partSelect);
    await userEvent.click(await screen.findByRole("option", { name: "Livre" }));
    await userEvent.click(screen.getByRole("button", { name: "Adicionar gasto" }));
    expect(createActualExpense).toHaveBeenCalledWith(expect.objectContaining({ part: "free" }));
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Parte" })).toHaveTextContent("Gastos Essenciais"),
    );
  });
});

describe("ActualExpenseForm em inglês (feature 008)", () => {
  it("mostra rótulos, dica da data e valor no idioma e na moeda", () => {
    renderWithI18n(<ActualExpenseForm mode="create" categories={CATEGORIES} />, {
      locale: "en-US",
      currency: "GBP",
    });
    expect(screen.getByLabelText("Expense name")).toBeInTheDocument();
    expect(screen.getByLabelText("Amount (£)")).toHaveAttribute("placeholder", "0.00");
    expect(screen.getByText(/^Only days in /)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add expense" })).toBeInTheDocument();
  });
});
