import { splitCouplePlanning, splitWeightOf, type SplitPerson } from "@/lib/couple-split";

// Limite de gasto de cada pessoa do casal na Home (feature 014, research R2). Funções puras, em
// centavos inteiros. O limite é a fatia de cada pessoa (pela divisão do casal, feature 020; por
// padrão, proporcional à renda) sobre os gastos essenciais e livres planejados; as metas não entram.

export type CoupleLimit = {
  /** Porcentagem inteira do limite do casal (as duas somam 100). */
  percent: number;
  limitCents: number;
};

export type CoupleLimits = {
  /** Limite de Juntos: o total planejado do casal. */
  togetherLimitCents: number;
  /** `first` é quem convidou e `second` é quem aceitou: a mesma ordem do cálculo da spec 012. */
  first: CoupleLimit;
  second: CoupleLimit;
};

/**
 * Invariante: `first.limitCents + second.limitCents = togetherLimitCents`. Com a soma dos pesos zero
 * (ex.: renda total zero no proporcional) a divisão é 50/50, com a sobra do centavo em `second`, como no cálculo por renda.
 */
export function getCoupleLimits(input: {
  first: SplitPerson;
  second: SplitPerson;
  plannedCents: number;
}): CoupleLimits {
  const { first, second, plannedCents } = input;

  if (splitWeightOf(first) + splitWeightOf(second) === 0) {
    const firstCents = Math.floor(plannedCents / 2);
    return {
      togetherLimitCents: plannedCents,
      first: { percent: 50, limitCents: firstCents },
      second: { percent: 50, limitCents: plannedCents - firstCents },
    };
  }

  const split = splitCouplePlanning(input);
  return {
    togetherLimitCents: plannedCents,
    first: { percent: split.first.percent, limitCents: split.first.shareCents },
    second: { percent: split.second.percent, limitCents: split.second.shareCents },
  };
}

export type OverLimitAlert<P extends { userId: string; limitCents: number }> = {
  person: P;
  excessCents: number;
};

/**
 * Um aviso por pessoa com gasto acima do limite (gasto igual ao limite não conta). Segue a ordem
 * recebida (usuário logado primeiro) e não depende do filtro da tela.
 */
export function getOverLimitAlerts<P extends { userId: string; limitCents: number }>(
  people: P[],
  spentByUser: Record<string, number>,
): OverLimitAlert<P>[] {
  const alerts: OverLimitAlert<P>[] = [];
  for (const person of people) {
    const spent = spentByUser[person.userId] ?? 0;
    if (spent > person.limitCents) {
      alerts.push({ person, excessCents: spent - person.limitCents });
    }
  }
  return alerts;
}
