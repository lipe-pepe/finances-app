import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { claimDelivery, markFailed, markSent } from "@/features/closing-emails/deliveries";
import { createTestUsers, prisma, resetDatabase, type TestUsers } from "../setup/db";

// Reserva e registro de envios (feature 026, T022).

describe("envios de email de fechamento", () => {
  let users: TestUsers;
  const key = () => ({
    userId: users.userA,
    kind: "last_day" as const,
    month: "2026-11-01",
    view: "individual" as const,
  });

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("duas reservas iguais em paralelo: só uma vence", async () => {
    const results = await Promise.all([claimDelivery(key()), claimDelivery(key())]);
    expect(results.filter((id) => id !== null)).toHaveLength(1);
  });

  it("um envio sent nunca é reservado de novo", async () => {
    const id = await claimDelivery(key());
    await markSent(id!, "msg-1");
    expect(await claimDelivery(key())).toBeNull();
    const row = await prisma.closingEmailDelivery.findUniqueOrThrow({ where: { id: id! } });
    expect(row).toMatchObject({ status: "sent", providerMessageId: "msg-1" });
    expect(row.sentAt).not.toBeNull();
  });

  it("failed com 4 tentativas é reservado; com 5, não", async () => {
    const id = await claimDelivery(key());
    for (let attempt = 1; attempt <= 4; attempt += 1) await markFailed(id!, "erro");
    expect(await claimDelivery(key())).toBe(id);
    await markFailed(id!, "erro");
    const row = await prisma.closingEmailDelivery.findUniqueOrThrow({ where: { id: id! } });
    expect(row).toMatchObject({ status: "failed", attempts: 5, lastError: "erro" });
    expect(await claimDelivery(key())).toBeNull();
  });

  it("pending recente não é reservado; pending velho é", async () => {
    const id = await claimDelivery(key());
    expect(await claimDelivery(key())).toBeNull();

    await prisma.$executeRaw`UPDATE closing_email_deliveries SET updated_at = now() - interval '31 minutes' WHERE id = ${id}::uuid`;
    expect(await claimDelivery(key())).toBe(id);
    // O pending preso contou como uma tentativa perdida
    const row = await prisma.closingEmailDelivery.findUniqueOrThrow({ where: { id: id! } });
    expect(row.attempts).toBe(1);
  });

  it("tipos e meses diferentes são envios diferentes", async () => {
    expect(await claimDelivery(key())).not.toBeNull();
    expect(await claimDelivery({ ...key(), kind: "first_day" })).not.toBeNull();
    expect(await claimDelivery({ ...key(), month: "2026-12-01" })).not.toBeNull();
  });
});
