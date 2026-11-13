import { z } from "zod";

// Moedas que o usuário pode escolher no perfil (feature 008, FR-013), na ordem de exibição.
// Trocar a moeda muda só a exibição: nenhum valor registrado é convertido (FR-018).

export const CURRENCIES = ["BRL", "USD", "CAD", "GBP", "EUR"] as const;

export type Currency = (typeof CURRENCIES)[number];

/** Moeda das contas que nunca escolheram outra (FR-014). */
export const DEFAULT_CURRENCY: Currency = "BRL";

/** Validação da moeda recebida do seletor; fora das cinco opções → erro (FR-022). */
export const currencySchema = z.enum(CURRENCIES, { error: "validation.currencyInvalid" });
