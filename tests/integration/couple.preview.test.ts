import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_USERS,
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
import { previewPartnerInvite } from "@/features/couple/invites";

// Prévia do convite para a tela de confirmação (feature 011, FR-008, research R10, T038)

const TOKEN = "p".repeat(43);

async function snapshot() {
  return {
    invites: await prisma.partnerInvite.findMany({ orderBy: { id: "asc" } }),
    couples: await prisma.couple.count(),
    members: await prisma.coupleMember.count(),
  };
}

describe("previewPartnerInvite", () => {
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

  it("convite válido devolve o nome e as iniciais de quem convidou, sem foto, e não grava nada", async () => {
    await createProfileRow(users.userA, { firstName: "Ana", lastName: "Lima", avatarPath: `${users.userA}/f.png` });
    await createInviteRow(users.userA, TOKEN);
    const before = await snapshot();

    await expect(previewPartnerInvite(users.userB, TOKEN)).resolves.toEqual({
      ok: true,
      inviter: { displayName: "Ana Lima", initials: "AL", color: "blue" },
      viewerColor: "blue",
    });
    expect(await snapshot()).toEqual(before);
  });

  it("devolve a cor de quem convidou e a de quem abriu o link (feature 013)", async () => {
    await createProfileRow(users.userA, { firstName: "Ana", color: "orange" });
    await createProfileRow(users.userB, { firstName: "Bia", color: "cyan" });
    await createInviteRow(users.userA, TOKEN);
    await expect(previewPartnerInvite(users.userB, TOKEN)).resolves.toMatchObject({
      ok: true,
      inviter: { color: "orange" },
      viewerColor: "cyan",
    });
  });

  it("quem convidou sem nome aparece pelo email", async () => {
    await createInviteRow(users.userA, TOKEN);
    const preview = await previewPartnerInvite(users.userB, TOKEN);
    expect(preview).toMatchObject({ ok: true, inviter: { displayName: TEST_USERS.a } });
  });

  it("cada recusa devolve só o código", async () => {
    await expect(previewPartnerInvite(users.userB, TOKEN)).resolves.toEqual({ ok: false, error: "invalid" });

    await createInviteRow(users.userA, TOKEN, { status: "replaced" });
    await expect(previewPartnerInvite(users.userB, TOKEN)).resolves.toEqual({ ok: false, error: "invalid" });
    await resetDatabase();

    await createInviteRow(users.userA, TOKEN, { expiresAt: new Date("2026-11-13T00:00:00Z") });
    await expect(previewPartnerInvite(users.userB, TOKEN)).resolves.toEqual({ ok: false, error: "expired" });
    await resetDatabase();

    await createInviteRow(users.userA, TOKEN);
    await expect(previewPartnerInvite(users.userA, TOKEN)).resolves.toEqual({ ok: false, error: "own" });

    await createCoupleRows(users.userB, userC);
    await expect(previewPartnerInvite(users.userB, TOKEN)).resolves.toEqual({
      ok: false,
      error: "already-paired",
    });
    await prisma.couple.deleteMany();

    await createCoupleRows(users.userA, userC);
    await expect(previewPartnerInvite(users.userB, TOKEN)).resolves.toEqual({
      ok: false,
      error: "inviter-paired",
    });
  });

  it("abrir a prévia várias vezes nunca forma casal nem muda o convite", async () => {
    await createInviteRow(users.userA, TOKEN);
    await previewPartnerInvite(users.userB, TOKEN);
    await previewPartnerInvite(userC, TOKEN);
    expect(await prisma.couple.count()).toBe(0);
    expect((await prisma.partnerInvite.findFirstOrThrow()).status).toBe("pending");
  });
});
