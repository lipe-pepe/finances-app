import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Link from "next/link";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithI18n } from "../../setup/i18n";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));
const saveCoupleIncomes = vi.fn();
const saveCouplePlannedExpenses = vi.fn();
vi.mock("@/features/couple-planning/actions", () => ({
  saveCoupleIncomes: (...args: unknown[]) => saveCoupleIncomes(...args),
  saveCouplePlannedExpenses: (...args: unknown[]) => saveCouplePlannedExpenses(...args),
}));

import { ExpensesStep } from "@/features/couple-planning/components/expenses-step";
import { IncomeStep } from "@/features/couple-planning/components/income-step";
import type { CouplePlanningPerson } from "@/features/couple-planning/queries";

// Aviso de dados não salvos nas etapas do planejamento do casal (feature 012, US4)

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

function Page({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Link href="/pt-BR">Início</Link>
      {children}
    </>
  );
}

function renderIncome(withIncome = false) {
  const initial = [
    {
      userId: ANA.userId,
      incomes: withIncome ? [{ name: "Salário", amountCents: 100_000 }] : [],
      previousIncomes: [],
    },
    { userId: BRUNO.userId, incomes: [], previousIncomes: [] },
  ];
  return renderWithI18n(
    <Page>
      <IncomeStep month="2026-11-01" previousMonth="2026-10-01" people={[ANA, BRUNO]} initial={initial} />
    </Page>,
  );
}

function renderExpenses() {
  return renderWithI18n(
    <Page>
      <ExpensesStep
        month="2026-11-01"
        initial={{ essentials: [], free: [], goals: [] }}
        categories={[{ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Moradia" }]}
        onSave={async () => ({ ok: true, data: { month: "2026-11-01" } })}
      />
    </Page>,
  );
}

async function addIncome(user: ReturnType<typeof userEvent.setup>) {
  const block = screen.getByRole("region", { name: "Ana" });
  await user.type(within(block).getByLabelText("Nome do ganho"), "Salário");
  await user.type(within(block).getByLabelText(/Valor/), "1000");
  await user.click(within(block).getByRole("button", { name: "Adicionar" }));
}

async function addGoal(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Nome da meta"), "Viagem");
  await user.type(screen.getAllByLabelText(/Valor/)[2], "100");
  await user.click(screen.getAllByRole("button", { name: "Adicionar" })[2]);
}

describe("aviso de dados não salvos", () => {
  beforeEach(() => {
    push.mockClear();
    saveCoupleIncomes.mockReset();
    saveCouplePlannedExpenses.mockReset();
    vi.restoreAllMocks();
  });

  it("Receita: depois de adicionar, clicar num link abre o alerta; Sair sem salvar navega", async () => {
    const user = userEvent.setup();
    renderIncome();
    await addIncome(user);
    await user.click(screen.getByRole("link", { name: "Início" }));

    expect(push).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Sair sem salvar?")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Sair sem salvar" }));
    expect(push).toHaveBeenCalledWith("/pt-BR");
  });

  it("Receita: Continuar editando fica na etapa com os dados", async () => {
    const user = userEvent.setup();
    renderIncome();
    await addIncome(user);
    await user.click(screen.getByRole("link", { name: "Início" }));
    await user.click(await screen.findByRole("button", { name: "Continuar editando" }));
    expect(push).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByText("Salário")).toBeInTheDocument();
  });

  it("Gastos: depois de adicionar, clicar num link abre o alerta", async () => {
    const user = userEvent.setup();
    renderExpenses();
    await addGoal(user);
    await user.click(screen.getByRole("link", { name: "Início" }));
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
  });

  it("um item em edição também conta como alteração não salva", async () => {
    const user = userEvent.setup();
    renderIncome(true);
    await user.click(screen.getByRole("link", { name: "Início" }));
    expect(push).not.toHaveBeenCalled(); // sem mudanças, o link só navega (o Next cuida disso)
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Editar Salário" }));
    await user.click(screen.getByRole("link", { name: "Início" }));
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
  });

  it("beforeunload só é registrado com alterações", async () => {
    const user = userEvent.setup();
    const add = vi.spyOn(window, "addEventListener");
    renderIncome();
    expect(add.mock.calls.filter(([type]) => type === "beforeunload")).toHaveLength(0);
    await addIncome(user);
    expect(add.mock.calls.filter(([type]) => type === "beforeunload").length).toBeGreaterThan(0);
  });

  it("sem alterações, clicar em link não abre o alerta", async () => {
    const user = userEvent.setup();
    renderIncome();
    await user.click(screen.getByRole("link", { name: "Início" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("logo depois de um Salvar bem-sucedido, clicar em link não abre o alerta", async () => {
    const user = userEvent.setup();
    saveCoupleIncomes.mockResolvedValue({ ok: true, data: { month: "2026-11-01" } });
    renderIncome();
    await addIncome(user);
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await screen.findByRole("button", { name: "Salvando…" });
    await user.click(screen.getByRole("link", { name: "Início" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
