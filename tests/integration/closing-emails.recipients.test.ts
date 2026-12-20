import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { listClosingEmailRecipients } from "@/features/closing-emails/recipients";
import {
  createCoupleRows,
  createCouplePlanningRow,
  createPersonalPlanningRow,
  createProfileRow,
  createTestUsers,
  createThirdTestUser,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";

// Quem recebe os emails (feature 026, T024; cenários 1.4, 1.6, 1.7, 2.6, 2.7).

const MONTH = "2026-11-01";

describe("destinatários dos emails de fechamento", () => {
  let users: TestUsers;
  let userC: string;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  async function list() {
    const recipients = await listClosingEmailRecipients(MONTH);
    return Object.fromEntries(recipients.map((recipient) => [recipient.userId, recipient]));
  }

  it("só individual confirmado → individual", async () => {
    await createPersonalPlanningRow(users.userA, MONTH);
    const result = await list();
    expect(Object.keys(result)).toEqual([users.userA]);
    expect(result[users.userA].view).toBe("individual");
    expect(result[users.userA].email).toContain("@");
  });

  it("casal confirmado → as duas pessoas com couple, mesmo a que também tem individual", async () => {
    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    await createCouplePlanningRow(coupleId, MONTH, { confirmed: true });
    await createPersonalPlanningRow(users.userA, MONTH);
    const result = await list();
    expect(result[users.userA].view).toBe("couple");
    expect(result[users.userB].view).toBe("couple");
  });

  it("casal sem planejamento do casal e uma pessoa com individual → só ela, individual", async () => {
    await createCoupleRows(users.userA, users.userB);
    await createPersonalPlanningRow(users.userA, MONTH);
    const result = await list();
    expect(Object.keys(result)).toEqual([users.userA]);
    expect(result[users.userA].view).toBe("individual");
  });

  it("sem nada confirmado → fora (planejamento só em andamento também)", async () => {
    await createPersonalPlanningRow(users.userA, MONTH, { incomeSaved: true });
    expect(await list()).toEqual({});
  });

  it("descadastrado → fora", async () => {
    await createPersonalPlanningRow(users.userA, MONTH);
    await createPersonalPlanningRow(userC, MONTH);
    await prisma.emailPreference.create({ data: { userId: users.userA, closingEmailsEnabled: false } });
    expect(Object.keys(await list())).toEqual([userC]);
  });

  it("email não confirmado → fora", async () => {
    await createPersonalPlanningRow(users.userA, MONTH);
    await prisma.$executeRaw`UPDATE auth.users SET email_confirmed_at = NULL WHERE id = ${users.userA}::uuid`;
    try {
      expect(await list()).toEqual({});
    } finally {
      await prisma.$executeRaw`UPDATE auth.users SET email_confirmed_at = now() WHERE id = ${users.userA}::uuid`;
    }
  });

  it("outro mês não conta", async () => {
    await createPersonalPlanningRow(users.userA, "2026-10-01");
    expect(await list()).toEqual({});
  });

  it("traz nome, moeda e idioma; sem perfil e sem idioma, o padrão (BRL, pt-BR)", async () => {
    await createPersonalPlanningRow(users.userA, MONTH);
    await createPersonalPlanningRow(users.userB, MONTH);
    await createProfileRow(users.userA, { firstName: "Ana", currency: "USD" });
    await prisma.emailPreference.create({ data: { userId: users.userA, locale: "en_US" } });
    const result = await list();
    expect(result[users.userA]).toMatchObject({ firstName: "Ana", currency: "USD", locale: "en-US" });
    expect(result[users.userB]).toMatchObject({ firstName: null, currency: "BRL", locale: "pt-BR" });
  });
});
