import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestUsers, prisma, resetDatabase, type TestUsers } from "../setup/db";

// Estrutura da migração 20261220000000_closing_emails (feature 026, T006).

describe("migração dos emails de fechamento", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("as tabelas e os enums existem, com RLS ligado nas duas tabelas", async () => {
    const tables = await prisma.$queryRaw<{ relname: string; relrowsecurity: boolean }[]>`
      SELECT relname, relrowsecurity FROM pg_class
      WHERE relname IN ('email_preferences', 'closing_email_deliveries') ORDER BY relname`;
    expect(tables).toEqual([
      { relname: "closing_email_deliveries", relrowsecurity: true },
      { relname: "email_preferences", relrowsecurity: true },
    ]);

    const enums = await prisma.$queryRaw<{ typname: string; labels: string[] }[]>`
      SELECT t.typname, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
      FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname IN ('closing_email_kind', 'closing_email_status', 'app_locale')
      GROUP BY t.typname ORDER BY t.typname`;
    expect(enums).toEqual([
      { typname: "app_locale", labels: ["pt-BR", "en-US"] },
      { typname: "closing_email_kind", labels: ["last_day", "first_day"] },
      { typname: "closing_email_status", labels: ["pending", "sent", "failed"] },
    ]);
  });

  it("(user_id, kind, month) é único nos envios", async () => {
    const data = {
      userId: users.userA,
      kind: "last_day" as const,
      month: new Date("2026-11-01"),
      view: "individual" as const,
      status: "pending" as const,
    };
    await prisma.closingEmailDelivery.create({ data });
    await expect(prisma.closingEmailDelivery.create({ data })).rejects.toThrow();
  });

  it("os padrões: ligado, token gerado e único, zero tentativas", async () => {
    const a = await prisma.emailPreference.create({ data: { userId: users.userA } });
    const b = await prisma.emailPreference.create({ data: { userId: users.userB } });
    expect(a.closingEmailsEnabled).toBe(true);
    expect(a.locale).toBeNull();
    expect(a.unsubscribeToken).toMatch(/^[0-9a-f-]{36}$/);
    expect(a.unsubscribeToken).not.toBe(b.unsubscribeToken);

    const delivery = await prisma.closingEmailDelivery.create({
      data: {
        userId: users.userA,
        kind: "first_day",
        month: new Date("2026-11-01"),
        view: "couple",
        status: "pending",
      },
    });
    expect(delivery.attempts).toBe(0);
  });

  it("as linhas caem junto com o usuário (a FK vai a auth.users com ON DELETE CASCADE)", async () => {
    const rows = await prisma.$queryRaw<{ conrelid: string; confdeltype: string }[]>`
      SELECT conrelid::regclass::text AS conrelid, confdeltype::text AS confdeltype
      FROM pg_constraint
      WHERE contype = 'f' AND confrelid = 'auth.users'::regclass
        AND conrelid::regclass::text IN ('email_preferences', 'closing_email_deliveries')
      ORDER BY 1`;
    expect(rows).toEqual([
      { conrelid: "closing_email_deliveries", confdeltype: "c" },
      { conrelid: "email_preferences", confdeltype: "c" },
    ]);
  });

  it("o job closing-emails está agendado de hora em hora, das 9h às 18h de Brasília", async () => {
    const jobs = await prisma.$queryRaw<{ schedule: string; command: string; active: boolean }[]>`
      SELECT schedule, command, active FROM cron.job WHERE jobname = 'closing-emails'`;
    expect(jobs).toEqual([
      { schedule: "0 12-21 * * *", command: "select public.trigger_closing_emails()", active: true },
    ]);
  });

  it("trigger_closing_emails() sem segredos no Vault não falha e não chama nada", async () => {
    await prisma.$executeRaw`DELETE FROM vault.secrets WHERE name IN ('closing_emails_url', 'closing_emails_secret')`;
    await expect(prisma.$executeRaw`SELECT public.trigger_closing_emails()`).resolves.not.toThrow();
    const calls = await prisma.$queryRaw<{ count: bigint }[]>`SELECT count(*) AS count FROM net._http_response`;
    expect(Number(calls[0].count)).toBe(0);
  });
});
