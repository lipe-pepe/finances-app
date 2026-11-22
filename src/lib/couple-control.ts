import type { ActualExpenseItem } from "@/features/control/queries";
import type { PartCents, PartPercentages } from "@/lib/present-parts";
import type { UserColor } from "@/lib/user-color";

// Regras puras do Controle do casal (feature 016). Sem diretiva: servem ao servidor e ao cliente.

/** Pessoa do casal no Controle do casal; o usuário logado vem primeiro. */
export type CoupleControlPerson = {
  userId: string;
  /** Só o primeiro nome (a cor nunca aparece sozinha, FR-010) */
  firstName: string;
  color: UserColor;
  isMe: boolean;
};

/** Gasto do casal com quem pagou (= quem registrou, nunca muda, FR-013). */
export type CoupleControlExpense = ActualExpenseItem & {
  source: "couple";
  paidByUserId: string;
};

/**
 * Porcentagem de cada parte sobre o limite do Momento Presente do casal. Os livres completam 100
 * para a soma nunca passar nem faltar; sem limite, 0 e 0.
 */
export function getCouplePartPercentages(partLimitCents: PartCents): PartPercentages {
  const total = partLimitCents.essentials + partLimitCents.free;
  if (total === 0) return { essentials: 0, free: 0 };
  const essentials = Math.round((100 * partLimitCents.essentials) / total);
  return { essentials, free: 100 - essentials };
}

/** Gastos pagos por uma pessoa; `null` (Todos) devolve todos. */
export function filterByPayer<T extends { paidByUserId: string }>(
  items: T[],
  payerUserId: string | null,
): T[] {
  return payerUserId === null ? items : items.filter((item) => item.paidByUserId === payerUserId);
}

/** Id de um dos membros, ou `null` (Todos) para qualquer outro valor. */
export function parsePayer(value: unknown, people: CoupleControlPerson[]): string | null {
  return typeof value === "string" && people.some((person) => person.userId === value) ? value : null;
}
