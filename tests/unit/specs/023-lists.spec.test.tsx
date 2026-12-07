import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createGoal = vi.hoisted(() => vi.fn());
vi.mock("@/features/goals/actions", () => ({ createGoal, updateGoal: vi.fn(), deleteGoal: vi.fn() }));
vi.mock("@/features/lists/actions", () => ({
  createListItem: vi.fn(),
  updateListItem: vi.fn(),
  deleteListItem: vi.fn(),
  addListItemToPlanning: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/pt-BR",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { ExpensesStep } from "@/features/couple-planning/components/expenses-step";
import { PlanItemsGroup } from "@/features/couple-planning/components/plan-items-group";
import { GoalComposer } from "@/features/goals/components/goal-composer";
import { ListItemList } from "@/features/lists/components/list-item-list";
import { GoalList } from "@/features/goals/components/goal-list";
import { ListSection } from "@/features/lists/components/list-section";
import { ListsPanel } from "@/features/lists/components/lists-panel";
import type { ListItem } from "@/features/lists/queries";
import { LIST_KINDS } from "@/features/lists/schemas";
import { ToastProvider } from "@/components/toast";
import { renderWithI18n, resolveServer } from "../../setup/i18n";

// Teste rastreável da spec 023 — Listas (Princípio II da constituição)

const APARTMENT: ListItem = {
  id: "11111111-1111-4111-8111-111111111111",
  kind: "goal",
  name: "Apartamento",
  amountCents: 30_000_000,
  url: null,
  categoryId: null,
  categoryName: null,
  plannedThisMonth: false,
};
const TOTAL = /Total: R\$\s300\.000,00/;

async function pickApartment(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Adicionar da lista de metas" }));
  await user.click(await screen.findByRole("menuitem", { name: /Apartamento/ }));
}

describe("Spec 023 — Listas", () => {
  beforeEach(() => {
    createGoal.mockReset().mockResolvedValue({ ok: true, data: { id: "novo" } });
  });

  it("FR-003: a aba mostra Pendências, Desejos e Metas, nesta ordem", () => {
    const panel = ListsPanel({ scope: "individual", items: { pending: [], wish: [], goal: [] }, categories: [] });
    expect(panel.props.children.map((section: { props: { kind: string } }) => section.props.kind)).toEqual([
      ...LIST_KINDS,
    ]);
  });

  it("cada seção tem título, descrição, id do tipo e mensagem de vazio própria", async () => {
    // ListItemList é um Server Component: a seção é resolvida com um item para não aninhar async
    const section = await ListSection({ kind: "goal", scope: "couple", items: [], categories: [] });
    expect(section.props.id).toBe("goal");
    const list = section.props.children[2];
    renderWithI18n(await resolveServer(list));
    expect(screen.getByText("A lista de metas do casal está vazia.")).toBeInTheDocument();
  });

  it("FR-017: escolher uma meta preenche o formulário sem gravar, com o valor vazio e com foco", async () => {
    const user = userEvent.setup();
    renderWithI18n(<GoalComposer title="Metas" categories={[]} scope="individual" items={[APARTMENT]} />);
    await pickApartment(user);

    expect(screen.getByLabelText("Nome da meta")).toHaveValue("Apartamento");
    const amount = screen.getByLabelText("Valor (R$)");
    expect(amount).toHaveValue("");
    await waitFor(() => expect(amount).toHaveFocus());
    expect(screen.getByText("Da Lista de Metas: Apartamento")).toBeInTheDocument();
    expect(createGoal).not.toHaveBeenCalled();

    // Sem valor, o envio é recusado
    await user.click(screen.getByRole("button", { name: "Adicionar meta" }));
    expect(createGoal).not.toHaveBeenCalled();

    await user.type(amount, "1500");
    await user.click(screen.getByRole("button", { name: "Adicionar meta" }));
    await waitFor(() => expect(createGoal).toHaveBeenCalledTimes(1));
    expect(createGoal.mock.calls[0][0]).toMatchObject({ listItemId: APARTMENT.id, amount: "1500" });
    await waitFor(() => expect(screen.queryByText("Da Lista de Metas: Apartamento")).not.toBeInTheDocument());
  });

  it("o × desfaz o vínculo e mantém os campos; escolher o mesmo item de novo refaz", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn(async () => ({ ok: true as const, data: undefined }));
    renderWithI18n(
      <PlanItemsGroup
        title="Metas"
        dotClass="bg-future"
        nameLabel="Nome da meta"
        categoryMode="optional"
        categories={[]}
        items={[]}
        emptyMessage="Vazio"
        totalLabel="Total"
        goalList={{ scope: "couple", items: [APARTMENT] }}
        onCreate={onCreate}
        onUpdate={vi.fn()}
        deleteAction={vi.fn()}
      />,
    );
    await pickApartment(user);
    await user.click(screen.getByRole("button", { name: "Desfazer vínculo com Apartamento" }));
    expect(screen.queryByText("Da Lista de Metas: Apartamento")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Nome da meta")).toHaveValue("Apartamento");
    expect(onCreate).not.toHaveBeenCalled();

    await pickApartment(user);
    await user.type(screen.getByLabelText("Valor (R$)"), "1500");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith(
        expect.objectContaining({ listItemId: APARTMENT.id, amountCents: 150_000 }),
      ),
    );
  });

  it("FR-019: a meta vinda da lista mostra o Total abaixo do nome", async () => {
    const goal = {
      id: "g1",
      name: "Apartamento",
      amountCents: 150_000,
      categoryId: null,
      categoryName: null,
      listItemId: null,
      listItemTotalCents: 30_000_000,
    };
    renderWithI18n(
      <ToastProvider>{await resolveServer(<GoalList goals={[goal]} categories={[]} />)}</ToastProvider>,
    );
    expect(screen.getByText(TOTAL)).toHaveClass("text-muted-foreground");
  });

  it("FR-018a: Copiar dados anteriores mantém a origem e o Total, e salvar envia os dois", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => ({ ok: true as const, data: { month: "2026-12-01" } }));
    renderWithI18n(
      <ExpensesStep
        month="2026-12-01"
        initial={{ essentials: [], free: [], goals: [] }}
        previous={{
          essentials: [],
          free: [],
          goals: [
            {
              name: "Apartamento",
              amountCents: 150_000,
              categoryId: null,
              categoryName: null,
              listItemId: APARTMENT.id,
              listItemTotalCents: 30_000_000,
            },
          ],
        }}
        categories={[]}
        onSave={onSave}
      />,
    );
    const future = screen.getByRole("heading", { name: "Momento Futuro", level: 3 }).closest("section")!;
    await user.click(within(future).getByRole("button", { name: "Copiar dados anteriores" }));
    expect(await within(future).findByText(TOTAL)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        goals: [expect.objectContaining({ listItemId: APARTMENT.id, listItemTotalCents: 30_000_000 })],
      }),
    );
  });

  it("FR-007: a meta nunca vira link, e sem categoria ainda tem o ícone", async () => {
    renderWithI18n(
      <ToastProvider>
        {await resolveServer(
          <ListItemList
            kind="goal"
            scope="individual"
            categories={[]}
            items={[{ ...APARTMENT, url: "https://a.com" }]}
          />,
        )}
      </ToastProvider>,
    );
    const list = screen.getByRole("list", { name: "Metas" });
    expect(within(list).queryByRole("link")).not.toBeInTheDocument();
    expect(list.querySelector("svg")).not.toBeNull();
  });

  it("na etapa, a pendência escolhida entra nos essenciais e é enviada com a origem", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => ({ ok: true as const, data: { month: "2026-12-01" } }));
    const car: ListItem = {
      ...APARTMENT,
      id: "22222222-2222-4222-8222-222222222222",
      kind: "pending",
      name: "Conserto",
      amountCents: 80_000,
      categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      categoryName: "Moradia",
    };
    renderWithI18n(
      <ExpensesStep
        month="2026-12-01"
        initial={{ essentials: [], free: [], goals: [] }}
        categories={[]}
        onSave={onSave}
        listItems={{ scope: "individual", items: { pending: [car], wish: [], goal: [APARTMENT] } }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Adicionar da lista de pendências" }));
    await user.click(await screen.findByRole("menuitem", { name: /Conserto/ }));
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        essentials: [expect.objectContaining({ name: "Conserto", listItemId: car.id })],
        free: [],
        goals: [],
      }),
    );
  });
});
