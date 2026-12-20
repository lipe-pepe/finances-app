import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getCoupleMonthControl } from "@/features/couple-control/queries";
import { getHomeMonthData } from "@/features/home/queries";
import { createFakeSender, type FakeEmailSender } from "@/features/closing-emails/sender";
import { computeClosingResult } from "@/lib/month-closing";
import { formatMoney } from "@/lib/money";
import { sumActualCents } from "@/lib/spending";
import {
  createActualExpenseRow,
  createCoupleActualExpenseRow,
  createCoupleExpenseRow,
  createCouplePlanningRow,
  createCoupleWithInvite,
  createIncomeRow,
  createPersonalPlanningRow,
  createProfileRow,
  createTestUsers,
  getAnyCategory,
  resetDatabase,
  type TestUsers,
} from "../setup/db";

const state = vi.hoisted(() => ({ sender: null as unknown }));
vi.mock("@/features/closing-emails/sender", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/closing-emails/sender")>()),
  createResendSender: () => state.sender,
}));

import { POST } from "@/app/api/cron/closing-emails/route";

// Email do primeiro dia pelo job (feature 026, US1, T029): a prévia tem o mesmo resultado do
// Fechamento (FR-004, SC-003), o casal tem prioridade e os links levam à aba certa.

const SECRET = "segredo-de-teste";
const CLOSED = "2026-11-01";
const FIRST_DAY = "2026-12-01";

async function run(today = FIRST_DAY) {
  const response = await POST(
    new Request("http://localhost/api/cron/closing-emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json" },
      body: JSON.stringify({ today }),
    }),
  );
  return response.json();
}

describe("email do primeiro dia do mês", () => {
  let users: TestUsers;
  let categoryId: string;
  let sender: FakeEmailSender;

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory()).id;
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

  async function emailTo(userId: string) {
    const { prisma } = await import("../setup/db");
    const [{ email }] = await prisma.$queryRaw<{ email: string }[]>`
      SELECT email::text FROM auth.users WHERE id = ${userId}::uuid`;
    return sender.sent.find((message) => message.to === email);
  }

  it("individual: o valor do email é o do Fechamento (economizou)", async () => {
    await createProfileRow(users.userA, { firstName: "Ana", currency: "BRL" });
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 500_000, month: CLOSED });
    await createActualExpenseRow(users.userA, {
      name: "Mercado",
      amountCents: 120_000,
      categoryId,
      spentOn: "2026-11-10",
    });

    const data = await getHomeMonthData(users.userA, CLOSED, FIRST_DAY);
    const expected = computeClosingResult({
      plannedCents: data.limits.presentLimitCents,
      spentCents: sumActualCents(data.actualExpenses),
    });

    expect(await run()).toMatchObject({ kind: "first_day", month: CLOSED, sent: 1 });
    const email = (await emailTo(users.userA))!;
    expect(email.subject).toBe("Novembro fechou! Seu Fechamento está pronto");
    expect(email.html).toContain("Oi, Ana!");
    expect(expected.kind).toBe("saved");
    expect(email.html).toContain(`Você economizou ${formatMoney(expected.amountCents, "pt-BR", "BRL")}`);
    expect(email.text).toContain(`Planejado ${formatMoney(expected.plannedCents, "pt-BR", "BRL")}`);
    expect(email.html).toContain(`view=individual&amp;month=2026-11`);
    // O email não revela nome de gasto nem categoria
    expect(email.html + email.text).not.toMatch(/Mercado|Moradia/);
  });

  it("individual que passou do planejado: 'além do planejado' com o mesmo excesso", async () => {
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 100_000, month: CLOSED });
    await createActualExpenseRow(users.userA, {
      name: "Reforma",
      amountCents: 900_000,
      categoryId,
      spentOn: "2026-11-10",
    });
    const data = await getHomeMonthData(users.userA, CLOSED, FIRST_DAY);
    const expected = computeClosingResult({
      plannedCents: data.limits.presentLimitCents,
      spentCents: sumActualCents(data.actualExpenses),
    });
    expect(expected.kind).toBe("over");

    await run();
    const email = (await emailTo(users.userA))!;
    expect(email.html).toContain("Atenção:");
    expect(email.html).toContain(`${formatMoney(expected.amountCents, "pt-BR", "BRL")} além do planejado`);
  });

  it("casal: as duas pessoas recebem a prévia do casal, igual à do Fechamento do casal", async () => {
    const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
    await createProfileRow(users.userA, { firstName: "Ana", color: "pink" });
    await createProfileRow(users.userB, { firstName: "Bruno", color: "green" });
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 600_000, month: CLOSED });
    await createIncomeRow(users.userB, { name: "Salário", amountCents: 400_000, month: CLOSED });
    const planning = await createCouplePlanningRow(coupleId, CLOSED, { confirmed: true });
    await createCoupleExpenseRow(planning.id, { name: "Contas", amountCents: 300_000, categoryId });
    await createCoupleActualExpenseRow(coupleId, users.userB, {
      name: "Reforma",
      amountCents: 250_000,
      categoryId,
      spentOn: "2026-11-10",
    });
    // A pessoa A também tem planejamento individual: continua recebendo só o do casal (cenário 1.4)
    await createPersonalPlanningRow(users.userA, CLOSED);

    const control = (await getCoupleMonthControl(users.userA, CLOSED))!;
    const expected = computeClosingResult({
      plannedCents: control.presentLimitCents,
      spentCents: sumActualCents(control.expenses),
    });

    expect(await run()).toMatchObject({ sent: 2 });
    expect(sender.sent).toHaveLength(2);
    for (const userId of [users.userA, users.userB]) {
      const email = (await emailTo(userId))!;
      expect(email.html).toContain("view=couple&amp;month=2026-11");
      const sentence =
        expected.kind === "saved"
          ? `Vocês economizaram ${formatMoney(expected.amountCents, "pt-BR", "BRL")}`
          : expected.kind === "over"
            ? `${formatMoney(expected.amountCents, "pt-BR", "BRL")} além do planejado`
            : "Vocês gastaram exatamente o planejado";
      expect(email.html).toContain(sentence);
    }
  });

  it("moeda e idioma de quem recebe: USD e en-US", async () => {
    const { prisma } = await import("../setup/db");
    await createProfileRow(users.userA, { firstName: "Ana", currency: "USD" });
    await prisma.emailPreference.create({ data: { userId: users.userA, locale: "en_US" } });
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 500_000, month: CLOSED });
    await run();
    const email = (await emailTo(users.userA))!;
    expect(email.subject).toBe("November is closed! Your Closing is ready");
    expect(email.html).toContain("Hi, Ana!");
    expect(email.html).toMatch(/You saved \$[\d,]+\.\d{2}/);
    expect(email.html).toContain("https://duplan.test/en-US/?view=individual&amp;month=2026-11");
  });

  it("sem planejamento confirmado no mês anterior: não recebe (cenário 1.6)", async () => {
    await createPersonalPlanningRow(users.userA, CLOSED, { incomeSaved: true });
    expect(await run()).toMatchObject({ sent: 0 });
  });
});
