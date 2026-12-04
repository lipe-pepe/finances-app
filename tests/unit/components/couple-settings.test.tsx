import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/features/couple/actions", () => ({ createPartnerInvite: vi.fn() }));
vi.mock("@/features/couple-settings/actions", () => ({ saveCoupleSplit: vi.fn(), dissolveCouple: vi.fn() }));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { ToastProvider } from "@/components/toast";
import { CoupleSettings } from "@/features/couple-settings/components/couple-settings";
import type { CoupleSettingsView } from "@/features/couple-settings/queries";
import { renderWithI18n } from "../../setup/i18n";

// Estados da seção Casal das Configurações (feature 020: FR-008 a FR-011, FR-017)
const settings: CoupleSettingsView = {
  partner: {
    displayName: "Bruno Lima",
    firstName: "Bruno",
    initials: "BL",
    avatarUrl: null,
    color: "blue",
  },
  people: [
    { userId: "a", firstName: "Ana", color: "pink", isMe: true },
    { userId: "b", firstName: "Bruno", color: "blue", isMe: false },
  ],
  rule: { mode: "proportional", customUserId: null, customPercent: null },
  initialLeftPercent: 60,
};

async function renderSection(value: CoupleSettingsView | null) {
  return renderWithI18n(<ToastProvider>{await CoupleSettings({ settings: value })}</ToastProvider>);
}

describe("CoupleSettings", () => {
  it("sem parceiro: só o aviso e o convite, sem divisão nem desfazer parceria", async () => {
    await renderSection(null);
    expect(screen.getByRole("heading", { name: "Você ainda não tem um parceiro" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Convidar parceiro" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Divisão do casal" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Desfazer parceria" })).not.toBeInTheDocument();
  });

  it("com parceiro: o parceiro, desfazer parceria e a divisão do casal", async () => {
    await renderSection(settings);
    expect(screen.getByText("Bruno Lima")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Desfazer parceria" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Divisão do casal" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Convidar parceiro" })).not.toBeInTheDocument();
  });
});
