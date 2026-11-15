import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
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
import { acceptPartnerInvite } from "@/features/couple/invites";

// Aceite atômico do convite de parceiro (feature 011, research R4, T014)

const TOKEN = "t".repeat(43);

describe("acceptPartnerInvite", () => {
  let users: TestUsers;
  let userC: string;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
  });

  beforeEach(async () => {
    freezeTestClock("2026-11-14T12:00:00Z");
    await resetDatabase();
  });

  afterEach(() => vi.useRealTimers());

  it("forma o casal com os dois membros e marca o convite como aceito", async () => {
    const invite = await createInviteRow(users.userA, TOKEN);
    const result = await acceptPartnerInvite(users.userB, TOKEN);
    if (!result.ok) throw new Error("esperava sucesso");

    const members = await prisma.coupleMember.findMany({ where: { coupleId: result.coupleId } });
    expect(members.map((member) => member.userId).sort()).toEqual([users.userA, users.userB].sort());
    const row = await prisma.partnerInvite.findUniqueOrThrow({ where: { id: invite.id } });
    expect(row).toMatchObject({ status: "accepted", acceptedBy: users.userB });
    expect(row.acceptedAt).toEqual(new Date("2026-11-14T12:00:00Z"));
  });

  it("token inexistente → invalid", async () => {
    await expect(acceptPartnerInvite(users.userB, TOKEN)).resolves.toEqual({ ok: false, error: "invalid" });
  });

  it.each(["accepted", "replaced"] as const)("convite %s → invalid", async (status) => {
    await createInviteRow(users.userA, TOKEN, { status });
    await expect(acceptPartnerInvite(users.userB, TOKEN)).resolves.toEqual({ ok: false, error: "invalid" });
    expect(await prisma.couple.count()).toBe(0);
  });

  it("convite expirado → expired", async () => {
    await createInviteRow(users.userA, TOKEN);
    freezeTestClock("2026-11-22T12:00:00Z");
    await expect(acceptPartnerInvite(users.userB, TOKEN)).resolves.toEqual({ ok: false, error: "expired" });
  });

  it("o próprio convite → own", async () => {
    await createInviteRow(users.userA, TOKEN);
    await expect(acceptPartnerInvite(users.userA, TOKEN)).resolves.toEqual({ ok: false, error: "own" });
  });

  it("quem aceita já está em casal → already-paired", async () => {
    await createCoupleRows(users.userB, userC);
    await createInviteRow(users.userA, TOKEN);
    await expect(acceptPartnerInvite(users.userB, TOKEN)).resolves.toEqual({
      ok: false,
      error: "already-paired",
    });
  });

  it("quem convidou já está em casal → inviter-paired", async () => {
    await createInviteRow(users.userA, TOKEN);
    await createCoupleRows(users.userA, userC);
    await expect(acceptPartnerInvite(users.userB, TOKEN)).resolves.toEqual({
      ok: false,
      error: "inviter-paired",
    });
    const row = await prisma.partnerInvite.findFirstOrThrow();
    expect(row.status).toBe("pending");
  });

  it("dois aceites simultâneos do mesmo link formam um único casal", async () => {
    await createInviteRow(users.userA, TOKEN);
    const results = await Promise.all([
      acceptPartnerInvite(users.userB, TOKEN),
      acceptPartnerInvite(userC, TOKEN),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await prisma.couple.count()).toBe(1);
    expect(await prisma.coupleMember.count()).toBe(2);
  });

  describe("cores (feature 013)", () => {
    it("cores iguais sem cor nova → recusa e o convite continua pendente, sem casal", async () => {
      await createProfileRow(users.userA, { color: "green" });
      await createProfileRow(users.userB, { color: "green" });
      const invite = await createInviteRow(users.userA, TOKEN);
      await expect(acceptPartnerInvite(users.userB, TOKEN)).resolves.toEqual({ ok: false, colorTaken: true });
      expect((await prisma.partnerInvite.findUniqueOrThrow({ where: { id: invite.id } })).status).toBe("pending");
      expect(await prisma.couple.count()).toBe(0);
    });

    it("perfis novos, sem linha em profiles, contam como azul e exigem outra cor", async () => {
      await createInviteRow(users.userA, TOKEN);
      await expect(acceptPartnerInvite(users.userB, TOKEN)).resolves.toEqual({ ok: false, colorTaken: true });
    });

    it("cores iguais com uma cor nova diferente → forma o casal e grava a cor de quem aceitou", async () => {
      await createProfileRow(users.userA, { color: "blue" });
      await createInviteRow(users.userA, TOKEN);
      await expect(acceptPartnerInvite(users.userB, TOKEN, "cyan")).resolves.toMatchObject({ ok: true });
      expect((await prisma.profile.findUniqueOrThrow({ where: { userId: users.userB } })).color).toBe("cyan");
      expect((await prisma.profile.findUniqueOrThrow({ where: { userId: users.userA } })).color).toBe("blue");
    });

    it("cor nova igual à de quem convidou → recusa", async () => {
      await createProfileRow(users.userA, { color: "pink" });
      await createInviteRow(users.userA, TOKEN);
      await expect(acceptPartnerInvite(users.userB, TOKEN, "pink")).resolves.toEqual({ ok: false, colorTaken: true });
      expect(await prisma.couple.count()).toBe(0);
    });

    it("cores diferentes sem cor nova → forma o casal sem mudar nenhuma cor", async () => {
      await createProfileRow(users.userA, { color: "red" });
      await createProfileRow(users.userB, { color: "green" });
      await createInviteRow(users.userA, TOKEN);
      await expect(acceptPartnerInvite(users.userB, TOKEN)).resolves.toMatchObject({ ok: true });
      expect((await prisma.profile.findUniqueOrThrow({ where: { userId: users.userA } })).color).toBe("red");
      expect((await prisma.profile.findUniqueOrThrow({ where: { userId: users.userB } })).color).toBe("green");
    });
  });
});
