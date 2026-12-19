import { describe, expect, it } from "vitest";
import { listMonthsSince, toSignupMonth } from "@/lib/planning-month";

// Mês do cadastro e lista do select da Home (spec 025, FR-001, research R8)

describe("toSignupMonth", () => {
  it("usa o fuso da aplicação: 01/12 à 01h UTC ainda é novembro em São Paulo", () => {
    expect(toSignupMonth("2026-12-01T01:00:00Z")).toBe("2026-11-01");
  });

  it("no meio do mês é o mesmo mês", () => {
    expect(toSignupMonth("2026-09-15T12:00:00Z")).toBe("2026-09-01");
    expect(toSignupMonth(new Date("2026-09-15T12:00:00Z"))).toBe("2026-09-01");
  });

  it("à noite do último dia, em UTC já é o mês seguinte, mas em São Paulo ainda não", () => {
    expect(toSignupMonth("2027-01-01T02:59:59Z")).toBe("2026-12-01");
    expect(toSignupMonth("2027-01-01T03:00:00Z")).toBe("2027-01-01");
  });
});

describe("listMonthsSince", () => {
  it("do mês do cadastro até o atual, do mais recente ao mais antigo", () => {
    expect(listMonthsSince("2026-09-01", "2026-11-01")).toEqual(["2026-11-01", "2026-10-01", "2026-09-01"]);
  });

  it("cadastro no mês atual: só o mês atual", () => {
    expect(listMonthsSince("2026-11-01", "2026-11-01")).toEqual(["2026-11-01"]);
  });

  it("cadastro depois do mês atual (relógio atrasado) cai no mês atual", () => {
    expect(listMonthsSince("2026-12-01", "2026-11-01")).toEqual(["2026-11-01"]);
  });
});
