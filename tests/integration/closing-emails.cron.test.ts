import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createFakeSender,
  type FakeEmailSender,
} from "@/features/closing-emails/sender";
import {
  createPersonalPlanningRow,
  createTestUsers,
  createThirdTestUser,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";

// O Resend nunca é chamado de verdade: a rota recebe o remetente falso (feature 026, T027)
const state = vi.hoisted(() => ({ sender: null as unknown }));
vi.mock("@/features/closing-emails/sender", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/closing-emails/sender")>()),
  createResendSender: () => state.sender,
}));

import { POST } from "@/app/api/cron/closing-emails/route";

// Rota do cron (feature 026, contracts/endpoints.md §1). Cenários: 401, 500, 204, envio, sem
// duplicata (FR-014, SC-002) e nova tentativa depois de falha (FR-015).

const SECRET = "segredo-de-teste";
const LAST_DAY = "2026-12-31";
const MONTH = "2026-12-01";

function call(options: { authorization?: string | null; body?: unknown } = {}) {
  const headers = new Headers({ "Content-Type": "application/json" });
  const authorization = options.authorization === undefined ? `Bearer ${SECRET}` : options.authorization;
  if (authorization) headers.set("Authorization", authorization);
  return POST(
    new Request("http://localhost/api/cron/closing-emails", {
      method: "POST",
      headers,
      body: JSON.stringify(options.body ?? { today: LAST_DAY }),
    }),
  );
}

function stubEnv() {
  vi.stubEnv("APP_URL", "https://duplan.test");
  vi.stubEnv("RESEND_API_KEY", "chave");
  vi.stubEnv("EMAIL_FROM", "Duplan <teste@duplan.test>");
  vi.stubEnv("CRON_SECRET", SECRET);
}

describe("POST /api/cron/closing-emails", () => {
  let users: TestUsers;
  let userC: string;
  let sender: FakeEmailSender;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
  });

  beforeEach(async () => {
    await resetDatabase();
    stubEnv();
    sender = createFakeSender();
    state.sender = sender;
    await createPersonalPlanningRow(users.userA, MONTH);
    await createPersonalPlanningRow(users.userB, MONTH);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sem cabeçalho de autorização: 401", async () => {
    const response = await call({ authorization: null });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
    expect(sender.sent).toHaveLength(0);
  });

  it("segredo errado, de outro tamanho ou sem 'Bearer': 401", async () => {
    for (const authorization of ["Bearer outro", `Bearer ${SECRET}x`, SECRET, "Basic abc"]) {
      expect((await call({ authorization })).status).toBe(401);
    }
    expect(sender.sent).toHaveLength(0);
  });

  it("falta uma variável de ambiente: 500 misconfigured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const response = await call();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "misconfigured" });
  });

  it("corpo com data inválida: 400", async () => {
    expect((await call({ body: { today: "2026-02-30" } })).status).toBe(400);
  });

  it("hoje não é último dia nem dia 1: 204 sem envio", async () => {
    const response = await call({ body: { today: "2026-12-15" } });
    expect(response.status).toBe(204);
    expect(sender.sent).toHaveLength(0);
  });

  it("último dia: envia aos elegíveis e responde com o resumo", async () => {
    const response = await call();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      kind: "last_day",
      month: MONTH,
      sent: 2,
      failed: 0,
      skipped: 0,
    });
    expect(sender.sent).toHaveLength(2);
    const first = sender.sent[0];
    expect(first.subject).toBe("Último dia de dezembro! Hora de fechar o mês");
    expect(first.headers["List-Unsubscribe"]).toMatch(
      /^<https:\/\/duplan\.test\/api\/unsubscribe\/[0-9a-f-]{36}>$/,
    );
    expect(first.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    expect(first.idempotencyKey).toMatch(/^closing\/last_day\/2026-12-01\/[0-9a-f-]{36}$/);
  });

  it("segunda chamada igual: nada em dobro (FR-014, SC-002)", async () => {
    await call();
    const response = await call();
    expect(await response.json()).toMatchObject({ sent: 0, failed: 0, skipped: 2 });
    expect(sender.sent).toHaveLength(2);
  });

  it("duas chamadas ao mesmo tempo: cada pessoa recebe uma vez", async () => {
    await Promise.all([call(), call()]);
    expect(sender.sent).toHaveLength(2);
    expect(await prisma.closingEmailDelivery.count({ where: { status: "sent" } })).toBe(2);
  });

  it("falha para uma pessoa: ela fica failed, as outras seguem; uma nova chamada a atende (FR-015)", async () => {
    const failing = (await prisma.$queryRaw<{ email: string }[]>`
      SELECT email::text FROM auth.users WHERE id = ${users.userA}::uuid`)[0].email;
    sender.failWhen = (email) =>
      email.to === failing ? { ok: false, error: "resend 500", retryable: true } : undefined;

    const first = await (await call()).json();
    expect(first).toMatchObject({ sent: 1, failed: 1, skipped: 0 });
    const failed = await prisma.closingEmailDelivery.findFirstOrThrow({ where: { status: "failed" } });
    expect(failed).toMatchObject({ userId: users.userA, attempts: 1, lastError: "resend 500" });

    sender.failWhen = undefined;
    const second = await (await call()).json();
    expect(second).toMatchObject({ sent: 1, failed: 0, skipped: 1 });
    expect(sender.sent).toHaveLength(2);
    expect(await prisma.closingEmailDelivery.count({ where: { status: "sent" } })).toBe(2);
  });

  it("quem desligou os emails ou não tem planejamento confirmado não recebe", async () => {
    await prisma.emailPreference.create({ data: { userId: users.userA, closingEmailsEnabled: false } });
    await createPersonalPlanningRow(userC, MONTH, { incomeSaved: true });
    const response = await call();
    expect(await response.json()).toMatchObject({ sent: 1, skipped: 0 });
    expect(sender.sent).toHaveLength(1);
  });

  it("dia 1: envia a prévia do mês anterior", async () => {
    const response = await call({ body: { today: "2027-01-01" } });
    expect(await response.json()).toEqual({
      kind: "first_day",
      month: MONTH,
      sent: 2,
      failed: 0,
      skipped: 0,
    });
    expect(sender.sent[0].subject).toBe("Dezembro fechou! Seu Fechamento está pronto");
  });
});
