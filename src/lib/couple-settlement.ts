// Acerto entre as duas pessoas do casal num mês fechado (feature 025, research R3). Função pura, em
// centavos inteiros: quem passou da própria parte nas despesas do casal "puxa" o outro, que deve o
// excedente vezes a própria porcentagem. Se os dois passaram, os valores se compensam.

export type SettlementPerson = {
  userId: string;
  firstName: string;
  /** Porcentagem inteira da parte no mês; as duas somam 100 */
  percent: number;
  /** Valor da parte no mês, em centavos */
  limitCents: number;
  /** Quanto a pessoa pagou nas despesas do casal no mês, em centavos */
  spentCents: number;
};

/** "<to> gastou `excessCents` além da parte" → `fromUserId` deve `owedCents` a `toUserId`. */
export type SettlementLine = {
  fromUserId: string;
  toUserId: string;
  excessCents: number;
  owedCents: number;
};

export type CoupleSettlementResult =
  | { kind: "none" }
  | { kind: "zeroed"; lines: SettlementLine[] }
  | {
      kind: "debt";
      debtorId: string;
      creditorId: string;
      amountCents: number;
      lines: SettlementLine[];
    };

/** Excedente da pessoa: quanto passou da própria parte (nunca negativo). */
export function getExcessCents(person: Pick<SettlementPerson, "limitCents" | "spentCents">): number {
  return Math.max(0, person.spentCents - person.limitCents);
}

/** `cents × percent / 100`, arredondando meio centavo para cima (só inteiros, sem ponto flutuante). */
function applyPercent(cents: number, percent: number): number {
  return Math.floor((cents * percent + 50) / 100);
}

export function computeCoupleSettlement(
  first: SettlementPerson,
  second: SettlementPerson,
): CoupleSettlementResult {
  const lines: SettlementLine[] = [];
  const pairs: [SettlementPerson, SettlementPerson][] = [
    [first, second],
    [second, first],
  ];
  // `to` passou da parte → `from` deve o excedente de `to` vezes a porcentagem de `from`
  for (const [from, to] of pairs) {
    const excessCents = getExcessCents(to);
    if (excessCents > 0) {
      lines.push({
        fromUserId: from.userId,
        toUserId: to.userId,
        excessCents,
        owedCents: applyPercent(excessCents, from.percent),
      });
    }
  }
  if (lines.length === 0) return { kind: "none" };

  const owedBy = (userId: string) =>
    lines.find((line) => line.fromUserId === userId)?.owedCents ?? 0;
  const net = owedBy(first.userId) - owedBy(second.userId);
  if (net === 0) return { kind: "zeroed", lines };
  return net > 0
    ? { kind: "debt", debtorId: first.userId, creditorId: second.userId, amountCents: net, lines }
    : { kind: "debt", debtorId: second.userId, creditorId: first.userId, amountCents: -net, lines };
}
