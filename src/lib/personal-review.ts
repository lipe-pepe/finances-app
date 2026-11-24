// Revisão do planejamento individual (feature 015, FR-012 e FR-013, research R12). Função pura,
// em centavos inteiros, com as mesmas regras de cálculo da página Planejamento.

import { calculatePlannedCents, getExcessCents, getGoalsPercentage } from "@/lib/planning";
import { getPartCents, toPartPercentages } from "@/lib/present-parts";

export type PersonalReviewInput = {
  revenueCents: number;
  /** Porcentagem da receita no Momento Presente (Gastos Essenciais + Livre) */
  presentPercentage: number;
  /** Porcentagem da receita em Livre; Gastos Essenciais é o resto do Momento Presente */
  freePercentage: number;
  essentialsCents: number;
  freeCents: number;
  goalsCents: number;
};

/** Um bloco da Revisão: o que foi reservado, o planejado, o que sobra e o que passa. */
export type ReviewBlock = {
  reservedCents: number;
  plannedCents: number;
  /** Reservado − planejado; negativo quando o planejado passa do reservado */
  remainingCents: number;
  /** Quanto o planejado passa do reservado; zero quando não passa */
  excessCents: number;
};

export type PersonalReview = {
  present: ReviewBlock;
  essentials: ReviewBlock;
  free: ReviewBlock;
  future: ReviewBlock;
};

function block(reservedCents: number, plannedCents: number): ReviewBlock {
  return {
    reservedCents,
    plannedCents,
    remainingCents: reservedCents - plannedCents,
    excessCents: getExcessCents(plannedCents, reservedCents),
  };
}

/**
 * Reservado de cada momento e parte (`calculatePlannedCents` e `getPartCents`, spec 006), com o
 * planejado, o restante e o excesso. O Momento Presente soma as duas partes.
 */
export function getPersonalReview(input: PersonalReviewInput): PersonalReview {
  const { revenueCents, presentPercentage, freePercentage } = input;
  const parts = getPartCents(revenueCents, toPartPercentages(presentPercentage, freePercentage));
  return {
    present: block(
      calculatePlannedCents(revenueCents, presentPercentage),
      input.essentialsCents + input.freeCents,
    ),
    essentials: block(parts.essentials, input.essentialsCents),
    free: block(parts.free, input.freeCents),
    future: block(
      calculatePlannedCents(revenueCents, getGoalsPercentage(presentPercentage)),
      input.goalsCents,
    ),
  };
}
