import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeSender, type FakeEmailSender } from "@/features/closing-emails/sender";
import {
  createCoupleRows,
  createCouplePlanningRow,
  createIncomeRow,
  createPersonalPlanningRow,
  createTestUsers,
  createThirdTestUser,
  resetDatabase,
  type TestUsers,
} from "../setup/db";

const state = vi.hoisted(() => ({ sender: null as unknown }));
vi.mock("@/features/closing-emails/sender", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/closing-emails/sender")>()),
  createResendSender: () => state.sender,
}));

import { POST } from "@/app/api/cron/closing-emails/route";

// Email "Último dia do mês" pelo job (feature 026, US2, T037): cenários 2.4 a 2.7

const SECRET = "segredo-de-teste";

async function run(today: string) {
  const response = await POST(
    new Request("http://localhost/api/cron/closing-emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json" },
      body: JSON.stringify({ today }),
    }),
  );
  return response.status === 204 ? null : response.json();
}

describe("email do último dia do mês", () => {
  let users: TestUsers;
  let userC: string;
  let sender: FakeEmailSender;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.stubEnv("APP_URL", "https://duplan.test");
    vi.stubEnv("RESEND_API_KEY", "chave");
    vi.stubEnv("EMAIL_FROM", "Duplan <teste@duplan.test>");
    vi.stubEnv("CRON_SECRET", SECRET);
    sender = createFakeSender();
    state.sender = sender;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ["2027-02-28", "2027-02-01"],
    ["2028-02-29", "2028-02-01"],
    ["2026-04-30", "2026-04-01"],
  ])("último dia real (%s): envia", async (today, month) => {
    await createPersonalPlanningRow(users.userA, month);
    expect(await run(today)).toMatchObject({ kind: "last_day", month, sent: 1 });
  });

  it("28/02 em ano bissexto não é o último dia: nada sai", async () => {
    await createPersonalPlanningRow(users.userA, "2028-02-01");
    expect(await run("2028-02-28")).toBeNull();
    expect(sender.sent).toHaveLength(0);
  });

  it("quem já registrou ganhos também recebe (cenário 2.5)", async () => {
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 500_000, month: "2026-12-01" });
    expect(await run("2026-12-31")).toMatchObject({ sent: 1 });
  });

  it("sem planejamento confirmado no mês: não recebe (cenário 2.6)", async () => {
    await createPersonalPlanningRow(users.userA, "2026-12-01", { incomeSaved: true });
    expect(await run("2026-12-31")).toMatchObject({ sent: 0, skipped: 0 });
    expect(sender.sent).toHaveLength(0);
  });

  it("casal confirmado: as duas pessoas recebem, mesmo sem individual, com o botão do casal (2.7)", async () => {
    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    await createCouplePlanningRow(coupleId, "2026-12-01", { confirmed: true });
    expect(await run("2026-12-31")).toMatchObject({ sent: 2 });
    for (const email of sender.sent) {
      expect(email.html).toContain("view=couple&amp;tab=income");
      expect(email.html).toContain("os ganhos de vocês");
    }
  });

  it("não tem nenhum valor em dinheiro nem dados da outra pessoa", async () => {
    await createIncomeRow(users.userA, { name: "Salário secreto", amountCents: 987_654, month: "2026-12-01" });
    await createPersonalPlanningRow(userC, "2026-12-01");
    await run("2026-12-31");
    for (const email of sender.sent) {
      expect(email.html + email.text).not.toMatch(/R\$|Salário secreto|9\.876/);
    }
  });
});
