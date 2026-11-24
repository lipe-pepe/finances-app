// Divisão do planejado entre o casal, proporcional à renda de cada um (feature 012, research R7).
// Tudo em centavos inteiros; a aritmética usa BigInt para não perder precisão em valores grandes.

/** Uma pessoa do casal: só a renda entra no cálculo. */
export type SplitPerson = { incomeCents: number };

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
 * somam exatamente o planejado.
 */
export function splitCouplePlanning(input: {
  first: SplitPerson;
  second: SplitPerson;
  plannedCents: number;
}): CoupleSplit {
  const { first, second, plannedCents } = input;
  const incomeTotalCents = first.incomeCents + second.incomeCents;
  const excessCents = Math.max(0, plannedCents - incomeTotalCents);

  if (incomeTotalCents === 0) {
    const empty: SplitShare = { percent: 0, shareCents: 0, remainingCents: 0 };
    return { incomeTotalCents, first: { ...empty }, second: { ...empty }, excessCents };
  }

  const total = BigInt(incomeTotalCents);
  const firstIncome = BigInt(first.incomeCents);
  const firstShareCents = Number(divideRounded(BigInt(plannedCents) * firstIncome, total));
  const secondShareCents = plannedCents - firstShareCents;
  const firstPercent = Number(divideRounded(BigInt(100) * firstIncome, total));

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
