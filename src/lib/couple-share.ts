// Parte de cada pessoa nos gastos do casal (feature 015, FR-018 a FR-021, research R5). Função pura,
// em centavos inteiros. Cada balde (gastos essenciais, livres e metas) é dividido sozinho com
// `getCoupleLimits`, a mesma regra da Home (feature 014) e do planejamento do casal (feature 012):
// as partes das duas pessoas somam exatamente o balde, e com peso total zero a divisão é 50/50. Os
// pesos de `first` e `second` vêm da divisão do casal (feature 020).

import { getCoupleLimits } from "@/lib/couple-limits";
import type { SplitPerson } from "@/lib/couple-split";

/** O que cabe a uma pessoa em cada balde do casal. */
export type CoupleShareCents = {
  essentialsCents: number;
  freeCents: number;
  goalsCents: number;
};

export type CoupleShare = {
  /** Quem convidou (a mesma ordem do cálculo da spec 012) */
  first: CoupleShareCents;
  /** Quem aceitou; recebe a sobra do centavo */
  second: CoupleShareCents;
};

export function getCoupleShare(input: {
  first: SplitPerson;
  second: SplitPerson;
  essentialsCents: number;
  freeCents: number;
  goalsCents: number;
}): CoupleShare {
  const { first, second } = input;
  const essentials = getCoupleLimits({ first, second, plannedCents: input.essentialsCents });
  const free = getCoupleLimits({ first, second, plannedCents: input.freeCents });
  const goals = getCoupleLimits({ first, second, plannedCents: input.goalsCents });
  return {
    first: {
      essentialsCents: essentials.first.limitCents,
      freeCents: free.first.limitCents,
      goalsCents: goals.first.limitCents,
    },
    second: {
      essentialsCents: essentials.second.limitCents,
      freeCents: free.second.limitCents,
      goalsCents: goals.second.limitCents,
    },
  };
}
