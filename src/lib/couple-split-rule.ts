// Regra da divisão dos gastos do casal (feature 020, research R7). Função pura: transforma o modo
// escolhido pelo casal nos pesos que dividem o planejado entre as duas pessoas. As funções de
// divisão (`splitCouplePlanning`, `getCoupleLimits`, `getCoupleShare`) recebem esses pesos.

export type CoupleSplitMode = "equal" | "proportional" | "custom";

export type CoupleSplitRule = {
  mode: CoupleSplitMode;
  /** Pessoa dona de `customPercent`; a outra fica com 100 - customPercent */
  customUserId: string | null;
  /** Porcentagem inteira (0–100) de `customUserId`; lembrada mesmo fora do modo personalizado */
  customPercent: number | null;
};

/** Divisão de quem nunca escolheu (FR-019): proporcional à renda, como antes da feature. */
export const DEFAULT_SPLIT_RULE: CoupleSplitRule = {
  mode: "proportional",
  customUserId: null,
  customPercent: null,
};

export type SplitWeights = { first: number; second: number };

/**
 * Pesos de `first` (quem convidou) e `second` (quem aceitou). Proporcional usa as rendas; meio a
 * meio, 1 e 1; personalizado, a porcentagem da pessoa dona dela e o complemento para a outra. Um
 * personalizado inválido (pessoa fora do casal ou sem porcentagem) cai no proporcional.
 */
export function getSplitWeights(
  rule: CoupleSplitRule,
  people: { firstId: string; secondId: string; firstIncomeCents: number; secondIncomeCents: number },
): SplitWeights {
  const proportional = { first: people.firstIncomeCents, second: people.secondIncomeCents };
  if (rule.mode === "equal") return { first: 1, second: 1 };
  if (rule.mode === "proportional" || rule.customPercent === null) return proportional;

  const percent = rule.customPercent;
  if (rule.customUserId === people.firstId) return { first: percent, second: 100 - percent };
  if (rule.customUserId === people.secondId) return { first: 100 - percent, second: percent };
  return proportional;
}
