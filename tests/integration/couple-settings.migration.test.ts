import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createCoupleRows, createTestUsers, prisma, resetDatabase, type TestUsers } from "../setup/db";

// Estrutura da migração 20261204000000_couple_settings (feature 020, T024). O banco de teste já está
// migrado: o backfill do par é conferido replicando o UPDATE da migração sobre um casal sem o par.

describe("migração das Configurações do casal", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("as tabelas novas existem com RLS ligado", async () => {
    const rows = await prisma.$queryRaw<{ relname: string; relrowsecurity: boolean }[]>`
      SELECT relname, relrowsecurity FROM pg_class
      WHERE relname IN ('couple_split_settings', 'couple_share_snapshots') ORDER BY relname`;
    expect(rows).toEqual([
      { relname: "couple_share_snapshots", relrowsecurity: true },
      { relname: "couple_split_settings", relrowsecurity: true },
    ]);
  });

  it("o backfill preenche o par com o menor e o maior user_id", async () => {
    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    await prisma.couple.update({ where: { id: coupleId }, data: { memberLowId: null, memberHighId: null } });

    await prisma.$executeRawUnsafe(`
      UPDATE "couples" c
      SET "member_low_id" = pair.low_id, "member_high_id" = pair.high_id
      FROM (
        SELECT "couple_id",
          (array_agg("user_id" ORDER BY "user_id"))[1] AS low_id,
          (array_agg("user_id" ORDER BY "user_id"))[2] AS high_id
        FROM "couple_members" GROUP BY "couple_id" HAVING count(*) = 2
      ) pair
      WHERE c."id" = pair."couple_id"`);

    const couple = await prisma.couple.findUniqueOrThrow({ where: { id: coupleId } });
    expect([couple.memberLowId, couple.memberHighId]).toEqual([users.userA, users.userB].sort());
  });

  it("o par é único e ordenado", async () => {
    const [low, high] = [users.userA, users.userB].sort();
    await createCoupleRows(users.userA, users.userB);
    await expect(
      prisma.couple.create({ data: { memberLowId: low, memberHighId: high } }),
    ).rejects.toThrow();
    await expect(
      prisma.couple.create({ data: { memberLowId: high, memberHighId: low } }),
    ).rejects.toThrow();
  });

  it("os CHECKs recusam porcentagem fora de 0–100 e personalizado sem porcentagem", async () => {
    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    const base = { coupleId, month: new Date("2026-11-01"), updatedBy: users.userA };
    await expect(
      prisma.coupleSplitSetting.create({
        data: { ...base, mode: "custom", customUserId: users.userA, customPercent: 101 },
      }),
    ).rejects.toThrow();
    await expect(prisma.coupleSplitSetting.create({ data: { ...base, mode: "custom" } })).rejects.toThrow();
    await expect(
      prisma.coupleSplitSetting.create({ data: { ...base, mode: "equal", customUserId: users.userA } }),
    ).rejects.toThrow();
  });
});
