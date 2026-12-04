// Divisão do planejado entre o casal (feature 012, research R7). Por padrão, proporcional à renda de
// cada um; com a divisão do casal (feature 020), o planejado é dividido pelo peso de cada pessoa
// (`getSplitWeights`). Tudo em centavos inteiros; a aritmética usa BigInt para não perder precisão.

/** Uma pessoa do casal. */
export type SplitPerson = {
  incomeCents: number;
  /** Peso que divide o planejado (feature 020); sem ele, vale a renda */
  weight?: number;
};

/** Peso efetivo da pessoa: o informado ou, sem ele, a renda (divisão proporcional). */
export function splitWeightOf(person: SplitPerson): number {
  return person.weight ?? person.incomeCents;
}

export type SplitShare = {
  /** Porcentagem inteira da renda do casal (0–100). */
  percent: number;
  /** Parte do total planejado que cabe à pessoa. */
  shareCents: number;
  /** Renda da pessoa menos a parte dela (negativo quando passa da renda). */
  remainingCents: number;
};

export type CoupleSplit = {
  incomeTotalCents: number;
  first: SplitShare;
  second: SplitShare;
  /** Quanto o planejado passa da renda do casal (0 quando cabe). */
  excessCents: number;
};

/** Divisão inteira arredondando a metade para cima (valores não negativos). */
function divideRounded(numerator: bigint, denominator: bigint): bigint {
  const two = BigInt(2);
  return (two * numerator + denominator) / (two * denominator);
}

/**
 * `first` é quem convidou e `second` é quem aceitou o convite: os dois veem os mesmos valores,
 * independentemente de quem está logado. O segundo recebe a sobra dos centavos, então as partes
 * somam exatamente o planejado. A parte e a porcentagem seguem os pesos; a sobra de cada um
 * (`remainingCents`) e o excesso continuam pela renda.
 */
export function splitCouplePlanning(input: {
  first: SplitPerson;
  second: SplitPerson;
  plannedCents: number;
}): CoupleSplit {
  const { first, second, plannedCents } = input;
  const incomeTotalCents = first.incomeCents + second.incomeCents;
  const excessCents = Math.max(0, plannedCents - incomeTotalCents);

  const firstWeight = splitWeightOf(first);
  const weightTotal = firstWeight + splitWeightOf(second);
  if (weightTotal === 0) {
    const empty: SplitShare = { percent: 0, shareCents: 0, remainingCents: 0 };
    return { incomeTotalCents, first: { ...empty }, second: { ...empty }, excessCents };
  }

  const total = BigInt(weightTotal);
  const firstPart = BigInt(firstWeight);
  const firstShareCents = Number(divideRounded(BigInt(plannedCents) * firstPart, total));
  const secondShareCents = plannedCents - firstShareCents;
  const firstPercent = Number(divideRounded(BigInt(100) * firstPart, total));

  return {
    incomeTotalCents,
    first: {
      percent: firstPercent,
      shareCents: firstShareCents,
      remainingCents: first.incomeCents - firstShareCents,
    },
    second: {
      percent: 100 - firstPercent,
      shareCents: secondShareCents,
      remainingCents: second.incomeCents - secondShareCents,
    },
    excessCents,
  };
}
