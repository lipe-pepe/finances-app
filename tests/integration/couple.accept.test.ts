import { revalidatePath } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCoupleRows,
  createInviteRow,
  createTestUsers,
  createThirdTestUser,
  freezeTestClock,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { RedirectError, mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { acceptInvite, createPartnerInvite } from "@/features/couple/actions";

// Server Action do "Aceitar" na tela de confirmação (feature 011, FR-008, T039)

const TOKEN = "k".repeat(43);

function refusal(key: string) {
  return { ok: false, error: { code: "VALIDATION", fieldErrors: { invite: [key] } } };
}

describe("acceptInvite", () => {
  let users: TestUsers;
  let userC: string;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
  });

  beforeEach(async () => {
    freezeTestClock("2026-11-14T12:00:00Z");
    await resetDatabase();
    mockAuthenticatedUser(users.userB);
    vi.mocked(revalidatePath).mockClear();
  });

  afterEach(() => vi.useRealTimers());

  it("forma o casal, revalida a Home e leva à aba Casal no idioma recebido", async () => {
    await createInviteRow(users.userA, TOKEN);
    await expect(acceptInvite({ token: TOKEN, locale: "en-US" })).rejects.toEqual(
      new RedirectError("/en-US?view=couple"),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]", "page");
    expect(await prisma.coupleMember.count()).toBe(2);
  });

  it("idioma ausente ou inválido usa o padrão", async () => {
    await createInviteRow(users.userA, TOKEN);
    await expect(acceptInvite({ token: TOKEN, locale: "xx" })).rejects.toEqual(
      new RedirectError("/pt-BR?view=couple"),
    );
  });

  it("cada recusa devolve a chave da mensagem e não cria casal", async () => {
    await expect(acceptInvite({ token: TOKEN })).resolves.toEqual(refusal("couple.errors.invalid"));

    await createInviteRow(users.userA, TOKEN, { expiresAt: new Date("2026-11-13T00:00:00Z") });
    await expect(acceptInvite({ token: TOKEN })).resolves.toEqual(refusal("couple.errors.expired"));
    await resetDatabase();

    await createInviteRow(users.userB, TOKEN);
    await expect(acceptInvite({ token: TOKEN })).resolves.toEqual(refusal("couple.errors.own"));
    await resetDatabase();

    await createInviteRow(users.userA, TOKEN);
    await createCoupleRows(users.userB, userC);
    await expect(acceptInvite({ token: TOKEN })).resolves.toEqual(refusal("couple.errors.alreadyPaired"));
    await prisma.couple.deleteMany();

    await createCoupleRows(users.userA, userC);
    await expect(acceptInvite({ token: TOKEN })).resolves.toEqual(refusal("couple.errors.inviterPaired"));
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("token que não é texto → invalid", async () => {
    await expect(acceptInvite({ token: 123 })).resolves.toEqual(refusal("couple.errors.invalid"));
  });

  it("convite substituído entre abrir a confirmação e aceitar → invalid (US2/AC8)", async () => {
    mockAuthenticatedUser(users.userA);
    const first = await createPartnerInvite();
    await createPartnerInvite();
    if (!first.ok) throw new Error("esperava convite");

    mockAuthenticatedUser(users.userB);
    await expect(acceptInvite({ token: first.data.token })).resolves.toEqual(refusal("couple.errors.invalid"));
    expect(await prisma.couple.count()).toBe(0);
  });

  it("sem sessão → UNAUTHENTICATED", async () => {
    mockAuthenticatedUser(null);
    await expect(acceptInvite({ token: TOKEN })).resolves.toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
  });

  it("dois aceites simultâneos formam um único casal", async () => {
    await createInviteRow(users.userA, TOKEN);
    const outcomes = await Promise.allSettled([acceptInvite({ token: TOKEN }), acceptInvite({ token: TOKEN })]);
    expect(outcomes.filter((outcome) => outcome.status === "rejected")).toHaveLength(1);
    expect(await prisma.couple.count()).toBe(1);
  });
});
