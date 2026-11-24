import { describe, expect, it } from "vitest";
import {
  filterByPayer,
  getCouplePartPercentages,
  parsePayer,
  type CoupleControlExpense,
  type CoupleControlPerson,
} from "@/lib/couple-control";

// Regras puras do Controle do casal (feature 016, FR-009 e FR-010a)

const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BRUNO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const PEOPLE: CoupleControlPerson[] = [
  { userId: ANA, firstName: "Ana", color: "pink", isMe: true, percent: 60, limitCents: 600000 },
  { userId: BRUNO, firstName: "Bruno", color: "green", isMe: false, percent: 40, limitCents: 400000 },
];

function expense(id: string, paidByUserId: string): CoupleControlExpense {
  return {
    id,
    name: id,
    amountCents: 1000,
    categoryId: "c",
    categoryName: "Moradia",
    spentOn: "2026-11-05",
    part: "essentials",
    source: "couple",
    paidByUserId,
  };
}

describe("getCouplePartPercentages", () => {
  it("limite zero → 0 e 0", () => {
    expect(getCouplePartPercentages({ essentials: 0, free: 0 })).toEqual({ essentials: 0, free: 0 });
  });

  it("divide o limite entre as partes", () => {
    expect(getCouplePartPercentages({ essentials: 6000, free: 4000 })).toEqual({ essentials: 60, free: 40 });
  });

  it("arredonda os essenciais e os livres completam 100", () => {
    expect(getCouplePartPercentages({ essentials: 1, free: 2 })).toEqual({ essentials: 33, free: 67 });
    expect(getCouplePartPercentages({ essentials: 5, free: 0 })).toEqual({ essentials: 100, free: 0 });
  });
});

describe("filterByPayer", () => {
  const items = [expense("a", ANA), expense("b", BRUNO), expense("c", ANA)];

  it("null devolve todos", () => {
    expect(filterByPayer(items, null)).toHaveLength(3);
  });

  it("com um id devolve só os pagos por essa pessoa", () => {
    expect(filterByPayer(items, BRUNO).map((item) => item.id)).toEqual(["b"]);
    expect(filterByPayer(items, ANA).map((item) => item.id)).toEqual(["a", "c"]);
  });
});

describe("parsePayer", () => {
  it("devolve o id de um dos dois membros", () => {
    expect(parsePayer(BRUNO, PEOPLE)).toBe(BRUNO);
  });

  it.each([["desconhecido"], [""], [null], [undefined], [42]])("%j volta para Todos (null)", (value) => {
    expect(parsePayer(value, PEOPLE)).toBeNull();
  });
});
