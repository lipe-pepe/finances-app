import { describe, expect, it } from "vitest";
import {
  closingEmailLinks,
  pickClosingEmailView,
  resolveClosingEmailJob,
  resolveEmailLocale,
} from "@/lib/closing-emails";

// Spec 026: qual email sai hoje, para quem, os links dos botões e o idioma do email.

describe("resolveClosingEmailJob", () => {
  it("31/12 → último dia de dezembro", () => {
    expect(resolveClosingEmailJob("2026-12-31")).toEqual({ kind: "last_day", month: "2026-12-01" });
  });

  it("01/01 → primeiro dia, com o fechamento de dezembro do ano anterior", () => {
    expect(resolveClosingEmailJob("2027-01-01")).toEqual({ kind: "first_day", month: "2026-12-01" });
  });

  it("fevereiro: 28 é o último dia em ano comum; em bissexto, só o 29", () => {
    expect(resolveClosingEmailJob("2027-02-28")).toEqual({ kind: "last_day", month: "2027-02-01" });
    expect(resolveClosingEmailJob("2028-02-29")).toEqual({ kind: "last_day", month: "2028-02-01" });
    expect(resolveClosingEmailJob("2028-02-28")).toBeNull();
  });

  it("30/04 → último dia de abril", () => {
    expect(resolveClosingEmailJob("2026-04-30")).toEqual({ kind: "last_day", month: "2026-04-01" });
  });

  it("dia 1 de março → fechamento de fevereiro", () => {
    expect(resolveClosingEmailJob("2026-03-01")).toEqual({ kind: "first_day", month: "2026-02-01" });
  });

  it("dia comum → nenhum email", () => {
    expect(resolveClosingEmailJob("2026-05-15")).toBeNull();
  });
});

describe("pickClosingEmailView", () => {
  it("casal confirmado tem prioridade, com ou sem individual", () => {
    expect(pickClosingEmailView({ coupleConfirmed: true, personalConfirmed: true })).toBe("couple");
    expect(pickClosingEmailView({ coupleConfirmed: true, personalConfirmed: false })).toBe("couple");
  });

  it("só individual → individual", () => {
    expect(pickClosingEmailView({ coupleConfirmed: false, personalConfirmed: true })).toBe(
      "individual",
    );
  });

  it("nenhum confirmado → não envia", () => {
    expect(pickClosingEmailView({ coupleConfirmed: false, personalConfirmed: false })).toBeNull();
  });
});

describe("closingEmailLinks", () => {
  const token = "0b8f5f5e-6f8b-4d5e-9d6a-3b8f4b0a1c2d";
  const links = closingEmailLinks({
    appUrl: "https://duplan.app",
    locale: "pt-BR",
    view: "couple",
    month: "2026-11-01",
    token,
  });

  it("Ver fechamento abre a Home no mês e na aba", () => {
    expect(links.closing).toBe("https://duplan.app/pt-BR/?view=couple&month=2026-11");
  });

  it("Registrar ganhos abre o Planejamento na aba Receita", () => {
    expect(links.registerIncome).toBe("https://duplan.app/pt-BR/planning?view=couple&tab=income");
  });

  it("descadastro: página pública e um clique", () => {
    expect(links.unsubscribePage).toBe(`https://duplan.app/pt-BR/unsubscribe/${token}`);
    expect(links.unsubscribeOneClick).toBe(`https://duplan.app/api/unsubscribe/${token}`);
  });

  it("Configurações no idioma e a aba individual", () => {
    const individual = closingEmailLinks({
      appUrl: "https://duplan.app",
      locale: "en-US",
      view: "individual",
      month: "2026-11-01",
      token,
    });
    expect(individual.settings).toBe("https://duplan.app/en-US/settings/profile");
    expect(individual.closing).toBe("https://duplan.app/en-US/?view=individual&month=2026-11");
  });
});

describe("resolveEmailLocale", () => {
  it("idioma guardado vale", () => {
    expect(resolveEmailLocale("en-US")).toBe("en-US");
    expect(resolveEmailLocale("pt-BR")).toBe("pt-BR");
  });

  it("vazio ou desconhecido → pt-BR", () => {
    expect(resolveEmailLocale(null)).toBe("pt-BR");
    expect(resolveEmailLocale(undefined)).toBe("pt-BR");
    expect(resolveEmailLocale("fr-FR")).toBe("pt-BR");
  });
});
