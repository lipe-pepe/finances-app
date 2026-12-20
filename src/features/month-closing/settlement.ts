import type { CoupleControlExpense, CoupleControlPerson } from "@/lib/couple-control";
import {
  computeCoupleSettlement,
  type CoupleSettlementResult,
  type SettlementPerson,
} from "@/lib/couple-settlement";

// Liga o Controle do casal de um mês ao cálculo do acerto (feature 025). Sem diretiva: serve ao
// servidor (validação das actions) e ao cliente (a tela do Fechamento).

/** Quanto cada pessoa pagou nas despesas do casal no mês, em centavos, por usuário. */
export function sumPaidByUser(
  expenses: Pick<CoupleControlExpense, "paidByUserId" | "amountCents">[],
): Record<string, number> {
  const paid: Record<string, number> = {};
  for (const expense of expenses) {
    paid[expense.paidByUserId] = (paid[expense.paidByUserId] ?? 0) + expense.amountCents;
  }
  return paid;
}

/** As duas pessoas do casal com parte, limite e o que pagaram no mês. */
export function toSettlementPeople(
  people: [CoupleControlPerson, CoupleControlPerson],
  expenses: Pick<CoupleControlExpense, "paidByUserId" | "amountCents">[],
): [SettlementPerson, SettlementPerson] {
  const paid = sumPaidByUser(expenses);
  const toPerson = (person: CoupleControlPerson): SettlementPerson => ({
    userId: person.userId,
    firstName: person.firstName,
    percent: person.percent,
    limitCents: person.limitCents,
    spentCents: paid[person.userId] ?? 0,
  });
  return [toPerson(people[0]), toPerson(people[1])];
}

/** Acerto do casal no mês, a partir do Controle do casal daquele mês. */
export function settlementOfMonth(control: {
  people: [CoupleControlPerson, CoupleControlPerson];
  expenses: Pick<CoupleControlExpense, "paidByUserId" | "amountCents">[];
}): CoupleSettlementResult {
  const [first, second] = toSettlementPeople(control.people, control.expenses);
  return computeCoupleSettlement(first, second);
}
