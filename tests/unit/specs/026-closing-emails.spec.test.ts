import { describe, expect, it } from "vitest";
import {
  closingEmailLinks,
  isUnsubscribeToken,
  pickClosingEmailView,
  resolveClosingEmailJob,
  resolveEmailLocale,
} from "@/lib/closing-emails";

// Spec 026 — Emails de fechamento do mês: casos rastreáveis à spec, pelas funções puras (Princípio II).

describe("Spec 026 — FR-002: casal com prioridade", () => {
  it("quem tem o casal confirmado recebe a prévia do casal, mesmo com planejamento individual", () => {
    expect(pickClosingEmailView({ coupleConfirmed: true, personalConfirmed: true })).toBe("couple");
  });

  it("os botões do email do casal abrem a aba Casal", () => {
    const links = closingEmailLinks({
      appUrl: "https://duplan.app",
      locale: "pt-BR",
      view: "couple",
      month: "2026-11-01",
      token: "0b8f5f5e-6f8b-4d5e-9d6a-3b8f4b0a1c2d",
    });
    expect(links.closing).toContain("view=couple");
    expect(links.registerIncome).toContain("view=couple");
  });
});

describe("Spec 026 — FR-007 e FR-008: quem não recebe", () => {
  it("sem planejamento confirmado, nenhum email", () => {
    expect(pickClosingEmailView({ coupleConfirmed: false, personalConfirmed: false })).toBeNull();
  });
});

describe("Spec 026 — FR-011: último dia real do mês", () => {
  it.each([
    ["2026-01-31", "last_day"],
    ["2027-02-28", "last_day"],
    ["2028-02-29", "last_day"],
    ["2026-04-30", "last_day"],
    ["2026-12-31", "last_day"],
    ["2026-01-01", "first_day"],
  ])("%s → %s", (today, kind) => {
    expect(resolveClosingEmailJob(today)?.kind).toBe(kind);
  });

  it("dias comuns, inclusive 28/02 de ano bissexto e 29/04, não mandam nada", () => {
    expect(resolveClosingEmailJob("2028-02-28")).toBeNull();
    expect(resolveClosingEmailJob("2026-04-29")).toBeNull();
    expect(resolveClosingEmailJob("2026-05-15")).toBeNull();
  });

  it("o email do dia 1 trata o mês que fechou, inclusive na virada do ano", () => {
    expect(resolveClosingEmailJob("2027-01-01")).toEqual({ kind: "first_day", month: "2026-12-01" });
  });
});

describe("Spec 026 — FR-013: idioma padrão", () => {
  it("sem idioma guardado, o email sai em pt-BR", () => {
    expect(resolveEmailLocale(null)).toBe("pt-BR");
  });

  it("com idioma guardado, sai nele", () => {
    expect(resolveEmailLocale("en-US")).toBe("en-US");
  });
});

describe("Spec 026 — FR-019: token de descadastro inválido não muda nada", () => {
  it.each(["abc", "", "../etc/passwd", "0b8f5f5e-6f8b-4d5e-9d6a", undefined, 123])(
    "%s não é um token válido",
    (value) => {
      expect(isUnsubscribeToken(value)).toBe(false);
    },
  );

  it("um UUID é aceito no formato", () => {
    expect(isUnsubscribeToken("0b8f5f5e-6f8b-4d5e-9d6a-3b8f4b0a1c2d")).toBe(true);
  });
});
