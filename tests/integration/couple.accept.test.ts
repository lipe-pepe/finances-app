import { revalidatePath } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCouplePlanningRow,
  createCoupleSplitRow,
  createCoupleWithInvite,
  createCoupleRows,
  createInviteRow,
  createProfileRow,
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
import { getCoupleSettings } from "@/features/couple-settings/queries";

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

  it("cores iguais sem color → erro no campo color e o convite continua pendente (feature 013)", async () => {
    await createInviteRow(users.userA, TOKEN);
    await expect(acceptInvite({ token: TOKEN })).resolves.toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { color: ["couple.confirm.colorTaken"] } },
    });
    expect(await prisma.coupleMember.count()).toBe(0);
    expect((await prisma.partnerInvite.findFirstOrThrow()).status).toBe("pending");
  });

  it("com color diferente forma o casal e grava a cor de quem aceitou", async () => {
    await createInviteRow(users.userA, TOKEN);
    await expect(acceptInvite({ token: TOKEN, locale: "pt-BR", color: "cyan" })).rejects.toEqual(
      new RedirectError("/pt-BR?view=couple"),
    );
    expect((await prisma.profile.findUniqueOrThrow({ where: { userId: users.userB } })).color).toBe("cyan");
  });

  it("color igual à de quem convidou é recusada; color inválida devolve validation.colorInvalid", async () => {
    await createProfileRow(users.userA, { color: "pink" });
    await createInviteRow(users.userA, TOKEN);
    await expect(acceptInvite({ token: TOKEN, color: "pink" })).resolves.toMatchObject({
      ok: false,
      error: { fieldErrors: { color: ["couple.confirm.colorTaken"] } },
    });
    await expect(acceptInvite({ token: TOKEN, color: "grey" })).resolves.toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { color: ["validation.colorInvalid"] } },
    });
    expect(await prisma.coupleMember.count()).toBe(0);
  });

  it("cores diferentes sem color formam o casal sem mudar cores", async () => {
    await createProfileRow(users.userA, { color: "red" });
    await createInviteRow(users.userA, TOKEN);
    await expect(acceptInvite({ token: TOKEN })).rejects.toBeInstanceOf(RedirectError);
    expect((await prisma.profile.findUniqueOrThrow({ where: { userId: users.userA } })).color).toBe("red");
  });
});

// Feature 020 (T038): refazer o casal com as mesmas duas pessoas reativa o casal desfeito
describe("acceptInvite com casal desfeito", () => {
  let users: TestUsers;
  let userC: string;
  let oldCoupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
  });

  beforeEach(async () => {
    freezeTestClock("2026-11-14T12:00:00Z");
    await resetDatabase();
    // A convidou B; B tinha 70% no personalizado; o casal foi desfeito com uma parte congelada
    ({ coupleId: oldCoupleId } = await createCoupleWithInvite(users.userA, users.userB));
    await createCoupleSplitRow(oldCoupleId, {
      month: "2026-10-01",
      mode: "custom",
      customUserId: users.userB,
      customPercent: 70,
      updatedBy: users.userB,
    });
    await createCouplePlanningRow(oldCoupleId, "2026-10-01", { expensesSaved: true });
    await prisma.coupleShareSnapshot.create({
      data: {
        userId: users.userA,
        month: new Date("2026-10-01"),
        coupleId: oldCoupleId,
        essentials: "10",
        free: "0",
        goals: "0",
      },
    });
    await prisma.coupleMember.deleteMany({ where: { coupleId: oldCoupleId } });
    await prisma.couple.update({ where: { id: oldCoupleId }, data: { dissolvedAt: new Date() } });
  });

  afterEach(() => vi.useRealTimers());

  it("com os papéis trocados reativa o mesmo casal, com os dados e a porcentagem de cada pessoa", async () => {
    // Agora B convida e A aceita
    await createInviteRow(users.userB, TOKEN);
    mockAuthenticatedUser(users.userA);
    await expect(acceptInvite({ token: TOKEN })).rejects.toBeInstanceOf(RedirectError);

    const couple = await prisma.couple.findUniqueOrThrow({ where: { id: oldCoupleId }, include: { members: true } });
    expect(couple.dissolvedAt).toBeNull();
    expect(couple.members.map((member) => member.userId).sort()).toEqual([users.userA, users.userB].sort());
    expect(await prisma.couple.count()).toBe(1);
    expect(await prisma.couplePlanning.count({ where: { coupleId: oldCoupleId } })).toBe(1);
    expect(await prisma.coupleShareSnapshot.count()).toBe(0);

    // B continua com 70% (FR-023a), agora como quem convidou (a esquerda do slider)
    const settings = await getCoupleSettings(users.userA);
    expect(settings?.people.map((person) => person.userId)).toEqual([users.userB, users.userA]);
    expect(settings?.initialLeftPercent).toBe(70);
  });

  it("com outra pessoa cria um casal novo, vazio e proporcional, com o par preenchido", async () => {
    await createInviteRow(userC, TOKEN);
    mockAuthenticatedUser(users.userA);
    await expect(acceptInvite({ token: TOKEN })).rejects.toBeInstanceOf(RedirectError);

    const membership = await prisma.coupleMember.findUniqueOrThrow({ where: { userId: users.userA } });
    expect(membership.coupleId).not.toBe(oldCoupleId);
    const couple = await prisma.couple.findUniqueOrThrow({ where: { id: membership.coupleId } });
    expect([couple.memberLowId, couple.memberHighId]).toEqual([users.userA, userC].sort());
    expect(await prisma.couplePlanning.count({ where: { coupleId: membership.coupleId } })).toBe(0);
    expect((await getCoupleSettings(users.userA))?.rule.mode).toBe("proportional");
    // O casal antigo continua desfeito, com os dados guardados
    expect((await prisma.couple.findUniqueOrThrow({ where: { id: oldCoupleId } })).dissolvedAt).not.toBeNull();
  });
});
