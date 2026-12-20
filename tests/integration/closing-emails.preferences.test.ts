import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  ensureUnsubscribeToken,
  getEmailPreference,
  saveLastLocale,
  setClosingEmailsEnabled,
  unsubscribeByToken,
} from "@/features/closing-emails/preferences";
import { createCoupleRows, createTestUsers, prisma, resetDatabase, type TestUsers } from "../setup/db";

// Preferências de email e idioma guardado (feature 026, T020).

describe("preferências de email", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("sem linha, os emails estão ligados e não há idioma", async () => {
    expect(await getEmailPreference(users.userA)).toEqual({ enabled: true, locale: null });
  });

  it("setClosingEmailsEnabled liga e desliga", async () => {
    await setClosingEmailsEnabled(users.userA, false);
    expect((await getEmailPreference(users.userA)).enabled).toBe(false);
    await setClosingEmailsEnabled(users.userA, true);
    expect((await getEmailPreference(users.userA)).enabled).toBe(true);
  });

  it("ensureUnsubscribeToken é estável entre chamadas", async () => {
    const first = await ensureUnsubscribeToken(users.userA);
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(await ensureUnsubscribeToken(users.userA)).toBe(first);
  });

  it("unsubscribeByToken desliga só aquela pessoa e devolve o idioma", async () => {
    await createCoupleRows(users.userA, users.userB);
    const tokenA = await ensureUnsubscribeToken(users.userA);
    await ensureUnsubscribeToken(users.userB);
    await saveLastLocale(users.userA, "en-US");

    expect(await unsubscribeByToken(tokenA)).toEqual({ ok: true, locale: "en-US" });
    expect((await getEmailPreference(users.userA)).enabled).toBe(false);
    // A outra pessoa do casal continua ligada (FR-021)
    expect((await getEmailPreference(users.userB)).enabled).toBe(true);
    // Idempotente
    expect(await unsubscribeByToken(tokenA)).toEqual({ ok: true, locale: "en-US" });
  });

  it.each(["abc", "", "00000000-0000-4000-8000-000000000000", undefined])(
    "token inválido ou inexistente (%s) não muda nada",
    async (token) => {
      await ensureUnsubscribeToken(users.userA);
      expect(await unsubscribeByToken(token)).toEqual({ ok: false });
      expect((await getEmailPreference(users.userA)).enabled).toBe(true);
    },
  );

  it("saveLastLocale grava e troca o idioma, sem mexer na preferência", async () => {
    await saveLastLocale(users.userA, "pt-BR");
    expect((await getEmailPreference(users.userA)).locale).toBe("pt-BR");
    await saveLastLocale(users.userA, "en-US");
    expect((await getEmailPreference(users.userA)).locale).toBe("en-US");
    expect((await getEmailPreference(users.userA)).enabled).toBe(true);
    expect(await prisma.emailPreference.count({ where: { userId: users.userA } })).toBe(1);
  });
});
