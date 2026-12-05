import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/auth/actions", () => ({ signOut: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/features/couple-settings/actions", () => ({ saveCoupleSplit: vi.fn(), dissolveCouple: vi.fn() }));

import nextConfig from "../../../next.config";
import { ToastProvider } from "@/components/toast";
import { CoupleSplitForm } from "@/features/couple-settings/components/couple-split-form";
import { AccountMenu } from "@/features/profile/components/account-menu";
import { getCoupleShare } from "@/lib/couple-share";
import { splitCouplePlanning } from "@/lib/couple-split";
import { DEFAULT_SPLIT_RULE, toSplitPeople, type CoupleSplitRule } from "@/lib/couple-split-rule";
import { renderWithI18n } from "../../setup/i18n";

// Teste unitário rastreável à spec specs/020-settings-page/spec.md (Princípio II): um cenário de
// cada história de usuário e as regras de cálculo da divisão.

const incomes: Record<string, number> = { a: 600_000, b: 400_000 };
const incomeOf = (id: string) => incomes[id];

describe("Spec 020 — Configurações (Perfil e Casal)", () => {
  it("US2 / FR-001: o menu do avatar mostra Configurações, que leva à seção Perfil", async () => {
    const user = userEvent.setup();
    renderWithI18n(
      <AccountMenu
        profile={{ avatarUrl: null, initials: "AS", displayName: "Ana Souza", email: "ana@teste.local", color: "pink" }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Menu da conta de Ana Souza" }));
    expect(await screen.findByRole("menuitem", { name: "Configurações" })).toHaveAttribute(
      "href",
      "/pt-BR/settings/profile",
    );
  });

  it("US2 / FR-003: o endereço antigo do Perfil redireciona para as Configurações", async () => {
    expect(await nextConfig.redirects?.()).toContainEqual({
      source: "/:lang/profile",
      destination: "/:lang/settings/profile",
      permanent: true,
    });
  });

  it("US1 / FR-017 e FR-020: as três opções e o slider com nomes e porcentagens", async () => {
    const user = userEvent.setup();
    renderWithI18n(
      <ToastProvider>
        <CoupleSplitForm
          people={[
            { userId: "a", firstName: "Ana", color: "pink", isMe: true },
            { userId: "b", firstName: "Bruno", color: "blue", isMe: false },
          ]}
          initialMode="proportional"
          initialLeftPercent={60}
        />
      </ToastProvider>,
    );
    for (const label of ["Meio a meio", "Proporcional", "Personalizado"]) {
      expect(screen.getByRole("radio", { name: new RegExp(label) })).toBeInTheDocument();
    }
    await user.click(screen.getByRole("radio", { name: /Personalizado/ }));
    expect(screen.getByRole("slider", { name: "Divisão personalizada" })).toHaveAttribute(
      "aria-valuetext",
      "Ana 60%, Bruno 40%",
    );
  });

  it("FR-019 / SC-004: sem escolha, a divisão é a proporcional e os valores não mudam", () => {
    const before = splitCouplePlanning({
      first: { incomeCents: 600_000 },
      second: { incomeCents: 400_000 },
      plannedCents: 123_457,
    });
    const after = splitCouplePlanning({ ...toSplitPeople(DEFAULT_SPLIT_RULE, ["a", "b"], incomeOf), plannedCents: 123_457 });
    expect(after).toEqual(before);
  });

  it.each<[string, CoupleSplitRule, [number, number]]>([
    ["meio a meio", { mode: "equal", customUserId: null, customPercent: null }, [50, 50]],
    ["personalizado 70% de quem aceitou", { mode: "custom", customUserId: "b", customPercent: 70 }, [30, 70]],
  ])("FR-025 / FR-026 / SC-003: %s — porcentagens e partes que somam o total", (_label, rule, percents) => {
    const split = splitCouplePlanning({ ...toSplitPeople(rule, ["a", "b"], incomeOf), plannedCents: 100_001 });
    expect([split.first.percent, split.second.percent]).toEqual(percents);
    expect(split.first.shareCents + split.second.shareCents).toBe(100_001);

    const share = getCoupleShare({
      ...toSplitPeople(rule, ["a", "b"], incomeOf),
      essentialsCents: 3_333,
      freeCents: 1,
      goalsCents: 999,
    });
    expect(share.first.essentialsCents + share.second.essentialsCents).toBe(3_333);
    expect(share.first.freeCents + share.second.freeCents).toBe(1);
    expect(share.first.goalsCents + share.second.goalsCents).toBe(999);
  });
});
